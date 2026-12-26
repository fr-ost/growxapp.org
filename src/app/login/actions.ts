"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { GOOGLE_FLOW, loginErrorPath, PASSWORD_SET_FLAG } from "@/lib/auth/flow";
import { googleSignInAvailable } from "@/lib/auth/google";
import { isSupabaseConfigured } from "@/lib/env";
import { isOptIn, OPT_IN_FIELD, OPT_IN_PARAM, optInMetadata } from "@/lib/marketing/opt-in";
import { requestOrigin } from "@/lib/origin";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE, referralCookieOptions, SEEN_COOKIE, TYPED_REF_PARAM, writeSeenCookie } from "@/lib/referrals/cookies";
import { lookupReferralCode } from "@/lib/referrals/lookup";
import { METADATA_AT_KEY, METADATA_CODE_KEY } from "@/lib/referrals/metadata";
import { withReferralNotice } from "@/lib/referrals/notice";
import { registerWebSession } from "@/lib/session/web";
import { activateAccount } from "@/lib/trial/auto";
import { createClient } from "@/lib/supabase/server";
import { credentialsSchema, safeNextPath } from "@/lib/validation/auth";

export interface AuthState {
  error?: string;
  fieldErrors?: { email?: string; password?: string; referral_code?: string };
  success?: string;
  /** Echo of the submitted email so the field is not cleared after an error. */
  email?: string;
  /** Echo of the submitted referral code (sign-up only), for the same reason. */
  referralCode?: string;
}

const REFERRAL_CODE_FORMAT_ERROR = "Check the code: 4 to 16 letters or digits.";
const REFERRAL_CODE_NOT_FOUND_ERROR = "We couldn't find that code. Check it, or leave the box empty.";

const NOT_CONFIGURED: AuthState = { error: "Sign-in is temporarily unavailable. Please try again later." };
const emailOnly = credentialsSchema.pick({ email: true });
const passwordOnly = credentialsSchema.pick({ password: true });

/**
 * A server client that has finished reading this browser's auth cookies. Flows that store a PKCE code verifier
 * (Google, sign-up and reset emails) use it, so the client's start-up clean-up of a broken session cookie can never
 * run after, and remove, the verifier that the callback needs.
 */
async function pkceClient() {
  const supabase = await createClient();
  await supabase.auth.initialize();
  return supabase;
}

function fieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  const f = error.flatten().fieldErrors;
  return { email: f.email?.[0], password: f.password?.[0] };
}

/**
 * After a sign-in that created a session: activate the account (trial, plus the referral code from the sign-up
 * metadata when trusted), remember this browser's account in gx_seen, and drop gx_ref once the trial started.
 * Returns the redirect target with the one-time referral notice when it applies.
 */
async function afterSignIn(user: User, next: string): Promise<string> {
  const activation = await activateAccount(user);
  try {
    const store = await cookies();
    const secure = (await requestOrigin()).startsWith("https:");
    writeSeenCookie(store, store.get(SEEN_COOKIE)?.value, user.id, secure);
    if (activation.trial === "started") store.delete(REFERRAL_COOKIE);
  } catch {
    // cookies are bookkeeping only: never fail a sign-in over them
  }
  return withReferralNotice(next, activation.trial, activation.referral);
}

/**
 * Checks a typed referral code: the normalized code to send, a field error, or null (sign up without a code). When the
 * check is unavailable the well-formed code is still sent: referral_start_trial checks it again at the first
 * activation, and a code that fails then gets the "couldn't find that code" notice that points to late entry.
 */
