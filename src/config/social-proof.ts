/**
 * Real numbers from the GrowX listing on the Chrome Web Store, copied by hand on `updatedAt`. They do not update
 * themselves: open the listing, copy the rating, the number of ratings and the number of users, and set updatedAt.
 * Never round up or estimate. The trust strip (src/components/trust-strip.tsx) hides itself when there are no ratings.
 * The rating is shown as text only, never as aggregateRating structured data (Google asks sites not to mark up ratings
 * collected on another website: https://developers.google.com/search/docs/appearance/structured-data/review-snippet).
 */
export const socialProof = {
  cwsRating: 5.0,
  cwsRatingCount: 12,
  cwsUsers: 242,
  updatedAt: "2026-11-27",
} as const;

export const hasRatings = socialProof.cwsRatingCount > 0 && socialProof.cwsRating > 0;
