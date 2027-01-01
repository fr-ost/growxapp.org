import Link from "next/link";
import { TierBadge } from "@/components/feature-lists";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { TrialTicket } from "@/components/conversion/trial-ticket";
import { IconCheck, IconSend } from "@/components/icons";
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
  description: `GrowX is free forever. Premium Yearly is ${yearly.priceLabel}, ${save.pct}% less than paying monthly. Lifetime is ${lifetime.priceLabel} once. Try Premium free for ${TRIAL_DAYS} days, no credit card.`,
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
      <PageHero title="Simple pricing. Free forever." aside={<TrialTicket />}>
        Start free, try Premium for {TRIAL_DAYS} days, upgrade when it makes sense.
        <span className="mt-3 block font-semibold text-text">The {TRIAL_DAYS}-day Premium trial is completely free. No credit card needed.</span>
        <span className="mt-3 block text-text-2">
          When you upgrade, Yearly costs <strong className="text-accent-ink">{save.pct}% less</strong> than paying month by month.
        </span>
        <TrustStrip campaign="pricing" className="mt-4" />
        <LastUpdated path="/pricing" />
      </PageHero>

      <Section className="pt-12 sm:pt-16">
        <Container>
          {/* The plan cards use h3 names; this keeps the outline h1 > h2 > h3. */}
          <h2 className="sr-only">Plans and prices</h2>
          <PricingCards />
          <div className="mt-10 flex flex-col gap-5">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {CARD_PAYMENTS_LIVE ? <CardBrandLogos /> : null}
              <CoinLogos />
            </div>
            <div className="max-w-[76ch] leading-relaxed text-text-2">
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
                <p className="mt-3 flex items-start gap-2.5 font-semibold text-text">
                  <IconSend size={18} className="mt-1 shrink-0 text-accent" />
                  <span>
                    No crypto? Don&apos;t worry:{" "}
                    <a href={site.telegram[0].href} target="_blank" rel="noopener noreferrer" className="text-link">
                      message us on Telegram
                    </a>{" "}
                    and we&apos;ll help you pay another way.
                  </span>
                </p>
              )}
              <p className="mt-3">
                Comparing prices? See our{" "}
                <Link href="/alternatives/circleboom" className="text-link">
                  GrowX vs Circleboom comparison
                </Link>{" "}
                and{" "}
                <Link href="/blog/circleboom-pricing" className="text-link">
                  what every Circleboom plan costs
                </Link>
                .
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* What a year of Premium costs each way: real prices only, no countdowns or invented urgency. */}
      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="What a year of Premium costs">
            Same Premium features on every plan. The only difference is how much you pay for them.
          </SectionHeading>
          <div>
            <ul className="space-y-7">
              <li>
                <Cost name={`Monthly, 12 payments of ${monthly.priceLabel}`} price={formatUsd(save.yearOfMonthlyCents)} />
                <div aria-hidden="true" className="mt-2.5 h-4 rounded-full bg-lane-4" />
              </li>
              <li>
                <Cost name="Yearly, one payment" price={yearly.priceLabel} />
                <div aria-hidden="true" className="mt-2.5 h-4 rounded-full bg-lane-1" style={{ width: `${Math.round((100 * (yearly.priceCents ?? 0)) / save.yearOfMonthlyCents)}%` }} />
                <p className="mt-2.5 font-semibold text-accent-ink">
                  You keep {formatUsd(save.savedCents)}, {save.pct}% less than Monthly.
                </p>
              </li>
              <li className="border-t border-hairline-strong pt-6">
                <Cost name="Lifetime, one payment" price={lifetime.priceLabel} />
                <p className="mt-1 text-text-2">
                  Then <strong className="text-text">$0 every year after</strong>. It costs about {monthsOfMonthly(lifetime.priceCents ?? 0)} months of Monthly.
                </p>
              </li>
            </ul>
            <p className="mt-7 text-sm text-text-2">{byCard("Every plan is prepaid in crypto and never renews by itself.", "Card plans renew until you cancel; crypto plans are prepaid and never renew by themselves.")} Try every Premium feature free for {TRIAL_DAYS} days first.</p>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading title="Free vs Premium">Premium includes everything in Free.</SectionHeading>
          <table className="vs-table mt-10 rounded-3xl border border-hairline-strong">
            <caption className="sr-only">Free and Premium feature comparison</caption>
            <thead className="max-sm:sr-only lg:sticky lg:top-16 lg:z-10">
              <tr>
                <th scope="col" className="rounded-tl-3xl bg-white">Feature</th>
                <th scope="col" className="hidden w-32 bg-white text-center sm:table-cell">Free</th>
                <th scope="col" className="hidden w-32 rounded-tr-3xl text-center sm:table-cell">Premium</th>
              </tr>
            </thead>
            {featureGroups.map((g) => (
              <tbody key={g.id} className="last:[&>tr:last-child>*:first-child]:rounded-bl-3xl last:[&>tr:last-child>*:last-child]:rounded-br-3xl">
                <tr>
                  <th colSpan={3} scope="colgroup" className="border-t border-hairline-strong pb-3 pt-9 text-xl">
                    {g.title}
                  </th>
                </tr>
                {g.features.map((f) => (
                  <tr key={f.id}>
                    <th scope="row">
                      <span className="flex flex-wrap items-center gap-2">
                        {f.title} <span className="sm:hidden"><TierBadge tier={f.tier} /></span>
                      </span>
                      <span className="mt-1 block max-w-[72ch] text-sm font-normal leading-relaxed text-text-2">{f.description}</span>
                    </th>
                    <td className="hidden text-center sm:table-cell">
                      {f.tier === "free" ? (
                        <>
                          <IconCheck size={20} className="mx-auto text-text-2" />
                          <span className="sr-only">Included</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true" className="text-muted">-</span>
                          <span className="sr-only">Not included</span>
                        </>
                      )}
                    </td>
                    <td className="hidden text-center sm:table-cell">
                      <IconCheck size={20} className="mx-auto text-accent" />
                      <span className="sr-only">Included</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container>
          <PlansTable />
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <SectionHeading title="Pricing questions" />
            <p className="mt-5 leading-relaxed text-text-2">
              More questions?{" "}
              <Link href="/faq" className="text-link">
                Read the full FAQ
              </Link>
              .
            </p>
            <p className="mt-3 max-w-md leading-relaxed text-text-2">
              Already recommend GrowX to others? Join the free{" "}
              <Link href="/earn" className="text-link">
                affiliate program
              </Link>
              , earn {REFERRAL.commissionBps / 100}% on what they buy, and use it to pay for your own Premium.
            </p>
          </div>
          <Faq items={faqs} />
        </Container>
      </Section>
      <CtaBand campaign="pricing" />
    </>
  );
}

function Cost({ name, price }: { name: string; price: string }) {
  return (
    <p className="flex items-baseline justify-between gap-3">
      <span className="font-semibold">{name}</span>
      <span className="font-display text-2xl font-extrabold">{price}</span>
    </p>
  );
}
