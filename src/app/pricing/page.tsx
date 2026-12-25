import { PRICES } from "@/config/site-facts";
import Link from "next/link";
import { TierBadge } from "@/components/feature-lists";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { TrialTicket } from "@/components/conversion/trial-ticket";
import { IconCheck, IconInfo, IconSend } from "@/components/icons";
import { PricingCards } from "@/components/pricing-cards";
import { JsonLd, breadcrumbLd, faqLd, softwareLdFor, webPageLd } from "@/components/json-ld";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { featureGroups } from "@/config/features";
import { TRIAL_DAYS, YEARLY_PER_MONTH, formatUsd, getTier, monthsOfMonthly, yearlySavings } from "@/config/pricing";
import { pageMetadata } from "@/lib/seo";
import { REFERRAL } from "@/config/referrals";
import { site } from "@/config/site";
import { TrustStrip } from "@/components/trust-strip";
import { PlansTable } from "@/components/plans-table";
import { CARD_PAYMENTS_LIVE, byCard } from "@/config/payment-copy";
import { CardBrandLogos, CoinLogos } from "@/components/billing/payment-logos";

const monthly = getTier("PRO_MONTHLY");
const yearly = getTier("PRO_YEARLY");
const lifetime = getTier("PRO_LIFETIME");
/** 12 Monthly payments vs one Yearly payment, from the configured prices (tests/pricing-savings.test.ts). */
const save = yearlySavings();

export const metadata = pageMetadata({
  title: "GrowX Pricing: Free Plan, Premium & 14-Day Trial",
  description: `GrowX is free forever. Premium Yearly is ${yearly.priceLabel}, ${save.pct}% less than paying monthly. Lifetime is ${lifetime.earlyBird?.priceLabel} for the first 100 buyers. Free 14-day trial, no card.`,
  path: "/pricing", defaultImage: false,
  keywords: ["GrowX pricing", "GrowX Premium", "free Twitter growth tool", "free Twitter scheduler", "Twitter growth tool pricing", "free X auto follow"],
});

