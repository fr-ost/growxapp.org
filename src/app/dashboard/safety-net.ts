import "server-only";
import type { ReferralAttachStatus } from "@/lib/referrals/service";
import { activateAccount, qualifiesForAutoTrial } from "@/lib/trial/auto";

/**
 * The dashboard's safety net (docs/REFERRALS.md section 5.5): a new account whose trial did not start at sign-in gets
 * it now, attaching the trusted sign-up code like the sign-in paths do. When it starts the trial, the entitlement AND
 * the referral overview are reloaded (in parallel), so the page never renders the late-entry box for a code that was
 * just attached, and the activation's referral status is returned for the one-time notice. Never throws.
 */
export async function dashboardSafetyNet<E, O>(
  user: Parameters<typeof activateAccount>[0],
  reload: { entitlement: () => Promise<E>; overview: () => Promise<O> },
): Promise<{ started: false } | { started: true; referral: ReferralAttachStatus | null; entitlement: E; overview: O }> {
  if (!qualifiesForAutoTrial(user)) return { started: false };
  const result = await activateAccount(user);
  if (result.trial !== "started") return { started: false };
  const [entitlement, overview] = await Promise.all([reload.entitlement(), reload.overview()]);
  return { started: true, referral: result.referral, entitlement, overview };
}
