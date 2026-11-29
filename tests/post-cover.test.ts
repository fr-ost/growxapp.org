import { describe, expect, it } from "vitest";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { coverLayers, coverSvg } from "@/components/blog/cover-art";
import { COVER_DESCRIPTIONS, coverAlt, coverBackAlt, coverDescription } from "@/components/blog/cover-alts";
import { POST_MOTIFS } from "@/components/blog/cover-motifs";
import { PostCover, coverUrl } from "@/components/blog/post-cover";
import { posts, type Post } from "@/content/posts";
import { GET } from "@/app/blog/cover/[file]/route";

/** React writes empty elements as <x></x>; the file serializer writes <x/>. */
const normal = (s: string) => s.replace(/<(\w+)([^<>]*)><\/\1>/g, "<$1$2/>");

type Covered = Pick<Post, "slug" | "title" | "category">;
/** The pillar post's cover is tested even before the post joins `posts`. */
const NEW_POST: Covered = { slug: "how-to-grow-on-x", title: "How to Grow on X", category: "Guides" };
const covered: Covered[] = [
  ...posts.map(({ slug, title, category }) => ({ slug, title, category })),
  ...(posts.some((p) => p.slug === NEW_POST.slug) ? [] : [NEW_POST]),
];
/** Any dash punctuation except the plain hyphen, which some post titles use. */
const DASH = /(?!-)\p{Pd}/u;

describe("post cover files", () => {
  it.each(covered.map((p) => [p.slug, p] as const))("%s: the SVG file draws exactly what React would", (_s, p) => {
    for (const layer of ["back", "front"] as const) {
      const react = normal(renderToStaticMarkup(createElement(Fragment, null, coverLayers(p.slug, p.category)[layer])));
      const file = coverSvg(p.slug, p.category, layer);
      expect(file).toBe(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid meet">${react}</svg>`);
      expect(file, "no camelCase attributes besides viewBox/preserveAspectRatio").not.toMatch(/\s(?!viewBox|preserveAspectRatio)[a-z]+[A-Z]\w*=/);
      expect(file, "no text: skeleton bars only").not.toMatch(/<(text|tspan)\b/);
      expect(file.length, "a small file").toBeLessThan(3 * 1024);
    }
  });

  it("serves each layer as a cached SVG and 404s unknown files", async () => {
    const p = posts[0];
    const call = (file: string) => GET(new Request(`https://www.growxapp.org/blog/cover/${file}`), { params: Promise.resolve({ file }) });
    const res = await call(coverUrl(p.slug, "front").split("/").pop()!);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(await res.text()).toBe(coverSvg(p.slug, p.category, "front"));
    expect((await call("no-such-post-front.svg")).status).toBe(404);
    expect((await call(`${p.slug}-side.svg`)).status).toBe(404);
  });
});

describe("one illustration per post", () => {
  it("gives every post its own motif and alt description", () => {
    for (const { slug } of covered) {
      expect(Object.hasOwn(POST_MOTIFS, slug), `${slug} has a motif in cover-motifs.tsx`).toBe(true);
      expect(Object.hasOwn(COVER_DESCRIPTIONS, slug), `${slug} has a description in cover-alts.ts`).toBe(true);
    }
    expect(Object.keys(COVER_DESCRIPTIONS).sort(), "every motif is described, and only motifs are").toEqual(Object.keys(POST_MOTIFS).sort());
  });

  it("draws a different front illustration for every post", () => {
    const fronts = covered.map((p) => coverSvg(p.slug, p.category, "front"));
    expect(new Set(fronts).size).toBe(fronts.length);
  });

  it("writes a unique alt text for every post, without dashes", () => {
    const alts = covered.map((p) => coverAlt(p.slug, p.title, p.category));
    expect(new Set(alts).size).toBe(alts.length);
    covered.forEach((p, i) => {
      expect(alts[i]).toBe(`Cover illustration for "${p.title}": ${coverDescription(p.slug, p.category)}`);
      expect(alts[i]).not.toMatch(DASH);
      expect(coverBackAlt(p.title)).not.toMatch(DASH);
    });
    const descriptions = Object.values(COVER_DESCRIPTIONS);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const d of descriptions) expect(d, "plain words, not even a hyphen").not.toMatch(/\p{Pd}/u);
  });

  it("labels the illustration in PostCover and hides the background layer", () => {
    const p = posts.find((x) => x.title.includes("'")) ?? posts[0];
    const html = renderToStaticMarkup(createElement(PostCover, { slug: p.slug, title: p.title, category: p.category }));
    const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
    const imgs = [...html.matchAll(/<img ([^>]*)>/g)].map((m) => ({ alt: unescape(m[1].match(/alt="([^"]*)"/)![1]), hidden: m[1].includes('aria-hidden="true"') }));
    expect(imgs).toEqual([
      { alt: coverBackAlt(p.title), hidden: true },
      { alt: coverAlt(p.slug, p.title, p.category), hidden: false },
    ]);
  });
});
