import { TRIAL_DAYS, formatUsd, getTier } from "@/config/pricing";
import { CURRENT_VERSION } from "@/content/releases";
import { byCard } from "@/config/payment-copy";
import { PAYOUT_NETWORKS, REFERRAL, commissionCents } from "@/config/referrals";
import { site } from "@/config/site";
import { AI_LANGUAGE_COUNT, APP_LANGUAGE_COUNT, BROWSERS, BROWSER_SUPPORT_ANSWER, CWS_URL, EDGE_STORE_URL, GROWX_SAFE_ANSWER, HAS_EDGE, INSTALL_FROM, OFFLINE_POSTS_ANSWER, PRICES, SLOT_FACTS, STORE_NAME, TEMPLATE_LANGUAGE_COUNT } from "@/config/site-facts";

/**
 * The /faq page: every common question in one place, grouped by topic. Answers are plain text (they are also
 * rendered as FAQPage structured data) and must match docs/PRODUCT_FACTS.md, the pricing page and the refund
 * policy. `more` adds a link under the answer on the page only.
 */
export interface FaqItem {
  q: string;
  a: string;
  more?: { href: string; label: string };
}

export interface FaqGroup {
  id: string;
  title: string;
  items: FaqItem[];
}

const referralPct = REFERRAL.commissionBps / 100;
const yearly = getTier("PRO_YEARLY");
const minWithdrawal = `$${REFERRAL.minWithdrawalCents / 100}`;
const payoutLabels = PAYOUT_NETWORKS.map((n) => n.label);
const payoutNetworks = `${payoutLabels.slice(0, -1).join(", ")} or ${payoutLabels[payoutLabels.length - 1]}`;

