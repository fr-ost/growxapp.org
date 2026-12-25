import type { CSSProperties } from "react";
import { IconStar } from "@/components/icons";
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

/** The feature page variant: the rating, then two facts that are true on every plan. */
export const FEATURE_TRUST_TEXT = `${RATING_TEXT} · No X password · Your data stays in your browser`;

/**
 * "Rated 4.9 (43 ratings) on the Chrome Web Store · 395 users", from src/config/social-proof.ts (real numbers from the
 * listing), linking to the listing's reviews tab. The feature variant swaps the user count for "No X password · Your
 * data stays in your browser". Renders nothing when there are no ratings.
 */
export function TrustStrip({
  campaign,
  className = "",
  tone = "light",
  variant = "default",
  style,
}: {
  campaign: string;
  className?: string;
  tone?: "light" | "ink";
  variant?: "default" | "feature";
  style?: CSSProperties;
}) {
  if (!hasRatings) return null;
  const muted = tone === "ink" ? "text-white/75 hover:text-white" : "text-text-2 hover:text-text";
  const text = variant === "feature" ? RATING_TEXT : TRUST_TEXT;
  return (
    <p className={`text-sm font-medium ${className}`} style={style}>
      <CwsLink
        campaign={campaign}
        content="trust-strip"
        reviews
        className={`inline-flex items-center gap-1.5 underline-offset-4 hover:underline ${muted}`}
        aria-label={`${text}. Read the reviews on the Chrome Web Store`}
      >
        <span className="flex text-accent" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <IconStar key={i} size={14} className="fill-current" />
          ))}
        </span>
        <span>{text}</span>
      </CwsLink>
      {variant === "feature" ? <span className={tone === "ink" ? "text-white/75" : "text-text-2"}> · No X password · Your data stays in your browser</span> : null}
    </p>
  );
}
