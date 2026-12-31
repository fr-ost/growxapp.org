import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomeView } from "@/components/home/home-view";
import { postSummary } from "@/components/blog/post-summary";
import { PRODUCT_PICTURES, Screenshot } from "@/components/marketing/screenshot";
import { RichText } from "@/components/rich-text";
import { site } from "@/config/site";
import { featureNav, toolNav } from "@/config/nav";
import { latestFirst } from "@/content/posts";
import { CURRENT_VERSION, releases } from "@/content/releases";
import nextConfig from "../next.config";

const root = path.resolve(import.meta.dirname, "..");
const files = (dir: string, ext: RegExp): string[] =>
  readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => ext.test(f))
    .map((f) => path.join(dir, f));
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const sources = files("src", /\.tsx?$/);

describe("fonts", () => {
  it("are two files of the site's own, small enough to be there before the first paint", () => {
    const fonts = files("src/fonts", /\.woff2$/);
    expect(fonts.map((f) => path.basename(f)).sort()).toEqual(["growx-display.woff2", "inter-text.woff2"]);
    expect(fonts.reduce((n, f) => n + statSync(path.join(root, f)).size, 0)).toBeLessThan(45_000);
    for (const f of sources) expect(read(f), f).not.toContain("next/font/google");
  });

  it("come with their licences, and the changed one does not use the name its makers keep for themselves", () => {
    for (const f of ["OFL-growx-display.txt", "OFL-inter-text.txt"]) expect(read(`src/fonts/${f}`)).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(sources.filter((f) => /["'`]Mona/.test(read(f)))).toEqual([]);
  });
});

describe("the look", () => {
  it("has none of the effects that cost frames or hid text until it was scrolled to", () => {
    const retired = [
      /text-gradient|text-sheen|data-spotlight|data-magnetic|data-tilt|reveal-heading|reveal-scale|reveal-clip|hero-settle|settle-word|marquee-track|border-beam/,
      /className=\{?["`][^"`]*(?<![\w-])(reveal|grain|lift|nudge)(?![\w-])/,
    ];
    expect(sources.filter((f) => retired.some((r) => r.test(read(f))))).toEqual([]);
    expect(read("src/app/globals.css")).not.toMatch(/animation-timeline: view\(\)|\.reveal|\.border-beam|\.aurora|infinite alternate/);
  });

  it("every product picture on the site exists, is current and is shown at its real shape", () => {
    const used = new Set(sources.flatMap((f) => [...read(f).matchAll(/\/screens\/[\w-]+\.webp/g)].map((m) => m[0])));
    for (const src of used) {
      const file = path.join(root, "public", src);
      expect(existsSync(file), src).toBe(true);
      expect(src, "a picture of GrowX 2.5.1").not.toMatch(/-251\.webp$/);
      const b = readFileSync(file);
      const size = b.toString("latin1", 12, 16) === "VP8X" ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : b.toString("latin1", 12, 16) === "VP8L" ? [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      const said = PRODUCT_PICTURES[src];
      expect(said, `${src} is missing from PRODUCT_PICTURES`).toBeDefined();
      expect(said[0] / said[1], src).toBeCloseTo(size[0] / size[1], 2);
    }
  });
});

describe("styles", () => {
  const css = read("src/app/globals.css");

  it("bold words, code and links in written text have a version for dark and red panels", () => {
    const html = renderToStaticMarkup(createElement(RichText, { text: "**bold**, `code` and [a page](/pricing)" }));
    for (const name of ["rt-b", "rt-code", "text-link"]) {
      expect(html).toMatch(new RegExp(`class="${name}"`));
      expect(css).toContain(`.on-ink .${name} {`);
    }
  });

  it("a small title can choose its own font: the defaults for headings stand where any class beats them", () => {
    const from = css.indexOf("@layer base {");
    const to = css.indexOf("\n}\n", from);
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, names, body]) => /(^|[\s,])h[12](?![\w-])/.test(names) && /font-family/.test(body));
    expect(rules).toHaveLength(1);
    expect(rules[0].index).toBeGreaterThan(from);
    expect(rules[0].index).toBeLessThan(to);
  });
});

describe("pictures", () => {
  it("need no code in the browser", () => {
    expect(sources.filter((f) => /from "next\/image"/.test(read(f)))).toEqual([]);
  });

  it("come in the sizes the image service makes, and only the first one on a page is fetched at once", () => {
    const img = (props: object) => renderToStaticMarkup(createElement(Screenshot, { src: "/screens/grow-280.webp", alt: "Grow", ...props }));
    const later = img({ sizes: "50vw" });
    const widths = [...later.matchAll(/url=%2Fscreens%2Fgrow-280\.webp&amp;w=(\d+)&amp;q=75 (\d+)w/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(widths).toEqual(nextConfig.images!.deviceSizes!.map((w) => [w, w]));
    expect(later).toMatch(/sizes="50vw"/);
    expect(later).toMatch(/width="898" height="600"/);
    expect(later).toMatch(/loading="lazy"/);
    expect(img({ priority: true })).toMatch(/fetchPriority="high"/i);
    expect(img({ priority: true })).not.toMatch(/loading="lazy"/);
  });
});

describe("home page", () => {
  const html = renderToStaticMarkup(
    createElement(HomeView, { posts: latestFirst().slice(0, 3).map(postSummary), release: { version: CURRENT_VERSION, title: releases[0].title }, definition: site.definition }),
  );
  const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

  it("says what GrowX is, in the headline and in the one definition used everywhere", () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.replace(/^[\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>[\s\S]*$/, "$1").replace(/<[^>]+>/g, "")).toBe("GrowX, the Chrome extension for X (Twitter) growth");
    expect(text).toContain(site.definition.replace(/&/g, "&"));
  });

  it("keeps the honest lines", () => {
    expect(text).toContain("No tool can promise zero risk");
    expect(text).toMatch(/demo data/i);
  });

  it("links every page it is meant to bring readers to", () => {
    const links = new Set([...html.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]));
    const wanted = [
      ...featureNav.map((f) => `/features/${f.slug}`),
      ...["twitter-toolkit", "twitter-auto-follow-back", "twitter-auto-dm"].map((s) => `/features/${s}`),
      ...["mass-unfollow-twitter", "twitter-follow-back-checker", "twitter-follower-tracker"].map((s) => `/features/${s}`),
      ...toolNav.slice(0, 7).map((t) => t.href),
      ...latestFirst().slice(0, 3).map((p) => `/blog/${p.slug}`),
      ...["/tools", "/blog", "/faq", "/contact", "/pricing", "/signup", "/how-it-works", "/whats-new"],
    ];
    expect(wanted.filter((w) => !links.has(w))).toEqual([]);
  });

  it("lets a visitor pick one of the four paces, with Slow picked", () => {
    const radios = [...html.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map((m) => m[0]);
    expect(radios).toHaveLength(4);
    expect(radios.filter((r) => /checked/.test(r))).toHaveLength(1);
    expect(radios[0]).toMatch(/checked/);
  });
});
