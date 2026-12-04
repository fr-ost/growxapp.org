import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-ui";
import { ReferralCodeProvider } from "@/components/auth/referral-code";
import { GoogleButton } from "@/components/google-button";
import { Notice } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import { REFERRAL } from "@/config/referrals";
import { isSupabaseConfigured } from "@/lib/env";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { signupReferralPrefill } from "@/lib/referrals/prefill";
import { referralsAvailable } from "@/lib/referrals/service";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/user";
import { safeNextPath } from "@/lib/validation/auth";
import { signupAction } from "../login/actions";

export const metadata = pageMetadata({ title: "Sign up", description: "Create a free GrowX account.", path: "/signup", noindex: true });

/** The pre-filled referral code: ?ref, then gx_ref, the first that resolves (docs/REFERRALS.md 5.4). Reads cookies only. */
async function referralPrefill(ref: string | string[] | undefined): Promise<string | null> {
  try {
    const cookie = (await cookies()).get(REFERRAL_COOKIE)?.value;
    return await signupReferralPrefill(ref, cookie);
  } catch {
    return null;
  }
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string | string[] }> }) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next);
  if (await getCurrentUser()) redirect(next);
  const disabled = !isSupabaseConfigured();

  // The referral code box appears only while the program is available (the migration is applied and the service key set).
  if (!(await referralsAvailable())) {
    return (
      <AuthShell title="Create your free account" subtitle={`No credit card needed. Your ${TRIAL_DAYS}-day Premium trial (every Premium feature, no commitment) starts as soon as your account is ready.`}>
        <GoogleButton next={next} />
        <AuthForm mode="signup" action={signupAction} next={next} disabled={disabled} />
      </AuthShell>
    );
  }

  const prefill = await referralPrefill(sp.ref);
  const trialDays = prefill ? REFERRAL.friendTrialDays : TRIAL_DAYS;
  return (
    <AuthShell
      title="Create your free account"
      subtitle={`No credit card needed. Your ${trialDays}-day Premium trial (every Premium feature, no commitment) starts as soon as your account is ready.`}
    >
      <ReferralCodeProvider initial={prefill}>
        {prefill ? (
          <div data-testid="referral-signup-note">
            <Notice tone="info" title={`Referral code ${prefill}`}>
              Create your account on this page (email or Google) to get the longer trial. Signing up in the extension? Enter the code on your dashboard before you
              press Start.
            </Notice>
          </div>
        ) : null}
        <GoogleButton next={next} referral />
        <AuthForm mode="signup" action={signupAction} next={next} disabled={disabled} referral referralPrefill={prefill} />
      </ReferralCodeProvider>
    </AuthShell>
  );
}
