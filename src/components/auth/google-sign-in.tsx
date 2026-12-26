"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import type { AuthState } from "@/app/login/actions";
import { useAuthBusy } from "@/components/auth/busy";
import { MarketingOptInHiddenInput } from "@/components/auth/marketing-opt-in";
import { ReferralCodeHiddenInput, useReferralCode } from "@/components/auth/referral-code";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";

/** Google's standard multi-colour "G" mark (Google Identity branding guidelines: unmodified, on a white button). */
export function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" width={size} height={size} className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function GoogleSubmit() {
  const { pending } = useFormStatus();
  const busy = useAuthBusy("google", pending);
  return (
    <Button
      type="submit"
      variant="secondary"
      size="lg"
      className="w-full"
      disabled={busy}
      aria-busy={pending}
      data-testid="google-sign-in"
    >
      <GoogleG />
      <span>Continue with Google</span>
      {pending ? (
        <span aria-hidden="true" className="ml-1 h-4 w-4 animate-spin rounded-full border-2 border-text/20 border-t-text/70" />
      ) : null}
      {pending ? <span className="sr-only">Opening Google sign-in…</span> : null}
    </Button>
  );
}

/**
 * The Google sign-in form. The server action sends the browser to Google (through Supabase); if the person comes
 * back with the browser's Back button, the page can be restored from the back/forward cache with the button still
 * "pending", so a restored page gets a fresh form.
 */
export function GoogleSignInForm({ action, next }: { action: (formData: FormData) => Promise<void>; next?: string }) {
  const attempt = useFreshAttempt();
  return (
    <form key={attempt} action={action}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <MarketingOptInHiddenInput />
      <GoogleSubmit />
    </form>
  );
}

/** A counter that changes when the page is restored from the back/forward cache (used as a form key). */
function useFreshAttempt(): number {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setAttempt((a) => a + 1);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  return attempt;
}

type SignUpAction = (prev: AuthState, formData: FormData) => Promise<AuthState>;

function GoogleSignUpInner({ action, next }: { action: SignUpAction; next?: string }) {
  const [state, formAction] = useActionState(action, {});
  const referral = useReferralCode();
  const error = state.fieldErrors?.referral_code;
  // The shared code box shows the same error until the code is edited.
  const setError = referral?.setError;
  useEffect(() => {
    if (setError && error) setError(error);
  }, [state, error, setError]);
  return (
    <form action={formAction} className="space-y-3">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <MarketingOptInHiddenInput />
      <ReferralCodeHiddenInput />
      <GoogleSubmit />
      {error && (!referral || referral.error) ? <Notice tone="error">Referral code: {error}</Notice> : null}
    </form>
  );
}

/**
 * The /signup Google form (docs/REFERRALS.md section 5.4): posts the shared referral code box as a hidden
 * `referral_code`; a code that does not resolve comes back as a field error before Google opens.
 */
export function GoogleSignUpForm({ action, next }: { action: SignUpAction; next?: string }) {
  const attempt = useFreshAttempt();
  return <GoogleSignUpInner key={attempt} action={action} next={next} />;
}
