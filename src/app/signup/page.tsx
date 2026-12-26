import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-ui";
import { MarketingOptInBox, MarketingOptInProvider } from "@/components/auth/marketing-opt-in";
import { ReferralCodeProvider } from "@/components/auth/referral-code";
import { GoogleButton } from "@/components/google-button";
import { Notice } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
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
  const subtitle = `No credit card needed. Your ${TRIAL_DAYS}-day Premium trial (every Premium feature, no commitment) starts as soon as your account is ready.`;

  // The referral code box appears only while the program is available (the migration is applied and the service key set).
  if (!(await referralsAvailable())) {
    return (
      <AuthShell title="Create your free account" subtitle={subtitle}>
        <MarketingOptInProvider>
          <MarketingOptInBox />
          <GoogleButton next={next} />
          <AuthForm mode="signup" action={signupAction} next={next} disabled={disabled} />
        </MarketingOptInProvider>
      </AuthShell>
    );
  }

  const prefill = await referralPrefill(sp.ref);
  return (
    <AuthShell title="Create your free account" subtitle={subtitle}>
      <ReferralCodeProvider initial={prefill}>
        {prefill ? (
          <div data-testid="referral-signup-note">
            <Notice tone="info" title={`Referral code ${prefill}`}>
              The person who invited you earns a commission if you buy Premium. Your trial and your price stay the same.
            </Notice>
          </div>
        ) : null}
        <MarketingOptInProvider>
          <MarketingOptInBox />
          <GoogleButton next={next} referral />
          <AuthForm mode="signup" action={signupAction} next={next} disabled={disabled} referral referralPrefill={prefill} />
        </MarketingOptInProvider>
      </ReferralCodeProvider>
    </AuthShell>
  );
}
