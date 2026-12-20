import Link from "next/link";
import { cookies } from "next/headers";
import { AppShell, Panel } from "@/components/app-shell";
import { IconChart, IconGift, IconSend, IconUsers } from "@/components/icons";
import { lateEntryLine } from "@/components/referrals/format";
import { LateEntryBox } from "@/components/referrals/late-entry";
import { BalancePanel, REFERRAL_LOAD_ERROR, ReferFriends } from "@/components/referrals/panels";
import { LinkButton } from "@/components/ui/button";
import { Card, Container, Notice, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { Faq } from "@/components/home/faq";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { faqGroups } from "@/content/faq";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { TRIAL_DAYS } from "@/config/pricing";
import { formatUsd } from "@/config/pricing";
import { PAYOUT_NETWORKS, REFERRAL } from "@/config/referrals";
import { isAdmin } from "@/lib/admin/auth";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { getReferralOverview } from "@/lib/referrals/service";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/user";

const pct = REFERRAL.commissionBps / 100;

/** The meta description: at most 160 characters (tests/seo.test.ts). */
export const EARN_DESCRIPTION = `Invite friends to GrowX. They get a ${REFERRAL.friendTrialDays}-day Premium trial. You get ${REFERRAL.rewardDays} Premium days per friend and ${pct}% of what they pay for ${REFERRAL.commissionMonths} months, paid in USDT or USDC.`;
const EARN_TITLE = "Earn with GrowX: Refer Friends for Premium and Commission";

export const metadata = pageMetadata({
  title: EARN_TITLE,
  description: EARN_DESCRIPTION,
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

/** The referral questions from /faq, shown on the signed-out page and marked up as FAQPage. */
const EARN_FAQ = faqGroups.find((g) => g.id === "referrals")?.items.slice(0, 6) ?? [];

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
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Earn", path: "/earn" },
          ]),
          webPageLd({ path: "/earn", name: "Earn with GrowX", description: EARN_DESCRIPTION, extra: dateModifiedFor("/earn") }),
          faqLd(EARN_FAQ),
        ]}
      />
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
        <p>Invite friends to GrowX. They get a longer Premium trial, and you earn Premium days and {pct}% commission on what they pay.</p>
        <LastUpdated path="/earn" />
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

          <div className="mx-auto mt-14 max-w-[68ch] space-y-10 text-[1.05rem] leading-8 text-text-2">
            <section aria-labelledby="earn-what">
              <h2 id="earn-what" className="font-display text-2xl font-extrabold text-text">What the GrowX referral program is</h2>
              <p className="mt-3">
                GrowX is a Chrome extension that helps you grow an X (Twitter) account. The referral program pays you for bringing new people to it. Every GrowX account, free or
                paid, gets its own referral link and code on this page as soon as you sign up. There is nothing to apply for and no minimum number of followers.
              </p>
              <p className="mt-3">
                It is built for people who already use GrowX and talk about growing on X: creators, founders, coaches and anyone who gets asked which tools they use. You share the
                link where it fits, for example in a post, a newsletter or a message to a friend.
              </p>
            </section>

            <section aria-labelledby="earn-how">
              <h2 id="earn-how" className="font-display text-2xl font-extrabold text-text">How the program works</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-6 marker:text-accent">
                <li>Sign up for a free GrowX account and open this page to copy your link or code.</li>
                <li>
                  Your friend opens the link and signs up. They get a {REFERRAL.friendTrialDays}-day Premium trial instead of the usual {TRIAL_DAYS} days. No card is needed.
                </li>
                <li>
                  The referral counts once your friend has confirmed their email and links an X account that was never used with GrowX before. GrowX checks this the first time the
                  extension reports that X account.
                </li>
                <li>
                  You get {REFERRAL.rewardDays} days of Premium for that friend. You can earn up to {REFERRAL.capDays} days in total. The days start after any Premium time you already have.
                </li>
                <li>
                  For {REFERRAL.commissionMonths} months after your friend signs up, you earn {pct}% of what they pay for GrowX, before tax.
                </li>
              </ol>
              <p className="mt-3">
                Friends who signed up inside the extension can still enter your code on their dashboard within {REFERRAL.attachWindowDays} days, before they link an X account.
              </p>
            </section>

            <section aria-labelledby="earn-payouts">
              <h2 id="earn-payouts" className="font-display text-2xl font-extrabold text-text">How payouts work</h2>
              <p className="mt-3">
                Commission is pending for {REFERRAL.pendingDays} days, which is the refund window. After that it moves to your available balance. You can spend the balance on
                Premium Monthly or Yearly at the regular price, or withdraw it once it reaches {formatUsd(REFERRAL.minWithdrawalCents)}.
              </p>
              <p className="mt-3">
                Withdrawals are paid in {PAYOUT_NETWORKS.map((n) => n.label).join(", ")}. We pay the network fee, so you receive the full amount. Payouts are sent by hand. The first
                payout to a new address waits {REFERRAL.newAddressHoldHours} hours as a safety check. You can have one open request at a time and cancel it until it shows
                &ldquo;Being paid&rdquo;.
              </p>
            </section>

            <section aria-labelledby="earn-rules">
              <h2 id="earn-rules" className="font-display text-2xl font-extrabold text-text">The main rules</h2>
              <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-accent">
                <li>Referring yourself, or an X account that was already used with GrowX, does not count.</li>
                <li>A refund takes back the commission in proportion. A chargeback takes it back in full.</li>
                <li>Gifts, test payments and Premium bought with your balance earn no commission.</li>
                <li>Purchases your friend made before your code was added to their account earn nothing.</li>
                <li>Lifetime accounts earn commission but no Premium days.</li>
                <li>Sharing your link never posts anything by itself. You decide what to post and where.</li>
              </ul>
            </section>
          </div>

          <div className="mx-auto mt-14 max-w-3xl">
            <SectionHeading eyebrow="Questions" title="Referral program FAQ" center />
            <div className="mt-8">
              <Faq items={EARN_FAQ} />
            </div>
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
