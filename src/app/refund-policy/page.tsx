import { PRICES } from "@/config/site-facts";
import { site } from "@/config/site";
import { LegalPage } from "@/components/legal";
import { pageMetadata } from "@/lib/seo";
import { byCard } from "@/config/payment-copy";

export const metadata = pageMetadata({
  title: "Refund Policy | GrowX for X (Twitter)",
  description: byCard(
    "How refunds, cancellations and chargebacks work for GrowX Premium plans, which are prepaid in crypto and never renew by themselves. Updated December 2026.",
    "How refunds, cancellations and chargebacks work for GrowX Premium, paid by card through Freemius or prepaid in crypto. Updated December 2026.",
  ),
  path: "/refund-policy",
  defaultImage: false,
});

export default function RefundPolicyPage() {
  return (
    <LegalPage title="Refund Policy" path="/refund-policy" description={metadata.description as string} updated="December 2026">
      <p>This policy explains how refunds and cancellations work for GrowX Premium.</p>
      <h2>1. Plans covered</h2>
      <p>
        Monthly ({PRICES.monthly}), yearly ({PRICES.yearly}), lifetime ({PRICES.lifetime}, or {PRICES.earlyBird} for the first {PRICES.earlyBirdLimit} buyers). The free plan and the {PRICES.trialDays}-day trial cost
        nothing and need no refund.
      </p>
      <h2>2. Cancelling</h2>
      {byCard(
        <p>Monthly and yearly plans are prepaid and never renew automatically, so there is nothing to cancel: Premium simply ends when the period you paid for ends.</p>,
        <p>
          Card subscriptions (monthly and yearly) renew automatically until you cancel. Cancel any time under Card billing on your dashboard: nothing more is charged, and Premium stays active until the end of the period already paid. Crypto plans are prepaid and never renew automatically, so there is nothing to cancel: Premium simply ends when the period you paid for ends.
        </p>,
      )}
      <h2>3. Refund requests</h2>
      <p>
        You can ask for a refund within 14 days of a purchase (a monthly, yearly or lifetime purchase), if you have not used Premium extensively in that time. After the window, refunds are at our discretion unless the law where you live says otherwise. To request a refund, email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> from your account email with your order details.
      </p>
      <h2>{byCard("4. Crypto payments", "4. Card and crypto payments")}</h2>
      {byCard(
        null,
        <p>Card payments are sold and processed by Freemius, our reseller and merchant of record. Approved refunds of card payments go back to the original payment method through Freemius.</p>,
      )}
      <p>
        Crypto plans are prepaid for a fixed period (30 days monthly, 365 days yearly) and do not renew automatically. Blockchain
        transactions cannot be reversed, so crypto refunds, where granted, are made manually in the same asset, minus network fees, to an address you provide. If you underpay, overpay, pay after the payment window or send the wrong asset or network, contact support with your transaction ID.
      </p>
      <h2>5. What happens to access after a refund</h2>
      <p>A full refund or a chargeback ends Premium access for that purchase. A partial refund does not end access. Refunded early-bird purchases do not free the early-bird spot for someone else.</p>
      <h2>6. Payments we could not activate</h2>
      <p>If a payment arrives that cannot be activated automatically (for example the limited offer sold out while you were paying), we will refund it in full.</p>
      <h2>7. Chargebacks</h2>
      <p>Please contact us before disputing a charge so we can fix it quickly. A chargeback revokes access for that purchase.</p>
      <h2>8. Lifetime plans</h2>
      <p>&quot;Lifetime&quot; means access to GrowX Premium for as long as GrowX Premium is offered. It is not a promise to support the product forever, and it covers the Premium features of the product as it exists over time. If we ever discontinue Premium, we will give reasonable notice.</p>
      <h2>9. Affiliate commission and balance</h2>
      <p>
        A refund or chargeback reverses the affiliate commission earned on that purchase. Premium bought with an affiliate balance is a one-time
        purchase and final. See section 7 of the <a href="/terms">Terms of Service</a> for the affiliate program.
      </p>
      <h2>10. Contact</h2>
      <p><a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a></p>
    </LegalPage>
  );
}
