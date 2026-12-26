"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { activateAccount, qualifiesForAutoTrial, startAccountTrial } from "@/lib/trial/auto";
import { activationNotice } from "@/components/referrals/format";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { startTrial } from "@/lib/trial/start";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";
import { TRIAL_DAYS } from "@/config/pricing";
import { logDbIssue, toDbIssue } from "@/lib/db/errors";
import { hasOptedIn, isOptIn, OPT_IN_FIELD, optInMetadata } from "@/lib/marketing/opt-in";

export interface FormState {
  ok?: boolean;
  message?: string;
}

const TRIAL_MESSAGES = {
  email_not_verified: "Confirm your email address before starting a trial.",
  x_username_required: "Link your X account first.",
  already_used: "Your account has already used its free trial.",
  username_already_used: "A trial has already been used with this X account.",
  error: "We could not start the trial. Please try again later.",
} as const;

const STARTED_TAIL = "It's linked to the first X account you run the autopilot with.";

/**
 * Starts the one-time trial (accounts created before the automatic trial; new accounts get it by themselves). No X
 * account is needed: the database binds the trial to the first X account the account links, in practice at the first
 * autopilot run. The user id comes from the verified session only.
 *
 * A new account (qualifiesForAutoTrial) sees this button only when its activation at sign-in and the dashboard safety
 * net both failed; it goes through activateAccount like every other first activation (docs/REFERRALS.md section 5.5),
 * so the trusted sign-up code is attached. A refused code is said in the message; the trial is the same either way.
 */
export async function startTrialAction(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Please sign in again." };
  if (!user.email_confirmed_at) return { message: TRIAL_MESSAGES.email_not_verified };

  let admin;
  try {
    admin = createAdminClient();
  } catch (e) {
    console.error(JSON.stringify({ event: "start_trial_unavailable", message: e instanceof Error ? e.message.slice(0, 120) : "unknown" }));
    return { message: `${TRIAL_MESSAGES.error} (reference: start_trial/not_configured)` };
  }
  if (qualifiesForAutoTrial(user)) {
    const a = await activateAccount(user);
    switch (a.trial) {
      case "started": {
        revalidatePath("/dashboard");
        try {
          (await cookies()).delete(REFERRAL_COOKIE); // as the sign-in paths do once the trial started (section 5.2)
        } catch {
          // bookkeeping only
        }
        const notice = a.referral && a.referral !== "attached" ? activationNotice(a.referral, null) : null;
        return { ok: true, message: `Your ${TRIAL_DAYS}-day Premium trial has started. ${STARTED_TAIL}${notice ? ` ${notice.text}` : ""}` };
      }
      case "already_used":
        return { message: TRIAL_MESSAGES.already_used };
      case "x_account_trial_used":
        return { message: TRIAL_MESSAGES.username_already_used };
      case "email_not_verified":
        return { message: TRIAL_MESSAGES.email_not_verified };
      case "not_installed":
        return legacyStartTrial(user.id);
      case "skipped":
        break; // cannot happen after qualifiesForAutoTrial; the plain path below decides
      default:
        return { message: `${TRIAL_MESSAGES.error} (reference: activate_account)` };
    }
  }

  const r = await startAccountTrial(admin, user.id);
  switch (r.status) {
    case "started":
      revalidatePath("/dashboard");
      return { ok: true, message: `Your ${TRIAL_DAYS}-day Premium trial has started. ${STARTED_TAIL}` };
    case "already_used":
      return { message: TRIAL_MESSAGES.already_used };
    case "x_account_trial_used":
      return { message: TRIAL_MESSAGES.username_already_used };
    case "email_not_verified":
      return { message: TRIAL_MESSAGES.email_not_verified };
    case "not_installed":
      return legacyStartTrial(user.id);
    default:
      return { message: `${TRIAL_MESSAGES.error} (reference: start_account_trial)` };
  }
}

/** Before the automatic-trial migration: the trial needs a linked X account (its first one). */
async function legacyStartTrial(userId: string): Promise<FormState> {
  const user = { id: userId };

  // User-scoped read (RLS): the caller's own oldest active binding.
  const supabase = await createClient();
  const first = await supabase.from("x_account_bindings").select("username").eq("user_id", user.id).eq("status", "active").order("created_at", { ascending: true }).limit(1).maybeSingle();
  if (first.error) {
    const issue = toDbIssue("x_account_bindings", first.error);
    logDbIssue(issue, first.error);
    return { message: `${TRIAL_MESSAGES.error} (reference: x_account_bindings/${issue.kind})` };
  }
  const username = (first.data as { username?: string } | null)?.username;
  if (!username) return { message: TRIAL_MESSAGES.x_username_required };

  const admin = createAdminClient();

  // public.start_trial reads the trial username from x_profiles: set it to the linked account, but only
  // while this account has never had a trial (a used trial and its history are never touched).
  const existing = await admin.from("trials").select("user_id").eq("user_id", user.id).limit(1);
  if (existing.error) return { message: `${TRIAL_MESSAGES.error} (reference: trials/${toDbIssue("trials", existing.error).kind})` };
  if (!existing.data?.length) {
    const sync = await admin.from("x_profiles").upsert({ user_id: user.id, x_username: username }, { onConflict: "user_id" });
    if (sync.error) {
      const issue = toDbIssue("x_profiles.sync", sync.error);
      logDbIssue(issue, sync.error);
      return { message: `${TRIAL_MESSAGES.error} (reference: x_profiles/${issue.kind})` };
    }
  }

  const result = await startTrial(admin, { id: user.id, emailConfirmed: true });
  if (!result.ok) return { message: TRIAL_MESSAGES[result.reason] + (result.detail ? ` (reference: start_trial/${result.detail})` : "") };

  revalidatePath("/dashboard");
  return { ok: true, message: `Your ${TRIAL_DAYS}-day Premium trial has started.` };
}

const OPT_IN_SAVED = "Thanks! We'll send you GrowX tips and offers by email.";

/**
 * The marketing consent box on the dashboard: saves the tick on the caller's own account, the same record as a tick at
 * sign-up. Only for a confirmed address, and an earlier consent keeps its own date.
 */
export async function marketingOptInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isOptIn(formData.get(OPT_IN_FIELD))) return { message: "Tick the box first." };
  const user = await getCurrentUser();
  if (!user) return { message: "Your session has ended. Log in again to save this." };
  if (!user.email_confirmed_at) return { message: "Confirm your email address first (check your inbox)." };
  if (hasOptedIn(user.user_metadata)) return { ok: true, message: OPT_IN_SAVED };

  const supabase = await createClient();
  const saved = await supabase.auth.updateUser({ data: optInMetadata("dashboard") }).catch(() => null);
  if (!saved || saved.error) {
    console.log(JSON.stringify({ event: "marketing_opt_in_failed", via: "dashboard", code: saved?.error?.code ?? "exception" }));
    return { message: "Could not save this right now. Please try again." };
  }
  return { ok: true, message: OPT_IN_SAVED };
}
