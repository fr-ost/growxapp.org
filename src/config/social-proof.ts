/**
 * Real numbers from the GrowX listing on the Chrome Web Store, copied by hand on `updatedAt`. They do not update
 * themselves: open the listing, copy the rating, the number of ratings and the number of users, and set updatedAt.
 * Never round up or estimate. The trust strip (src/components/trust-strip.tsx) hides itself when there are no ratings.
 */
export const socialProof = {
  cwsRating: 5.0,
  cwsRatingCount: 12,
  cwsUsers: 242,
  updatedAt: "2026-11-27",
  /**
   * Whether the rating is also marked up as aggregateRating in the SoftwareApplication JSON-LD, on every page that
   * shows the trust strip (home, /pricing, feature and use-case pages). On since 28 Nov 2026 at the owner's request
   * (SEO gap fix, Task 5). Weigh it against Google's review snippet guidelines, which ask sites not to mark up ratings
   * collected on another website; these come from the Chrome Web Store. Google may ignore the markup or, at worst, apply
   * a manual action for structured data. Set false to take it out everywhere:
   * https://developers.google.com/search/docs/appearance/structured-data/review-snippet
   */
  markUpRating: true,
} as const;

export const hasRatings = socialProof.cwsRatingCount > 0 && socialProof.cwsRating > 0;
