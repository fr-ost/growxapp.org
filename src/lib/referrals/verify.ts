import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logReferral, rpcFailure } from "./errors";

/**
 * Referral verification (docs/REFERRALS.md sections 1.4 and 5.7). Runs only after calls that carry a Bearer token: a
 * successful POST /api/x-accounts and GET /api/entitlement for an account with a linked X account. A Bearer token does
 * not prove the extension was used; the database applies the "X account new to GrowX" check, and takes the commission
 * back when it fails.
 */

export type VerifyStatus = "no_referral" | "already_verified" | "rejected" | "canceled" | "waiting" | "email_not_verified" | "verified" | "not_installed" | "unavailable";

const KNOWN: readonly VerifyStatus[] = ["no_referral", "already_verified", "rejected", "canceled", "waiting", "email_not_verified", "verified"];

/** rpc referral_verify for the verified caller. Never throws. */
export async function verifyReferral(userId: string): Promise<VerifyStatus> {
  try {
    const { data, error } = await createAdminClient().rpc("referral_verify", { p_user: userId });
    if (error) return rpcFailure("referral_verify_failed", error);
    const r = (Array.isArray(data) ? data[0] : data) as { status?: string; reward_note?: string } | null;
    const status = KNOWN.includes(r?.status as VerifyStatus) ? (r!.status as VerifyStatus) : "unavailable";
    if (status === "verified" || status === "rejected") logReferral(`referral_${status}`, status === "verified" ? { reward_note: r?.reward_note ?? null } : {});
    return status;
  } catch {
    return "unavailable";
  }
}

const log = (s: unknown) => {
  if (s === "unavailable" || s instanceof Error) logReferral("referral_verify_skipped", { status: s instanceof Error ? "error" : s });
};

/**
 * Runs verifyReferral after the response (Next.js after()), like rememberCountry. Never throws and never runs inline:
 * outside a request scope (tests, static generation) it does nothing.
 */
export function scheduleReferralVerify(userId: string): void {
  try {
    after(() => verifyReferral(userId).then(log, log));
  } catch {
    // outside a request scope (tests, static generation): skip
  }
}
