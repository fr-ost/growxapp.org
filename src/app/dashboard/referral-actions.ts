"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { BALANCE_PLANS, isPayoutNetwork, REFERRAL, type BalancePlan } from "@/config/referrals";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { applyReferralCode, buyPlanWithBalance, cancelWithdrawal, requestWithdrawal, setReferralCode } from "@/lib/referrals/service";
import { getCurrentUser } from "@/lib/supabase/user";
import type { FormState } from "./actions";

/**
 * The referral program's dashboard actions (docs/REFERRALS.md sections 5.6 and 6). The user id comes from the verified
 * session only. Every status a referral action can return has one message; unavailable, no_account, not_installed and
 * anything unexpected share the generic line.
 */

export interface ReferralFormState extends FormState {
  /** The status the server returned (for tests and for UI details such as resetting a form after success). */
  status?: string;
  /**
   * What the submission was about (the code for a change, the request id for a purchase), so a refusal is shown only
   * with the input it belongs to and never inside a later confirm step for another code or plan.
   */
  subject?: string;
}

const GENERIC = "That did not work right now. Please try again.";
const SIGNED_OUT = "Please sign in again.";

const day = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(d);
};

const done = (status: string, message: string, ok = false): ReferralFormState => {
  revalidatePath("/dashboard");
  revalidatePath("/earn");
  return ok ? { ok: true, status, message } : { status, message };
};

/** Late entry: a referral code entered on the dashboard (within the window, before any X account is linked). */
export async function applyReferralCodeAction(_prev: ReferralFormState, formData: FormData): Promise<ReferralFormState> {
  const user = await getCurrentUser();
  if (!user) return { message: SIGNED_OUT };
  const r = await applyReferralCode(user.id, String(formData.get("referral_code") ?? ""));
  switch (r.status) {
    case "attached": {
      try {
        (await cookies()).delete(REFERRAL_COOKIE);
      } catch {
        // the cookie only pre-fills the box
      }
      const until = r.lifetime ? null : day(r.trialExpiresAt);
      return done(r.status, until ? `Code accepted: your trial now runs until ${until}.` : "Code saved.", true);
    }
    case "invalid_code":
    case "not_found":
      return done(r.status, "We couldn't find that code.");
    case "self":
      return done(r.status, "That is your own code.");
    case "same_email":
    case "same_device":
    case "cycle":
      return done(r.status, "This code can't be used for this account.");
    case "too_late":
      return done(r.status, `Codes can be entered within ${REFERRAL.attachWindowDays} days of signing up.`);
    case "has_x_account":
      return done(r.status, "Codes must be entered before an X account is linked.");
    case "already_referred":
      return done(r.status, "Your account already has a referral code.");
    default:
      return done(r.status, GENERIC);
  }
}

/** The one-time custom code. */
export async function changeReferralCodeAction(_prev: ReferralFormState, formData: FormData): Promise<ReferralFormState> {
  const code = String(formData.get("code") ?? "");
  const about = (s: ReferralFormState): ReferralFormState => ({ ...s, subject: code });
  const user = await getCurrentUser();
  if (!user) return about({ message: SIGNED_OUT });
  const r = await setReferralCode(user.id, code);
  switch (r.status) {
    case "changed":
      return about(done(r.status, `Your code is now ${r.code}.`, true));
    case "invalid_code":
      return about(done(r.status, "Use 4 to 16 letters or digits."));
    case "blocked":
      return about(done(r.status, "That code is not available. Try another one."));
    case "taken":
      return about(done(r.status, "That code is already taken."));
    case "same_code":
      return about(done(r.status, "That is already your code."));
    case "already_changed":
      return about(done(r.status, "You have already changed your code once."));
    default:
      return about(done(r.status, GENERIC));
  }
}

/** Premium bought with the available balance. `request_id` (a uuid made when the confirm step renders) makes a double submit buy once. */
export async function buyPlanWithBalanceAction(_prev: ReferralFormState, formData: FormData): Promise<ReferralFormState> {
  const requestId = String(formData.get("request_id") ?? "");
  const about = (s: ReferralFormState): ReferralFormState => ({ ...s, subject: requestId });
  const user = await getCurrentUser();
  if (!user) return about({ message: SIGNED_OUT });
  const product = String(formData.get("product") ?? "");
  if (!(BALANCE_PLANS as readonly string[]).includes(product)) return about({ status: "invalid_product", message: GENERIC });
  const r = await buyPlanWithBalance(user.id, product as BalancePlan, requestId);
  switch (r.status) {
    case "purchased": {
      const until = day(r.expiresAt);
      return about(done(r.status, until ? `Done: Premium until ${until}.` : "Done.", true));
    }
    case "already_purchased":
      return about(done(r.status, "Already purchased.", true));
    case "insufficient_balance":
      return about(done(r.status, "Your available balance does not cover this plan."));
    case "lifetime":
      return about(done(r.status, "Lifetime accounts earn commission only."));
    case "card_subscription_active":
      return about(done(r.status, "Not available while a subscription renews automatically."));
    default:
      return about(done(r.status, GENERIC));
  }
}

/** "12", "12.5" or "12.50" dollars to cents; null otherwise. */
function cents(raw: string): number | null {
  const v = raw.trim().replace(/^\$/, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return null;
  const [whole, frac = ""] = v.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

/** A payout request: `amount` in dollars, `network` (a PAYOUT_NETWORKS id), `address`. */
export async function requestWithdrawalAction(_prev: ReferralFormState, formData: FormData): Promise<ReferralFormState> {
  const user = await getCurrentUser();
  if (!user) return { message: SIGNED_OUT };
  const minimum = `The minimum is $${REFERRAL.minWithdrawalCents / 100}.`;
  const amountCents = cents(String(formData.get("amount") ?? ""));
  if (amountCents === null) return { status: "invalid_amount", message: minimum };
  const network = String(formData.get("network") ?? "");
  if (!isPayoutNetwork(network)) return { status: "invalid_network", message: "Choose a network." };
  const r = await requestWithdrawal(user.id, { amountCents, network, address: String(formData.get("address") ?? "") });
  switch (r.status) {
    case "requested":
      return done(
        r.status,
        `Request sent. We pay requests by hand.${r.firstAddress ? ` New addresses wait ${REFERRAL.newAddressHoldHours} hours before the payout can be sent.` : ""}`,
        true,
      );
    case "invalid_amount":
    case "below_minimum":
      return done(r.status, minimum);
    case "invalid_network":
      return done(r.status, "Choose a network.");
    case "invalid_address":
      return done(r.status, "Check the address: it is not a valid address for this network.");
    case "insufficient_balance":
      return done(r.status, "That is more than your available balance.");
    case "already_open":
      return done(r.status, "You already have an open request.");
    default:
      return done(r.status, GENERIC);
  }
}

/** Cancels the user's own pending request (an admin may already have started it: then it can no longer be canceled). */
export async function cancelWithdrawalAction(_prev: ReferralFormState, formData: FormData): Promise<ReferralFormState> {
  const user = await getCurrentUser();
  if (!user) return { message: SIGNED_OUT };
  const r = await cancelWithdrawal(user.id, String(formData.get("id") ?? ""));
  switch (r.status) {
    case "canceled":
      return done(r.status, "Request canceled. The amount is back in your balance.", true);
    case "processing":
      return done(r.status, "Being paid: it can no longer be canceled.");
    case "not_pending":
    case "not_found":
      return done(r.status, "This request can no longer be changed.");
    default:
      return done(r.status, GENERIC);
  }
}
