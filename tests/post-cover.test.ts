import { describe, expect, it } from "vitest";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { coverFile, coverSvg, postCover } from "@/components/blog/cover-art";
import { COVERS } from "@/components/blog/covers";
import { createCovers } from "@/components/blog/covers/create";
import { followCovers } from "@/components/blog/covers/follow";
import { growCovers } from "@/components/blog/covers/grow";
import { measureCovers } from "@/components/blog/covers/measure";
import { PostCardView } from "@/components/blog/post-card";
import { PostCover } from "@/components/blog/post-cover";
import { postSummary } from "@/components/blog/post-summary";
import { latestFirst, posts, type Post } from "@/content/posts";
import { GET, generateStaticParams } from "@/app/blog/cover/[file]/route";

/** React writes empty elements as <x></x>; the file serializer writes <x/>. */
const normal = (s: string) => s.replace(/<(\w+)([^<>]*)><\/\1>/g, "<$1$2/>");
/** Any dash punctuation except the plain hyphen, which some post titles use. */
const DASH = /(?!-)\p{Pd}/u;
const get = (file: string) => GET(new Request(`https://www.growxapp.org/blog/cover/${file}`), { params: Promise.resolve({ file }) });

describe("one cover per post", () => {
  it("every post has its own cover, and every cover belongs to a post", () => {
    expect(Object.keys(COVERS).sort()).toEqual(posts.map((p) => p.slug).sort());
    const drawn = [growCovers, followCovers, createCovers, measureCovers].flatMap((c) => Object.keys(c));
    expect(drawn.length, "no slug is drawn in two files").toBe(new Set(drawn).size);
  });

  it("a post without a cover stops the build instead of borrowing a picture", () => {
    expect(() => postCover({ slug: "not-drawn-yet", title: "Not drawn yet" })).toThrow(/has no cover/);
  });

  it("no two covers share a drawing, a background colour and subject, or a description", () => {
    expect(new Set(posts.map((p) => coverSvg(p.slug))).size).toBe(posts.length);
    const alts = Object.values(COVERS).map((c) => c.alt);
    expect(new Set(alts).size).toBe(alts.length);
    for (const alt of alts) expect(alt, "plain words, not even a hyphen").not.toMatch(/\p{Pd}/u);
  });

  it("cards next to each other on the blog page never have the same background colour", () => {
    const groups = new Map<Post["category"], string[]>();
    for (const p of latestFirst()) groups.set(p.category, [...(groups.get(p.category) ?? []), COVERS[p.slug].bg]);
    for (const [category, colours] of groups) {
      colours.forEach((bg, i) => {
        // Two or three columns: the next card, and the ones two and three places on sit beside or below this one.
        for (const step of [1, 2, 3]) expect(colours[i + step], `${category}: covers ${i + 1} and ${i + 1 + step}`).not.toBe(bg);
      });
    }
  });
});

describe("post cover files", () => {
  it.each(posts.map((p) => [p.slug] as const))("%s: a small, valid SVG without words", (slug) => {
    const file = coverSvg(slug);
    const react = normal(renderToStaticMarkup(createElement(Fragment, null, COVERS[slug].art)));
    // the background is in the file: without it Google Images and reader views show white shapes on white
    const background = `<rect y="-90" width="320" height="320" fill="${COVERS[slug].bg}"/>`;
    expect(file, "the background, then exactly what React would draw").toBe(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -90 320 320" preserveAspectRatio="xMidYMid slice">${background}${react}</svg>`);
    expect(file, "no camelCase attributes besides viewBox/preserveAspectRatio").not.toMatch(/\s(?!viewBox|preserveAspectRatio)[a-z]+[A-Z]\w*=/);
    expect(file, "every number is a number").not.toMatch(/NaN|undefined|Infinity/);
    expect(file, "no words, letters or numbers").not.toMatch(/<(text|tspan)\b/);
    expect(file.length, "a small file").toBeLessThan(4 * 1024);
    expect(COVERS[slug].bg).toMatch(/^#[0-9a-f]{3,6}$/);
  });

  it("serves each cover for a year under an address that changes with the drawing", async () => {
    const { slug, title } = posts[0];
    expect(coverFile(slug)).toMatch(new RegExp(`^${slug}\\.[0-9a-z]{4,7}\\.svg$`));
    expect(postCover({ slug, title }).src).toBe(`/blog/cover/${coverFile(slug)}`);
    const res = await get(coverFile(slug));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(await res.text()).toBe(coverSvg(slug));
  });

  it("sends the old layer files to the new cover and 404s unknown files", async () => {
    const { slug } = posts[0];
    for (const layer of ["front", "back"]) {
      const res = await get(`${slug}-${layer}.svg`);
      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe(`/blog/cover/${coverFile(slug)}`);
    }
    for (const file of ["no-such-post-front.svg", `${slug}-side.svg`, `${slug}.svg`, `${slug}.0000000.svg`]) expect((await get(file)).status, file).toBe(404);
    expect(generateStaticParams()).toHaveLength(posts.length * 3);
  });
});

describe("showing a cover", () => {
  it("writes a unique alt text for every post, without dashes", () => {
    const alts = posts.map((p) => postCover(p).alt);
    expect(new Set(alts).size).toBe(alts.length);
    posts.forEach((p, i) => {
      expect(alts[i]).toBe(`Cover illustration for "${p.title}": ${COVERS[p.slug].alt}`);
      expect(alts[i]).not.toMatch(DASH);
    });
  });

  it("is one lazy image on the scene's own colour, or an eager one at the top of a page", () => {
    const cover = postCover(posts[0]);
    const html = renderToStaticMarkup(createElement(PostCover, { cover }));
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(`background:${cover.bg}`);
    const eager = renderToStaticMarkup(createElement(PostCover, { cover, eager: true }));
    expect(eager).toContain('loading="eager"');
    expect(eager).toMatch(/fetchpriority="high"/i);
  });

  it("cards show the reading time and no date", () => {
    const p = posts[0];
    const html = renderToStaticMarkup(createElement(PostCardView, { post: postSummary(p) }));
    expect(html).toContain(`${p.readMinutes} min read`);
    expect(html).not.toContain("<time");
  });
});
