import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { TRIAL_DAYS } from "@/config/pricing";
import { readSeenTokens } from "@/lib/referrals/device";
import { referralCodeForActivation } from "@/lib/referrals/metadata";
import type { ReferralAttachStatus } from "@/lib/referrals/service";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * The automatic trial: a new account's Premium trial starts as soon as the account is active (email confirmed, or a
 * Google sign-in), without an X account. The database binds it to the first X account the account links - in
 * practice the first autopilot run in the extension - and keeps one trial per account and per X account
 * (supabase/migrations/20261127185031_auto_trial.sql).
 *
 * Accounts created before AUTO_TRIAL_FROM keep the Start button on the dashboard (same rules, no X account needed).
 */
export const AUTO_TRIAL_FROM = "2026-11-27T00:00:00Z";

export type AccountTrialStatus =
  | "started"
  | "already_used"
  | "x_account_trial_used"
  | "email_not_verified"
  | "no_account"
  /** start_account_trial is not in this database yet (migration not applied): callers fall back. */
  | "not_installed"
  | "unavailable";

export interface AccountTrialResult {
  status: AccountTrialStatus;
  startedAt?: string;
  expiresAt?: string;
}

const KNOWN: readonly AccountTrialStatus[] = ["started", "already_used", "x_account_trial_used", "email_not_verified", "no_account"];

function log(event: string, fields: Record<string, unknown>) {
  console.log(JSON.stringify({ event, ...fields }));
}

/** Starts the account's trial (service role). `userId` MUST come from a verified session. */
export async function startAccountTrial(admin: SupabaseClient, userId: string): Promise<AccountTrialResult> {
  const { data, error } = await admin.rpc("start_account_trial", { p_user: userId, p_days: TRIAL_DAYS });
  if (error) {
    const e = error as { code?: string; message?: string };
    // PostgREST: the function does not exist (yet).
    if (e.code === "PGRST202" || /could not find the function/i.test(e.message ?? "")) return { status: "not_installed" };
    log("start_account_trial_failed", { code: e.code ?? null });
    return { status: "unavailable" };
  }
  const r = (Array.isArray(data) ? data[0] : data) as { status?: string; started_at?: string; expires_at?: string } | null;
  const status = KNOWN.includes(r?.status as AccountTrialStatus) ? (r!.status as AccountTrialStatus) : "unavailable";
  return { status, startedAt: r?.started_at, expiresAt: r?.expires_at };
}

interface UserLike {
  id: string;
  created_at?: string | null;
  email_confirmed_at?: string | null;
  /** Sign-in methods (a referral code in the sign-up metadata counts only with an "email" identity). */
  identities?: { provider: string }[] | null;
  user_metadata?: Record<string, unknown> | null;
  /** Server-only metadata (growx_referral_untrusted: an admin confirmed the address, so the sign-up code is void). */
  app_metadata?: Record<string, unknown> | null;
  confirmation_sent_at?: string | null;
  /** Set by GoTrue when a password reset (recovery) email is sent; a reset link also confirms an unconfirmed address. */
  recovery_sent_at?: string | null;
}

/** A confirmed account created on or after AUTO_TRIAL_FROM gets its trial without asking. */
export function qualifiesForAutoTrial(user: UserLike | null | undefined): boolean {
  if (!user?.email_confirmed_at || !user.created_at) return false;
  const created = Date.parse(user.created_at);
  return Number.isFinite(created) && created >= Date.parse(AUTO_TRIAL_FROM);
}

export interface AutoTrialOptions {
  /** The caller's referral code (the gx_ref cookie, passed by /auth/callback only for a brand-new Google account). */
  referralCode?: string | null;
  /**
   * The person typed referralCode in the /signup box (Continue with Google), so a code that does not resolve gets the
   * "couldn't find that code" notice like a typed email sign-up code. Default false: a cookie code nobody typed.
   */
  referralCodeTyped?: boolean;
  /** gx_seen tokens; read from this request's cookies when undefined (the same-browser rule is never skipped). */
  device?: string[];
  /** false: start the trial without any referral code (GET /api/entitlement). Default true. */
  attach?: boolean;
}

