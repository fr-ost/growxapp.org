import { REFERRAL } from "@/config/referrals";
import { normalizeReferralCode } from "./code";

/**
 * Which referral code a first activation uses (docs/REFERRALS.md section 5.5). Pure.
 *
 * An email sign-up carries the typed code in user_metadata (growx_referral_code + growx_referral_at). It is trusted only
 * when it was written with the account itself: growx_referral_at within metadataWindowSeconds of created_at, and
 * confirmation_sent_at either null (auto-confirm) or within the same window. GoTrue keeps the FIRST sign-up's metadata
 * and bumps confirmation_sent_at when an unconfirmed address signs up again, so a code planted by pre-registering
 * someone's address is ignored. A password reset (or any recovery link) also confirms an unconfirmed address without
 * touching confirmation_sent_at, so the metadata is ignored when a recovery email was sent before (or when) the
 * address was confirmed: then the reset confirmed it, not the sign-up link. A Google takeover of an unconfirmed account
 * drops the email identity, so it is ignored too. When an administrator confirmed the address or changed the email
 * (the admin console's confirm_email and change_email actions), neither the sign-up link nor a reset proves the sign-up
 * came from the address owner, so those actions set app_metadata.growx_referral_untrusted (only the service role can
 * write app_metadata) and the metadata is ignored for good. Otherwise the caller's code (the gx_ref cookie for a
 * brand-new Google account) is used.
 *
 * Accepted limit: a victim who clicks the sign-up confirmation email the attacker triggered cannot be told apart from a
 * real sign-up (GoTrue's pre-registration problem; the attacker also knows that account's password).
 */

export const METADATA_CODE_KEY = "growx_referral_code";
export const METADATA_AT_KEY = "growx_referral_at";
/** app_metadata flag set by the admin console when it confirms an address or changes the email: the sign-up code is void. */
export const UNTRUSTED_APP_KEY = "growx_referral_untrusted";

export interface ReferralUserLike {
  created_at?: string | null;
  identities?: { provider: string }[] | null;
  user_metadata?: Record<string, unknown> | null;
  /** Server-only metadata; UNTRUSTED_APP_KEY === true voids the sign-up code. */
  app_metadata?: Record<string, unknown> | null;
  confirmation_sent_at?: string | null;
  email_confirmed_at?: string | null;
  recovery_sent_at?: string | null;
}

/** recovery_sent_at up to this long after email_confirmed_at still counts as "the reset confirmed the address". */
export const RECOVERY_CONFIRM_SLACK_MS = 5000;

const ms = (v: unknown): number | null => {
  if (typeof v !== "string" || !v) return null;
  const n = Date.parse(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * True when the sign-up metadata was written together with this account (see above). `atKey` names the metadata's own
 * time: the marketing box follows the same rule with its own key (src/lib/marketing/list.ts).
 */
export function metadataTrusted(user: ReferralUserLike, windowSeconds: number = REFERRAL.metadataWindowSeconds, atKey: string = METADATA_AT_KEY): boolean {
  // An administrator confirmed the address (or changed the email): nothing ties the sign-up metadata to the owner.
  if (user.app_metadata?.[UNTRUSTED_APP_KEY] === true) return false;
  const created = ms(user.created_at);
  const at = ms(user.user_metadata?.[atKey]);
  if (created === null || at === null) return false;
  const windowMs = windowSeconds * 1000;
  if (Math.abs(at - created) > windowMs) return false;
  // A recovery email sent before the address was confirmed (or while it still is not): the address was (or will be)
  // confirmed by the reset link, not by the sign-up confirmation, so the sign-up metadata is not proof of anything.
  const recovery = ms(user.recovery_sent_at);
  if (recovery !== null) {
    const confirmed = ms(user.email_confirmed_at);
    if (confirmed === null || recovery <= confirmed + RECOVERY_CONFIRM_SLACK_MS) return false;
  }
  if (user.confirmation_sent_at === null || user.confirmation_sent_at === undefined) return true;
  const sent = ms(user.confirmation_sent_at);
  return sent !== null && Math.abs(sent - created) <= windowMs;
}

/**
 * The code to attach at the first activation, whether it is the code the user typed at sign-up (`typed`: the trusted
 * metadata) rather than the caller's code, and whether a metadata code was ignored (for one log line).
 * `fallback` is the caller's code (opts.referralCode: the gx_ref cookie, which nobody typed unless `fallbackTyped`:
 * /auth/callback says so when the person typed that exact code in the /signup box before Continue with Google).
 */
export function referralCodeForActivation(
  user: ReferralUserLike,
  fallback?: string | null,
  fallbackTyped = false,
): { code: string | null; typed: boolean; metadataIgnored: boolean } {
  const hasEmailIdentity = (user.identities ?? []).some((i) => i?.provider === "email");
  const raw = user.user_metadata?.[METADATA_CODE_KEY];
  const metaCode = typeof raw === "string" ? normalizeReferralCode(raw) : null;
  if (metaCode && hasEmailIdentity && metadataTrusted(user)) return { code: metaCode, typed: true, metadataIgnored: false };
  const code = normalizeReferralCode(fallback ?? null);
  return { code, typed: fallbackTyped && code !== null, metadataIgnored: metaCode !== null };
}
