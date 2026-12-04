import "server-only";
import { isReservedReferralName, normalizeReferralCode } from "./code";
import { lookupReferralCode } from "./lookup";

/**
 * The code that pre-fills the /signup form (docs/REFERRALS.md section 5.4): candidates `?ref`, then the gx_ref cookie;
 * the first that lookupReferralCode accepts ("ok") wins, so `?ref=NOPE22` with gx_ref GX7K2Q pre-fills GX7K2Q. Null when
 * none resolves (or the check is unavailable). Call it only when referralsAvailable(). Never throws.
 */
export async function signupReferralPrefill(refParam: string | string[] | null | undefined, cookieValue: string | null | undefined): Promise<string | null> {
  const ref = Array.isArray(refParam) ? refParam[0] : refParam;
  const tried = new Set<string>();
  for (const raw of [ref, cookieValue]) {
    const code = normalizeReferralCode(raw ?? null);
    if (!code || tried.has(code) || isReservedReferralName(code)) continue;
    tried.add(code);
    const r = await lookupReferralCode(code);
    if (r.status === "ok") return r.code;
  }
  return null;
}
