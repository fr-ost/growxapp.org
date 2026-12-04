import { RESERVED_REFERRAL_NAMES, RESERVED_REFERRAL_SUBSTRINGS } from "@/config/referrals";

/**
 * Pure referral code helpers (no "server-only": the proxy, the /r/ route and forms use them). The database is the
 * authority: public.referral_normalize_code and public.referral_code_blocked repeat these rules.
 */

export const REFERRAL_CODE_RE = /^[A-Z0-9]{4,16}$/;
/** The automatic code: GX plus 4 characters without 0, 1, I, L or O. */
export const AUTO_REFERRAL_CODE_RE = /^GX[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/;

/** Upper case, every space removed, then `^[A-Z0-9]{4,16}$`; null otherwise. */
export function normalizeReferralCode(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.replace(/\s+/g, "").toUpperCase();
  return REFERRAL_CODE_RE.test(code) ? code : null;
}

/** An exact reserved name or a code containing a reserved substring. The automatic-code pattern is NOT reserved here. */
export function isReservedReferralName(code: string): boolean {
  const c = code.replace(/\s+/g, "").toUpperCase();
  return RESERVED_REFERRAL_NAMES.includes(c) || RESERVED_REFERRAL_SUBSTRINGS.some((s) => c.includes(s));
}
