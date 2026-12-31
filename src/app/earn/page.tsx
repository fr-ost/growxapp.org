import Link from "next/link";
import { cookies } from "next/headers";
import { AppShell, Panel } from "@/components/app-shell";
import { IconDollar, IconSend } from "@/components/icons";
import { lateEntryLine } from "@/components/referrals/format";
import { LateEntryBox } from "@/components/referrals/late-entry";
import { BalancePanel, REFERRAL_LOAD_ERROR, ReferFriends } from "@/components/referrals/panels";
import { LinkButton } from "@/components/ui/button";
import { Container, Notice, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { Faq } from "@/components/home/faq";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { faqGroups } from "@/content/faq";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { TRIAL_DAYS, formatUsd, getTier } from "@/config/pricing";
import { PAYOUT_NETWORKS, REFERRAL, commissionCents } from "@/config/referrals";
import { isAdmin } from "@/lib/admin/auth";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { getReferralOverview } from "@/lib/referrals/service";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/user";

const pct = REFERRAL.commissionBps / 100;

/** The meta description: at most 160 characters (tests/seo.test.ts). */
export const EARN_DESCRIPTION = `Join the free GrowX affiliate program. Share your link and earn ${pct}% of every payment people make in their first ${REFERRAL.commissionMonths} months, paid in USDT or USDC.`;
const EARN_TITLE = `GrowX Affiliate Program: Earn ${pct}% Commission`;

export const metadata = pageMetadata({
  title: EARN_TITLE,
  description: EARN_DESCRIPTION,
  path: "/earn",
  keywords: ["GrowX affiliate program", "GrowX affiliate", "GrowX referral link", "Twitter tool affiliate program", "earn with GrowX"],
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
 * Earn (docs/REFERRALS.md section 6): the affiliate program, with every control of it. Signed out, the page explains the
 * program; signed in, it shows the link and code, the people who signed up, the balance, buying Premium with the balance
 * and payouts. The numbers come from src/config/referrals.ts (the database has the same copy).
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
      <section>
        <p className="text-sm font-semibold text-muted">Earn</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">Affiliate program</h1>
        <p className="mt-2 max-w-2xl text-text-2">
          Share your link and earn {pct}% of what people pay for GrowX in their first {REFERRAL.commissionMonths} months. Withdraw it in USDT or USDC, or use it to buy Premium.
        </p>
      </section>

      {referral.status === "not_installed" ? (
        <Notice tone="info">The affiliate program is not available yet. Please check back soon.</Notice>
      ) : (
        <>
          {overview ? <LateEntryBox open={lateOpen} line={lateEntryLine(overview.lateEntry.until)} prefill={refCookie} /> : null}
          <Panel title="Your affiliate link" icon={<IconSend size={17} />} id="refer-friends">
            {overview ? <ReferFriends o={overview} /> : <p className="text-sm text-text-2">{REFERRAL_LOAD_ERROR}</p>}
          </Panel>
          <Panel title="Balance" icon={<IconDollar size={17} />} id="balance">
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
    title: "Get your link",
    body: "Create a free GrowX account. Your own link and code are on this page right away. There is nothing to apply for.",
  },
  {
    title: "Share it",
    body: "Put it in a post, a video, a newsletter or a message, and say that you earn a commission. Nothing is posted until you post it.",
  },
  {
    title: `Earn ${pct}%`,
    body: `When someone signs up with your link and buys, you earn ${pct}% of every payment they make in their first ${REFERRAL.commissionMonths} months.`,
  },
] as const;

/** What one purchase earns: the real prices and the database's rounding (down to the cent). */
const lifetime = getTier("PRO_LIFETIME");
const earnings: { name: string; paid: number; when: string }[] = [
  { name: getTier("PRO_MONTHLY").name, paid: getTier("PRO_MONTHLY").priceCents ?? 0, when: "each payment" },
  { name: getTier("PRO_YEARLY").name, paid: getTier("PRO_YEARLY").priceCents ?? 0, when: "each payment" },
  { name: lifetime.name, paid: lifetime.priceCents ?? 0, when: "one payment" },
];

/** The affiliate questions from /faq, shown on the signed-out page and marked up as FAQPage. */
const EARN_FAQ = (faqGroups.find((g) => g.id === "referrals")?.items.slice(0, 6) ?? []).map((f) => ({ ...f, a: f.a.replace("[Earn page](/earn)", "Earn page") }));

/** Signed-out view: what the program is, with the real numbers, and how to start. */
function EarnIntro() {
  const facts: [string, string][] = [
    ["Your commission", `${pct}% of every payment`],
    ["For how long", `${REFERRAL.commissionMonths} months per person`],
    ["Payouts from", formatUsd(REFERRAL.minWithdrawalCents)],
    ["Cost to join", "Free"],
  ];
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Earn", path: "/earn" },
          ]),
          webPageLd({ path: "/earn", name: "GrowX affiliate program", description: EARN_DESCRIPTION, extra: dateModifiedFor("/earn") }),
          faqLd(EARN_FAQ),
        ]}
      />
      <PageHero
        eyebrow="Affiliate program"
        title={`Earn ${pct}% with the GrowX affiliate program`}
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
        <p>
          Share your link. When someone signs up with it and buys Premium, you earn {pct}% of every payment they make in their first {REFERRAL.commissionMonths} months.
        </p>
        <LastUpdated path="/earn" />
      </PageHero>

      <Section>
        <Container>
          <SectionHeading title="Three steps" />
          <ol className="steps steps-row mt-12">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-text-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="on-ink bg-ink text-white">
        <Container className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-labelledby="earn-amounts">
            <h2 id="earn-amounts" className="text-section font-extrabold">
              What one sale earns you
            </h2>
            <dl className="mt-7 divide-y divide-white/20 border-y border-white/20">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-6 py-3.5">
                  <dt className="text-white/80">{k}</dt>
                  <dd className="text-right text-lg font-bold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div>
            <table className="lanes-table [&_tbody_:is(th,td)]:h-[4.5rem]" data-testid="earn-amounts">
              <caption className="sr-only">What a customer pays for each GrowX plan and the commission you earn</caption>
              <thead>
                <tr>
                  <th scope="col">Plan</th>
                  <th scope="col">They pay</th>
                  <th scope="col">You earn</th>
                </tr>
              </thead>
              <tbody>
                {earnings.map((e) => (
                  <tr key={e.name}>
                    <th scope="row">{e.name}</th>
                    <td>{formatUsd(e.paid)}</td>
                    <td>
                      <strong className="text-xl font-extrabold sm:text-2xl">{formatUsd(commissionCents(e.paid))}</strong>{" "}
                      <span className="block text-[0.8125rem] font-medium leading-tight sm:text-sm">{e.when}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-white/80">{pct}% of the price before tax, rounded down to the cent. Extra X account slots count too.</p>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="split-list">
          <section aria-labelledby="earn-what" className="split">
            <h2 id="earn-what" className="dd-h2">What the GrowX affiliate program is</h2>
            <div className="dd-body">
              <p>
                GrowX is a Chrome extension that helps you grow an X (Twitter) account. The affiliate program pays you a commission when people you bring to GrowX buy something.
                Every GrowX account, free or paid, gets its own link and code on this page as soon as you sign up. There is nothing to apply for and no minimum number of followers.
              </p>
              <p>
                It is built for people who already use GrowX and talk about growing on X: creators, founders, coaches and anyone who gets asked which tools they use. You share the
                link where it fits, for example in a post, a video, a newsletter or a message to a friend.
              </p>
            </div>
          </section>

          <section aria-labelledby="earn-how" className="split">
            <h2 id="earn-how" className="dd-h2">How the program works</h2>
            <div className="dd-body">
              <ol>
                <li>Sign up for a free GrowX account and open this page to copy your link or code.</li>
                <li>
                  Someone opens your link and signs up. Their browser remembers your link for {REFERRAL.cookieDays} days, or until they open another affiliate link.
                </li>
                <li>
                  They get the same {TRIAL_DAYS}-day Premium trial and the same prices as everyone else. Your link never makes GrowX more expensive for them.
                </li>
                <li>
                  When they buy, you earn {pct}% of what they pay, before tax. Renewals count too, for {REFERRAL.commissionMonths} months after they sign up.
                </li>
              </ol>
              <p>
                Someone who signed up inside the extension can still enter your code on their dashboard within {REFERRAL.attachWindowDays} days, before they link an X account.
              </p>
            </div>
          </section>

          <section aria-labelledby="earn-who" className="split">
            <h2 id="earn-who" className="dd-h2">Who counts</h2>
            <div className="dd-body">
              <p>
                Everyone who creates a new GrowX account with your link or code. If the first X account they link was already used with GrowX, they do not count and the commission is
                taken back.
              </p>
            </div>
          </section>

          <section aria-labelledby="earn-payouts" className="split">
            <h2 id="earn-payouts" className="dd-h2">Your balance and payouts</h2>
            <div className="dd-body">
              <p>
                Commission is pending for {REFERRAL.pendingDays} days, which is the refund window. After that it moves to your available balance. You can withdraw the balance once
                it reaches {formatUsd(REFERRAL.minWithdrawalCents)}, or spend it on Premium Monthly or Yearly at the regular price.
              </p>
              <p>
                Withdrawals are paid in {PAYOUT_NETWORKS.map((n) => n.label).join(", ")}. We pay the network fee, so you receive the full amount. Payouts are sent by hand. The first
                payout to a new address waits {REFERRAL.newAddressHoldHours} hours as a safety check. You can have one open request at a time and cancel it until it shows
                &ldquo;Being paid&rdquo;.
              </p>
            </div>
          </section>

          <section aria-labelledby="earn-rules" className="split">
            <h2 id="earn-rules" className="dd-h2">The main rules</h2>
            <div className="dd-body">
              <ul>
                <li>Say that you earn a commission wherever you share your link.</li>
                <li>Do not spam, and do not promise followers, growth or income.</li>
                <li>Signing up through your own link does not count.</li>
                <li>A refund takes back the commission in proportion. A chargeback takes it back in full.</li>
                <li>Gifts, test payments and Premium bought with your balance earn no commission.</li>
                <li>Purchases made before your code was added to the account earn nothing.</li>
                <li>Sharing your link never posts anything by itself. You decide what to post and where.</li>
              </ul>
              <p>
                Full rules: <Link href="/terms" className="text-link">terms, section 7</Link> and the{" "}
                <Link href="/faq#referrals" className="text-link">FAQ</Link>.
              </p>
            </div>
          </section>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <SectionHeading title="Affiliate program FAQ" />
            <LinkButton href="/signup?next=/earn" size="lg" className="mt-7">
              Create a free account
            </LinkButton>
          </div>
          <Faq items={EARN_FAQ} />
        </Container>
      </Section>
    </>
  );
}
