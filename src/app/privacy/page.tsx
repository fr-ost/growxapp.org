import { site } from "@/config/site";
import { LegalPage } from "@/components/legal";
import { pageMetadata } from "@/lib/seo";
import { byCard } from "@/config/payment-copy";
import { REFERRAL } from "@/config/referrals";
import { EXTENSION_KIND } from "@/config/site-facts";

export const metadata = pageMetadata({
  title: "Privacy Policy | GrowX for X (Twitter)",
  description: "How the GrowX website handles personal data: what it collects and what it doesn't, the providers it uses, how long data is kept and your rights.",
  path: "/privacy",
  defaultImage: false,
});

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" path="/privacy" description={metadata.description as string} updated="January 2027">
      <p>
        This policy describes how the GrowX website handles personal data. The GrowX {EXTENSION_KIND} has its own
        privacy policy inside the extension; this page covers the website, the optional account system and the
        extension&apos;s optional usage data summarised below.
      </p>
      <h2>Who is responsible</h2>
      <p>{site.legalName}, {site.legalAddress}. Contact: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p>
      <h2>What the website collects</h2>
      <ul>
        <li>Account data: your email address and a password hash or Google sign-in identifier, handled by Supabase Auth.</li>
        <li>
          If you use Continue with Google: Google shares your Google account&apos;s name, email address and profile picture with
          GrowX through Supabase Auth. GrowX uses them only for your GrowX account (to sign you in and to link the sign-in to the
          account with the same email address) and, for the email address, to send you <a href="#emails">emails from GrowX</a>. GrowX asks
          Google only for this basic profile: it never receives your Google password and gets no access to your Gmail, Drive or contacts.
        </li>
        <li>An X username: one you enter or link yourself, or the X account GrowX links the first time you press Start with Premium. It is self-reported and is not verified as belonging to you.</li>
        <li>Trial records: when a trial started and when it ends.</li>
        <li>Subscription and payment records (plan, status, amount, currency, provider reference IDs). We never ask for private keys or seed phrases; for referral payouts we store only the receiving address you enter. Blockchain transactions are public by nature.</li>
        <li>
          Referral records, if you use the affiliate program: your referral code, who referred you and when, your referral status, the
          commission you earned (and Premium days earned before the program became commission only), your balance and its history, and your
          payout requests (amount, network, receiving address and transaction hash).
        </li>
        <li>Technical data such as IP address and request logs processed by the hosting provider.</li>
        <li>
          Your country: when you use the website or the extension while signed in, our hosting provider tells us which country
          the connection comes from, looked up from the IP address. We keep only the two-letter country code with your account
          (not the IP address, region or city). Only GrowX administrators see it, to understand where users are and to help
          with support and abuse prevention. It is deleted with your account.
        </li>
      </ul>
      <h2>What the website does not collect</h2>
      <ul>
        <li>Your X password or X login. GrowX does not use X OAuth.</li>
        <li>Your X follow lists, queue, sources or settings. In the extension these stay in your browser storage.</li>
      </ul>
      <h2>Optional usage data from the extension</h2>
      <p>
        The extension can send two kinds of usage data to our telemetry server, and both can be turned off in its settings:
      </p>
      <ul>
        <li>
          <strong>Anonymous usage counts</strong> (the &ldquo;Share anonymous usage stats&rdquo; setting): a random install id, the extension
          version and coarse counts, with nothing about your X account. If this setting is on, uninstalling the extension also sends that random
          id and version once.
        </li>
        <li>
          <strong>Feature usage, only if you say yes</strong>: the extension asks once. Only if you answer &ldquo;Share
          feature usage&rdquo;, and only while anonymous usage stats are also on, it sends events such as a page being opened, the autopilot
          starting or stopping, a post being scheduled or the AI writer being used. Our server checks each event against a fixed list and
          passes it to GrowX&apos;s Google Analytics 4 property. Events carry only the event name and fixed categories or rounded numbers (version,
          operating system, page, result, a reason category, a duration or count range), the same random install id and a session number. If
          you are signed in to a GrowX account, a one-way scrambled form of the account&apos;s internal id (never your email) and your plan type
          are included.
        </li>
      </ul>
      <p>
        This data never includes your X handle or account, who you follow, your sources or lists, any post, draft, reply, AI prompt or answer,
        your email or password, tokens, cookies, links or the pages you visit. Until you answer, feature-usage events wait on your computer only
        (at most 3 days); &ldquo;No thanks&rdquo; deletes them unsent. Turning either setting off stops sending and deletes anything waiting.
      </p>
      <h2 id="growx-ai">GrowX AI: on your computer by default, another AI service only if you choose it</h2>
      <p>
        By default GrowX AI runs on your computer, using the AI model built into the browser. What you write, the posts you ask it to answer and
        what it writes back never leave your computer through GrowX, and there is no API key and no AI server. For a language the model does not
        know, your browser&apos;s own translator turns the text into English and the answer back, also on your computer. Your browser downloads the
        model, and the translator for a language, once when you choose to. That download is between you and your browser&apos;s maker.
      </p>
      <p>
        OpenAI, Anthropic and DeepSeek are used only if you pick one of them in the extension&apos;s Settings and add your own API key from that
        service (OpenAI since version 2.6.1, Anthropic and DeepSeek since version 2.8.5). Then each request you start goes from the extension
        straight to the service you picked, and to no other, with your key: OpenAI (api.openai.com), Anthropic (api.anthropic.com) or DeepSeek
        (api.deepseek.com). Depending on what you ask for, it contains:
      </p>
      <ul>
        <li>the topic or text you asked about;</li>
        <li>your niche and voice from Settings, AI writer;</li>
        <li>
          for a reply: the post you are replying to, its author&apos;s username, the post it quotes or answers, its pictures (OpenAI gets
          links and opens them on X&apos;s image server; Anthropic and DeepSeek get small copies from GrowX), and the replies you sent recently and
          the drafts you passed over, so that GrowX AI does not repeat itself;
        </li>
        <li>
          while <strong>Write like me</strong> is on (since version 2.6.4, on by default): up to 6 posts or replies you wrote yourself on the X
          account you are using, as examples of how you write. GrowX already keeps your posts on your computer for Analytics. Turn the switch off in
          Settings, AI writer and none are sent;
        </li>
        <li>for the weekly summary and the AI Growth Coach: only your numbers.</li>
      </ul>
      <p>
        The service handles these requests under its own terms and privacy policy, which also say how long it keeps them, and bills your account
        there. None of it goes to GrowX or this website. The extension asks OpenAI not to store them; Anthropic and DeepSeek offer no such switch
        for a request. DeepSeek says in its privacy policy that it stores data in China and may use it to improve its models, and how to opt out.
      </p>
      <p>
        When you save a key, the extension checks it with its service first. Your keys stay in the extension&apos;s own storage on your computer.
        Each key is only sent to its own service, and is never synced, included in a backup or part of the usage data above.
      </p>
      <h2>New follower DM and Auto follow back (since versions 2.6.2 and 2.6.3)</h2>
      <p>
        These are off until you turn them on in the extension. Your welcome message, the people GrowX messaged or followed back, and these
        settings stay in your browser. Messages and follow-backs go from your own X account through x.com in your browser. Nothing about them
        is sent to GrowX or this website.
      </p>
      <h2>Newer features (since versions 2.7.0 and 2.8.0)</h2>
      <p>
        <strong>First 2 hours</strong> reads the replies to your own new posts for two hours after they go out. The replies are deleted after a
        day, and one line of totals per post stays for your last 30 posts.
      </p>
      <p>
        <strong>Rising in your niche</strong> reads the latest posts of the accounts you watch and X&apos;s search for the topics you follow.
        Posts are deleted after two days.
      </p>
      <p>
        <strong>Account Health</strong> opens X&apos;s own monthly report about your account and reads it. The reports stay in your browser and are
        part of a backup file you make.
      </p>
      <p>
        <strong>Scheduled posts (Premium)</strong>: while &ldquo;Let X send scheduled posts&rdquo; is on, GrowX hands your scheduled posts to
        X&apos;s own scheduler. X then has the text and images before the post goes out. GrowX removes the post there when you change or delete it.
      </p>
      <p>
        If you are signed in to a GrowX account, the X username you link is sent to this website. The first time you press Start with Premium and
        no X account is linked yet, GrowX links the X account you are using by itself.
      </p>
      <p>
        The new features above work between your browser and x.com. What they read and write is not sent to GrowX or this website. If you use
        OpenAI, Anthropic or DeepSeek with your own key, the reply you answer and your post, or the post you write your own take on, go to that
        service for that request.
      </p>
      <h2>The first start (since version 2.8.5)</h2>
      <p>
        At the first start GrowX asks what your account is about. It then uses X&apos;s own people search for that topic, or looks up the account
        you name, to find accounts to begin with. Your answer is kept in your browser, and GrowX AI, the post ideas and Rising in your niche use
        it too. The search happens on x.com. Your answer is not sent to GrowX or this website. If you use OpenAI, Anthropic or DeepSeek with your
        own key, the topic can be part of what goes to that service for a request.
      </p>
      <h2>TwitterScore (removed in version 2.5.2)</h2>
      <p>
        Version 2.5.1 of the extension could show your own account&apos;s TwitterScore (from twitterscore.io) on its Home page, sending only your
        X username, and only after you allowed it. Version 2.5.2 removed this feature: the extension no longer contacts twitterscore.io.
      </p>
      <h2>Why we use data</h2>
      <ul>
        <li>To provide sign-in, your dashboard and plan information.</li>
        <li>To limit each account to one free trial and prevent abuse.</li>
        <li>To run the affiliate program, pay commission and prevent referral abuse.</li>
        <li>To process purchases, issue access and handle refunds and support.</li>
        <li>To send you emails about your account.</li>
        <li>
          If you tick the box when you sign up or on your dashboard, we use your email address to send you GrowX tips and offers through
          Resend, and we keep the date you agreed. You can unsubscribe at any time.
        </li>
      </ul>
      <h2 id="emails">Emails from GrowX</h2>
      <p>We may send two kinds of email to the address of your GrowX account:</p>
      <ul>
        <li>
          <strong>Emails about your account</strong>, for example to confirm your address, reset your password or answer your question, or to tell
          you something important about your account or a purchase.
        </li>
        <li>
          <strong>The GrowX newsletter</strong>, with tips and offers. You get it only if you ticked the box &ldquo;Send me GrowX tips and offers by
          email&rdquo; when you signed up or on your dashboard. The box starts empty, and GrowX works the same without it. You can stop the newsletter
          at any time with the unsubscribe link in every newsletter, or by writing to{" "}
          <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>. Your account and plan stay the same, and we remember your choice so that
          you do not get it again.
        </li>
      </ul>
      <h2>Affiliate program</h2>
      <p>
        If you sign up with someone&apos;s referral link or code, the person who invited you can see a masked version of your email address, the
        dates you joined and were verified, your referral status and the total commission they earned. They never see what you bought, amounts
        per purchase, refunds or your X account. If they referred few people, that total can reveal that you made a purchase.
      </p>
      <p>
        To prevent referral abuse we use the referral records, the gx_seen cookie (short one-way tokens of the accounts signed in on this browser,
        kept one year), a comparison of normalized email addresses (for example, ignoring dots and +tags in Gmail addresses) and whether referred
        accounts are active later. GrowX administrators can see the full referral records, including which X account verified a referral, to
        review payouts and abuse.
      </p>
      <p>
        For referral payouts we store the receiving address, the network and the transaction hash. We never ask for private keys or seed phrases.
      </p>
      <h2>Service providers</h2>
      <p>
        Supabase (database and authentication), Vercel (hosting) and Cloudflare (the extension&apos;s telemetry server) process data on our behalf. Google receives the extension&apos;s feature-usage events only if you opted in, through Google Analytics. Google processes
        sign-in data if you use Google sign-in, and advertising measurement data through the Google tag (see Cookies). NOWPayments processes crypto payments; it receives the data needed to take payment and send us only payment status and reference IDs.
        {byCard(
          "",
          " Freemius, our reseller and merchant of record, processes card payments: it receives your email address and the card and billing details you enter on its checkout (we never see card details), and sends us the purchase, subscription and payment status.",
        )}{" "}
        Resend sends the GrowX newsletter for us: it gets your email address, remembers who unsubscribed, and may tell us whether a newsletter was
        opened or a link in it was clicked. These providers may process data outside your country.
      </p>
      <h2>Retention and your rights</h2>
      <p>
        We keep account data while your account exists. Payment, balance and payout records are kept as long as accounting and the law need them
        (typically up to 7 years for payment records). Depending on where you live you may have rights to access, correct or delete your data. You
        can remove GrowX&apos;s access to your Google account at any time in your Google Account settings
        (<a href="https://myaccount.google.com/connections">myaccount.google.com/connections</a>); your GrowX account stays, and you
        can still sign in with your email after setting a password.
      </p>
      <h2 id="delete-account">Deleting your account</h2>
      <p>
        To delete your account, email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> from the address on your account. We then
        delete the account and its data from our database for good: your sign-in, email address, profile and country, your plan, trial and gifts,
        and your linked X accounts and their history. We also take your address off the newsletter list. Your plan ends, and this cannot be undone.
      </p>
      <p>What we keep:</p>
      <ul>
        <li>Records of your payments and refunds, for accounting, without your email address.</li>
        <li>
          If you used the affiliate program: your commission, balance and payout records, for accounting (a payout record includes the receiving
          address and transaction hash), and your referral code, so that nobody else can take it.
        </li>
        <li>The X username that used the free trial and the dates of that trial, no longer tied to an account, so that it cannot get a second one.</li>
        <li>Log entries, for example that a gift was given or that the account was deleted. They name you only by an internal number.</li>
      </ul>
      <p>
        The payment companies named above keep their own records of your payments. Usage data the extension sent is not deleted with the account; it
        holds no email address and no X account.
      </p>
      <h2 id="cookies">Cookies</h2>
      <p>
        <strong>Always on.</strong> The website uses strictly necessary cookies to keep you signed in, and gx_consent, which holds your cookie choice for
        6 months. After your first sign-in with Google it also sets one short-lived first-party cookie (gx_new_signup, no personal data, gone within
        10 minutes) so the new account can be counted like an email sign-up; it is deleted as soon as it has been read. If you open a GrowX referral link
        (or a GrowX page with a ref code in its address), it sets gx_ref, which holds only the referral code from that link, for {REFERRAL.cookieDays} days.
        When you are signed in it sets gx_seen, which holds up to {REFERRAL.seenMax} short one-way tokens of the GrowX accounts signed in on this browser
        (never an email address), for one year, so that people cannot refer themselves.
      </p>
      <p>
        <strong>Advertising.</strong> The Google tag (Google Ads) measures the results of our advertising, for example whether a visit from an ad led to a
        sign-up, a purchase or a click on an install button. Google may set advertising cookies (such as _gcl_au) and receive technical data such as your
        IP address, browser and the pages you visit; see{" "}
        <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>. When you arrive from an
        ad, your browser also remembers the ad&apos;s source and campaign name until you close the tab (session storage). They are added to the store link you
        click, so we can see which ads lead to installs; they do not identify you.
      </p>
      <p>
        <strong>Analytics.</strong> Vercel Web Analytics counts page visits and clicks on install buttons without cookies. Google Tag Manager loads the
        analytics and advertising tags we use and follows your choice for each.
      </p>
      <p>
        <strong>Your choice.</strong> In the European Economic Area, the United Kingdom and Switzerland, advertising and analytics stay off until you allow
        them. To know whether to ask, the website looks at the country your connection comes from and does not store it. Elsewhere they are on unless you turn
        them off. Everyone can change or withdraw their choice at any time with <strong>Cookie settings</strong> at the bottom of every page. You can also
        limit ad personalisation at <a href="https://adssettings.google.com">adssettings.google.com</a>. The website works the same without these cookies.
      </p>
      <h2>Changes</h2>
      <p>We will update this policy when our practices change and show the date above.</p>
    </LegalPage>
  );
}
