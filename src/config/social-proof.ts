import storeNumbers from "./store-numbers.json";

/**
 * Real numbers from the GrowX listing on the Chrome Web Store. scripts/refresh-store-numbers.mjs reads them from the
 * listing at the start of every Vercel build and keeps the last good ones (store-numbers.json) if the store can't be
 * read. Never round up or estimate. The trust strip (src/components/trust-strip.tsx) hides itself when there are no
 * ratings. The rating is shown as text only, never as aggregateRating structured data (Google asks sites not to mark up
 * ratings collected on another website:
 * https://developers.google.com/search/docs/appearance/structured-data/review-snippet).
 */
export const socialProof: { cwsRating: number; cwsRatingCount: number; cwsUsers: number; updatedAt: string } = storeNumbers;

export const hasRatings = socialProof.cwsRatingCount > 0 && socialProof.cwsRating > 0;
