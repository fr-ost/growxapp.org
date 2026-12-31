// @vitest-environment node
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { alternativePages } from "@/content/alternatives";
import { posts } from "@/content/posts";
import { landingPages } from "@/content/landing";
import { useCases } from "@/content/use-cases";
import { coverSvg } from "@/components/blog/cover-art";
import { OG_SIZE, ogImage } from "@/lib/og";

/** The pixels of a PNG (8 bits a channel, not interlaced), so the test needs no picture library. */
async function pixels(picture: Response) {
  const png = Buffer.from(await picture.arrayBuffer());
  expect(png.toString("latin1", 1, 4)).toBe("PNG");
  const [w, h, depth, kind] = [png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]];
  expect([w, h, depth]).toEqual([OG_SIZE.width, OG_SIZE.height, 8]);
  const data: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) {
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") data.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(data));
  const size = kind === 6 ? 4 : 3;
  const line = w * size;
  const out = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const how = raw[y * (line + 1)];
    for (let i = 0; i < line; i++) {
      const left = i >= size ? out[y * line + i - size] : 0;
      const up = y ? out[(y - 1) * line + i] : 0;
      const corner = y && i >= size ? out[(y - 1) * line + i - size] : 0;
      const p = left + up - corner;
      const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      out[y * line + i] = raw[y * (line + 1) + 1 + i] + [0, left, up, (left + up) >> 1, paeth][how];
    }
  }
  return (x: number, y: number) => `#${out.toString("hex", y * line + x * size, y * line + x * size + 3)}`;
}

type Route = { default: (p: { params: Promise<{ slug: string }> }) => Promise<Response> | Response };
const routes = import.meta.glob<Route>("../src/app/**/opengraph-image.tsx", { eager: true });
const longest = <T,>(list: readonly T[], text: (t: T) => string) => [...list].sort((a, b) => text(b).length - text(a).length)[0];

/** Every page's picture; of the many posts, features and comparisons the ones with the longest texts. */
const slugs: Record<string, string[]> = {
  "blog/[slug]": [longest(posts, (p) => p.title).slug],
  "features/[slug]": [longest(landingPages, (p) => p.h1).slug, longest(landingPages, (p) => p.blurb).slug],
  "alternatives/[slug]": [longest(alternativePages, (p) => p.name).slug],
  "use-cases/[slug]": [longest(useCases, (p) => p.h1).slug],
};
const cards = Object.entries(routes).flatMap(([file, route]) => {
  const page = file.replace(/^.*\/src\/app\/|\/?opengraph-image\.tsx$/g, "") || "home";
  return (slugs[page] ?? [""]).map((slug) => [page.replace("[slug]", slug), () => route.default({ params: Promise.resolve({ slug }) })] as const);
});

describe("the picture shown when a link is shared", () => {
  it("is the site's look: white, with the four red lanes of the track from the left edge to the bend", async () => {
    const at = await pixels(ogImage({ kicker: "Pricing", title: "Free forever. Premium from $2.99." }));
    expect([at(2, 2), at(600, 20)]).toEqual(["#ffffff", "#ffffff"]);
    const column = Array.from({ length: OG_SIZE.height }, (_, y) => at(8, y)).filter((c, y, all) => c !== "#ffffff" && c !== all[y - 1]);
    for (const lane of ["#e11d2e", "#c8152b", "#ab0f25", "#8a0a1d"]) expect(column).toContain(lane);
  });

  it("says the whole title, to its last word", async () => {
    const { title, slug, category: kicker } = longest(posts, (p) => p.title);
    const draw = async (t: string) => Buffer.from(await ogImage({ kicker, title: t, art: coverSvg(slug) }).arrayBuffer());
    expect((await draw(title)).equals(await draw(title.replace(/\S+$/, "Potatoes")))).toBe(false);
  });

  it.each(cards)("leaves room above and below the text: %s", async (_, picture) => {
    const at = await pixels(await picture());
    const rows = Array.from({ length: OG_SIZE.height }, (_, y) => y);
    const lane = rows.find((y) => at(8, y) !== "#ffffff")!;
    expect(lane).toBeGreaterThan(OG_SIZE.height / 2);
    const written = rows.filter((y) => y < lane && Array.from({ length: 560 }, (_, i) => at(60 + i, y)).some((c) => c !== "#ffffff"));
    const logoEnds = written.find((y, i) => written[i + 1] > y + 1)!;
    expect(written.find((y) => y > logoEnds)! - logoEnds, "between the logo and the title").toBeGreaterThanOrEqual(30);
    expect(lane - written.at(-1)!, "between the text and the track").toBeGreaterThanOrEqual(30);
  });
});
