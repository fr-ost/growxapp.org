import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { REFERRAL } from "@/config/referrals";

/**
 * The two referral cookies (docs/REFERRALS.md section 5.2). Pure, no "server-only": the proxy session helper writes
 * gx_seen with these helpers. Reading gx_seen for a decision goes through readSeenTokens() in ./device.ts.
 *   gx_ref:  the normalized code from the last link whose code resolved (60 days).
 *   gx_seen: up to 5 one-way tokens of the accounts signed in on this browser, newest first (365 days).
 */

export const REFERRAL_COOKIE = "gx_ref";
export const SEEN_COOKIE = "gx_seen";
/**
 * Query parameter on the Google callback URL: the code the person typed in the /signup box (also written to gx_ref).
 * Not a cookie; it only tells /auth/callback that the gx_ref code was typed (docs/REFERRALS.md section 5.4).
 */
export const TYPED_REF_PARAM = "typed_ref";

const DAY_S = 24 * 60 * 60;
const TOKEN_RE = /^[0-9a-f]{16}$/;

export interface CookieOptions {
  path: string;
  maxAge: number;
  sameSite: "lax";
  secure: boolean;
  httpOnly: boolean;
}

export const referralCookieOptions = (secure: boolean): CookieOptions => ({ path: "/", maxAge: REFERRAL.cookieDays * DAY_S, sameSite: "lax", secure, httpOnly: true });
export const seenCookieOptions = (secure: boolean): CookieOptions => ({ path: "/", maxAge: REFERRAL.seenCookieDays * DAY_S, sameSite: "lax", secure, httpOnly: true });

/** First 16 hex characters of sha256("growx-seen:" + user id). Must equal SQL public.referral_seen_token(uuid). */
export function seenToken(userId: string): string {
  return bytesToHex(sha256(utf8ToBytes(`growx-seen:${userId.trim().toLowerCase()}`))).slice(0, 16);
}

/** The valid tokens in a gx_seen value, in order, without duplicates. */
export function parseSeenTokens(value: string | undefined | null): string[] {
  if (!value) return [];
  return [...new Set(value.split(".").filter((t) => TOKEN_RE.test(t)))].slice(0, REFERRAL.seenMax);
}

/** The new gx_seen value with this account's token first, deduplicated, at most 5 tokens. */
export function withSeenToken(current: string | undefined, userId: string): string {
  const token = seenToken(userId);
  return [token, ...parseSeenTokens(current).filter((t) => t !== token)].slice(0, REFERRAL.seenMax).join(".");
}

/** Minimal cookie writer shape shared by NextResponse.cookies and next/headers cookies(). */
interface CookieWriter {
  set(name: string, value: string, options: CookieOptions): unknown;
}

/** Adds this account to gx_seen on a response or cookie store (no write when it is already first). */
export function writeSeenCookie(store: CookieWriter, current: string | undefined, userId: string, secure: boolean): void {
  const next = withSeenToken(current, userId);
  if (next === current) return;
  store.set(SEEN_COOKIE, next, seenCookieOptions(secure));
}
