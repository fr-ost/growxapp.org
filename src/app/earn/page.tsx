import Link from "next/link";
import { cookies } from "next/headers";
import { AppShell, Panel } from "@/components/app-shell";
import { IconChart, IconGift, IconSend, IconUsers } from "@/components/icons";
import { lateEntryLine } from "@/components/referrals/format";
import { LateEntryBox } from "@/components/referrals/late-entry";
import { BalancePanel, REFERRAL_LOAD_ERROR, ReferFriends } from "@/components/referrals/panels";
import { LinkButton } from "@/components/ui/button";
import { Card, Container, Notice, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { formatUsd } from "@/config/pricing";
import { PAYOUT_NETWORKS, REFERRAL } from "@/config/referrals";
import { isAdmin } from "@/lib/admin/auth";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { getReferralOverview } from "@/lib/referrals/service";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/user";

const pct = REFERRAL.commissionBps / 100;

export const metadata = pageMetadata({
  title: "Earn with GrowX: Refer Friends, Get Premium Days and Commission",
  description: `Invite friends to GrowX. They get a ${REFERRAL.friendTrialDays}-day Premium trial; you get ${REFERRAL.rewardDays} Premium days per friend (up to ${REFERRAL.capDays}) and ${pct}% of what they pay for ${REFERRAL.commissionMonths} months, paid out in USDT or USDC.`,
  path: "/earn",
  keywords: ["GrowX referral program", "GrowX affiliate", "refer a friend GrowX", "earn with GrowX"],
});
export const dynamic = "force-dynamic";

/** The referral code left by a /r/ link or ?ref (gx_ref), to pre-fill the late-entry box. Read only, never written here. */
async function referralCookie(): Promise<string | null> {
  try {
    return normalizeReferralCode((await cookies()).get(REFERRAL_COOKIE)?.value ?? null);
  } catch {
    return null;
  }
}

const now = () => Date.now();

/**
 * Earn (docs/REFERRALS.md section 6): every referral control lives here. Signed out, the page explains the program;
 * signed in, it shows the referral link and code, friends, bonus days, balance, buying Premium with the balance and
 * payouts. The numbers come from src/config/referrals.ts (the database has the same copy).
 */
export default async function EarnPage() {
  const user = await getCurrentUser();
  if (!user) return <EarnIntro />;

  const [referral, admin, refCookie] = await Promise.all([
    getReferralOverview(user.id).catch(() => ({ status: "unavailable" as const })),
    isAdmin(user.id),
    referralCookie(),
  ]);
  const overview = referral.status === "ok" ? referral.overview : null;
  const lateOpen = !!overview?.lateEntry.open;

  return (
    <AppShell email={user.email} admin={admin} active="/earn">
      <section className="animate-fade-up">
        <p className="text-sm font-semibold text-muted">Earn</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">Refer friends, earn Premium and commission</h1>
        <p className="mt-2 max-w-2xl text-text-2">
          Share your link. Friends get a {REFERRAL.friendTrialDays}-day Premium trial; you earn {REFERRAL.rewardDays} Premium days for each friend who starts using the extension and{" "}
          {pct}% of what they pay for {REFERRAL.commissionMonths} months.
        </p>
      </section>

      {referral.status === "not_installed" ? (
        <Notice tone="info">The referral program is not available yet. Please check back soon.</Notice>
      ) : (
        <>
          {overview ? <LateEntryBox open={lateOpen} line={lateEntryLine(overview.lateEntry.until)} prefill={refCookie} /> : null}
          <Panel title="Refer friends" icon={<IconGift size={17} />} id="refer-friends">
            {overview ? <ReferFriends o={overview} /> : <p className="text-sm text-text-2">{REFERRAL_LOAD_ERROR}</p>}
          </Panel>
          <Panel title="Balance" icon={<IconChart size={17} />} id="balance">
            {overview ? <BalancePanel o={overview} now={now()} /> : <p className="text-sm text-text-2">{REFERRAL_LOAD_ERROR}</p>}
          </Panel>
          <p className="text-sm text-muted">
            The full rules are in the <Link href="/terms" className="font-semibold text-accent underline-offset-2 hover:underline">terms (section 7)</Link> and the{" "}
            <Link href="/faq#referrals" className="font-semibold text-accent underline-offset-2 hover:underline">FAQ</Link>.
          </p>
        </>
      )}
    </AppShell>
  );
}

const steps = [
  {
    icon: <IconSend size={20} />,
    title: "Share your link",
    body: "Every GrowX account has its own referral link and code. Copy it or open a draft post on X; nothing is posted until you post it.",
  },
  {
    icon: <IconUsers size={20} />,
    title: "Your friend gets a longer trial",
    body: `Friends who sign up with your link or code get ${REFERRAL.friendTrialDays} days of Premium free instead of the usual trial.`,
  },
  {
    icon: <IconGift size={20} />,
    title: "You earn days and commission",
    body: `${REFERRAL.rewardDays} Premium days for each friend who starts using the extension (up to ${REFERRAL.capDays} days in total), plus ${pct}% of what they pay for ${REFERRAL.commissionMonths} months.`,
  },
] as const;

/** Signed-out view: what the program is, with the real numbers, and how to start. */
function EarnIntro() {
  const facts: [string, string][] = [
    ["Friend's trial", `${REFERRAL.friendTrialDays} days of Premium`],
    ["Your Premium days", `${REFERRAL.rewardDays} per friend, up to ${REFERRAL.capDays}`],
    ["Your commission", `${pct}% for ${REFERRAL.commissionMonths} months`],
    ["Payouts from", formatUsd(REFERRAL.minWithdrawalCents)],
  ];
  return (
    <>
      <PageHero
        eyebrow="Referral program"
        title="Earn with GrowX"
        actions={
          <>
            <LinkButton href="/signup?next=/earn" size="lg">
              Create a free account
            </LinkButton>
            <LinkButton href="/login?next=/earn" variant="secondary" size="lg">
              Log in to see your link
            </LinkButton>
          </>
        }
      >
        Invite friends to GrowX. They get a longer Premium trial, and you earn Premium days and {pct}% commission on what they pay.
      </PageHero>

      <Section>
        <Container>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(([k, v]) => (
              <Card key={k}>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
                <dd className="mt-1 text-xl font-bold">{v}</dd>
              </Card>
            ))}
          </dl>

          <div className="mt-14">
            <SectionHeading eyebrow="How it works" title="Three steps" center />
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <Card className="h-full">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">{s.icon}</span>
                    <h3 className="mt-4 font-display text-lg font-extrabold">
                      {i + 1}. {s.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-text-2">{s.body}</p>
                  </Card>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-2">
            <Card>
              <h2 className="font-display text-lg font-extrabold">When a friend counts</h2>
              <p className="mt-2 text-sm leading-relaxed text-text-2">
                When they have confirmed their email and the first X account they link to GrowX was never linked to, or used for a trial by, another GrowX account. Lifetime accounts
                earn commission, not days.
              </p>
            </Card>
            <Card>
              <h2 className="font-display text-lg font-extrabold">Your balance</h2>
              <p className="mt-2 text-sm leading-relaxed text-text-2">
                Commission stays pending for {REFERRAL.pendingDays} days, then becomes available. Use it to buy Premium, or withdraw from {formatUsd(REFERRAL.minWithdrawalCents)} in{" "}
                {PAYOUT_NETWORKS.map((n) => n.label).join(", ")}. We pay the network fee.
              </p>
            </Card>
          </div>

          <p className="mt-8 text-center text-sm text-muted">
            Full rules: <Link href="/terms" className="font-semibold text-accent underline-offset-2 hover:underline">terms, section 7</Link> and the{" "}
            <Link href="/faq#referrals" className="font-semibold text-accent underline-offset-2 hover:underline">FAQ</Link>.
          </p>
        </Container>
      </Section>
    </>
  );
}
