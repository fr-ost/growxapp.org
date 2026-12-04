import { REFERRAL } from "@/config/referrals";
import { normalizeReferralCode } from "./code";

/**
 * Which referral code a first activation uses (docs/REFERRALS.md section 5.5). Pure.
 *
 * An email sign-up carries the typed code in user_metadata (growx_referral_code + growx_referral_at). It is trusted only
 * when it was written with the account itself: growx_referral_at within metadataWindowSeconds of created_at, and
 * confirmation_sent_at either null (auto-confirm) or within the same window. GoTrue keeps the FIRST sign-up's metadata
 * and bumps confirmation_sent_at when an unconfirmed address signs up again, so a code planted by pre-registering
 * someone's address is ignored. A Google takeover of an unconfirmed account drops the email identity, so it is ignored
 * too. Otherwise the caller's code (the gx_ref cookie for a brand-new Google account) is used.
 */

export const METADATA_CODE_KEY = "growx_referral_code";
export const METADATA_AT_KEY = "growx_referral_at";

export interface ReferralUserLike {
  created_at?: string | null;
  identities?: { provider: string }[] | null;
  user_metadata?: Record<string, unknown> | null;
  confirmation_sent_at?: string | null;
}

const ms = (v: unknown): number | null => {
  if (typeof v !== "string" || !v) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) ? n : null;
};

/** True when the sign-up metadata was written together with this account (see above). */
export function metadataTrusted(user: ReferralUserLike, windowSeconds: number = REFERRAL.metadataWindowSeconds): boolean {
  const created = ms(user.created_at);
  const at = ms(user.user_metadata?.[METADATA_AT_KEY]);
  if (created === null || at === null) return false;
  const windowMs = windowSeconds * 1000;
  if (Math.abs(at - created) > windowMs) return false;
  if (user.confirmation_sent_at === null || user.confirmation_sent_at === undefined) return true;
  const sent = ms(user.confirmation_sent_at);
  return sent !== null && Math.abs(sent - created) <= windowMs;
}

/**
 * The code to attach at the first activation, plus whether a metadata code was ignored (for one log line).
 * `fallback` is the caller's code (opts.referralCode).
 */
export function referralCodeForActivation(user: ReferralUserLike, fallback?: string | null): { code: string | null; metadataIgnored: boolean } {
  const hasEmailIdentity = (user.identities ?? []).some((i) => i?.provider === "email");
  const raw = user.user_metadata?.[METADATA_CODE_KEY];
  const metaCode = typeof raw === "string" ? normalizeReferralCode(raw) : null;
  if (metaCode && hasEmailIdentity && metadataTrusted(user)) return { code: metaCode, metadataIgnored: false };
  return { code: normalizeReferralCode(fallback ?? null), metadataIgnored: metaCode !== null };
}
