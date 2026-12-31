import type { ReactNode } from "react";
import { PLAN_LENGTH, PLAN_SUMMARY, TRIAL_DAYS, getTier, pricingTiers } from "@/config/pricing";
import { byCard } from "@/config/payment-copy";

/** One plan. On a phone the row is a small block, so each value carries its column's name (.plans-table in globals.css). */
function PlanRow({ name, price, length, renews, gets }: { name: string; price: ReactNode; length: string; renews: string; gets: string }) {
  return (
    <tr>
      <th scope="row">{name}</th>
      <td data-label="Price (USD)">{price}</td>
      <td data-label="Length">{length}</td>
      <td data-label="Renews by itself?">{renews}</td>
      <td data-label="What you get">{gets}</td>
    </tr>
  );
}

/**
 * Every plan and price as plain HTML (the same tiers and text as the JSON-LD offers: src/config/pricing.ts), so people
 * and machines read the same facts: price, length, renewal, what you get, the trial and how payment works.
 */
export function PlansTable() {
  return (
    <section aria-labelledby="plans-table-h">
      <h2 id="plans-table-h" className="text-section font-extrabold">
        Every plan at a glance
      </h2>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-text-2">
        {byCard("Premium plans are prepaid in crypto and never renew by themselves.", "Pay by card (monthly and yearly renew until you cancel) or prepay in crypto (never renews by itself).")} The {TRIAL_DAYS}-day Premium trial is free, with no credit card.
      </p>
      <table className="plans-table mt-9">
        <caption className="sr-only">GrowX plans, prices, length, renewal and what each includes</caption>
        <thead>
          <tr>
            <th scope="col">Plan</th>
            <th scope="col">Price (USD)</th>
            <th scope="col">Length</th>
            <th scope="col">Renews by itself?</th>
            <th scope="col">What you get</th>
          </tr>
        </thead>
        <tbody>
          <PlanRow name={getTier("FREE").name} price={getTier("FREE").priceLabel} length={PLAN_LENGTH.FREE} renews="No payment" gets={PLAN_SUMMARY.FREE} />
          <PlanRow
            name="Premium trial"
            price="$0"
            length={`${TRIAL_DAYS} days`}
            renews="No, and no credit card"
            gets={`Every Premium feature for ${TRIAL_DAYS} days, once per account and once per X account.`}
          />
          {pricingTiers
            .filter((t) => t.priceCents)
            .map((t) => (
              <PlanRow
                key={t.id}
                name={t.name}
                price={
                  <>
                    {t.priceLabel} <span className="text-muted">{t.cadence}</span>
                  </>
                }
                length={PLAN_LENGTH[t.id]}
                renews={t.interval === "once" ? "No, one payment" : byCard("No, prepaid", "By card, until you cancel. Crypto: no, prepaid")}
                gets={PLAN_SUMMARY[t.id]}
              />
            ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm text-text-2">
        {byCard("Payment: crypto (ETH, BNB Smart Chain / BEP20 or USDC on Base) through NOWPayments.", "Payment: card through Freemius, our reseller, or crypto (ETH, BNB Smart Chain / BEP20 or USDC on Base) through NOWPayments.")} Premium starts once the payment is confirmed.
      </p>
    </section>
  );
}
