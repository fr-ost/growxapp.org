"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useAuthBusy } from "@/components/auth/busy";
import { MarketingOptInHiddenInput } from "@/components/auth/marketing-opt-in";
import { useReferralCode } from "@/components/auth/referral-code";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import type { AuthState } from "@/app/login/actions";
import { authPagePath } from "@/lib/auth/flow";
import { trackConversion } from "@/lib/google-conversions";

export function Spinner() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />;
}

export function AuthForm({
  mode,
  action,
  next,
  disabled,
  referral = false,
  referralPrefill = null,
}: {
  mode: "login" | "signup";
  action: (prev: AuthState, fd: FormData) => Promise<AuthState>;
  next?: string;
  disabled: boolean;
  /** Sign-up only, while the referral program is available: shows the optional "Referral code" box. */
  referral?: boolean;
  /** The code that pre-fills the box when there is no ReferralCodeProvider (the provider's value wins). */
  referralPrefill?: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [show, setShow] = useState(false);
  const isLogin = mode === "login";
  // Disabled while this form OR Continue with Google is signing in.
  const busy = useAuthBusy("email", pending);

  const created = mode === "signup" && !!state.success;
  useEffect(() => {
    if (created) trackConversion("signup");
  }, [created]);

  if (state.success) {
    return (
      <div className="animate-pop space-y-4 text-center">
        <div className="bg-brand-deep mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-2xl text-white shadow-red" aria-hidden="true">
          ✉
        </div>
        <h2 className="font-display text-xl font-extrabold tracking-tight">Check your inbox</h2>
        <p className="text-text-2">{state.success}</p>
        <p className="text-sm text-muted">Didn&apos;t get it? Check spam, or wait a minute and try signing up again.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {!isLogin ? <MarketingOptInHiddenInput /> : null}
      <Field
        label="Email"
        id="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        required
        defaultValue={state.email}
        key={state.email ?? "email"}
        error={state.fieldErrors?.email}
      />
      <div className="relative">
        <Field
          label="Password"
          id="password"
          type={show ? "text" : "password"}
          autoComplete={isLogin ? "current-password" : "new-password"}
          placeholder={isLogin ? "Your password" : "Create a password"}
          required
          minLength={8}
          hint={isLogin ? undefined : "At least 8 characters."}
          error={state.fieldErrors?.password}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-3 top-[2.35rem] rounded-md px-2 py-1 text-xs font-semibold text-muted hover:text-accent"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {!isLogin && referral ? <ReferralCodeField state={state} prefill={referralPrefill} /> : null}
      {isLogin ? (
        <p className="text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-accent hover:underline">
            Forgot password?
          </Link>
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={busy || disabled} aria-busy={pending}>
        {pending ? <Spinner /> : null}
        {pending ? (isLogin ? "Signing in..." : "Creating account...") : isLogin ? "Log in" : "Create free account"}
      </Button>
      {!isLogin ? (
        <p className="text-center text-xs text-muted">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="underline hover:text-accent">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-accent">
            Privacy Policy
          </Link>
          .
        </p>
      ) : null}
      <p className="border-t border-hairline pt-4 text-center text-sm text-text-2">
        {isLogin ? (
          <>
            New to GrowX?{" "}
            <Link href={authPagePath("/signup", next)} className="font-semibold text-accent hover:underline">
              Create a free account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={authPagePath("/login", next)} className="font-semibold text-accent hover:underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

/**
 * The optional referral code box (docs/REFERRALS.md sections 5.4 and 8.4). Inside a ReferralCodeProvider it is
 * controlled by the shared value (so Continue with Google posts the same code); otherwise it is uncontrolled and
 * restored from the submitted value after an error (React 19 resets uncontrolled fields after a form action).
 */
function ReferralCodeField({ state, prefill }: { state: AuthState; prefill: string | null }) {
  const shared = useReferralCode();
  const error = state.fieldErrors?.referral_code ?? shared?.error;
  const describedBy = error ? "referral_code-error referral_code-help" : "referral_code-help";
  const common = {
    label: "Referral code (optional)",
    id: "referral_code",
    autoComplete: "off",
    autoCapitalize: "characters",
    spellCheck: false,
    maxLength: 40,
    error,
    "aria-describedby": describedBy,
  } as const;
  return (
    <div>
      {shared ? (
        <Field {...common} value={shared.code} onChange={(e) => shared.setCode(e.target.value)} />
      ) : (
        <Field {...common} defaultValue={state.referralCode ?? prefill ?? ""} key={state.referralCode ?? "referral_code"} />
      )}
      <p id="referral_code-help" className="mt-1.5 text-xs text-muted">
        The person who invited you will see that you joined. See our{" "}
        <Link href="/privacy" className="underline hover:text-accent">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
