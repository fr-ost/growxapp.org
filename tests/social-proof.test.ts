import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ratingLd, softwareLd, softwareLdFor } from "@/components/json-ld";
import { Testimonials } from "@/components/testimonials";
import { FEATURE_TRUST_TEXT, RATING_TEXT, TRUST_TEXT, TrustStrip } from "@/components/trust-strip";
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

  it("aggregateRating carries exactly the numbers the trust strip shows", () => {
    expect(socialProof.markUpRating).toBe(true);
    expect(ratingLd).toEqual({ "@type": "AggregateRating", ratingValue: socialProof.cwsRating.toFixed(1), ratingCount: socialProof.cwsRatingCount, bestRating: 5, worstRating: 1 });
    expect(softwareLd).toHaveProperty("aggregateRating", ratingLd);
    expect(RATING_TEXT).toContain(`Rated ${ratingLd?.ratingValue} (${ratingLd?.ratingCount} ratings)`);
    for (const ids of [undefined, ["FREE", "PRO_MONTHLY"] as const]) expect(softwareLdFor(ids)).toHaveProperty("aggregateRating", ratingLd);
    expect(softwareLdFor(["FREE", "PRO_MONTHLY"]).offers.map((o) => o.price)).toEqual(["0", "1.99"]);
  });

  it("feature pages show the trust line with config values", () => {
    expect(FEATURE_TRUST_TEXT).toBe(`Rated ${socialProof.cwsRating.toFixed(1)} (${socialProof.cwsRatingCount} ratings) on the Chrome Web Store · No X password · Your data stays in your browser`);
    const html = renderToStaticMarkup(createElement(TrustStrip, { campaign: "feature-x", variant: "feature" }));
    expect(html.replace(/<[^>]+>/g, "")).toContain(FEATURE_TRUST_TEXT);
  });

  it("the Testimonials section renders nothing while the list is empty", () => {
    expect(testimonials).toEqual([]);
    expect(renderToStaticMarkup(createElement(Testimonials))).toBe("");
  });
});
