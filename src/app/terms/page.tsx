import { site } from "@/config/site";
import { LegalPage } from "@/components/legal";
import { pageMetadata } from "@/lib/seo";
import { byCard } from "@/config/payment-copy";
import { TRIAL_DAYS } from "@/config/pricing";
import { PAYOUT_NETWORKS, REFERRAL } from "@/config/referrals";

export const metadata = pageMetadata({
  title: "Terms of Service | GrowX for X (Twitter)",
  description: byCard(
    "Terms of service for GrowX: accounts, the free plan and trial, prepaid Premium plans and payments, the referral program, acceptable use, liability and contact.",
    "Terms of service for GrowX: accounts, the free plan and trial, Premium plans and payments by card or crypto, the referral program, acceptable use and liability.",
  ),
  path: "/terms",
  defaultImage: false,
});

const labels = PAYOUT_NETWORKS.map((n) => n.label);
const networkList = `${labels.slice(0, -1).join(", ")} or ${labels[labels.length - 1]}`;

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" path="/terms" description={metadata.description as string} updated="December 2026">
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
      <p>GrowX uses a freemium model: a Free plan plus paid Premium plans. A {TRIAL_DAYS}-day Premium trial (all Premium features, no credit card, no commitment) starts automatically when a new account is ready (accounts created earlier can start it from the dashboard). It is given once per account and once per X account: it is linked to the first X account you link to GrowX, normally the one you first run the autopilot with, and ends early if that X account has already used a trial with another account. We may change, limit or end trials and may refuse trials where abuse is suspected. A friend who signs up with an accepted referral code gets a {REFERRAL.friendTrialDays}-day Premium trial instead of {TRIAL_DAYS} days, under the same once-per-account and once-per-X-account rules (see section 7).</p>
      <h2>6. Premium and payments</h2>
      {byCard(
        <p>
        Premium plans (monthly, yearly, and lifetime, with a discounted early-bird lifetime price for the first 100 purchases) are paid in advance in cryptocurrency (Ethereum, BNB Smart Chain / BEP20 coins or USDC on Base, as offered on the payment page), processed by NOWPayments. Monthly and yearly plans are prepaid for 30 or 365 days and do not renew automatically; you pay again to continue. Network fees and any taxes are your responsibility. Referral payouts: see section 7. Premium is activated only after the payment provider confirms payment to us. Prices may change for future purchases. See the <a href="/refund-policy">Refund Policy</a> for refunds and the meaning of &quot;lifetime&quot;.
        </p>,
        <p>
          Premium plans (monthly, yearly, and lifetime, with a discounted early-bird lifetime price for the first 100 purchases) can be paid by card through Freemius, our reseller and merchant of record, or in advance in cryptocurrency (Ethereum, BNB Smart Chain / BEP20 coins or USDC on Base, as offered on the payment page), processed by NOWPayments. Card subscriptions (monthly and yearly) renew automatically at the end of each period until you cancel; you can cancel any time from your dashboard, and Premium stays active until the end of the period already paid. Crypto plans are prepaid for 30 or 365 days and do not renew automatically; you pay again to continue. For card payments Freemius is the seller of record, its terms also apply to the purchase, and taxes may be added at checkout. For crypto payments, network fees and any taxes are your responsibility. Referral payouts: see section 7. Premium is activated only after the payment provider confirms payment to us. Prices may change for future purchases. See the <a href="/refund-policy">Refund Policy</a> for refunds and the meaning of &quot;lifetime&quot;.
        </p>,
      )}
      <h2>7. Referral program</h2>
      <p>
        <strong>7.1 Link and code.</strong> Every account has a referral link and code. You can change the code once. We may refuse or remove a
        code that is offensive or misleading or that uses a brand name, including ours.
      </p>
      <p>
        <strong>7.2 Who counts.</strong> A referral counts only for a brand-new account that enters your code when it signs up, or on its dashboard
        within {REFERRAL.attachWindowDays} days of signing up and before it links an X account. Each account can have one referrer, and it never
        changes. You cannot refer yourself, an account with the same email address (including its aliases) or an account created in a browser
        where you have signed in to GrowX.
      </p>
      <p>
        <strong>7.3 The friend&apos;s longer trial.</strong> A friend who signs up with an accepted code gets a {REFERRAL.friendTrialDays}-day
        Premium trial instead of {TRIAL_DAYS} days. A code entered later on the dashboard extends the friend&apos;s trial to{" "}
        {REFERRAL.friendTrialDays} days from its start. The rules of section 5 apply: once per account and once per X account, and the whole
        trial ends early if the first X account the friend links already used a trial with another account.
      </p>
      <p>
        <strong>7.4 Verified referrals and reward days.</strong> A referral is verified when the friend has confirmed their email address and the
        first X account they link to GrowX was never linked to, or used for a trial by, another GrowX account. Linking an X account does not prove
        who owns it (see section 4). For each verified referral you get {REFERRAL.rewardDays} days of Premium, up to {REFERRAL.capDays} days in
        total (the last reward may be shorter). Reward days are used after your current paid plan, trial or gift ends
        {byCard("", ", and they wait while a card subscription keeps renewing")}. If the plan they were waiting behind is refunded, charged back or
        revoked, they move up and start when any other trial, gift or plan you have ends, or from that moment if nothing else covers the
        account. Lifetime accounts earn no days. If the first X account a friend links was already used with
        GrowX, the referral does not count and any commission from that friend is reversed.
      </p>
      <p>
        <strong>7.5 Commission.</strong> You earn {REFERRAL.commissionBps / 100}% of what a referred friend pays, before tax, on purchases they make
        after your code was attached to their account and within {REFERRAL.commissionMonths} months of their sign-up, while the referral counts.
        Commission is rounded down to the cent and counts only US dollar payments. There is no commission on gifts, administrator grants, test
        (sandbox) payments or Premium bought with balance. Commission stays pending for {REFERRAL.pendingDays} days after the payment and then becomes
        available. A refund reverses it in proportion to the amount refunded and a chargeback reverses it fully, also after it became available.
        Your balance can go below zero; later commission repays it first.
      </p>
      <p>
        <strong>7.6 Balance.</strong> Your balance is credit with GrowX, in US dollars. It is not a bank account, earns no interest, cannot be
        transferred to another account and does not expire while your account exists. You can use your available balance to buy Premium Monthly
        or Yearly at the regular price when it covers the full price
        {byCard("", " (not while a card subscription renews automatically)")}. Lifetime accounts cannot buy Premium with balance. Premium bought
        with balance is a one-time purchase and final: it is not refunded and earns no commission.
      </p>
      <p>
        <strong>7.7 Payouts.</strong> You can withdraw your available balance from ${REFERRAL.minWithdrawalCents / 100}, with one open request at a
        time, on one of these networks: {networkList}. You are responsible for the receiving address and network: blockchain transfers
        cannot be reversed, and funds sent to a wrong address or network are lost. Requests are reviewed and paid by hand. The first payout to a
        new address waits {REFERRAL.newAddressHoldHours} hours. We pay the network fee, so you receive the full amount. You can cancel a request
        until we start paying it; a payout being processed can no longer be canceled. We may reject a request with a reason, and the amount then
        returns to your balance.
      </p>
      <p>
        <strong>7.8 Sharing.</strong> When you share your link, say that you get a reward if people join. Do not spam (unsolicited messages, mass
        mentions or replies, fake reviews). Do not promise followers, growth or income. Do not suggest that GrowX is X (Twitter) or is affiliated
        with it, and do not run ads on GrowX brand terms.
      </p>
      <p>
        <strong>7.9 Abuse.</strong> If we find self-referrals, multiple or fake accounts, scripted sign-ups, spam or a breach of section 7.8, we may
        cancel referrals, take back reward days, reverse commission, cancel balances, refuse payouts and close the account.
      </p>
      <p>
        <strong>7.10 What the person who referred you sees.</strong> If you sign up with someone&apos;s referral link or code, they can see a masked
        version of your email address, the dates you joined and were verified, your referral status and the total commission they earned. They
        never see what you bought, amounts per purchase, refunds or your X account. If they referred few people, that total can reveal that you
        made a purchase. See the <a href="/privacy">Privacy Policy</a>.
      </p>
      <p>
        <strong>7.11 Taxes.</strong> You are responsible for any taxes on commission you earn.
      </p>
      <p>
        <strong>7.12 Changes and program end.</strong> Rates, reward days and limits may change for future purchases and referrals, with notice on
        this page. Commission you have already earned is not reduced by such a change (refunds, chargebacks and section 7.9 still apply). If we end
        the program, we will announce it on this page at least 30 days ahead; during the notice period pending commission still becomes available
        and payouts of at least ${REFERRAL.minWithdrawalCents / 100} stay possible.
      </p>
      <p>
        <strong>7.13 Deletion and suspension.</strong> Withdraw your available balance before you ask us to delete your account: a balance left on
        a deleted account is forfeited, and an open payout request is finished or rejected first. Balance and payout records are kept for
        accounting after deletion. While an account is suspended, no payouts are sent and no balance purchases can be made.
      </p>
      <h2>8. Acceptable use</h2>
      <p>Do not abuse the service, attempt to bypass plan limits, interfere with the API, or use GrowX for spam or unlawful activity.</p>
      <h2>9. Disclaimer and liability</h2>
      <p>GrowX is provided &quot;as is&quot; without warranties of any kind, to the extent permitted by law. To the extent permitted by law, our total liability for any claim is limited to the amount you paid for GrowX in the 12 months before the claim, and we are not liable for indirect or consequential loss, including loss of followers, reach or access to your X account.</p>
      <h2>10. Governing law</h2>
      <p>These terms are governed by the laws of Bangladesh. Courts in Rajshahi, Bangladesh have jurisdiction, without limiting any mandatory consumer rights you have where you live.</p>
      <h2>11. Changes and contact</h2>
      <p>We may update these terms; material changes will be announced. Contact: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p>
    </LegalPage>
  );
}