const faqs = [
  { q: "How do I pay?", a: byCard("With cryptocurrency through a secure NOWPayments invoice page, where you choose the coin: Ethereum (ETH), BNB Smart Chain (BEP20) coins or USDC on Base. Monthly and yearly plans are prepaid for 30 or 365 days and do not renew automatically; lifetime is a single payment. Premium turns on automatically once your payment is confirmed on the network. No crypto? Message us on Telegram (@igfrostt, t.me/igfrostt) and we'll help you pay another way.", "By card through Freemius, our reseller and merchant of record, or with cryptocurrency through a secure NOWPayments invoice page (Ethereum, BNB Smart Chain / BEP20 coins or USDC on Base). By card, monthly and yearly plans renew automatically until you cancel, which you can do any time from your dashboard; with crypto, they are prepaid for 30 or 365 days and never renew by themselves. Lifetime is a single payment either way. Premium turns on automatically once your payment is confirmed.") },
  { q: `How does the ${TRIAL_DAYS}-day trial work?`, a: `Create a free account and confirm your email (or continue with Google): your ${TRIAL_DAYS}-day trial starts by itself. It's linked to the first X account you run the autopilot with. It lasts ${TRIAL_DAYS} days, is completely free, needs no credit card or payment details, and each account and X account can use it once.` },
  { q: "Will the free version stay useful?", a: "Yes. The free plan includes auto follow at the Slow pace (about 100 a day, free forever), sources and core filters, scheduling with up to 10 posts waiting, best time to post, 52 templates, fresh posts to reply to (reply and like by hand), analytics for your latest 30 posts, who followed back, your Growth Score, 7 days of follower history, List follow (50 at a time) and the cleanup scan." },
  { q: "What do I get with Premium?", a: "GrowX AI, the AI Reply Assistant and AI reply buttons on X, unlimited scheduling, evergreen recycling and auto-plug, the Balanced, Turbo and X Premium paces, the smart score and more source types, advanced filters and list import, lists of up to 5,000 for List follow, full analytics with the weekly report, full follower history and quality, VIP alerts, bulk unfollow, automatic cleanup and a workspace per X account." },
  {
    q: "Why is Yearly so much cheaper than Monthly?",
    a: `Yearly is ${yearly.priceLabel} for 365 days, about ${YEARLY_PER_MONTH} a month. Twelve Monthly payments of ${monthly.priceLabel} cost ${formatUsd(save.yearOfMonthlyCents)}, so Yearly keeps ${formatUsd(save.savedCents)} in your pocket (${save.pct}% less). ${byCard("Both are prepaid and never renew by themselves.", "By card, both renew until you cancel; in crypto, both are prepaid and never renew by themselves.")}`,
  },
  { q: "What is the early-bird lifetime price?", a: `Lifetime Premium is ${PRICES.lifetime}, but the first ${PRICES.earlyBirdLimit} people who buy it pay only ${PRICES.earlyBird}. The counter on the Lifetime card shows how many early-bird spots are left; a spot is used only when a payment is fully confirmed. After the ${PRICES.earlyBirdLimit} spots are taken, the regular ${PRICES.lifetime} applies.` },
  {
    q: byCard("What happens when my prepaid period ends?", "What happens when my Premium period ends?"),
    a: byCard(
      "Premium ends on the date shown in your account and you return to the Free plan. Nothing is charged automatically; pay again whenever you want to continue. Lifetime purchases never expire.",
      "With crypto, Premium ends on the date shown in your account and you return to the Free plan: nothing is charged automatically, so pay again whenever you want to continue. A card subscription renews automatically until you cancel it under Card billing on your dashboard; Premium then stays active until the end of the period you paid for. Lifetime purchases never expire.",
    ),
  },
];

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }]),
          webPageLd({ path: "/pricing", name: "GrowX pricing", description: byCard("The GrowX Free plan and Premium for 30 days, 365 days or lifetime, paid in crypto, with a free 14-day trial.", "The GrowX Free plan and Premium monthly, yearly or lifetime, paid by card or in crypto, with a free 14-day trial."), extra: dateModifiedFor("/pricing") }),
          faqLd(faqs),
          // Every plan and the trust strip's rating are on this page.
          softwareLdFor(),
        ]}
      />
      <PageHero eyebrow="Pricing" title={<>Simple pricing. <span className="text-gradient">Free forever.</span></>} aside={<TrialTicket />}>
        Start free, try Premium for {TRIAL_DAYS} days, upgrade when it makes sense.
        <span className="mt-3 block font-semibold text-text">The {TRIAL_DAYS}-day Premium trial is completely free. No credit card needed.</span>
        <span className="mt-3 block text-text-2">
          When you upgrade, Yearly costs <strong className="text-accent-ink">{save.pct}% less</strong> than paying month by month.
        </span>
        <TrustStrip campaign="pricing" className="mt-4" />
        <LastUpdated path="/pricing" />
      </PageHero>

      <Section className="pt-14 sm:pt-16">
        <Container className="space-y-6">
          <div className="reveal mx-auto flex max-w-3xl gap-4 rounded-2xl border border-hairline bg-white px-5 py-4 text-sm text-text-2 shadow-hair sm:items-center">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink ring-1 ring-accent/15 sm:mt-0">
              <IconInfo size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p>
                {byCard(
                  <>
                    <strong className="text-text">Pay with crypto (ETH, BNB Smart Chain / BEP20 or USDC on Base).</strong> You choose the coin on the payment page. Monthly and yearly plans are prepaid and don&apos;t renew automatically. Premium activates once your payment is confirmed.
                  </>,
                  <>
                    <strong className="text-text">Pay by card or with crypto (ETH, BNB Smart Chain / BEP20 or USDC on Base).</strong> By card, monthly and yearly plans renew automatically until you cancel; with crypto they are prepaid and don&apos;t renew. Premium activates once your payment is confirmed.
                  </>,
                )}
              </p>
              {CARD_PAYMENTS_LIVE ? null : (
                <p className="mt-3 flex items-start gap-2.5 rounded-xl bg-accent-soft px-3.5 py-2.5 font-bold text-accent-ink ring-1 ring-accent/25">
                  <IconSend size={17} className="mt-0.5 shrink-0" />
                  <span>
                    No crypto? Don&apos;t worry:{" "}
                    <a href={site.telegram[0].href} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-4 hover:text-accent">
                      message us on Telegram
                    </a>{" "}
                    and we&apos;ll help you pay another way.
                  </span>
                </p>
              )}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {CARD_PAYMENTS_LIVE ? <CardBrandLogos /> : null}
                <CoinLogos />
              </div>
            </div>
          </div>
          <div className="pt-8">
            {/* The plan cards use h3 names; this keeps the outline h1 > h2 > h3. */}
            <h2 className="sr-only">Plans and prices</h2>
            <PricingCards />
          </div>

          {/* What a year of Premium costs each way: real prices only, no countdowns or invented urgency. */}
          <section aria-labelledby="year-cost" className="reveal mx-auto max-w-3xl rounded-3xl border border-hairline bg-white p-6 shadow-hair sm:p-8">
            <h2 id="year-cost" className="text-xl font-extrabold tracking-tight sm:text-2xl">
              What a year of Premium costs
            </h2>
            <p className="mt-1 text-sm text-text-2">Same Premium features on every plan. The only difference is how much you pay for them.</p>
            <ul className="mt-6 space-y-5">
              <li>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">Monthly, 12 payments of {monthly.priceLabel}</span>
                  <span className="font-display text-lg font-extrabold tabular-nums">{formatUsd(save.yearOfMonthlyCents)}</span>
                </div>
                <div aria-hidden="true" className="mt-2 h-3 rounded-full bg-text/25" />
              </li>
              <li>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">Yearly, one payment</span>
                  <span className="font-display text-lg font-extrabold tabular-nums text-accent-ink">{yearly.priceLabel}</span>
                </div>
                <div aria-hidden="true" className="mt-2 h-3 overflow-clip rounded-full bg-surface-2 ring-1 ring-hairline">
                  <div className="bg-brand-deep h-full rounded-full" style={{ width: `${Math.round((100 * (yearly.priceCents ?? 0)) / save.yearOfMonthlyCents)}%` }} />
                </div>
                <p className="mt-1.5 text-sm font-semibold text-accent-ink">
                  You keep {formatUsd(save.savedCents)}, {save.pct}% less than Monthly.
                </p>
              </li>
              <li className="border-t border-hairline pt-5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">Lifetime, one payment</span>
                  <span className="font-display text-lg font-extrabold tabular-nums">
                    {lifetime.priceLabel}
                    <span className="ml-1 text-sm font-semibold text-muted">({lifetime.earlyBird?.priceLabel} for the first 100)</span>
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-text-2">
                  Then <strong className="text-text">$0 every year after</strong>. At the early-bird price it costs about{" "}
                  {monthsOfMonthly(lifetime.earlyBird?.priceCents ?? 0)} months of Monthly.
                </p>
              </li>
            </ul>
            <p className="mt-6 text-xs text-muted">{byCard("Every plan is prepaid in crypto and never renews by itself.", "Card plans renew until you cancel; crypto plans are prepaid and never renew by themselves.")} Try every Premium feature free for {TRIAL_DAYS} days first.</p>
          </section>

          <PlansTable />
        </Container>
      </Section>

      <Section className="bg-surface-2">
        <Container>
          <SectionHeading eyebrow="Compare" title="Free vs Premium" center>
            Premium includes everything in Free.
          </SectionHeading>
          <div className="reveal mt-10 overflow-x-auto rounded-3xl border border-hairline bg-white shadow-hair lg:overflow-visible">
            <table className="w-full border-separate border-spacing-0 text-left text-sm sm:min-w-[36rem] [&_tbody:last-child_tr:last-child>*:first-child]:rounded-bl-3xl [&_tbody:last-child_tr:last-child>*:last-child]:rounded-br-3xl">
              <caption className="sr-only">Free and Premium feature comparison</caption>
              <thead className="bg-white lg:sticky lg:top-16 lg:z-10">
                <tr className="[&>th]:shadow-[inset_0_-1px_0_var(--hairline-strong)]">
                  <th scope="col" className="rounded-tl-3xl bg-white px-5 py-4 font-bold">Feature</th>
                  <th scope="col" className="hidden w-28 bg-white px-5 py-4 text-center font-bold sm:table-cell">Free</th>
                  <th scope="col" className="hidden w-28 rounded-tr-3xl bg-white bg-[linear-gradient(rgb(255_240_241/0.4),rgb(255_240_241/0.4))] px-5 py-4 text-center font-bold text-accent-ink sm:table-cell">Premium</th>
                </tr>
              </thead>
              {featureGroups.map((g) => (
                <tbody key={g.id}>
                  <tr className="bg-tint">
                    <th colSpan={3} scope="colgroup" className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-[inset_3px_0_0_var(--accent)]">
                      {g.title}
                    </th>
                  </tr>
                  {g.features.map((f) => (
                    <tr key={f.id} className="align-top hover:bg-surface-2 [&>*]:border-t [&>*]:border-hairline">
                      <th scope="row" className="px-5 py-4 font-semibold">
                        <span className="flex flex-wrap items-center gap-2">
                          {f.title} <span className="sm:hidden"><TierBadge tier={f.tier} /></span>
                        </span>
                        <span className="mt-1 block text-xs font-normal leading-relaxed text-muted">{f.description}</span>
                      </th>
                      <td className="hidden px-5 py-4 text-center sm:table-cell">
                        {f.tier === "free" ? (
                          <>
                            <IconCheck size={20} className="mx-auto text-ok" />
                            <span className="sr-only">Included</span>
                          </>
                        ) : (
                          <>
                            <span aria-hidden="true" className="text-muted">-</span>
                            <span className="sr-only">Not included</span>
                          </>
                        )}
                      </td>
                      <td className="hidden bg-accent-soft/40 px-5 py-4 text-center sm:table-cell">
                        <IconCheck size={20} className="mx-auto text-accent" />
                        <span className="sr-only">Included</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="FAQ" title="Pricing questions" center />
          <div className="reveal mt-10">
            <Faq items={faqs} />
          </div>
          <p className="mt-6 text-center text-text-2">
            More questions?{" "}
            <Link href="/faq" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              Read the full FAQ
            </Link>
          </p>
          <p className="mt-3 text-center text-text-2">
            Already recommend GrowX to others? Join the free{" "}
            <Link href="/earn" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              affiliate program
            </Link>
            , earn {REFERRAL.commissionBps / 100}% on what they buy, and use it to pay for your own Premium.
          </p>
        </Container>
      </Section>
      <CtaBand campaign="pricing" />
    </>
  );
}