async function checkReferralCode(raw: string): Promise<{ code: string | null; error?: string }> {
  if (!raw) return { code: null };
  const code = normalizeReferralCode(raw);
  if (!code) return { code: null, error: REFERRAL_CODE_FORMAT_ERROR };
  const r = await lookupReferralCode(code);
  if (r.status === "ok") return { code: r.code };
  if (r.status === "unavailable") return { code }; // cannot be checked right now: keep it, the attach checks it again
  return { code: null, error: REFERRAL_CODE_NOT_FOUND_ERROR };
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, email };
  const parsed = credentialsSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Please confirm your email first. Check your inbox (and spam folder) for the link.", email };
    }
    if (error.status === 429) return { error: "Too many attempts. Please wait a minute and try again.", email };
    // Same answer whether or not the address exists (no account enumeration); the hint helps Google-only accounts.
    return { error: (await googleSignInAvailable()) ? "Invalid email or password. If you signed up with Google, use Continue with Google." : "Invalid email or password.", email };
  }
  // This login becomes the active web session; the previous one is revoked.
  if (!(await registerWebSession(supabase))) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return { error: "We could not complete sign-in. Please try again.", email };
  }
  // A new account confirmed in another browser gets its trial at its first sign-in (and its referral code, if any).
  redirect(await afterSignIn(data.user, safeNextPath(formData.get("next"))));
}

export async function signupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const rawCode = String(formData.get("referral_code") ?? "").trim();
  const echo = rawCode ? { email, referralCode: rawCode } : { email };
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, ...echo };
  const parsed = credentialsSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), ...echo };
  // A typed referral code is checked now and attached at the account's first activation (docs/REFERRALS.md 5.4, 5.5).
  const referral = await checkReferralCode(rawCode);
  if (referral.error) return { fieldErrors: { referral_code: referral.error }, ...echo };

  const next = safeNextPath(formData.get("next"));
  const supabase = await pkceClient();
  const origin = await requestOrigin();
  // Saved with the account itself: what the person chose, never a default (docs/EMAIL_MARKETING.md).
  const metadata = {
    ...(referral.code ? { [METADATA_CODE_KEY]: referral.code, [METADATA_AT_KEY]: new Date().toISOString() } : {}),
    ...(isOptIn(formData.get(OPT_IN_FIELD)) ? optInMetadata("email") : {}),
  };
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      ...(Object.keys(metadata).length ? { data: metadata } : {}),
    },
  });
  if (error) {
    if (error.status === 429) return { error: "Too many sign-up attempts. Please wait a few minutes and try again.", ...echo };
    if (error.code === "weak_password") return { fieldErrors: { password: "Choose a stronger password." }, ...echo };
    return { error: "We could not create the account. Please check your details and try again.", ...echo };
  }
  if (data.session && data.user) {
    // email confirmation disabled in Supabase: the sign-up created a session, so register it
    if (!(await registerWebSession(supabase))) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      return { error: "We could not complete sign-in. Please try again.", ...echo };
    }
    redirect(await afterSignIn(data.user, next));
  }
  // Supabase answers the same for an address that already has an account (no enumeration), so say what to do then.
  const existing = (await googleSignInAvailable())
    ? "Already have an account with this email? Log in instead, or use Continue with Google if you signed up with Google."
    : "Already have an account with this email? Log in instead.";
  return { success: `Almost done! We sent a confirmation link to your email. Open it to activate your account. ${existing}` };
}

/**
 * "Continue with Google" (sign-in and sign-up are the same flow). Supabase OAuth with PKCE: the code verifier is
 * stored in a cookie on THIS host, so the callback URL is built from the request's own origin (the canonical site in
 * production, the preview URL on a preview). /auth/callback finishes it with the same session registration as a
 * password sign-in. prompt=select_account lets people pick which Google account to use.
 */
export async function googleAction(formData: FormData): Promise<void> {
  await startGoogleSignIn(formData);
}

/**
 * The same as googleAction, shaped for useActionState: the /signup Google form posts the shared referral code box as a
 * hidden `referral_code`, and a code that does not resolve comes back as a field error before Google opens.
 */
export async function googleSignUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  return startGoogleSignIn(formData);
}

