import { IconCheck, IconStar } from "@/components/icons";
import { CwsLink } from "@/components/cws-link";
import { hasRatings, socialProof } from "@/config/social-proof";

const rating = socialProof.cwsRating.toFixed(1);
const users = socialProof.cwsUsers.toLocaleString("en-US");
const ratingCount: number = socialProof.cwsRatingCount;
const count = `${ratingCount} rating${ratingCount === 1 ? "" : "s"}`;

/** The rating as shown, with its count. Text only: it is not marked up as aggregateRating (see src/config/social-proof.ts). */
export const RATING_TEXT = `Rated ${rating} (${count}) on the Chrome Web Store`;

/** The trust line's text, as shown (also used by tests). */
export const TRUST_TEXT = `${RATING_TEXT} · ${users} users`;

/** Two facts that are true on every plan, shown under the rating on feature pages. */
export const FEATURE_FACTS = ["No X password", "Your data stays in your browser"] as const;

/** Short facts with a tick, side by side while they fit. */
export function Facts({ items, className = "" }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-text-2 ${className}`}>
      {items.map((t) => (
        <li key={t} className="flex items-center gap-1.5">
          <IconCheck size={15} className="text-accent" /> {t}
        </li>
      ))}
    </ul>
  );
}

/**
 * "Rated 4.9 (43 ratings) on the Chrome Web Store · 395 users", from src/config/social-proof.ts (real numbers from the
 * listing), linking to the listing's reviews tab. With `facts` (feature pages) the user count makes room for them.
 * Renders nothing when there are no ratings.
 */
export function TrustStrip({ campaign, className = "", facts }: { campaign: string; className?: string; facts?: readonly string[] }) {
  if (!hasRatings) return null;
  const text = facts ? RATING_TEXT : TRUST_TEXT;
  return (
    <>
      <p className={`text-sm font-medium ${className}`}>
        <CwsLink
          campaign={campaign}
          content="trust-strip"
          reviews
          className="text-text-2 underline-offset-4 hover:text-text hover:underline"
          aria-label={`${text}. Read the reviews on the Chrome Web Store`}
        >
          {/* In the line of text, so the stars stay on its first line when it wraps. */}
          <span className="mr-1.5 inline-flex align-[-1.5px] text-accent" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <IconStar key={i} size={14} className="fill-current" />
            ))}
          </span>
          {text}
        </CwsLink>
      </p>
      {facts ? <Facts items={facts} className="mt-2.5" /> : null}
    </>
  );
}
