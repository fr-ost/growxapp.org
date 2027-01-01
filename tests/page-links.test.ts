import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POPULAR } from "@/components/home/popular-tools";
import { alternativePages } from "@/content/alternatives";
import { jobPages } from "@/content/job-pages";
import { featurePages } from "@/content/feature-pages";
import { KEYWORD_LINKS, addKeywordLinks, isLivePage } from "@/content/keyword-links";
import { getPost } from "@/content/posts";

/**
 * Links to the pages that earn visitors (SEO round 5, Part 4, 1 January 2027). How many pages link to each of them is
 * counted on the built pages: node scripts/check-internal-links.ts.
 */
describe("links to the pages that earn visitors", () => {
  it("the home page's popular tools name 12 pages, each once", () => {
    expect(POPULAR).toHaveLength(12);
    expect(new Set(POPULAR.map((t) => t.href)).size).toBe(12);
    for (const t of POPULAR) expect(isLivePage(t.href), t.href).toBe(true);
    expect(POPULAR).toEqual(
      expect.arrayContaining([
        { href: "/features/twitter-giveaway-picker", label: "Twitter giveaway picker" },
        { href: "/features/export-twitter-followers", label: "Export Twitter followers" },
        { href: "/blog/circleboom-alternatives", label: "Circleboom alternatives" },
        { href: "/alternatives/tweet-hunter", label: "Tweet Hunter alternative" },
      ]),
    );
  });

  it("the pricing page links the Circleboom comparison and price guide near the plans", () => {
    const page = readFileSync("src/app/pricing/page.tsx", "utf8");
    const nearPlans = page.slice(page.indexOf("<PricingCards />"), page.indexOf("<PlansTable"));
    expect(nearPlans).toContain('href="/alternatives/circleboom"');
    expect(nearPlans).toContain('href="/blog/circleboom-pricing"');
  });

  it("guides link these pages at the first mention, the longer phrase first", () => {
    const hrefs = KEYWORD_LINKS.map((t) => t.href);
    for (const href of ["/blog/circleboom-alternatives", "/alternatives/circleboom", "/blog/circleboom-pricing", "/features/twitter-giveaway-picker", "/features/export-twitter-followers"])
      expect(hrefs, href).toContain(href);
    expect(hrefs.indexOf("/blog/circleboom-alternatives")).toBeLessThan(hrefs.indexOf("/alternatives/circleboom"));
  });

  it.each([
    ["/alternatives/fedica", () => alternativePages.find((a) => a.slug === "fedica")],
    ["/alternatives/socialdog", () => alternativePages.find((a) => a.slug === "socialdog")],
    ["/alternatives/circleboom", () => alternativePages.find((a) => a.slug === "circleboom")],
    ["/features/twitter-unfollow-tool", () => [...featurePages, ...jobPages].find((f) => f.slug === "twitter-unfollow-tool")],
    ["/features/twitter-unfollower-tracker", () => [...featurePages, ...jobPages].find((f) => f.slug === "twitter-unfollower-tracker")],
    ["/blog/best-twitter-growth-tools", () => addKeywordLinks(getPost("best-twitter-growth-tools")!, isLivePage)],
    ["/blog/best-chrome-extensions-for-twitter", () => addKeywordLinks(getPost("best-chrome-extensions-for-twitter")!, isLivePage)],
    ["/blog/circleboom-pricing", () => addKeywordLinks(getPost("circleboom-pricing")!, isLivePage)],
  ])("%s links the list of Circleboom alternatives in its text", (_, page) => {
    expect(JSON.stringify(page())).toContain("](/blog/circleboom-alternatives)");
  });

  it("/alternatives links the list", () => {
    expect(readFileSync("src/app/alternatives/page.tsx", "utf8")).toContain('"/blog/circleboom-alternatives"');
  });
});
