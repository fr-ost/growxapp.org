import { site } from "@/config/site";
import { LegalPage } from "@/components/legal";
import { pageMetadata } from "@/lib/seo";
import { byCard } from "@/config/payment-copy";

export const metadata = pageMetadata({
  title: "Terms of Service",
  description: byCard(
    "Terms of service for GrowX: accounts, the free plan and trial, prepaid Premium plans and payments, acceptable use, liability and how to reach us.",
    "Terms of service for GrowX: accounts, the free plan and trial, Premium plans and payments by card or crypto, acceptable use, liability and how to reach us.",
  ),
  path: "/terms",
  defaultImage: false,
});

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" path="/terms" description={metadata.description as string} updated="November 2026">
      <h2>1. Who we are</h2>
      <p>GrowX is provided by {site.legalName}, {site.legalAddress}. These terms cover the GrowX website, accounts and the GrowX Chrome extension.</p>
      <h2>2. Not affiliated with X</h2>
      <p>GrowX is independent and is not affiliated with, endorsed by or sponsored by X Corp. &quot;X&quot; and &quot;Twitter&quot; belong to their owners.</p>
      <h2>3. Your responsibility</h2>
      <p>
        GrowX acts on your X account at your request. You are responsible for following X&apos;s rules and applicable
        law. Automation carries risk, including warnings, limits or suspension by X. We do not guarantee any outcome,
        follower count or follow-back rate.
      </p>
      <h2>4. Accounts</h2>
      <p>You must provide accurate information and keep your credentials secure. Entering an X username does not prove ownership and grants no rights over that X account.</p>
      <p>
        You can sign in with your email and a password or with Continue with Google. Both lead to the same GrowX account when they use the
        same email address, and the same plan, trial and device rules apply. If you use Google sign-in, Google shares your Google
        account&apos;s name, email address and profile picture with GrowX through Supabase Auth, used only for your GrowX account (see
        the <a href="/privacy">Privacy Policy</a>).
      </p>
      <h2>5. Free plan and trial</h2>
      <p>GrowX uses a freemium model: a Free plan plus paid Premium plans. A 14-day Premium trial (all Premium features, no credit card, no commitment) starts automatically when a new account is ready (accounts created earlier can start it from the dashboard). It is given once per account and once per X account: it is linked to the first X account you link to GrowX, normally the one you first run the autopilot with, and ends early if that X account has already used a trial with another account. We may change, limit or end trials and may refuse trials where abuse is suspected.</p>
      <h2>6. Premium and payments</h2>
      {byCard(
        <p>
        Premium plans (monthly, yearly, and lifetime, with a discounted early-bird lifetime price for the first 100 purchases) are paid in advance in cryptocurrency (Ethereum, BNB Smart Chain / BEP20 coins or USDC on Base, as offered on the payment page), processed by NOWPayments. Monthly and yearly plans are prepaid for 30 or 365 days and do not renew automatically; you pay again to continue. Network fees and any taxes are your responsibility. Premium is activated only after the payment provider confirms payment to us. Prices may change for future purchases. See the <a href="/refund-policy">Refund Policy</a> for refunds and the meaning of &quot;lifetime&quot;.
        </p>,
        <p>
          Premium plans (monthly, yearly, and lifetime, with a discounted early-bird lifetime price for the first 100 purchases) can be paid by card through Freemius, our reseller and merchant of record, or in advance in cryptocurrency (Ethereum, BNB Smart Chain / BEP20 coins or USDC on Base, as offered on the payment page), processed by NOWPayments. Card subscriptions (monthly and yearly) renew automatically at the end of each period until you cancel; you can cancel any time from your dashboard, and Premium stays active until the end of the period already paid. Crypto plans are prepaid for 30 or 365 days and do not renew automatically; you pay again to continue. For card payments Freemius is the seller of record, its terms also apply to the purchase, and taxes may be added at checkout. For crypto payments, network fees and any taxes are your responsibility. Premium is activated only after the payment provider confirms payment to us. Prices may change for future purchases. See the <a href="/refund-policy">Refund Policy</a> for refunds and the meaning of &quot;lifetime&quot;.
        </p>,
      )}
      <h2>7. Acceptable use</h2>
      <p>Do not abuse the service, attempt to bypass plan limits, interfere with the API, or use GrowX for spam or unlawful activity.</p>
      <h2>8. Disclaimer and liability</h2>
      <p>GrowX is provided &quot;as is&quot; without warranties of any kind, to the extent permitted by law. To the extent permitted by law, our total liability for any claim is limited to the amount you paid for GrowX in the 12 months before the claim, and we are not liable for indirect or consequential loss, including loss of followers, reach or access to your X account.</p>
      <h2>9. Governing law</h2>
      <p>These terms are governed by the laws of Bangladesh. Courts in Rajshahi, Bangladesh have jurisdiction, without limiting any mandatory consumer rights you have where you live.</p>
      <h2>10. Changes and contact</h2>
      <p>We may update these terms; material changes will be announced. Contact: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p>
    </LegalPage>
  );
}
