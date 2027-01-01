import { describe, expect, it } from "vitest";
import { featurePages } from "@/content/feature-pages";
import { MANUAL_COMPARISONS, SAFETY } from "@/content/feature-extras";
import { useCases } from "@/content/use-cases";
import { lastModifiedFor } from "@/app/sitemap";
import { fullTitle } from "@/lib/seo";
import { hasKeyword } from "@/lib/keywords";

const words = (s: string) => s.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").split(/\s+/).filter(Boolean).length;

/** Primary keywords from docs/keyword-map.md (29 Nov 2026): the title starts with them, ending in " | GrowX". */
const PRIMARY: Record<string, string> = {
  "twitter-auto-follow": "Twitter Auto Follow Extension",
  "twitter-unfollower-tracker": "Who Unfollowed Me on Twitter",
  "twitter-unfollow-tool": "Twitter Unfollow Tool: Unfollow Non-Followers",
  "twitter-post-scheduler": "Twitter Scheduler Extension",
  "twitter-analytics": "X Analytics Free",
  "ai-tweet-writer": "AI Tweet Generator",
  "twitter-reply-targets": "AI Twitter Reply Generator",
  // List follow cannot read X Lists, so the title uses the truthful "a list of Twitter accounts" (SEO_CHANGES.md).
  "twitter-list-follow": "Follow a List of Twitter Accounts",
  // All Tools (2.6.0): row 26 of docs/keyword-map.md.
  "twitter-toolkit": "Twitter Tools Extension",
};

/** The primary keyword each feature page's hub card (its blurb) carries once (docs/keyword-map.md, Task 5). */
const HUB_KEYWORD: Record<string, string> = {
  "twitter-auto-follow": "Twitter auto follow extension",
  "twitter-unfollower-tracker": "who unfollowed me on Twitter",
  "twitter-unfollow-tool": "Twitter unfollow tool",
  "twitter-post-scheduler": "Twitter scheduler extension",
  "twitter-analytics": "X analytics free",
  "ai-tweet-writer": "AI tweet generator",
  "twitter-reply-targets": "AI Twitter reply generator",
  "twitter-list-follow": "follow a list of Twitter accounts",
  "twitter-toolkit": "Twitter tools",
};

describe("feature landing pages (A5)", () => {
  it.each(featurePages.map((f) => [f.slug, f] as const))("%s has every required block", (slug, f) => {
    const title = fullTitle(f.seoTitle);
    expect(title.length).toBeLessThanOrEqual(60);
    if (PRIMARY[slug]) {
      expect(f.seoTitle.startsWith(PRIMARY[slug]), f.seoTitle).toBe(true);
      expect(title.endsWith(" | GrowX"), title).toBe(true);
    }
    // answer-first opening (B4)
    expect(words(f.lead)).toBeGreaterThanOrEqual(40);
    expect(words(f.lead)).toBeLessThanOrEqual(70);
    expect(f.steps).toHaveLength(3);
    expect(f.faq.length).toBeGreaterThanOrEqual(4);
    expect(f.faq.length).toBeLessThanOrEqual(6);
    expect(f.image.src).toMatch(/^\/screens\//);
    expect(MANUAL_COMPARISONS[f.slug].length).toBeGreaterThanOrEqual(3);
    expect(SAFETY[f.slug].points.length).toBeGreaterThanOrEqual(3);
    expect(SAFETY[f.slug].question).toMatch(/^Is .+ safe to use\?$/);
    expect(useCases.some((u) => u.features.includes(f.slug)), "linked from at least one use case").toBe(true);
    expect(lastModifiedFor(`/features/${f.slug}`), "a real Updated date").toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(hasKeyword(f.blurb, HUB_KEYWORD[slug]), `hub card keyword "${HUB_KEYWORD[slug]}"`).toBe(true);
  });

  it("safety and comparison copy has no dashes and no promises of zero risk", () => {
    const text = JSON.stringify([MANUAL_COMPARISONS, SAFETY]);
    expect(text).not.toMatch(/[\u2013\u2014]/);
    expect(text).not.toMatch(/\b(guarantee|100% safe|risk-free|undetectable)\b/i);
  });
});

describe("install prompt on the three tool pages people search for most", () => {
  const withInstall = featurePages.filter((f) => f.install);

  it("is on the scheduler, the unfollower tracker and the unfollow tool only", () => {
    expect(withInstall.map((f) => f.slug).sort()).toEqual(["twitter-post-scheduler", "twitter-unfollow-tool", "twitter-unfollower-tracker"]);
  });

  it.each(withInstall.map((f) => [f.slug, f] as const))("%s says what is free and makes no safety or human-likeness claim", (_slug, f) => {
    expect(f.install!.text).toMatch(/free/i);
    expect(f.lead).toMatch(/free/i);
    expect(`${f.seoTitle} ${f.lead} ${f.install!.title} ${f.install!.text}`).not.toMatch(/safe|human|guarantee/i);
  });
});
