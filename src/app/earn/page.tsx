import Link from "next/link";
import { cookies } from "next/headers";
import { AppShell, Panel } from "@/components/app-shell";
import { IconCopy, IconDollar, IconSend, IconUsers } from "@/components/icons";
import { lateEntryLine } from "@/components/referrals/format";
import { LateEntryBox } from "@/components/referrals/late-entry";
import { BalancePanel, REFERRAL_LOAD_ERROR, ReferFriends } from "@/components/referrals/panels";
import { LinkButton } from "@/components/ui/button";
import { Card, Container, Notice, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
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
      <section className="animate-fade-up">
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
    icon: <IconCopy size={20} />,
    title: "Get your link",
    body: "Create a free GrowX account. Your own link and code are on this page right away. There is nothing to apply for.",
  },
  {
    icon: <IconSend size={20} />,
    title: "Share it",
    body: "Put it in a post, a video, a newsletter or a message, and say that you earn a commission. Nothing is posted until you post it.",
  },
  {
    icon: <IconDollar size={20} />,
    title: `Earn ${pct}%`,
    body: `When someone signs up with your link and buys, you earn ${pct}% of every payment they make in their first ${REFERRAL.commissionMonths} months.`,
  },
] as const;

/** What one purchase earns: the real prices and the database's rounding (down to the cent). */
const lifetime = getTier("PRO_LIFETIME");
const earnings: { name: string; paid: number; when: string }[] = [
  { name: getTier("PRO_MONTHLY").name, paid: getTier("PRO_MONTHLY").priceCents ?? 0, when: "each payment" },
  { name: getTier("PRO_YEARLY").name, paid: getTier("PRO_YEARLY").priceCents ?? 0, when: "each payment" },
  ...(lifetime.earlyBird
    ? [{ name: `${lifetime.name}, early-bird price (first ${lifetime.earlyBird.limit} buyers)`, paid: lifetime.earlyBird.priceCents, when: "one payment" }]
    : []),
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

          <section aria-labelledby="earn-amounts" className="mx-auto mt-14 max-w-3xl">
            <h2 id="earn-amounts" className="text-center font-display text-2xl font-extrabold tracking-tight">
              What one sale earns you
            </h2>
            <div className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-white shadow-hair">
              <table className="w-full border-separate border-spacing-0 text-left text-sm" data-testid="earn-amounts">
                <caption className="sr-only">What a customer pays for each GrowX plan and the commission you earn</caption>
                <thead>
                  <tr className="[&>th]:border-b [&>th]:border-hairline-strong [&>th]:px-4 [&>th]:py-3 [&>th]:font-bold sm:[&>th]:px-5">
                    <th scope="col">Plan</th>
                    <th scope="col">They pay</th>
                    <th scope="col">You earn</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 sm:[&_td]:px-5 sm:[&_th]:px-5 [&_tr+tr>*]:border-t [&_tr+tr>*]:border-hairline [&_td]:align-top [&_th]:align-top">
                  {earnings.map((e) => (
                    <tr key={e.name}>
                      <th scope="row" className="font-semibold">{e.name}</th>
                      <td className="tabular-nums text-text-2">{formatUsd(e.paid)}</td>
                      <td className="tabular-nums">
                        <strong>{formatUsd(commissionCents(e.paid))}</strong> <span className="text-muted">{e.when}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-center text-sm text-muted">{pct}% of the price before tax, rounded down to the cent. Extra X account slots count too.</p>
          </section>

          <div className="mt-14 grid gap-4 md:grid-cols-2">
            <Card>
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                <IconUsers size={18} className="text-accent" /> Who counts
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-2">
                Everyone who creates a new GrowX account with your link or code. If the first X account they link was already used with GrowX, they do not count and the commission is
                taken back.
              </p>
            </Card>
            <Card>
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                <IconDollar size={18} className="text-accent" /> Your balance
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-2">
                Commission stays pending for {REFERRAL.pendingDays} days, then becomes available. Withdraw it from {formatUsd(REFERRAL.minWithdrawalCents)} in{" "}
                {PAYOUT_NETWORKS.map((n) => n.label).join(", ")}, or use it to buy Premium. We pay the network fee.
              </p>
            </Card>
          </div>

          <div className="mx-auto mt-14 max-w-[68ch] space-y-10 text-[1.05rem] leading-8 text-text-2">
            <section aria-labelledby="earn-what">
              <h2 id="earn-what" className="font-display text-2xl font-extrabold text-text">What the GrowX affiliate program is</h2>
              <p className="mt-3">
                GrowX is a Chrome extension that helps you grow an X (Twitter) account. The affiliate program pays you a commission when people you bring to GrowX buy something.
                Every GrowX account, free or paid, gets its own link and code on this page as soon as you sign up. There is nothing to apply for and no minimum number of followers.
              </p>
              <p className="mt-3">
                It is built for people who already use GrowX and talk about growing on X: creators, founders, coaches and anyone who gets asked which tools they use. You share the
                link where it fits, for example in a post, a video, a newsletter or a message to a friend.
              </p>
            </section>

            <section aria-labelledby="earn-how">
              <h2 id="earn-how" className="font-display text-2xl font-extrabold text-text">How the program works</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-6 marker:text-accent">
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
              <p className="mt-3">
                Someone who signed up inside the extension can still enter your code on their dashboard within {REFERRAL.attachWindowDays} days, before they link an X account.
              </p>
            </section>

            <section aria-labelledby="earn-payouts">
              <h2 id="earn-payouts" className="font-display text-2xl font-extrabold text-text">How payouts work</h2>
              <p className="mt-3">
                Commission is pending for {REFERRAL.pendingDays} days, which is the refund window. After that it moves to your available balance. You can withdraw the balance once
                it reaches {formatUsd(REFERRAL.minWithdrawalCents)}, or spend it on Premium Monthly or Yearly at the regular price.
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
                <li>Say that you earn a commission wherever you share your link.</li>
                <li>Do not spam, and do not promise followers, growth or income.</li>
                <li>Signing up through your own link does not count.</li>
                <li>A refund takes back the commission in proportion. A chargeback takes it back in full.</li>
                <li>Gifts, test payments and Premium bought with your balance earn no commission.</li>
                <li>Purchases made before your code was added to the account earn nothing.</li>
                <li>Sharing your link never posts anything by itself. You decide what to post and where.</li>
              </ul>
            </section>
          </div>

          <div className="mx-auto mt-14 max-w-3xl">
            <SectionHeading eyebrow="Questions" title="Affiliate program FAQ" center />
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
