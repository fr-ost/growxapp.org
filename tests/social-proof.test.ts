import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { serializeJsonLd, softwareLd, softwareLdFor } from "@/components/json-ld";
import { Testimonials } from "@/components/testimonials";
import { FEATURE_FACTS, RATING_TEXT, TRUST_TEXT, TrustStrip } from "@/components/trust-strip";
import { socialProof } from "@/config/social-proof";
import { testimonials } from "@/data/testimonials";
import { cwsReviewsUrl } from "@/lib/cws";

describe("social proof (real numbers only)", () => {
  it("the trust strip shows the configured store numbers and links to the reviews tab", () => {
    expect(TRUST_TEXT).toBe(`Rated ${socialProof.cwsRating.toFixed(1)} (${socialProof.cwsRatingCount} ratings) on the Chrome Web Store · ${socialProof.cwsUsers} users`);
    const html = renderToStaticMarkup(createElement(TrustStrip, { campaign: "pricing" }));
    expect(html).toContain(TRUST_TEXT);
    expect(html).toContain(`href="${cwsReviewsUrl({ campaign: "pricing", content: "trust-strip" }).replace(/&/g, "&amp;")}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toMatch(/rel="noopener[^"]*"/);
  });

  it("the store rating is shown as text but never marked up as aggregateRating", () => {
    expect(RATING_TEXT).toContain(`Rated ${socialProof.cwsRating.toFixed(1)} (${socialProof.cwsRatingCount} ratings)`);
    for (const node of [softwareLd, softwareLdFor(["FREE", "PRO_MONTHLY"])]) expect(serializeJsonLd(node)).not.toMatch(/aggregateRating|ratingValue/);
    expect(softwareLdFor(["FREE", "PRO_MONTHLY"]).offers.map((o) => o.price)).toEqual(["0", "2.99"]);
  });

  it("feature pages show the rating with config values, then two facts with a tick", () => {
    const html = renderToStaticMarkup(createElement(TrustStrip, { campaign: "feature-x", facts: FEATURE_FACTS }));
    expect(html.replace(/<ul.*/, "").replace(/<[^>]+>/g, "")).toBe(RATING_TEXT);
    const facts = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1]);
    expect(facts.map((f) => f.replace(/<[^>]+>/g, "").trim())).toEqual(["No X password", "Your data stays in your browser"]);
    for (const f of facts) expect(f).toMatch(/^<svg aria-hidden="true"/);
  });

  it("the rating has no facts unless they are given", () => {
    expect(renderToStaticMarkup(createElement(TrustStrip, { campaign: "pricing" }))).not.toContain("<ul");
  });

  it("the Testimonials section renders nothing while the list is empty", () => {
    expect(testimonials).toEqual([]);
    expect(renderToStaticMarkup(createElement(Testimonials))).toBe("");
  });
});