const ATTACH: readonly ReferralAttachStatus[] = ["attached", "invalid_code", "not_found", "self", "same_email", "same_device", "cycle", "not_new", "already_referred", "skipped", "error"];

/**
 * referral_start_trial: attaches the code (when it is accepted) and starts the trial in one transaction, refusing to
 * attach when the trial cannot start. A code never changes the trial: the function's second length (p_referral_days, for
 * accounts with a code) is the same number. Missing function: plain start_account_trial.
 */
async function startReferralTrial(admin: SupabaseClient, userId: string, code: string, device: string[]): Promise<{ trial: AccountTrialStatus; referral: ReferralAttachStatus | null }> {
  const { data, error } = await admin.rpc("referral_start_trial", {
    p_user: userId,
    p_days: TRIAL_DAYS,
    p_referral_days: TRIAL_DAYS,
    p_code: code,
    p_device: device,
  });
  if (error) {
    const e = error as { code?: string; message?: string };
    const missing = e.code === "PGRST202" || /could not find the function/i.test(e.message ?? "");
    if (!missing) log("referral_start_trial_failed", { code: e.code ?? null });
    // The code is not applied, but the trial still starts (late entry is the remedy).
    const plain = await startAccountTrial(admin, userId);
    return { trial: plain.status, referral: missing ? null : "error" };
  }
  const r = (Array.isArray(data) ? data[0] : data) as { status?: string; referral?: string } | null;
  const trial = KNOWN.includes(r?.status as AccountTrialStatus) ? (r!.status as AccountTrialStatus) : "unavailable";
  const referral = ATTACH.includes(r?.referral as ReferralAttachStatus) ? (r!.referral as ReferralAttachStatus) : "error";
  return { trial, referral };
}

/**
 * A new account's first activation: starts its trial if it qualifies and has none, attaching a referral code when one
 * applies (docs/REFERRALS.md section 5.5). Never throws: signing in must never fail because of the trial or a code.
 * Returns trial "skipped" when the account doesn't qualify; referral null when no code was involved.
 */
export async function activateAccount(
  user: UserLike | null | undefined,
  opts: AutoTrialOptions = {},
): Promise<{ trial: AccountTrialStatus | "skipped"; referral: ReferralAttachStatus | null }> {
  if (!user || !qualifiesForAutoTrial(user)) return { trial: "skipped", referral: null };
  try {
    const admin = createAdminClient();
    let result: { trial: AccountTrialStatus; referral: ReferralAttachStatus | null };
    const source = opts.attach === false ? { code: null, typed: false, metadataIgnored: false } : referralCodeForActivation(user, opts.referralCode, opts.referralCodeTyped === true);
    if (source.metadataIgnored) log("referral_metadata_ignored", {});
    if (source.code) {
      const device = opts.device ?? (await readSeenTokens());
      result = await startReferralTrial(admin, user.id, source.code, device);
      // A code nobody typed (the gx_ref cookie, possibly a directory or campaign ?ref tag) that does not resolve is not
      // an error the user made: no "couldn't find that code" notice (section 5.5). The trial still started.
      if (!source.typed && (result.referral === "not_found" || result.referral === "invalid_code")) result = { ...result, referral: null };
    } else {
      result = { trial: (await startAccountTrial(admin, user.id)).status, referral: null };
    }
    if (result.trial === "started") log("trial_auto_started", result.referral ? { referral: result.referral } : {});
    return result;
  } catch (e) {
    log("trial_auto_failed", { message: e instanceof Error ? e.message.slice(0, 80) : "unknown" });
    return { trial: "unavailable", referral: null };
  }
}

/** activateAccount(user, opts).trial: starts a new account's trial if it qualifies and has none. Never throws. */
export async function ensureAutoTrial(user: UserLike | null | undefined, opts?: AutoTrialOptions): Promise<AccountTrialStatus | "skipped"> {
  return (await activateAccount(user, opts)).trial;
}