export const faqGroups: FaqGroup[] = [
  {
    id: "getting-started",
    title: "Getting started",
    items: [
      {
        q: "What is GrowX?",
        a: `GrowX is an extension for ${BROWSERS} that brings the main X (Twitter) growth jobs into one dashboard: smart auto follow, a post and thread scheduler, the GrowX AI writer, post analytics, an unfollower tracker, an AI Reply Assistant and cleanup tools for non-followers and inactive accounts.`,
        more: { href: "/features", label: "See all features" },
      },
      {
        q: "How do I install GrowX?",
        a: `Install GrowX from ${INSTALL_FROM} on a computer, open x.com in the same browser profile and sign in to your X account as usual. A setup wizard then walks you through choosing sources, a pace and your posting slots. It takes about five minutes.`,
        more: { href: "/how-it-works", label: "How it works, step by step" },
      },
      {
        q: "Which browsers does GrowX work on?",
        a: BROWSER_SUPPORT_ANSWER,
      },
      {
        q: "Do I need a GrowX account?",
        a: `A free account on growxapp.org starts your ${TRIAL_DAYS}-day Premium trial by itself, and is where you link X accounts, buy Premium and see your invoices. Signing up takes a minute with your email and a password.`,
        more: { href: "/signup", label: "Create a free account" },
      },
      {
        q: "What languages is GrowX available in?",
        a: `The extension is available in ${APP_LANGUAGE_COUNT} languages: English, Spanish, Portuguese (Brazil), French, German, Italian, Dutch, Polish, Turkish, Russian, Ukrainian, Arabic, Hindi, Indonesian, Filipino, Vietnamese, Thai, Japanese, Korean and Chinese (Simplified and Traditional). GrowX uses your browser's language by itself, and you can pick another one in Settings, Appearance. Your own posts are never translated.`,
        more: { href: "/whats-new", label: `What's new in ${CURRENT_VERSION}` },
      },
      {
        q: "Is GrowX made by X or Twitter?",
        a: "No. GrowX is an independent product built by Shahriar Ahmed. It is not affiliated with or endorsed by X Corp.",
        more: { href: "/about", label: "About GrowX" },
      },
      {
        q: "Is this the same GrowX as other apps with that name?",
        a: `No. ${site.disambiguation} Other products use the name too, and one of them is also a Chrome extension for X. This one is listed as "${STORE_NAME}" on the [Chrome Web Store](${CWS_URL})${HAS_EDGE ? ` and on [Microsoft Edge Add-ons](${EDGE_STORE_URL})` : ""}.`,
      },
    ],
  },
  {
    id: "pricing",
    title: "Pricing and payments",
    items: [
      {
        q: "Is GrowX free?",
        a: "Yes. The free plan is free forever and includes auto follow at the Slow pace (about 100 a day), sources and core filters, scheduling with up to 10 posts waiting, best time to post, 52 templates, fresh posts to reply to, analytics for your latest 30 posts, who followed back, the Growth Score and AI Growth Coach, 7 days of follower history, goals, List follow with up to 50 accounts at a time and the cleanup scan with up to 200 unfollows per run.",
      },
      {
        q: "How much does GrowX Premium cost?",
        a: byCard(
          `Premium costs ${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days (${PRICES.yearlySavingPct} less than 12 monthly payments) or ${PRICES.lifetime} for lifetime access. Every plan is prepaid.`,
          `Premium costs ${PRICES.monthly} a month, ${PRICES.yearly} a year (${PRICES.yearlySavingPct} less than 12 monthly payments) or ${PRICES.lifetime} for lifetime access. Pay by card (monthly and yearly renew until you cancel) or prepay in crypto (30 or 365 days, never renews).`,
        ),
        more: { href: "/pricing", label: "Compare plans" },
      },
      {
        q: "What do I get with Premium?",
        a: "GrowX AI, the AI Reply Assistant and AI reply buttons on X, unlimited scheduling, evergreen recycling and auto-plug, the Balanced, Turbo and X Premium paces, the smart score and more source types, advanced filters and list import, lists of up to 5,000 for List follow, full analytics with the weekly report, full follower history and follower quality, VIP alerts, bulk unfollow, automatic cleanup and a workspace per X account.",
      },
      {
        q: "How do I pay?",
        a: byCard("With cryptocurrency through a secure NOWPayments invoice page, where you choose the coin: Ethereum (ETH), BNB Smart Chain (BEP20) coins or USDC on Base. Premium turns on automatically once your payment is confirmed on the network. No crypto? Message us on Telegram (@igfrostt, t.me/igfrostt) and we'll help you pay another way.", "By card through Freemius, our reseller and merchant of record, or with cryptocurrency through a secure NOWPayments invoice page (Ethereum, BNB Smart Chain / BEP20 coins or USDC on Base). By card, monthly and yearly plans renew automatically until you cancel, which you can do any time from your dashboard; with crypto, they are prepaid for 30 or 365 days and never renew by themselves. Lifetime is a single payment either way. Premium turns on automatically once your payment is confirmed."),
      },
      {
        q: "Does Premium renew automatically?",
        a: byCard(
          "No. Monthly and yearly plans are prepaid for 30 or 365 days and never renew by themselves, so there is nothing to cancel. When the period ends you go back to the free plan. Lifetime is a single payment and does not expire.",
          "Only card subscriptions do. Monthly and yearly plans paid by card renew automatically until you cancel, which you can do any time under Card billing on your dashboard; Premium then stays active until the end of the period you paid for. Plans paid in crypto are prepaid for 30 or 365 days and never renew by themselves. Lifetime is a single payment and does not expire.",
        ),
      },
      {
        q: "Can I get a refund?",
        a: "You can ask for a refund within 14 days of a purchase if you have not used Premium extensively in that time. Email support from your account email with your order details. Crypto refunds, where granted, are sent manually in the same asset, minus network fees.",
        more: { href: "/refund-policy", label: "Read the refund policy" },
      },
      {
        q: "I paid but Premium is not active. What should I do?",
        a: "Premium activates once the payment is confirmed on the blockchain, which can take a few minutes. If it still is not active, or if you underpaid, overpaid, paid after the payment window or used the wrong coin or network, contact support with your transaction ID.",
      },
      {
        q: "Can I get an invoice?",
        a: "Yes. Your invoices are listed on your dashboard after you sign in, and each one can be printed or saved as a PDF.",
      },
    ],
  },
  {
    id: "trial-account",
    title: "Free trial and your account",
    items: [
      {
        q: `How does the ${TRIAL_DAYS}-day free trial work?`,
        a: `Create a free account and confirm your email (or continue with Google): your ${TRIAL_DAYS}-day trial starts by itself. It's linked to the first X account you run the autopilot with. It lasts ${TRIAL_DAYS} days, unlocks every Premium feature, needs no credit card or payment details, and each account and X account can use it once.`,
      },
      {
        q: "What happens when the trial ends?",
        a: "You go back to the free plan automatically. Nothing is charged, because no payment details were ever asked for. Buy Premium whenever you want the Premium features again.",
      },
      {
        q: "Can I use GrowX with more than one X account?",
        a: `Yes. ${SLOT_FACTS.short} ${SLOT_FACTS.swap} On Premium, each X account gets its own workspace with its own settings, queue and history. The page on [managing multiple X accounts](/features/manage-multiple-x-accounts) explains how to switch.`,
      },
      {
        q: "On how many devices can I use GrowX?",
        a: "Your GrowX account stays signed in on as many devices or Chrome profiles as it has X account slots: 2 for everyone, and one more for every extra slot. Signing in on one device too many signs out only the device used least recently. In the extension, Settings, Accounts & sync lists every device your account is signed in on, and you can sign any of them out. Sign-ins on this website follow the same limit, counted separately.",
      },
      {
        q: "How do I change the X username linked to my account?",
        a: "Contact support from your account email with the username you want to link, and we will update it for you.",
      },
      {
        q: "How do I delete my GrowX account?",
        a: `Email support from your account email and ask us to delete it. We then delete the account and its data for good, and your plan ends.${byCard("", " If your plan renews by card, cancel it first under Card billing on your dashboard.")} Payment records stay for accounting, without your email address. Data inside the extension stays in your browser and is removed when you uninstall the extension.`,
        more: { href: "/privacy#delete-account", label: "What we delete and what we keep" },
      },
    ],
  },
  {
    id: "auto-follow",
    title: "Auto follow and safety",
    items: [
      {
        q: "How does GrowX auto follow work?",
        a: "You add source profiles, accounts in your niche, or let GrowX find them for you. GrowX follows the newest followers of those sources first, then everyone else in order of a follow-back score from 1 to 99 (minimum 55 by default), one account at a time with random delays, breaks and caps.",
        more: { href: "/features/twitter-auto-follow", label: "Smart auto follow" },
      },
      {
        q: "Can GrowX follow a list of accounts I already have?",
        a: "Yes. List follow, the first tile in All Tools, follows exactly the accounts on your own list. Paste usernames, @mentions or profile links, or upload a CSV or TXT file, and press Start. It uses the same pace and safety as the autopilot. Free: 50 accounts at a time; Premium: lists of up to 5,000.",
        more: { href: "/features/twitter-list-follow", label: "List follow" },
      },
      {
        q: "How many people can GrowX follow per day?",
        a: "It depends on the pace: about 100 a day on Slow, the free pace, and with Premium about 280 on Balanced, 390 on Turbo and 800 on the X Premium pace, always within rolling hourly and daily caps. Turbo and X Premium are meant for aged accounts and accounts with X Premium. X has its own technical limit of 400 follows a day, so X may refuse follows on the X Premium pace.",
      },
      {
        q: "Is GrowX safe for my X account?",
        a: GROWX_SAFE_ANSWER,
        more: { href: "/blog/mass-follow-twitter-limits", label: "Follow limits and risks" },
      },
      {
        q: "How can I check if my X account is shadowbanned?",
        a: "Use the free GrowX shadowban checker. Enter your username and it builds five checks: account status, search suggestions, search results, reply visibility and notices from X. You open them from a second account or ask a friend, and it turns your answers into a result. No login and no sign-up.",
        more: { href: "/tools/twitter-shadowban-checker", label: "Open the shadowban checker" },
      },
      {
        q: "What happens if X shows a warning?",
        a: "GrowX backs off automatically: it lowers its limits and rests before continuing, and posting pauses too. If you are signed out, the account is locked or X shows repeated automation warnings, it stops completely and never clicks through a challenge.",
      },
      {
        q: "Does auto follow keep running if I close the X tab?",
        a: "Yes. The engine runs in the extension's background and keeps going until you press Stop, and it resumes after Chrome restarts. Chrome itself has to stay open, and GrowX keeps the computer awake while it runs.",
      },
      {
        q: "Why did auto follow stop following people?",
        a: "Common reasons: you reached the daily or hourly cap, you are outside your active hours, X refused a follow (GrowX then rests and tries again a few hours later), X showed a warning, or you were signed out. The popup shows the current state and when it will continue.",
        more: { href: "/tools/twitter-follower-ratio-calculator", label: "Check your following limit" },
      },
      {
        q: "Can GrowX follow back my new followers automatically?",
        a: "Yes, since version 2.6.3, for free. Turn on Auto follow back in Settings and GrowX follows back people who follow you from then on, one at a time, 1 to 3 minutes apart, at most 15 an hour and 50 a day unless you change it. Every follow-back counts toward your daily follow limit, and bots and your never-follow list are skipped.",
        more: { href: "/features/twitter-auto-follow-back", label: "Auto follow back" },
      },
      {
        q: "Can GrowX send a welcome DM to new followers?",
        a: "Yes, since version 2.6.2, for free. Write your own message in Settings > New follower DM and turn it on. GrowX sends it from your X account to people who follow you from then on, one at a time, at most 6 an hour and 20 a day unless you change it. Nobody gets two, and GrowX never messages people who don't follow you.",
        more: { href: "/features/twitter-auto-dm", label: "New follower DM" },
      },
    ],
  },
  {
    id: "posting",
    title: "Scheduler and GrowX AI",
    items: [
      {
        q: "How does the post scheduler work?",
        a: "Write a post or a thread of up to 25 parts, add up to 4 images, then post now, pick a date and time, or add it to your queue slots (09:00, 13:00 and 18:30 by default). A calendar, drafts, 52 templates in 22 languages and a best-time-to-post heat map are built in.",
        more: { href: "/features/twitter-post-scheduler", label: "Post scheduler" },
      },
      {
        q: "Do scheduled posts go out when my computer is off?",
        a: OFFLINE_POSTS_ANSWER,
        more: { href: "/features/twitter-post-scheduler", label: "Post scheduler" },
      },
      {
        q: "Can GrowX check a post before I send it?",
        a: "Yes, since version 2.7.0, for free. Post check on the Write page shows what could hold a post back on X, such as asking for likes, too many hashtags, a short link or a copy of an earlier post, and some notes come with a one-click fix. It uses fixed rules and works on your computer. With Premium it also compares the draft with your own posts.",
        more: { href: "/features/twitter-post-scheduler", label: "Post scheduler" },
      },
      {
        q: "What is Rising in your niche?",
        a: "A page in AI Creator Studio, new in version 2.8.0. It shows posts from the last two days that do far better than usual for the person who wrote them, from the accounts you watch and the topics you follow, so you can write your own take. Free shows the top 3 and 1 topic. Premium shows all of them, follows up to 6 topics and reads them again every 6 hours while you use the page.",
        more: { href: "/features/ai-tweet-writer", label: "GrowX AI writer" },
      },
      {
        q: "How many posts can I schedule for free?",
        a: "On the free plan, up to 10 posts or threads can wait in the queue at once. Premium removes the limit and adds evergreen recycling and auto-plug.",
      },
      {
        q: "Where does GrowX AI run?",
        a: "On your own computer by default, using the AI model built into Chrome, with no API key. Since version 2.6.1 you can pick OpenAI in Settings > AI writer instead, with your own API key; then your request goes to OpenAI and OpenAI bills you. Your drafts are never sent to GrowX. GrowX AI is a Premium feature.",
        more: { href: "/features/ai-tweet-writer", label: "GrowX AI writer" },
      },
      {
        q: "Which languages can GrowX AI write in?",
        a: `${AI_LANGUAGE_COUNT} languages since version 2.6.4. GrowX AI writes a post in the language of your topic and a reply in the language of the post you answer, or always in the one you pick in Settings > AI writer. OpenAI writes them all. On-device AI writes English, Spanish, Japanese, German and French itself and uses Chrome's own translator, on your computer, for others that Chrome supports. The 52 free post templates come in ${TEMPLATE_LANGUAGE_COUNT} languages.`,
        more: { href: "/features/ai-tweet-writer", label: "All languages" },
      },
      {
        q: "Can GrowX AI write in my own style?",
        a: "Yes. Write like me, on by default, looks at a few posts you wrote yourself and follows their rhythm, words and emoji habits. The examples come from the posts GrowX keeps on your computer for Analytics. With on-device AI they stay there. With OpenAI up to 6 are sent along with a request, and you can switch that off in Settings > AI writer.",
        more: { href: "/features/ai-tweet-writer", label: "GrowX AI writer" },
      },
      {
        q: "Do I need to change anything when OpenAI switches off its older models?",
        a: "No, just use GrowX 2.6.4 or newer. OpenAI switches off its older gpt-4o and gpt-4.1 models on January 14, 2027. GrowX already uses the current ones, and if you had picked an older model it moves you to the successor by itself. If you use on-device AI, nothing changes for you.",
      },
      {
        q: "Why are the GrowX AI buttons not working?",
        a: "GrowX AI needs a recent desktop Chrome with enough memory and disk space, and Chrome downloads its built-in model once. Until the model is available, the AI buttons fall back to templates and the plain thread splitter. You can also pick OpenAI with your own API key in Settings > AI writer.",
      },
      {
        q: "What is the AI Reply Assistant?",
        a: "A page in GrowX's AI Creator Studio: fresh posts from the accounts you watch, ranked by how fast they take off, with GrowX AI drafting a reply to each one in the tone, length, approach and language you pick. Premium also adds AI reply buttons beside X's own reply box. The list of fresh posts and replying by hand are free; the AI drafts are Premium.",
        more: { href: "/features/twitter-reply-targets", label: "AI Reply Assistant" },
      },
      {
        q: "What is First 2 hours?",
        a: "A page in AI Creator Studio, new in version 2.8.0. For two hours after your post goes out it lists the people who replied and still wait for your answer, newest first. Free: open the page or press Check now. With Premium, GrowX watches every new post by itself, tells you when someone replies and can draft answers. You check and send every one.",
        more: { href: "/features/twitter-reply-targets", label: "First 2 hours" },
      },
      {
        q: "Does GrowX post, reply or send messages by itself?",
        a: "Only what you set up. Posts go out at the time you schedule. You read and approve every reply: you send it yourself, or approve several and press Send approved, and GrowX sends them one at a time, 45 to 90 seconds apart. With the reply buttons on X, you press X's own Reply button. Likes are only sent when you press the button. The only direct message GrowX sends is your own welcome to people who newly follow you, if you turn on New follower DM in Settings: one at a time, at most 6 an hour.",
      },
    ],
  },
  {
    id: "analytics",
    title: "Analytics and unfollowers",
    items: [
      {
        q: "Can I see who unfollowed me on X?",
        a: "Yes. GrowX checks your follower list once a day and shows who followed and who unfollowed you. The free plan keeps 7 days of history; Premium keeps the full history and adds one-click unfollow back.",
        more: { href: "/features/twitter-unfollower-tracker", label: "Unfollower tracker" },
      },
      {
        q: "What analytics does GrowX show?",
        a: "Views, likes, reposts, replies, bookmarks and engagement rate for your recent posts, which topics and formats work best, your best time to post, your top fans and, since version 2.6.0, Audience: where your followers are and how real they look, worked out on your computer. Premium adds which posts brought followers, follower quality and a weekly report.",
        more: { href: "/features/twitter-analytics", label: "Analytics" },
      },
      {
        q: "How often are my numbers updated?",
        a: "Post numbers are refreshed every 3 hours while x.com is open, and the follower list is checked once a day. GrowX reads them through an open x.com tab, one small step per minute at most.",
      },
    ],
  },
  {
    id: "cleanup",
    title: "Cleanup and unfollowing",
    items: [
      {
        q: "Can GrowX unfollow people who don't follow me back?",
        a: "Yes. Cleanup scans your following and followers, lists accounts that are not following back or inactive, and unfollows the ones you select at a careful pace, up to 30 an hour and 200 a day. Each account is re-checked right before it is unfollowed.",
        more: { href: "/features/twitter-unfollow-tool", label: "Unfollow tool" },
      },
      {
        q: "How many accounts can I unfollow at once?",
        a: "Up to 200 per run on the free plan. Premium adds bulk unfollow of up to 5,000 in one run, a Balanced unfollow pace of 45 an hour and 320 a day, and automatic cleanup of GrowX's own follows that did not follow back.",
      },
      {
        q: "Will automatic cleanup unfollow people I followed myself?",
        a: "No. Automatic cleanup only unfollows accounts GrowX followed for you that did not follow back after 2, 5 or 7 days. It never touches accounts you followed yourself or imported.",
      },
      {
        q: "Can GrowX remove followers or bot followers?",
        a: "Yes, since version 2.6.0. Followers cleanup in All Tools removes, blocks or mutes the followers you pick, such as likely bots or inactive accounts, after a preview. Remove uses X's own Remove follower: they stop following you and are not blocked. The free plan handles 50 accounts per run, Premium 1,000, at a careful pace of at most 150 removals a day.",
        more: { href: "/features/remove-twitter-followers", label: "Remove followers" },
      },
      {
        q: "Can GrowX delete my old tweets?",
        a: "Yes, since version 2.6.0. Delete and clean history deletes posts and replies, undoes reposts and removes likes from your profile after a backup step, and can read your X archive on your computer to reach older posts. Deleting on X is permanent. Free: 100 items per run from your profile and 200 posts per run from your archive. Premium: 5,000 and 10,000, plus Auto-delete, which you turn on yourself.",
        more: { href: "/features/delete-old-tweets", label: "Delete old tweets" },
      },
    ],
  },
  {
    id: "all-tools",
    title: "All Tools",
    items: [
      {
        q: "What is All Tools in GrowX?",
        a: "A page in the GrowX extension, new in version 2.6.0, with twelve tools: List follow, Audience exporter, Account Health (since 2.7.0), Giveaway picker, My X Circle, Export center, Followers cleanup, Delete and clean history, Account watcher, Mention and keyword monitor, X List manager and Bookmarks manager. The Audience exporter is Premium; the other eleven are free with limits. Every change they make on X goes through one safety engine with its own pace for each action.",
        more: { href: "/features/twitter-toolkit", label: "All Tools" },
      },
      {
        q: "Can GrowX show if X is holding back my posts?",
        a: "Yes, since version 2.7.0, with Account Health in All Tools. X makes a report about your account once a month. GrowX reads it and says in plain words what X held back, why, and what helps. X makes no report for an account under a year old or with fewer than 10 posts in the month, and the page then says so. Checking by hand is free. With Premium, GrowX reads each new report by itself and keeps every month.",
        more: { href: "/features/twitter-toolkit", label: "Account Health in All Tools" },
      },
      {
        q: "Can GrowX track who another account follows?",
        a: "Yes. The Account watcher checks the accounts you choose and alerts you when they follow or unfollow someone: 3 accounts every 24 hours on the free plan, 50 every 6 hours on Premium. It runs in the background only while Chrome is open and you are signed in to x.com, so it is not real time.",
        more: { href: "/features/twitter-following-tracker", label: "Account watcher" },
      },
      {
        q: "Can GrowX alert me when someone mentions me on X?",
        a: "Yes. The Mention and keyword monitor checks X's Latest search for your mentions, keywords, phrases, hashtags or $cashtags and sends grouped alerts: 2 monitors checked every hour on the free plan, 25 every 15 minutes on Premium. It only reads; it never replies for you.",
        more: { href: "/features/twitter-mention-tracker", label: "Mention tracker" },
      },
      {
        q: "Can I export my X followers to a CSV file?",
        a: "Yes. The Export center exports followers, following, unfollowers and other people lists as a CSV that opens in Excel, Google Sheets or Numbers. Free exports the first 500 rows of a list; Premium exports all rows and adds the Audience exporter for the followers of any public account.",
        more: { href: "/features/export-twitter-followers", label: "Export followers" },
      },
      {
        q: "Can GrowX pick a random giveaway winner on X?",
        a: "Yes. The Giveaway picker reads a post's replies, reposts, quotes and likes (likes only on your own posts), applies your rules with one entry per person and draws 1 to 100 winners plus backups with the browser's cryptographic random numbers. GrowX never contacts winners: you announce them.",
        more: { href: "/features/twitter-giveaway-picker", label: "Giveaway picker" },
      },
    ],
  },
  {
    id: "referrals",
    title: "Affiliate program",
    // The first six are also shown on /earn (signed out).
    items: [
      {
        q: "How does the GrowX affiliate program work?",
        a: `Every GrowX account has its own referral link and code on the [Earn page](/earn) (growxapp.org/earn). When someone signs up with your link and buys, you earn ${referralPct}% of every payment they make in their first ${REFERRAL.commissionMonths} months. It is free, and there is nothing to apply for. Sharing your link never posts anything by itself.`,
        more: { href: "/terms", label: "Affiliate terms (section 7)" },
      },
      {
        q: "How much commission do I earn, and when can I use it?",
        a: `${referralPct}% of what each person you refer pays, before tax, renewals included, for ${REFERRAL.commissionMonths} months after they sign up. For example, ${yearly.name} at ${yearly.priceLabel} earns you ${formatUsd(commissionCents(yearly.priceCents ?? 0))}. Commission stays pending for ${REFERRAL.pendingDays} days (the refund window) and then becomes available. Refunds reverse it in proportion and chargebacks in full. Gifts, test payments and Premium bought with balance earn nothing. You can withdraw your available balance or use it to buy Premium Monthly or Yearly at the regular price (a one-time, final purchase).`,
        more: { href: "/refund-policy", label: "How refunds affect commission" },
      },
      {
        q: "What does someone get when they sign up with my link?",
        a: `The same as everyone else: the free plan, a ${TRIAL_DAYS}-day Premium trial with no credit card, and the regular prices. Your link never makes GrowX more expensive for them. When you share it, say that you earn a commission if they buy.`,
      },
      {
        q: "When does a referral count?",
        a: `From the moment someone creates a new GrowX account with your link or code, or enters the code on their dashboard within ${REFERRAL.attachWindowDays} days. When they link their first X account, GrowX checks that it was never linked to, or used for a trial by, another GrowX account. If it was, the referral does not count and its commission is taken back. Signing up through your own link does not count either.`,
      },
      {
        q: "Do purchases made before entering a referral code earn commission?",
        a: `No. Only purchases made after the code was attached to the account count. If someone enters your code on their dashboard after they already bought Premium, that earlier purchase earns nothing; their later purchases within ${REFERRAL.commissionMonths} months of signing up do count.`,
      },
      {
        q: "How do affiliate payouts work?",
        a: `On the Earn page, request a payout of at least ${minWithdrawal} from your available balance, on ${payoutNetworks}. You can have one open request at a time. We pay the network fee, so you receive the full amount. Payouts are sent by hand, and the first payout to a new address waits ${REFERRAL.newAddressHoldHours} hours. You can cancel a request until it shows "Being paid"; after that it can no longer be canceled. Blockchain transfers cannot be reversed, so check the address and network.`,
      },
      {
        q: "I signed up in the extension. Can I still use a referral code?",
        a: `Yes. Signing up inside the extension does not carry over a referral link, so enter the code on your dashboard at growxapp.org within ${REFERRAL.attachWindowDays} days of signing up, before you link an X account or press Start in the extension. After that, codes can no longer be added. The person who invited you then earns the commission; your trial and your price stay the same.`,
        more: { href: "/login", label: "Log in to enter your code" },
      },
      {
        q: "What does the person who invited me see?",
        a: "A masked version of your email address (such as j•••@g•••), the dates you joined and were verified, your referral status and the total commission they earned. They never see what you bought, amounts per purchase, refunds or your X account. If they referred few people, that total can reveal that you made a purchase.",
        more: { href: "/privacy", label: "Privacy policy" },
      },
      {
        q: "Does GrowX still give free Premium days for referrals?",
        a: "No. The program now pays commission only, and people who use a referral link get the normal trial. Premium days you already earned stay on your account. If someone joined with your code before this change, you still get the days promised for them once they link an X account that is new to GrowX.",
        more: { href: "/terms", label: "Affiliate terms (section 7.4)" },
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy and data",
    items: [
      {
        q: "Do I need to give GrowX my X password?",
        a: "No. GrowX works through the x.com session that is already signed in to your Chrome browser. It never asks for, sees or stores your X password, and it does not use X OAuth or X API keys.",
      },
      {
        q: "Where is my data stored?",
        a: "Your settings, sources, queue, posts, history and analytics are stored in your browser. GrowX does not upload your X data, and the tools in All Tools (watch lists, the mention inbox, exports) keep what they find in your browser too. Optional Chrome sync uses Chrome's own sync storage, and you can export a backup file at any time. If you pick OpenAI for GrowX AI, the text you ask about and, while Write like me is on, a few of your own posts go to OpenAI with your own key, never to GrowX.",
        more: { href: "/privacy", label: "Privacy policy" },
      },
      {
        q: "Does GrowX collect usage data?",
        a: "Only if you allow it. Anonymous usage counts (a random install id, the version and coarse counts) are on by default and can be switched off. GrowX also asks once whether you want to share which features you use; nothing is sent unless you say yes. Neither ever includes your X account, posts, AI prompts, email or lists, and both can be turned off in settings.",
        more: { href: "/privacy", label: "Privacy policy" },
      },
      {
        q: "What happens to my data if I uninstall GrowX?",
        a: "The extension's data is stored in Chrome, so uninstalling removes it. Export a backup first if you might come back, and import it after reinstalling.",
      },
    ],
  },
];

/** Every question, flat (for structured data and counts). */
export const allFaqs: FaqItem[] = faqGroups.flatMap((g) => g.items);