/**
 * The referral code field (only on /signup): empty after a pre-fill (the person cleared the code they were shown,
 * `referral_prefill` non-empty) deletes gx_ref; empty with no pre-fill (none resolved, or the pre-fill check was
 * unavailable) leaves the cookie alone, so the callback still attaches it and referral_start_trial checks it again;
 * an accepted code sets it (the callback attaches it for a brand-new Google account); a code that does not resolve
 * deletes gx_ref and returns the field error without starting OAuth; "unavailable" sets gx_ref to the typed code too
 * (never an older cookie's code the person replaced; referral_start_trial checks it again). A typed code also goes on
 * the callback URL as `typed_ref`, so one that fails at activation gets the "couldn't find that code" notice. Without
 * the field (/login) the cookie is left alone.
 */
async function startGoogleSignIn(formData: FormData): Promise<AuthState> {
  const next = safeNextPath(formData.get("next"));
  if (!isSupabaseConfigured() || !(await googleSignInAvailable())) redirect(loginErrorPath("google_unavailable", next));
  let typedRef: string | null = null;
  if (formData.has("referral_code")) {
    const raw = String(formData.get("referral_code") ?? "").trim();
    const store = await cookies();
    const secure = (await requestOrigin()).startsWith("https:");
    if (!raw) {
      if (String(formData.get("referral_prefill") ?? "").trim()) store.delete(REFERRAL_COOKIE);
    } else {
      const code = normalizeReferralCode(raw);
      const r = code ? await lookupReferralCode(code) : ({ status: "invalid" } as const);
      const keep = r.status === "ok" ? r.code : r.status === "unavailable" ? code : null;
      if (keep) {
        typedRef = keep;
        store.set(REFERRAL_COOKIE, keep, referralCookieOptions(secure));
      } else {
        store.delete(REFERRAL_COOKIE);
        return { fieldErrors: { referral_code: code ? REFERRAL_CODE_NOT_FOUND_ERROR : REFERRAL_CODE_FORMAT_ERROR }, referralCode: raw };
      }
    }
  }
  const supabase = await pkceClient();
  const callback = new URL("/auth/callback", await requestOrigin());
  callback.searchParams.set("next", next);
  callback.searchParams.set("flow", GOOGLE_FLOW);
  if (typedRef) callback.searchParams.set(TYPED_REF_PARAM, typedRef);
  // Only /signup has the box. /auth/callback saves the tick once Google has confirmed the account.
  if (isOptIn(formData.get(OPT_IN_FIELD))) callback.searchParams.set(OPT_IN_PARAM, "1");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString(), queryParams: { prompt: "select_account" } },
  });
  if (error || !data?.url) {
    console.error(JSON.stringify({ event: "google_sign_in_start_failed", code: error?.code ?? null, status: error?.status ?? null }));
    redirect(loginErrorPath("google_failed", next));
  }
  redirect(data.url);
}

export async function forgotPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  if (!isSupabaseConfigured()) return { ...NOT_CONFIGURED, email };
  const parsed = emailOnly.safeParse({ email });
  if (!parsed.success) return { fieldErrors: { email: fieldErrors(parsed.error).email }, email };
  const supabase = await pkceClient();
  const origin = await requestOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });
  if (error?.status === 429) return { error: "Too many requests. Please wait a few minutes and try again.", email };
  // Same answer whether or not the account exists (no email enumeration).
  return { success: "If an account exists for that email, a reset link is on its way." };
}

export async function resetPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const parsed = passwordOnly.safeParse({ password: formData.get("password") });
  if (!parsed.success) return { fieldErrors: { password: fieldErrors(parsed.error).password } };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser(); // must hold a verified recovery session
  if (!data.user) return { error: "This reset link is invalid or has expired. Request a new one." };
  // The flag lets the dashboard show that an account created with Google now has a password too.
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password, data: { [PASSWORD_SET_FLAG]: true } });
  if (error) {
    if (error.code === "same_password") return { fieldErrors: { password: "Choose a password you have not used before." } };
    return { error: "We could not update the password. Try a different one." };
  }
  redirect("/dashboard?password=updated");
}
