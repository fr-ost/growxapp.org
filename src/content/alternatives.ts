import { ANY_BROWSER, BROWSERS, EXTENSION_KIND, MAX_PURCHASED_X_ACCOUNT_SLOTS, OFFLINE_POSTS_ANSWER, PLATFORM_LINE, PRICES, X_ACCOUNT_SLOT_PRICE_LABEL, type FeatureVersionKey } from "@/config/site-facts";
import { TRIAL_DAYS, getTier, type PaidPlanId } from "@/config/pricing";
import { CIRCLEBOOM } from "./circleboom-facts";
import { TH, TWEET_HUNTER } from "./tweet-hunter-facts";
import { longDate } from "./compare-shared";
import type { FeatureSlug } from "./feature-slugs";
import { byCard } from "@/config/payment-copy";

/**
 * Comparison pages (/alternatives/<slug>) for people searching "[tool] alternative".
 *
 * Fairness rules: every fact about another product was read on that product's own site on the page's factsChecked date
 * (pricingUrl is the main source and is linked on the page). When its site does not say, the cell reads
 * "Not listed on <domain>" (see notListed in compare-shared.ts); we never guess. No competitor ratings, reviews or
 * user counts. GrowX facts come from src/config/site-facts.ts and src/config/pricing.ts.
 *
 * Inline text supports **bold** and [label](/path) in summary, theyDoWell, growxDiffers, sections and GrowX table cells.
 * The lead, the answer, the other tool's table cells, the pick lists and FAQ answers are shown as plain text.
 *
 * Tweet Hunter closes on 31 January 2027, so its page is a guide for people who must move: see tweet-hunter-facts.ts.
 */

/**
 * The day the competitor facts were last read on their own sites (YYYY-MM-DD), for the pages without a newer date of their
 * own. A page's text takes its "checked on" dates from the same constant as its factsChecked, never from a typed date
 * (tests/circleboom.test.ts).
 */
export const FACTS_CHECKED = "2026-12-20";
const CHECKED = longDate(FACTS_CHECKED);
/** Hypefury's pricing page, where every Hypefury cell comes from, was read again on this day. */
const HYPEFURY_CHECKED = "2027-01-01";
/** Circleboom's plans, help pages and terms were all read again on this day. */
const CB_CHECKED = longDate(CIRCLEBOOM.checked);

/** "GrowX is a cheaper <name> alternative for X: ..." with GrowX's prices from the facts config. */
const cheaperAnswer = (name: string) =>
  `GrowX is a cheaper ${name} alternative for X: the Free plan costs ${PRICES.free} and Premium costs ${PRICES.yearly} a year.`;

export type AlternativeSlug = "tweet-hunter" | "hypefury" | "typefully" | "circleboom" | "phantombuster" | "fedica" | "socialdog";

export interface ComparisonRow {
  label: string;
  them: string;
  growx: string;
}

export interface ComparisonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  steps?: string[];
}

export interface AlternativePage {
  slug: AlternativeSlug;
  /** The other product. */
  name: string;
  /** Its own domain, as used in "Not listed on <site>". */
  site: string;
  /** Its own pricing page: the main source for the facts on the page, linked next to the facts line (nofollow). */
  pricingUrl: string;
  /** When the facts about the other tool were read on its own site (YYYY-MM-DD). One date per page. */
  factsChecked: string;
  /** One plain, true sentence shown at the top of the page. */
  answer: string;
  /** <title>, at most 60 characters with the brand suffix. */
  seoTitle: string;
  /** Meta description, 140-155 characters (scripts/seo-check.mjs wants 140-160, tests/seo.test.ts at most 155). */
  description: string;
  h1: string;
  /** First paragraph under the H1: a 40-70 word direct answer, whom GrowX suits and whom the other tool suits. Never "the best". Plain text. */
  lead: string;
  /** One sentence under the lead that sends people to a page with more options. Inline links work. */
  more?: string;
  /** A section right under the hero, before everything else (Tweet Hunter: what to do before it closes). */
  first?: ComparisonSection;
  /** A second page the facts come from, linked next to the pricing page. */
  alsoRead?: { label: string; href: string };
  /** Newer GrowX features the page talks about, when they are not the ones in GROWX_COLUMN_NEWER. */
  newer?: FeatureVersionKey[];
  /** One line for cards on the hub. */
  blurb: string;
  keywords: string[];
  /** The short answer, 2-3 paragraphs. */
  summary: string[];
  /** Heading over theyDoWell, when "What <name> does well" does not fit. */
  theyDoWellHeading?: string;
  theyDoWell: string[];
  growxDiffers: string[];
  /**
   * Every table starts with the same eight rows, in this order: Free plan, Starting price, Platform, Auto follow,
   * Scheduler, AI writing, Analytics, Unfollower tracking. A few extra rows may follow.
   */
  table: ComparisonRow[];
  /**
   * Renewal, canceling and refunds side by side, shown right under the hero (#billing). Both sides come from published
   * terms: the other tool's own terms and help pages (sources, read on `checked`), and our /refund-policy, card checkout
   * and dashboard. Never from reviews.
   */
  billingTerms?: { heading: string; intro: string; checked: string; rows: ComparisonRow[]; sources: { label: string; href: string }[] };
  /** "When to choose <name> instead": an honest list. pickThemHeading replaces that heading. */
  pickThem: string[];
  pickThemHeading?: string;
  pickGrowx: string[];
  sections: ComparisonSection[];
  faq: { q: string; a: string }[];
  /** Guides that cover the same comparison in more depth. */
  relatedPosts: string[];
  relatedFeatures: FeatureSlug[];
}

/** "$2.99 for 30 days" style text for a paid plan, straight from the pricing config. */
const tier = (id: PaidPlanId) => {
  const t = getTier(id);
  return id === "PRO_LIFETIME" ? t.priceLabel : `${t.priceLabel} ${t.cadence}`;
};

/** GrowX's side of the table, the same on every comparison (docs/PRODUCT_FACTS.md, prices as in src/config/pricing.ts). */
const GROWX = {
  free: "Yes, free forever: auto follow at the Slow pace (about 100 a day), up to 10 scheduled posts, analytics for your latest 30 posts, who followed back and 7 days of follower history",
  price: `$0 on the free plan. Premium is ${tier("PRO_MONTHLY")}, ${tier("PRO_YEARLY")} or ${tier("PRO_LIFETIME")} lifetime. Every Premium feature can be tried free for ${TRIAL_DAYS} days, no card`,
  platform: `${EXTENSION_KIND[0].toUpperCase()}${EXTENSION_KIND.slice(1)} for ${PLATFORM_LINE.charAt(0).toLowerCase()}${PLATFORM_LINE.slice(1)}. X only, not a phone app`,
  follow: "Smart auto follow: newest followers of niche accounts first, a 1-99 follow-back score, a human pace with caps. The Slow pace is free",
  schedule: "Posts and threads (up to 25 parts, 4 images per post), queue slots, calendar, best time to post. Up to 10 waiting on the free plan, unlimited on Premium",
  ai: "GrowX AI (Premium) writes posts, threads and replies in your own style and in 54 languages. On your computer by default with no API key, or with OpenAI and your own key; drafts are not sent to GrowX",
  analytics: "Views, likes, reposts, replies, bookmarks and engagement rate, plus who followed back. Latest 30 posts free, full analytics on Premium",
  unfollowers: "Daily follower tracker: 7 days free, full history and one-click unfollow back on Premium",
  connect: "Works in the x.com tab you are already signed in to. Never asks for your X password; no X OAuth",
  welcomeDm: "Free: [New follower DM](/features/twitter-auto-dm) sends your own welcome to people who just followed you, 20 a day by default (50 at most) and at most 6 an hour. Never cold DMs",
  followBack: "Free: [Auto follow back](/features/twitter-auto-follow-back) follows back new followers one at a time, at most 15 an hour, inside your daily follow limit, skipping likely bots",
  offline: "Single posts on Premium: yes, X's own scheduler sends them. Threads, polls, long posts and the free plan need your browser running; a post more than 6 hours late waits as missed",
  billing: byCard("Prepaid in crypto. Nothing renews by itself; when Premium ends you are back on the free plan", "By card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews). When Premium ends you are back on the free plan"),
};

/** The features in the GrowX column that are newer than 2.6.0. The line under the table says which of them Edge does not have yet. */
export const GROWX_COLUMN_NEWER: FeatureVersionKey[] = ["openAi", "newFollowerDm", "autoFollowBack", "aiLanguages", "writeLikeMe", "xSchedule"];

const sharedDiffers = [
  "**No X password, no X OAuth.** GrowX works inside the x.com tab you are already signed in to, and your queue, history and analytics stay in your browser.",
  "**AI on your computer.** By default GrowX AI (Premium) uses the AI model built into Chrome, so drafts are not sent to GrowX and there is no API key or per-use fee.",
  "**Growth, not only publishing.** [Smart auto follow](/features/twitter-auto-follow) follows the newest followers of accounts in your niche, scored 1-99 for follow-back, at a human pace with breaks and caps. The AI Reply Assistant, an unfollower tracker and cleanup sit next to the scheduler.",
  byCard("**Prepaid pricing.** A free plan forever, then Premium for 30 days, 365 days or lifetime, prepaid in crypto. Nothing renews by itself.", "**Simple pricing.** A free plan forever, then Premium monthly, yearly or lifetime: by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews)."),
];

/**
 * In the order of the list on /alternatives, its structured data, its share picture and /llms.txt: Circleboom and Tweet
 * Hunter first, because most people look for a replacement for these two.
 */
export const alternativePages: AlternativePage[] = [
  {
    slug: "circleboom",
    name: "Circleboom",
    site: "circleboom.com",
    pricingUrl: CIRCLEBOOM.pricingUrl,
    factsChecked: CIRCLEBOOM.checked,
    answer: `GrowX is a cheaper Circleboom alternative for X: Premium costs ${PRICES.yearly} a year, and Circleboom Pro costs ${CIRCLEBOOM.pro.year} a year for up to 25,000 followers.`,
    seoTitle: "Circleboom Alternative for X (Twitter): GrowX Compared",
    description:
      "Need a Circleboom alternative? Compare GrowX on auto follow, cleanup, scheduling, analytics and price, and see when Circleboom fits better. Try it free.",
    h1: "A Circleboom alternative that grows your X account, not only manages it",
    lead:
      `GrowX is a Circleboom alternative for people who want to grow an X (Twitter) account, not only manage it. It is a ${BROWSERS} extension that follows the right people for you, cleans up accounts that don't follow back, schedules posts, writes with on-device AI and tracks who unfollowed you. It has a free plan. Circleboom fits better if you work from a phone or manage clients.`,
    more: "Looking for more options? See the [Circleboom alternatives by job](/blog/circleboom-alternatives).",
    blurb: "An X account manager for cleanup and audience analysis, compared with a growth extension.",
    keywords: [
      "Circleboom alternative",
      "Circleboom alternatives",
      "apps like Circleboom",
      "Circleboom replacement",
      "Circleboom vs GrowX",
      "Circleboom pricing",
      "Twitter unfollow tool",
      "GrowX",
    ],
    summary: [
      "**Circleboom** is one of the best-known tools for managing an X (Twitter) account. Its X product is a web app that connects to your account. It helps you search and filter your followers and the accounts you follow, find accounts that don't follow back or look inactive, unfollow them in bulk, see audience analytics and delete old posts. For scheduling, its X tool has an X Post Planner, and Circleboom Publish is a separate scheduler for several social networks.",
      `**GrowX** is a ${BROWSERS} extension built around **growing** an X account. Smart auto follow, a post scheduler, an on-device AI writer, analytics, an unfollower tracker, an AI Reply Assistant and cleanup sit in one dashboard and one plan, with a free plan forever.`,
      "Choose GrowX if you want growth and daily X work in one inexpensive tool on your desktop. Choose Circleboom if you need to work from any device, publish to several networks or manage client accounts as a team.",
    ],
    theyDoWell: [
      "**Cleanup, its best-known feature.** It finds accounts that don't follow back or look fake, inactive or spammy, and unfollows them in bulk. It can also delete old posts.",
      "**Audience search and analytics.** You can find accounts by keywords, location and other criteria, and see breakdowns of your followers and the accounts you follow.",
      "**Any device.** It is a web app that works in any browser, including on a phone, with an iPhone app, and scheduled posts go out from your Circleboom outbox, so your computer can be off.",
      "**Several networks and teams.** Circleboom Publish schedules for networks such as Facebook, Instagram and LinkedIn, and Circleboom suits agencies that manage client accounts as a team.",
    ],
    growxDiffers: [
      "**Growth, not only management.** [Smart auto follow](/features/twitter-auto-follow) follows the newest followers of accounts in your niche, scored 1-99 for follow-back, at a human pace with breaks and caps. Cleanup alone does not bring new followers.",
      "**One plan for all of X.** Auto follow, cleanup, the scheduler, GrowX AI, analytics, the unfollower tracker and the AI Reply Assistant are in the same plan. There is no scheduling add-on to buy.",
      "**No X password, no X app connection.** GrowX works inside the x.com tab you are already signed in to, and your queue, history and analytics stay in your browser.",
      "**AI on your computer.** By default GrowX AI (Premium) uses the AI model built into Chrome, so drafts are not sent to GrowX and there is no API key or per-use fee.",
      byCard("**Prepaid pricing.** A free plan forever, then Premium for 30 days, 365 days or lifetime, prepaid in crypto. Nothing renews by itself.", "**Simple pricing.** A free plan forever, then Premium monthly, yearly or lifetime: by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews)."),
    ],
    table: [
      { label: "Free plan", them: "Yes: a free plan to try its features on 1 X profile, without Analytics, and lists capped at 20 results", growx: GROWX.free },
      { label: "Starting price", them: `Limited Plan (deleting posts, plus post planner and AI writer): ${CIRCLEBOOM.limited.yearly} a month billed yearly or ${CIRCLEBOOM.limited.monthly} monthly. Pro (up to 25,000 followers): ${CIRCLEBOOM.pro.yearly} a month billed yearly or ${CIRCLEBOOM.pro.monthly} monthly`, growx: GROWX.price },
      { label: "Platform", them: "Web app that also works in a phone browser, plus an iPhone app (no Android app)", growx: GROWX.platform },
      {
        label: "Auto follow",
        them: "Yes, on Pro and higher: auto-follows accounts behind new tweets that match your keyword and filters",
        growx: GROWX.follow,
      },
      { label: "Scheduler", them: "X Post Planner (queue, bulk scheduling, auto RT) in the Limited plan or as a Pro add-on; Circleboom Publish is a separate scheduler for 10 networks", growx: GROWX.schedule },
      { label: "AI writing", them: "AI Writer in its X Post Planner: in the Limited plan (included free during the first invoice period, its plan card says) or as an add-on on Pro; unlimited AI Writer on Publish", growx: GROWX.ai },
      {
        label: "Analytics",
        them: "Audience analytics (demographics and a location map) on Pro and higher; post and video engagement analytics are part of an add-on on Pro and higher",
        growx: GROWX.analytics,
      },
      { label: "Unfollower tracking", them: "Yes, on Pro: Who Unfollowed Me and unfollower alerts, only for accounts with up to 25,000 followers", growx: GROWX.unfollowers },
      {
        label: "Unfollow non-followers and inactive accounts",
        them: "Yes, its best-known feature, with filters for accounts that look fake, inactive or spammy, and bulk unfollow (Not Following Back works for accounts up to 300,000 followers)",
        growx: "Cleanup: not following back, or no post for 30, 90, 180 or 365 days. Up to 30 an hour and 200 a day, each account re-checked first. 200 per run free, up to 5,000 at once on Premium",
      },
      { label: "Welcome DM to new followers", them: "Not on any plan on circleboom.com; its blog announced an auto-DM feature as coming soon in 2024 and 2025", growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "No: its blog describes following back new followers as an action you choose yourself, in one click from a list", growx: GROWX.followBack },
      { label: "How it reaches X", them: "Connects to your X account; it says it is an official X Enterprise Developer", growx: GROWX.connect },
      { label: "Posts while your computer is off", them: "Yes: scheduled posts wait in your Circleboom outbox, and RSS auto-posts are checked every 5 minutes", growx: GROWX.offline },
      { label: "Billing", them: "Monthly or yearly (Elite is yearly only); the X tool and Publish are priced separately", growx: GROWX.billing },
    ],
    // Read again on 1 Jan 2027, unchanged: circleboom.com/terms-of-service (last revised 21 Sep 2021) and help.circleboom.com
    // "How to Cancel Your Subscription" (updated 7 Apr 2022). GrowX: /refund-policy, the dashboard's Card billing and the Freemius
    // checkout, which says it emails a reminder 30 days before a yearly plan renews. Only shown once card payments are live.
    billingTerms: byCard(undefined, {
      heading: "Renewals, canceling and refunds",
      intro:
        "Check these before you pay for any tool. This is what Circleboom's own terms and help pages say, next to how GrowX works. The GrowX trial asks for no card, so it can't turn into a charge.",
      checked: CIRCLEBOOM.checked,
      rows: [
        {
          label: "Automatic renewal",
          them: "All plans renew automatically at the end of the term, and you are billed unless you cancel",
          growx: "Your choice. By card, monthly and yearly renew until you cancel. In crypto, you prepay 30 or 365 days and it never renews. Lifetime is one payment",
        },
        {
          label: "Before a renewal",
          them: "Its terms do not mention a reminder",
          growx: "Yearly card plans: a reminder email 30 days before, sent by Freemius, our reseller. For monthly and yearly, your dashboard shows the next renewal date and price",
        },
        {
          label: "How to cancel",
          them: "With the cancel button on its account page. Its terms say a request by email, chat or phone does not count. The X tool and Publish are canceled separately",
          growx: "Press **Cancel renewal** under Card billing on your dashboard. Crypto and lifetime plans have nothing to cancel",
        },
        {
          label: "After you cancel",
          them: "You keep access until the end of the period you paid for and are not charged again",
          growx: "The same: Premium stays on until the end of the period you paid for, and nothing more is charged. Then you are on the free plan",
        },
        {
          label: "Refunds",
          them: "Its terms say subscriptions are non-refundable for the period they were bought for",
          growx: "You can ask within 14 days of a purchase if you have not used Premium extensively. Later requests are at our discretion. Crypto refunds are sent by hand, minus network fees. See the [refund policy](/refund-policy)",
        },
      ],
      sources: [
        { label: "Circleboom terms", href: "https://circleboom.com/terms-of-service" },
        { label: "Circleboom's cancellation guide", href: "https://help.circleboom.com/common/subscriptions-and-account-settings/how-to-cancel-your-subscription" },
      ],
    }),
    pickThem: [
      "You manage X from a phone or tablet most of the time, or on a computer where you can't install browser extensions.",
      "Your scheduled threads, not only single posts, must go out while your computer is off.",
      "You need to schedule for several networks, such as Facebook, Instagram or LinkedIn, from one place.",
      "You manage accounts for clients as a team or agency.",
      ...byCard(["You need to pay by card rather than crypto."], []),
      "You mainly want to search, filter and study your audience.",
    ],
    pickGrowx: [
      "You want to grow an X account, not only manage it: follow the right people, reply early and see who unfollows.",
      "You want auto follow, cleanup, scheduling, AI writing and analytics in one plan.",
      "You would rather never give a tool your X password or an X app connection.",
      `You work from ${ANY_BROWSER} on a computer most days.`,
      byCard("You prefer prepaid plans that never renew by themselves.", "You want to pay by card or prepay in crypto (crypto plans never renew)."),
    ],
    sections: [
      {
        heading: "Why people look for a Circleboom alternative",
        paragraphs: ["Circleboom is a solid toolkit for **managing** an account. People usually start looking for an alternative for one of four reasons:"],
        bullets: [
          "**They want growth, not only management.** Cleaning up your following is useful, but it does not bring new followers by itself. Many people want a tool that also finds and follows the right people for them.",
          "**Cost.** Monthly subscriptions add up over a year, and needing both the X tool and a scheduler can mean paying for two products.",
          "**Everything in one place.** Following, scheduling, writing, analytics and cleanup in one dashboard instead of several tabs and logins.",
          "**Privacy and access.** Some people prefer a tool that works inside their own browser to one that connects to their X account through an app permission.",
        ],
      },
      {
        heading: "What to look for in a Circleboom alternative",
        paragraphs: ["Before you compare names, decide which jobs you need done. A good X tool should be clear about each of these:"],
        bullets: [
          "**Growth:** does it help new, relevant people find you, or does it only manage the followers you already have?",
          "**Cleanup:** can it find accounts that don't follow back and inactive accounts, and unfollow them at a careful, human pace?",
          "**Scheduling:** posts and threads, images, a queue and a sense of your best time to post.",
          "**Analytics:** which posts and formats work, and who followed or unfollowed you.",
          "**Safety:** daily and hourly caps, random delays and a stop when X shows a warning. No tool can promise zero risk on X, but a good one is built to behave like a careful person.",
          "**Access and privacy:** what you have to give the tool, and where your data lives.",
          "**Price and billing:** what a full year really costs, and whether the plan renews by itself.",
        ],
      },
      {
        heading: "Growth: finding new followers",
        paragraphs: [
          "This is the biggest difference. GrowX's [smart auto follow](/features/twitter-auto-follow) follows the newest followers of accounts in your niche, because people who just followed a similar account are active and interested in your topic. Everyone else is ranked by a follow-back score from 1 to 99. On Premium, a **smart score** learns from your own follow-backs. A source leaderboard shows which sources bring followers who stay.",
          "It runs at a human pace. The Slow pace (about 100 follows a day) is free forever; Balanced (about 280 a day), Turbo and X Premium are part of Premium. Random delays, breaks and hourly and daily caps are always on.",
          "Circleboom's strength is search and filtering: finding accounts by keywords, location and other criteria in its interface. Its Pro plan can also auto-follow the accounts behind new tweets that match your keywords.",
        ],
        bullets: [
          "Any tool that follows accounts for you carries some risk on X, and no tool can promise zero risk. GrowX is built to behave like a careful person: optional warm-up and active hours, a slow-down after any X warning and an emergency stop (Alt+Shift+S).",
        ],
      },
      {
        heading: "Cleanup: non-followers and inactive accounts",
        paragraphs: [
          "Both tools help you find accounts that don't follow you back and inactive accounts, and unfollow them. This is Circleboom's best-known feature, with filters for accounts that look fake, inactive or spammy.",
          "GrowX's **Cleanup** scans your following and followers for **Not following back** and **Inactive** (latest post older than 30, 90, 180 or 365 days). Accounts with unknown activity are never called inactive. You review, filter and select, and GrowX unfollows at a careful pace, up to 30 an hour and 200 a day, re-checking each account right before it unfollows.",
          "The free plan allows up to 200 per run. Premium adds bulk unfollow of up to 5,000 in one run and **automatic cleanup** of GrowX's own follows that didn't follow back after 2, 5 or 7 days. More on how to [unfollow non-followers](/features/twitter-unfollow-tool).",
        ],
      },
      {
        heading: "Scheduling and writing",
        paragraphs: [
          "Circleboom schedules X posts with its **X Post Planner**, which is in the Limited plan or an add-on on Pro. **Circleboom Publish** is a separate product that posts to several social networks. That is a real advantage if you post beyond X.",
          "GrowX's scheduler is built only for X and is part of the same plan: posts and threads up to 25 parts, up to 4 images, X's own character counting, queue slots, a calendar, drafts, 52 templates and a best time to post heat map from your own posts. Premium adds unlimited scheduling, evergreen recycling and auto-plug. **GrowX AI** (Premium) writes, improves and threads posts with the AI built into Chrome on your own computer, so drafts are not sent to a server unless you pick OpenAI with your own key. See the [X post scheduler](/features/twitter-post-scheduler).",
          "One practical difference: Circleboom posts everything from its servers. With GrowX Premium, X's own scheduler sends single posts, even when the computer is off, but threads, polls and everything on the free plan need the computer on with your browser open. A post that would go out more than 6 hours late is never posted by itself; it waits as missed.",
        ],
      },
      {
        heading: "Analytics and unfollower tracking",
        paragraphs: [
          "Circleboom offers audience analytics, such as breakdowns of your followers and the accounts you follow, plus tools to look at your posts.",
          "GrowX's [analytics](/features/twitter-analytics) focus on what to do next: views, likes, reposts, replies, bookmarks and engagement rate for your recent posts, and which topics and formats work. Premium adds which posts brought followers, follower quality and a weekly report. The [unfollower tracker](/features/twitter-unfollower-tracker) checks once a day who followed and who unfollowed you.",
        ],
      },
      {
        heading: "Access, privacy and where it runs",
        paragraphs: [
          "**Connection.** Circleboom connects to your X account and says it is an official X Enterprise Developer. GrowX works inside the x.com tab you are already signed in to and never asks for your password.",
          "**Data.** GrowX keeps your settings, queue, history and analytics in your browser's storage, with optional browser sync and export. Circleboom, as a web service, stores what it needs on its servers.",
          `**Devices and accounts.** Circleboom works in any browser, including on a phone. GrowX needs ${ANY_BROWSER} on a computer with Windows, macOS or Linux (Chrome also on ChromeOS). GrowX links 2 X usernames free per account, with a workspace per X account on Premium; each Circleboom paid plan covers one X account, and more cost extra as add-ons.`,
          "Circleboom is a trademark of its owner. GrowX is an independent product and is not affiliated with or endorsed by Circleboom or X Corp.",
        ],
      },
      {
        heading: "What GrowX costs, in plain numbers",
        paragraphs: [
          `On ${CB_CHECKED} Circleboom's X tool cost ${CIRCLEBOOM.limited.yearly} a month billed yearly for its Limited Plan and ${CIRCLEBOOM.pro.yearly} a month billed yearly for Pro (accounts up to 25,000 followers), with Publish priced separately from ${CIRCLEBOOM.publish.pro.yearly} a month billed yearly. Our [Circleboom pricing guide](/blog/circleboom-pricing) breaks down every plan, add-on and what a year really costs.`,
          byCard("Every GrowX Premium plan is **prepaid and does not renew by itself**. When your days run out, you go back to the free plan, and nothing is charged unless you buy again. Payment is in crypto through NOWPayments. Full details are on the [pricing page](/pricing).", "With crypto, every GrowX Premium plan is **prepaid and does not renew by itself**: when your days run out, you go back to the free plan. By card (through Freemius, our reseller), monthly and yearly renew until you cancel, which you can do any time from your dashboard. Full details are on the [pricing page](/pricing)."),
          "Premium includes everything: the Balanced, Turbo and X Premium paces, the smart score, unlimited scheduling, evergreen recycling, GrowX AI, full analytics with the weekly report, follower quality, bulk unfollow and automatic cleanup.",
        ],
        bullets: [
          "**Free plan, forever:** auto follow at the Slow pace (about 100 a day), the scheduler with up to 10 posts waiting, analytics for your latest 30 posts, 7 days of unfollower history, fresh posts to reply to and cleanup runs of up to 200 accounts.",
          "**14-day Premium trial:** every Premium feature free for 14 days, no credit card, once per account. It starts by itself when a new account is ready.",
          `**Premium, 30 days:** ${PRICES.monthly}.`,
          `**Premium, 365 days:** ${PRICES.yearly}, about ${PRICES.yearlyPerMonth} a month.`,
          `**Premium, lifetime:** ${PRICES.lifetime} once.`,
          `**More X accounts:** every GrowX account links 2 X usernames for free. Extra slots are ${X_ACCOUNT_SLOT_PRICE_LABEL} each, one time, up to ${MAX_PURCHASED_X_ACCOUNT_SLOTS} extra slots per account.`,
        ],
      },
      {
        heading: "Where the savings come from",
        paragraphs: ["GrowX's prices are low, but the savings also come from how it is built:"],
        bullets: [
          "**One product instead of several.** Auto follow, cleanup, the scheduler, the AI writer, analytics, the unfollower tracker and the AI Reply Assistant are all in the same plan, so there is nothing to add on.",
          "**No X API costs to pass on.** GrowX works inside your own signed-in x.com tab instead of through an X developer app, so there are no X API fees to cover.",
          "**AI that costs nothing to run.** By default GrowX AI uses the model built into Chrome on your own computer: no API key and no per-word fees.",
          "**No servers holding your data.** Your queue, history and analytics stay in your browser, which keeps running costs low.",
          byCard("**Prepaid, no auto-renew.** You never pay for months you forgot about.", "**Card or crypto, your choice.** Cancel a card subscription any time from your dashboard, or prepay in crypto and never be charged again."),
          "**A free plan you can stay on.** It never ends, so you can grow on it and buy Premium only when you need a faster pace, unlimited scheduling or AI.",
        ],
      },
      {
        heading: "Three common cases",
        paragraphs: [
          "**The new creator.** You post a few times a week and want your first 1,000 followers. The free plan covers auto follow at the Slow pace, up to 10 queued posts and basic analytics, so the cost can be $0. Add the 14-day trial when you want to try the AI writer and full analytics. See [how to get your first 1,000 followers](/blog/first-1000-followers-on-x).",
          `**The consistent poster.** You post daily and want unlimited scheduling, evergreen posts and the weekly report. Yearly Premium at ${PRICES.yearly} covers all of it, about ${PRICES.yearlyPerMonth} a month.`,
          `**The long-term user.** You plan to use X seriously for years. Lifetime Premium is ${PRICES.lifetime} once, about the same as three years of the yearly plan, with no renewals after that.`,
        ],
      },
      {
        heading: "Work out what a year really costs",
        paragraphs: ["Use these steps for Circleboom or any other tool. Write the numbers down; it takes five minutes."],
        steps: [
          "**List the jobs you need:** finding new followers, unfollowing non-followers, scheduling, analytics, AI writing.",
          "**List the products or plans that cover them.** With some vendors, X management and multi-network scheduling are separate products. Circleboom, for example, sells Circleboom Publish separately from its X tool.",
          "**Take the plan that fits how you work,** not the cheapest one on the page. Check the limits that matter to you, such as how many accounts you can unfollow per day or how many posts you can schedule.",
          "**Multiply monthly prices by 12,** or use the yearly price if you will really commit for a year.",
          "**Add the products together,** then add any extra cost per X account if you manage more than one.",
          "**Check the renewal terms:** does the plan renew by itself, and can you get a refund if you forget to cancel?",
        ],
      },
      {
        heading: "Other Circleboom alternatives, by job",
        paragraphs: [
          "No single tool is right for everyone, so we keep a list of [Circleboom alternatives by job](/blog/circleboom-alternatives). It compares GrowX, Fedica, SocialDog, Typefully, Hypefury and PhantomBuster on price, auto follow, unfollower tracking and phone use.",
        ],
      },
      {
        heading: "How to switch from Circleboom to GrowX in one week",
        paragraphs: ["A one-week plan that keeps your account steady. If you still need Circleboom Publish for other networks, keep it for those and use GrowX for X."],
        steps: [
          "**Day 1:** install GrowX, open x.com in the same browser profile and finish the setup wizard. Write down your current follower and following counts so you can compare later.",
          "**Day 1:** pause any follow or unfollow automation in other tools, so only one tool acts on your account at a time.",
          "**Before your next Circleboom renewal:** if you are leaving, cancel on its account page. You keep access until the period you paid for ends. The X tool and Publish are canceled separately.",
          "**Day 2:** add three to five source accounts in your niche, or press **Find sources for me**, and start auto follow on the free **Slow** pace (or Balanced with Premium for an established account).",
          "**Day 3:** run a **Cleanup** scan and unfollow non-followers in small batches at the free Safe pace.",
          "**Day 4:** move your scheduled X posts into GrowX's queue and set your queue slots in **AI Creator Studio**.",
          "**Day 5 to 7:** check Analytics (who followed back) and the source leaderboard, and drop weak sources. Use the free 14-day Premium trial, which starts with your account, to try the AI writer, smart score and full analytics.",
        ],
      },
    ],
    faq: [
      {
        q: "What is the best Circleboom alternative?",
        a: "It depends on the job. For growing an X account with auto follow, cleanup, scheduling, analytics and AI writing in one place, GrowX is built for that. For scheduling across many networks, a multi-network scheduler such as Buffer may fit better.",
      },
      {
        q: "Is there a free Circleboom alternative?",
        a: "Yes. GrowX has a free plan forever with auto follow at the Slow pace, up to 10 posts waiting in the queue, analytics for your latest 30 posts, 7 days of unfollower history and cleanup runs of up to 200 accounts. Every Premium feature can also be tried free for 14 days without a card.",
      },
      {
        q: "What is the main difference between Circleboom and GrowX?",
        a: `Circleboom is a web-based account manager focused on audience analysis and cleanup. Its X post planner is in the Limited plan or an add-on on Pro. GrowX is a ${BROWSERS} extension focused on growth, with smart auto follow, scheduling, AI writing, analytics, an unfollower tracker and cleanup in one plan.`,
      },
      {
        q: "Can GrowX unfollow people who don't follow me back?",
        a: "Yes. GrowX Cleanup finds accounts that don't follow you back and inactive accounts, and unfollows the ones you select at a careful pace, up to 30 an hour and 200 a day, re-checking each account first. Premium adds bulk unfollow of up to 5,000 in one run.",
      },
      {
        q: "Is GrowX cheaper than Circleboom?",
        a: `Yes. GrowX has a free plan forever, and yearly Premium is ${PRICES.yearly} with growth, cleanup, scheduling, analytics and AI in one plan. Circleboom's cheapest paid X plan, Limited, is ${CIRCLEBOOM.limited.yearly} a month billed yearly, and Pro is ${CIRCLEBOOM.pro.yearly} a month billed yearly (prices on its site on ${CB_CHECKED}).`,
      },
      {
        q: "How much does GrowX cost, and does it renew?",
        a: byCard(
          `GrowX has a free plan forever. Premium is ${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days or ${PRICES.lifetime} for lifetime access. Every plan is prepaid and never renews by itself: when it ends you move back to the free plan, and nothing is charged unless you buy again.`,
          `GrowX has a free plan forever. Premium is ${PRICES.monthly} a month, ${PRICES.yearly} a year or ${PRICES.lifetime} for lifetime access. By card, monthly and yearly renew until you cancel, which you can do any time from your dashboard. In crypto, every plan is prepaid and never renews by itself: when it ends you move back to the free plan.`,
        ),
      },
      {
        q: "Can I cancel GrowX or get a refund?",
        a: byCard(
          "There is nothing to cancel: plans are prepaid in crypto and never renew by themselves. You can ask for a refund within 14 days of a purchase if you have not used Premium extensively in that time. Crypto refunds, where granted, are sent by hand, minus network fees.",
          "Yes, you can cancel a card plan any time: press Cancel renewal under Card billing on your dashboard. Premium stays on until the end of the period you paid for, and nothing more is charged. You can ask for a refund within 14 days of a purchase if you have not used Premium extensively in that time, by emailing support from your account email.",
        ),
      },
      {
        q: "How do I cancel Circleboom before I switch?",
        a: `Circleboom's help pages say to use the Cancel Subscription button on its account page. Its terms say a request by email, chat or phone does not count, and a subscription bought through Apple is canceled in your Apple account. If you pay for both the X tool and Publish, cancel each one. You keep access until the period you paid for ends (checked on ${CB_CHECKED}).`,
      },
      {
        q: "How do I pay for GrowX?",
        a: byCard("Premium is paid in crypto through NOWPayments. The free plan and the 14-day trial need no payment at all.", "Premium is paid by card through Freemius, our reseller, or in crypto through NOWPayments. The free plan and the 14-day trial need no payment at all."),
      },
      {
        q: "Does GrowX need my X password?",
        a: "No. GrowX works inside the x.com tab you are already signed in to in your browser. It never asks for your X password and does not use an X app connection.",
      },
      {
        q: "Does GrowX work on my phone?",
        a: `No. GrowX is an extension for ${BROWSERS} on a computer. If you manage X mainly from a phone, a web-based tool is a better fit.`,
      },
      {
        q: "Can I use GrowX and Circleboom together?",
        a: "Yes. They do not depend on each other, and switching itself does nothing to your account. Just run only one tool that follows or unfollows at a time, so your daily activity stays at a careful level, and start GrowX on the free Slow pace.",
      },
    ],
    relatedPosts: ["circleboom-pricing", "unfollow-inactive-accounts-twitter", "who-unfollowed-me-on-twitter"],
    relatedFeatures: ["twitter-auto-follow", "twitter-unfollow-tool", "twitter-post-scheduler"],
  },
  {
    slug: "tweet-hunter",
    name: "Tweet Hunter",
    site: "tweethunter.io",
    pricingUrl: "https://tweethunter.io/",
    alsoRead: { label: "Tweet Hunter's closing notice", href: TWEET_HUNTER.noticeUrl },
    factsChecked: TWEET_HUNTER.checked,
    answer: `GrowX is a Tweet Hunter alternative for X that takes new users: the Free plan costs ${PRICES.free} and Premium costs ${PRICES.yearly} a year.`,
    seoTitle: "Tweet Hunter Alternative for X (It Closes Jan 31, 2027)",
    description:
      "Tweet Hunter closes on January 31, 2027. See what to export first, what GrowX replaces on X, what it does not, and what it costs. Free plan, no card.",
    h1: "A Tweet Hunter alternative for X, now that Tweet Hunter is closing",
    lead:
      `Tweet Hunter closes on ${TH.closes} and has taken no new customers since ${TH.closedToNew}. For X (Twitter), GrowX can take over scheduling, AI writing and post analytics, and it adds paced auto follow, reply help and an unfollower tracker. It has a free plan. It has no library of viral posts, so choose another tool if that library was your main reason.`,
    newer: [...GROWX_COLUMN_NEWER, "rising"],
    blurb: `An X content suite that closes on ${TH.closes}: what to export first, and what GrowX replaces.`,
    keywords: ["Tweet Hunter alternative", "Tweet Hunter alternatives", "Tweet Hunter closing", "Tweet Hunter replacement", "Tweet Hunter shutting down", "X scheduler", "GrowX"],
    first: {
      heading: "What to do before Tweet Hunter closes",
      paragraphs: [`These steps follow [Tweet Hunter's own notice](${TWEET_HUNTER.noticeUrl}), which we read on ${TH.checked}. Do the first four before ${TH.closes}:`],
      steps: [
        "**Export your posts.** Press **Export as CSV** on the Drafts page, on the Published page, in your saved tweets and in your lists.",
        `**Copy scheduled posts by hand.** Tweet Hunter can't export them. Posts scheduled up to ${TH.closes} still go out. Later ones do not, so move them to another tool.`,
        `**Replace auto-DM now.** It stopped on ${TH.autoDmStopped}. If one of your posts still promises a DM, answer those people yourself.`,
        `**Start with the new tool while the old one still works.** Writing, scheduling, auto-retweet and analytics work until ${TH.closes}. Schedule each post in only one tool, so nothing goes out twice.`,
        `**Wait for your refund.** You don't have to ask. Tweet Hunter refunds the days or months after ${TH.closes} to the card you used.`,
        `**Don't leave anything behind.** All accounts and data are deleted by ${TWEET_HUNTER.dataDeletedBy}.`,
      ],
    },
    summary: [
      `**Tweet Hunter** is known as an X content suite: a web app with a large library of popular posts, AI writing, scheduling, automation and a CRM. Its notice says that X is changing its API and that Tweet Hunter can't run in a stable way any more, so it closes on ${TH.closes}.`,
      `**GrowX** is a ${BROWSERS} extension for growing on X. It schedules posts and threads, writes with AI on your own computer and shows how your posts did. It adds what a content suite is not built for: smart auto follow, an AI Reply Assistant, an unfollower tracker and cleanup.`,
      "GrowX is not a copy of Tweet Hunter. It has no library of viral posts, no full CRM and no phone app. If you used Tweet Hunter to plan, write and measure posts for X, GrowX covers that work.",
    ],
    theyDoWellHeading: "What people used Tweet Hunter for",
    theyDoWell: [
      "**An inspiration library.** A large collection of popular posts, for days without an idea of your own.",
      "**Writing and scheduling in one web app,** with AI writing help on its higher plan.",
      `**Automation around each post:** auto-retweet, auto-plug, evergreen posts and, until ${TH.autoDmStopped}, a DM to people who reacted to a post.`,
      "**A CRM for X:** lists of people to follow up with and reply to.",
    ],
    growxDiffers: sharedDiffers,
    table: [
      { label: "Free plan", them: TH.noNewCustomers, growx: GROWX.free },
      { label: "Starting price", them: TH.noNewCustomers, growx: GROWX.price },
      { label: "Platform", them: `Web app for X, until ${TH.closes}`, growx: GROWX.platform },
      { label: "Auto follow", them: "Not listed on tweethunter.io", growx: GROWX.follow },
      { label: "Scheduler", them: `Yes, until ${TH.closes}: posts and threads, plus evergreen tweets`, growx: GROWX.schedule },
      { label: "AI writing", them: `Yes, on its higher plan, until ${TH.closes}`, growx: GROWX.ai },
      { label: "Analytics", them: `Yes, until ${TH.closes}: follower growth, impressions, profile visits and engagement per post`, growx: GROWX.analytics },
      { label: "Unfollower tracking", them: "Not listed on tweethunter.io", growx: GROWX.unfollowers },
      {
        label: "Library of viral posts",
        them: "Yes: its homepage lists a searchable library of 2M+ viral tweets (3M+ in another place on the same page)",
        growx: "No. Rising in your niche shows posts that do unusually well right now, and there are 52 templates and an AI writer that works from your niche and voice",
      },
      { label: "Welcome DM to new followers", them: `No. Its auto-DM stopped on ${TH.autoDmStopped}`, growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "Not listed on tweethunter.io", growx: GROWX.followBack },
      { label: "How it reaches X", them: `Through its X app connection, which it stops using on ${TH.closes}`, growx: GROWX.connect },
      { label: "Posts while your computer is off", them: `Yes, for posts scheduled up to ${TH.closes}. Later ones are not published`, growx: GROWX.offline },
      { label: "Billing", them: `${TH.noNewCustomers}. Time after ${TH.closes} is refunded to the card you used`, growx: GROWX.billing },
    ],
    pickThemHeading: "When another kind of tool fits better",
    pickThem: [
      `You work from a phone. GrowX runs only in ${ANY_BROWSER} on a computer.`,
      "You post to several networks. GrowX is only for X.",
      "You need a library of viral posts to borrow ideas from. GrowX does not have one.",
      "Your scheduled threads must go out while your computer is off. GrowX sends threads only while your browser is open.",
    ],
    pickGrowx: [
      "You used Tweet Hunter to write, schedule and measure posts for X.",
      "Reach is your problem: you want to follow the right people, reply early and see who unfollows.",
      byCard("You want to pay once for a period you choose, with no subscription renewing in the background.", "You want a free plan forever and Premium from a few dollars, by card or prepaid in crypto (crypto plans never renew)."),
      `You work on X from ${ANY_BROWSER} on a computer most days anyway.`,
    ],
    sections: [
      {
        heading: "What GrowX replaces, job by job",
        paragraphs: ["These are the Tweet Hunter jobs that GrowX can take over on X:"],
        bullets: [
          "**Scheduling:** posts and threads of up to 25 parts, queue slots (09:00, 13:00 and 18:30 by default), a calendar, drafts and a best time to post from your own numbers. The free plan keeps up to 10 posts waiting, and Premium removes the limit. See the [X post scheduler](/features/twitter-post-scheduler).",
          "**AI writing (Premium):** GrowX AI writes, improves, finds hooks and turns notes into threads, in the style of your own posts and in 54 languages. It is built not to make up facts. See the [GrowX AI writer](/features/ai-tweet-writer).",
          "**Auto-retweet and evergreen posts (Premium):** your best posts go out again every 30 days by default, as a rotating variant or as a repost.",
          "**Auto-plug (Premium):** GrowX replies to your post with your call to action once it takes off (50 likes by default).",
          "**Analytics:** views, likes, reposts, replies, bookmarks and engagement rate for each post. See [Twitter analytics](/features/twitter-analytics).",
        ],
      },
      {
        heading: "What GrowX does not replace",
        paragraphs: ["Be clear about the gaps before you move:"],
        bullets: [
          "**The library of viral posts.** GrowX has none. Its closest feature is **Rising in your niche** (since version 2.8.0), which shows posts from the last two days that do far better than usual for the account that wrote them. It is not a library of old viral posts. Free shows the top 3 for 1 topic, and Premium shows all of them for up to 6 topics.",
          "**The CRM.** GrowX has a **People** page with tags, notes and a VIP mark. It is not a full CRM for finding and tracking clients.",
          "**A DM to people who react to a post.** GrowX has no such tool. Its free [New follower DM](/features/twitter-auto-dm) only welcomes people who just followed you.",
          "**Posting everything from a server.** With Premium, X's own scheduler sends your single posts while the computer is off. Threads, polls and everything on the free plan need your browser open.",
        ],
      },
      {
        heading: "How to move from Tweet Hunter to GrowX",
        paragraphs: ["A simple order that keeps your posting steady:"],
        steps: [
          "Add GrowX to your browser, open x.com in the same browser profile and finish the setup wizard.",
          "Recreate your posting times as queue slots in **AI Creator Studio**.",
          "Copy the text of your exported drafts into GrowX's own CSV template and import it. Free takes 10 rows per import, Premium up to 1,000. See how to [bulk schedule tweets from a CSV](/features/bulk-schedule-tweets).",
          "Add the scheduled posts you copied by hand, with their dates.",
          "Add three to five source accounts in your niche, or press **Find sources for me**, and start on the free Slow pace.",
          `Try every Premium feature free for ${TRIAL_DAYS} days, no credit card, before you decide whether you need it.`,
        ],
      },
      {
        heading: "Growth: the part a content suite leaves out",
        paragraphs: [
          "Good posts still need people to see them. On a small or medium account, most new followers come from the people you follow, the replies you write and the times you post. That daily work is GrowX's core.",
          "Smart auto follow reads the newest followers of accounts in your niche every hour, follows the most recent ones first and ranks everyone else by a follow-back score from 1 to 99. The Slow pace (about 100 follows a day) is free forever, with Balanced, Turbo and X Premium in Premium. Random delays, breaks, hourly and daily caps and a slow-down after any warning from X are always on. The [AI Reply Assistant](/features/twitter-reply-targets) lists fresh posts from your sources and VIPs so you can reply while it still counts, and [Cleanup](/features/twitter-unfollow-tool) finds accounts that don't follow back.",
        ],
        bullets: [
          "X does not allow automated following, so auto follow always carries some risk. Read [what X says about it](/features/twitter-auto-follow#does-x-allow-auto-follow) first. You can leave auto follow off and use the rest.",
        ],
      },
      {
        heading: "Other Tweet Hunter alternatives, by job",
        paragraphs: [`GrowX is not the right tool for everyone. We read these facts on each tool's own site on ${TH.checked}:`],
        bullets: [
          "**Writing posts and threads:** Typefully, a writing app that also posts to other networks. See [Typefully vs GrowX](/alternatives/typefully).",
          "**Reposting your best posts on several networks:** Hypefury. It posts to X through your own X developer app, and X bills you for those posts. See [Hypefury vs GrowX](/alternatives/hypefury).",
          "**Working from a phone:** SocialDog has iPhone and Android apps. See [SocialDog vs GrowX](/alternatives/socialdog).",
          "**Audience analysis:** Fedica. See [Fedica vs GrowX](/alternatives/fedica).",
        ],
      },
    ],
    faq: [
      {
        q: "When does Tweet Hunter close?",
        a: `Tweet Hunter closes on ${TH.closes}, according to its own help center. It has taken no new trials or subscriptions since ${TH.closedToNew}, and its auto-DM stopped on ${TH.autoDmStopped}. Accounts and data are deleted by ${TWEET_HUNTER.dataDeletedBy}.`,
      },
      {
        q: "Can I export my Tweet Hunter posts?",
        a: `Yes, most of them. Drafts, published posts, saved tweets and lists have an Export as CSV button. Scheduled posts can't be exported, so copy the ones you want to keep by hand. Do both before ${TH.closes}.`,
      },
      {
        q: "Is GrowX a full Tweet Hunter replacement?",
        a: "No. GrowX covers scheduling, AI writing and post analytics for X, and it adds auto follow, reply help and an unfollower tracker. It has no library of viral posts, no full CRM, no DM to people who react to a post and no phone app, and it sends threads only while your browser is open.",
      },
      {
        q: "Is there a free alternative to Tweet Hunter?",
        a: `Yes. GrowX has a free plan forever with the scheduler (up to 10 posts waiting), 52 templates, analytics for your latest 30 posts, auto follow at the Slow pace and 7 days of follower history. Every Premium feature can be tried free for ${TRIAL_DAYS} days, no credit card.`,
      },
      {
        q: "Does GrowX need my X password?",
        a: "No. GrowX works in your browser, through the x.com session you are already signed in to. It never asks for or stores your X password and does not use X OAuth.",
      },
      {
        q: "Does GrowX post when my computer is off?",
        a: OFFLINE_POSTS_ANSWER,
      },
    ],
    relatedPosts: ["typefully-vs-tweet-hunter", "best-twitter-growth-tools", "how-to-schedule-tweets"],
    relatedFeatures: ["twitter-post-scheduler", "ai-tweet-writer", "twitter-analytics"],
  },
  {
    slug: "hypefury",
    name: "Hypefury",
    site: "hypefury.com",
    pricingUrl: "https://hypefury.com/features-pricing",
    factsChecked: HYPEFURY_CHECKED,
    answer: `GrowX is a cheaper Hypefury alternative for X with no X developer app to set up: the Free plan costs ${PRICES.free} and Premium costs ${PRICES.yearly} a year.`,
    seoTitle: "Hypefury Alternative for X (Twitter): GrowX",
    description:
      "Hypefury now posts to X through your own X developer app. Compare GrowX on the queue, evergreen posts, auto-plug, growth tools and price, side by side.",
    h1: "A Hypefury alternative for X, with growth built in",
    lead:
      `GrowX is a Hypefury alternative for people who want growth tools for X (Twitter) and no developer app. Hypefury posts to X through your own X developer app, and X bills you for each post. GrowX is a ${BROWSERS} extension with a posting queue, evergreen recycling and auto-plug (the last two on Premium), plus smart auto follow and an unfollower tracker. It has a free plan forever.`,
    blurb: "A scheduler for seven networks that posts to X through your own developer app, compared with a growth extension.",
    keywords: ["Hypefury alternative", "Hypefury alternatives", "Hypefury for X", "Hypefury replacement", "evergreen tweets", "auto plug Twitter", "GrowX"],
    summary: [
      "**Hypefury** has long been a well-known X tool: it schedules posts and threads, re-shares your best posts on an evergreen loop and adds an auto-plug, a reply with your offer, under posts that take off. Today it covers seven networks: Instagram, Facebook, Threads, LinkedIn, TikTok, Bluesky and X.",
      "Its X support works differently now. Hypefury's pricing page says X connects through your own X developer app, and that X bills you for posting. That follows the changes to X's paid API in 2025 and 2026, which our guide to [why auto follow tools stopped working](/blog/why-twitter-auto-follow-tools-broke) explains.",
      "**GrowX** works in the x.com tab you are already signed in to, so there is no developer app to set up and no fee from X for each post. It covers Hypefury's main X jobs, a **posting queue**, **evergreen posts** and **auto-plugs** (the last two on Premium), and adds growth tools Hypefury does not list, such as smart auto follow and an unfollower tracker.",
    ],
    theyDoWell: [
      "**Evergreen posting and auto-plugs,** on every plan: evergreen posts fill empty slots on X, Bluesky and LinkedIn, and a global auto-plug writes AI variations.",
      "**Seven networks in one app.** Instagram, Facebook, Threads, LinkedIn, TikTok, Bluesky and X, each counted as one platform.",
      "**Keyword auto DMs.** On Instagram and X, anyone who comments a keyword you choose gets your link by DM.",
    ],
    growxDiffers: sharedDiffers,
    table: [
      { label: "Free plan", them: "No free plan. A 7-day free trial of Creator, no card needed", growx: GROWX.free },
      { label: "Starting price", them: "Flexible: $6 a month per platform, or $60 a year per platform (Creator $19 a month or $190 a year)", growx: GROWX.price },
      { label: "Platform", them: "A web app that schedules for Instagram, Facebook, Threads, LinkedIn, TikTok, Bluesky and X", growx: GROWX.platform },
      { label: "Auto follow", them: "Not listed on hypefury.com", growx: GROWX.follow },
      { label: "Scheduler", them: "Yes, for all 7 networks. X connects through your own X developer app, and X bills you for posting", growx: GROWX.schedule },
      { label: "AI writing", them: "Yes: 20 AI posts a month on Flexible, 300 on Creator, 1,000 on Pro", growx: GROWX.ai },
      { label: "Analytics", them: "Yes, for Instagram, Threads, LinkedIn and X", growx: GROWX.analytics },
      { label: "Unfollower tracking", them: "Not listed on hypefury.com", growx: GROWX.unfollowers },
      { label: "Welcome DM to new followers", them: "Not in its plans. Its auto DMs go to people who comment a keyword you choose (Instagram and X)", growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "Not listed on hypefury.com", growx: GROWX.followBack },
      { label: "How it reaches X", them: "Through your own X developer app, which X bills for each post", growx: GROWX.connect },
      { label: "Evergreen recycling", them: "Yes, on every plan: evergreen posts reposted in empty slots (X, Bluesky, LinkedIn)", growx: "Premium: best posts again every N days (30 by default) with rotating variants, or reposted" },
      { label: "Auto-plug", them: "Yes, on every plan: a global auto-plug with AI-written variations", growx: "Premium: a reply with your call to action once a post takes off (50 likes by default)" },
    ],
    pickThem: [
      "You post to several networks (Instagram, Facebook, Threads, LinkedIn, TikTok, Bluesky and X) and want one scheduler for all of them.",
      "Your scheduled threads, not only single posts, must go out while your computer is off, and you are happy to set up an X developer app and pay X for posting.",
      "You want keyword auto DMs: a DM with your link to anyone who comments a word you choose.",
    ],
    pickGrowx: [
      "X is where your audience is and you want a queue, evergreen posts and auto-plugs without setting up an X developer app.",
      "You also want to grow: follow the right people, reply early and see who unfollows.",
      byCard("You prefer prepaid plans that never renew by themselves.", "You want to pay by card or prepay in crypto (crypto plans never renew)."),
    ],
    sections: [
      {
        heading: "What a Hypefury alternative for X needs",
        paragraphs: ["Before you move a routine you have used for years, check that the new tool covers each part of it:"],
        bullets: [
          "**A queue with time slots,** so new posts drop into the next free slot instead of needing a date each time.",
          "**Threads and images,** with character counting that matches X, including links counted as 23 characters.",
          "**Evergreen recycling** with variants, so followers don't see the exact same text again.",
          "**Auto-plug:** a reply with your call to action once a post passes a number of likes.",
          "**Analytics** that show which posts worked, so you know what deserves an evergreen slot.",
          "**Safety:** a daily posting cap, a minimum gap between posts and a pause when X shows a warning.",
        ],
      },
      {
        heading: "How GrowX covers Hypefury's X jobs",
        paragraphs: [
          "The GrowX composer writes posts and threads up to 25 parts with up to 4 images, counts characters the way X does, and posts now, at a time you pick or into queue slots (09:00, 13:00 and 18:30 by default). The free plan keeps up to 10 posts waiting; Premium removes the limit and adds **evergreen recycling** and **auto-plug**.",
          "Around the queue you get a **best time to post** from your own posts, a calendar, drafts and 52 templates. **GrowX AI** (Premium) writes, improves and threads posts on your own computer by default, with no API key.",
          "Posting has its own safety rules: a daily cap (20 by default), a 5-minute minimum gap and a pause on any warning from X. With Premium, X's own scheduler sends your single posts, even when the computer is off. One honest limit: threads, polls and everything on the free plan go out from your own browser, so the computer has to be on with the browser open. A post that would go out more than 6 hours late is never posted by itself; it waits as missed. See the [X post scheduler](/features/twitter-post-scheduler).",
        ],
      },
      {
        heading: "Growth: the part a scheduler leaves out",
        paragraphs: ["A queue keeps you posting, but it does not bring new people to your posts. GrowX adds the growth tools a scheduler leaves out:"],
        bullets: [
          "[Smart auto follow](/features/twitter-auto-follow) follows the newest followers of accounts in your niche and ranks everyone else by a follow-back score from 1 to 99, at a human pace with breaks and caps. The Slow pace (about 100 a day) is free.",
          "The [AI Reply Assistant](/features/twitter-reply-targets) lists fresh posts from your sources and VIPs, so you can reply early. You read and approve every reply.",
          "The [unfollower tracker](/features/twitter-unfollower-tracker) shows who followed and who unfollowed you each day.",
          "[Cleanup](/features/twitter-unfollow-tool) finds accounts that don't follow back or have gone inactive, and unfollows them at a careful pace.",
          "No tool can promise zero risk on X. Start on the free Slow pace; GrowX slows down by itself after any warning from X.",
        ],
      },
      {
        heading: "Pick the right posts for evergreen",
        paragraphs: ["Evergreen recycling only pays off when the posts deserve a second life. Prune before you move a big library:"],
        bullets: [
          "**Pick posts that aged well:** how-tos, frameworks, lists and lessons. Drop news, dates and replies to a moment.",
          "**Use your numbers.** Keep posts that beat your usual engagement rate and drop the rest. The free [engagement rate calculator](/tools/twitter-engagement-rate-calculator) compares them fairly, and [GrowX analytics](/features/twitter-analytics) shows which topics and formats work.",
          "**Write variants.** Two or three openings for the same idea keep regular followers from seeing the exact same text again.",
          "**Leave a long gap.** A month or more between repeats is a sensible start, so new followers see the post and older ones have forgotten it.",
          "**Retire tired posts.** If a recycled post does much worse than the first time, take it out of the loop.",
        ],
      },
      {
        heading: "If your X analytics tool shut down",
        paragraphs: [
          "X tools come and go. On July 1, 2026, **BlackMagic**, an X analytics tool that had joined Hypefury, shut down as well. Before you move, write down your baseline (followers, typical views and engagement rate, best topics) and list the jobs the old tools did for you.",
          "GrowX Analytics covers post stats, best times, follow-backs and unfollower tracking, and keeps your numbers in your browser's storage on your computer. Our guide to [Twitter analytics tools](/blog/twitter-analytics-tools) has the full checklist for moving.",
        ],
      },
      {
        heading: "Other Hypefury alternatives, by job",
        paragraphs: ["No single tool fits everyone. These are well-known options and the job each one is mainly used for. Check each vendor's site for current features and prices; they change often."],
        bullets: [
          "**Typefully:** a writing and scheduling app built around threads, good if drafting is the part you care most about. See [Typefully vs GrowX](/alternatives/typefully).",
          "**Buffer:** a calendar for many networks with a free plan, fine if X is one channel among several.",
          "**X's own composer:** it can schedule single posts, which is enough for occasional use.",
          `**Not Tweet Hunter:** it closes on ${TH.closes} and takes no new customers. If you use it today, read [what to do before Tweet Hunter closes](/alternatives/tweet-hunter).`,
        ],
      },
      {
        heading: "Posting to X through Hypefury: what it costs",
        paragraphs: [
          "Hypefury's pricing page says X connects through your own X developer app, and that X bills you for posting. That cost comes on top of your Hypefury plan. Under X's pay-per-use API, X listed $0.015 for each post and $0.20 for a post with a link from 20 April 2026, according to [its developer announcement](https://devcommunity.x.com/t/x-api-pricing-update-owned-reads-now-0-001-other-changes-effective-april-20-2026/263025). X changes these prices from time to time, so check its pricing page.",
          "For a few posts a day the fee is small, but links, threads and evergreen reposts all count as posts. GrowX posts through your signed-in x.com tab instead, so X sends you no bill for posting. The trade-off is that your browser has to be open at the scheduled time, except for single posts on Premium, which X's own scheduler sends.",
        ],
      },
      {
        heading: "Moving your Hypefury routine to GrowX",
        paragraphs: ["A move that keeps your posting steady:"],
        steps: [
          "Install GrowX, open x.com in the same browser profile and finish the setup wizard.",
          "Set your queue slots in **AI Creator Studio** to the times you used in Hypefury.",
          "Copy your best evergreen posts across. After a few weeks, use [analytics](/features/twitter-analytics) to pick which ones deserve evergreen slots.",
          "Turn on evergreen recycling and auto-plug in the free 14-day Premium trial, and set the like threshold that suits your account.",
          "Queue a week of posts, then add growth: a few source accounts in your niche on the free Slow pace.",
        ],
      },
    ],
    faq: [
      {
        q: "Does Hypefury still work with X?",
        a: "Yes, again. Its pricing page lists X among seven networks, and says X connects through your own X developer app and that X bills you for posting. GrowX needs no developer app: it works in the x.com tab you are already signed in to.",
      },
      {
        q: "What is the best Hypefury alternative for X?",
        a: "If you used Hypefury for a queue, evergreen posts and auto-plugs on X, GrowX covers all three (evergreen and auto-plug are Premium) and adds auto follow, analytics, an unfollower tracker and an on-device AI writer.",
      },
      {
        q: "Does GrowX have evergreen posts and auto-plug like Hypefury?",
        a: "Yes, both are part of Premium. Evergreen recycling posts your best posts again every N days (30 by default) with rotating variants, and auto-plug replies with your call to action once a post takes off (50 likes by default).",
      },
      {
        q: "Is there a free Hypefury alternative for X?",
        a: "GrowX has a free plan forever with the scheduler (up to 10 posts waiting), best time to post, 52 templates and analytics for your latest 30 posts. Evergreen recycling and auto-plug are Premium, which you can try free for 14 days.",
      },
      {
        q: "Does GrowX post when my computer is off?",
        a: OFFLINE_POSTS_ANSWER,
      },
    ],
    relatedPosts: ["how-to-schedule-tweets", "typefully-vs-tweet-hunter", "twitter-analytics-tools"],
    relatedFeatures: ["twitter-post-scheduler", "twitter-analytics", "twitter-auto-follow"],
  },
  {
    slug: "typefully",
    name: "Typefully",
    site: "typefully.com",
    pricingUrl: "https://typefully.com/pricing",
    factsChecked: FACTS_CHECKED,
    answer: cheaperAnswer("Typefully"),
    seoTitle: "Typefully Alternative for X Growth: GrowX Compared",
    description:
      byCard(
        "A Typefully alternative for growing on X: compare GrowX on writing, scheduling, on-device AI, growth tools and prepaid pricing. See who should pick which.",
        "A Typefully alternative for growing on X: compare GrowX on writing, scheduling, on-device AI, growth tools and pricing. See who should pick which.",
      ),
    h1: "A Typefully alternative for when you need reach, not only a better editor",
    lead:
      `GrowX is a Typefully alternative for people who want to grow on X (Twitter). It is a ${BROWSERS} extension for X with a composer, queue slots and an on-device AI writer, plus growth tools: smart auto follow, an AI Reply Assistant and an unfollower tracker. It has a free plan forever. Typefully still fits better if you mainly care about the editor or post to several networks.`,
    blurb: "A writing-first editor for several networks, compared with an X growth extension.",
    keywords: ["Typefully alternative", "Typefully alternatives", "Typefully vs GrowX", "thread writer", "X scheduler", "GrowX"],
    summary: [
      "**Typefully** is a writing and scheduling app. Its strength is a calm editor built around threads and long posts, with drafts, scheduling and support for several networks besides X. It is a web app that publishes your scheduled posts for you.",
      `**GrowX** is a ${BROWSERS} extension built only for X. It has a composer with threads, queue slots and a best time to post, an AI writer that runs on your computer, and growth tools a writing app is not built for: smart auto follow, an AI Reply Assistant, an unfollower tracker and cleanup.`,
      "If drafting is the job you want to enjoy, Typefully is a good home for it. If your posts are fine but your audience isn't growing, GrowX covers the work around them.",
    ],
    theyDoWell: [
      "**A writing-first editor** for posts and threads, popular with writers who care about drafting itself.",
      "**Several networks,** so one draft can go to X and other networks.",
      "**Auto-publishing,** so scheduled drafts go out while your computer is off.",
      "**Auto-plug, scheduled retweets and replies** on every plan, including Free.",
    ],
    growxDiffers: sharedDiffers,
    table: [
      { label: "Free plan", them: "Yes, $0: 10 posts a month, 1 social set, 1 user, limited media uploads; no AI or X analytics", growx: GROWX.free },
      { label: "Starting price", them: "Creator: $99 a year (annual billing only). Business: $18 a month per social set, billed yearly", growx: GROWX.price },
      { label: "Platform", them: "Web app (and a Mac app) for X, Bluesky, LinkedIn, Threads, Mastodon and Substack", growx: GROWX.platform },
      { label: "Auto follow", them: "Not listed on typefully.com", growx: GROWX.follow },
      { label: "Scheduler", them: "Yes, on every plan: posts, threads, calendar and queue; 10 posts a month free, 1,000 on Creator, 1,500 on Business", growx: GROWX.schedule },
      { label: "AI writing", them: "Writing Assistant and Rewrite & Improve on Creator and Business, not on Free", growx: GROWX.ai },
      { label: "Analytics", them: "X analytics on Creator and Business: detailed metrics, followers per day, profile conversion rate, CSV download", growx: GROWX.analytics },
      { label: "Unfollower tracking", them: "Not listed on typefully.com", growx: GROWX.unfollowers },
      { label: "Welcome DM to new followers", them: "Not listed on typefully.com", growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "Not listed on typefully.com", growx: GROWX.followBack },
      { label: "How it reaches X", them: "You connect your X account to Typefully", growx: GROWX.connect },
      { label: "Posts while your computer is off", them: "Yes: scheduled drafts auto-publish at their scheduled time", growx: GROWX.offline },
      { label: "Billing", them: "Free plan, or yearly billing (Creator is annual billing only)", growx: GROWX.billing },
    ],
    pickThem: [
      "Writing is the part you want to get better at, and you care about the editor itself.",
      "You publish the same ideas to X and other networks.",
      "Scheduled threads, not only single posts, must go out while your computer is off.",
      `You prefer a web app to a browser extension, or you don't use ${ANY_BROWSER} on a computer.`,
    ],
    pickGrowx: [
      "X is your main network and you want more of the right people to see your posts.",
      "You want AI help that runs on your own computer, without an API key.",
      "You want follow, reply, analytics and cleanup tools next to your scheduler.",
      byCard("You prefer prepaid plans that never renew by themselves.", "You want to pay by card or prepay in crypto (crypto plans never renew)."),
    ],
    sections: [
      {
        heading: "Writing: an editor versus a composer with growth around it",
        paragraphs: [
          "Typefully is built for the act of writing: a focused editor for threads and long posts, drafts you come back to, and scheduling. People who draft a lot like it for exactly that reason.",
          "GrowX's composer is practical rather than minimal: X's own character counting (links count as 23), threads up to 25 parts, up to 4 images per post, drafts, 52 templates, your own templates and a thread splitter. **GrowX AI** (Premium) writes, improves, finds hooks and turns notes into threads, on your own computer by default, and is built not to make up facts. See the [GrowX AI writer](/features/ai-tweet-writer).",
        ],
      },
      {
        heading: "Growth: what happens after you post",
        paragraphs: [
          "A well-written thread still needs readers. GrowX's [smart auto follow](/features/twitter-auto-follow) follows the newest followers of accounts in your niche, the people most likely to be interested, and scores everyone else 1-99 for follow-back. It runs at a human pace with random delays, breaks and hourly and daily caps, and slows down by itself after any X warning.",
          "Around that sit the [AI Reply Assistant](/features/twitter-reply-targets) for replying early to fresh posts, an [unfollower tracker](/features/twitter-unfollower-tracker) that shows who followed and unfollowed you each day, and Cleanup for accounts that don't follow back. No tool can promise zero risk on X; start with the free Slow pace.",
        ],
      },
      {
        heading: "Scheduling and when posts go out",
        paragraphs: [
          "Typefully publishes scheduled drafts for you, so your computer can be off. GrowX Premium does the same for single posts through X's own scheduler. Threads, polls and everything on the free plan go out from your own browser, which has to be running; a post more than 6 hours late is never posted by itself and waits as missed.",
          "In return your X login never leaves your computer, and GrowX plans your week from your own numbers: queue slots, a best time to post heat map from your posts and your followers' activity, a calendar, a daily cap and a minimum gap between posts. See the [X post scheduler](/features/twitter-post-scheduler).",
        ],
      },
      {
        heading: "Trying GrowX next to Typefully",
        paragraphs: ["You can keep Typefully for writing and add GrowX for growth. Just let only one tool post any given post."],
        steps: [
          "Add GrowX to your browser and finish the setup wizard in the browser profile you use for x.com.",
          "Add three to five source accounts in your niche, or press **Find sources for me**, and start the free Slow pace.",
          "Open the AI Reply Assistant once or twice a day and reply early to fresh posts in your niche.",
          "After two weeks, read your analytics and the follower tracker to see what brought people in.",
        ],
      },
    ],
    faq: [
      {
        q: "Is GrowX a good Typefully alternative?",
        a: "If you post only to X and want to grow, yes: it schedules posts and threads, writes with on-device AI and adds smart auto follow, an AI Reply Assistant, analytics and an unfollower tracker. If you publish to several networks or mainly want a writing editor, Typefully may suit you better.",
      },
      {
        q: "Can I use GrowX together with Typefully?",
        a: "Yes. Just let only one tool post a given post, so nothing goes out twice.",
      },
      {
        q: "Does GrowX AI send my drafts anywhere?",
        a: "Not by default. GrowX AI uses the AI model built into Chrome on your own computer, with no API key. If you pick OpenAI with your own key, your requests go to OpenAI. Your drafts are never sent to GrowX. When no AI is available, the buttons fall back to templates.",
      },
      {
        q: "Does GrowX post when my computer is off?",
        a: OFFLINE_POSTS_ANSWER,
      },
    ],
    relatedPosts: ["typefully-vs-tweet-hunter", "how-to-write-a-twitter-thread", "best-twitter-growth-tools"],
    relatedFeatures: ["ai-tweet-writer", "twitter-auto-follow", "twitter-post-scheduler"],
  },
  // PhantomBuster: every detail read on its own pages on 13 Dec 2026, re-checked 20 Dec 2026 (SEO_CHANGES.md lists the URLs):
  // phantombuster.com/pricing, support.phantombuster.com "What Each PhantomBuster Plan Includes" (updated 23 Oct 2026),
  // "How to Make the Most of Your PhantomBuster Free Trial" (18 May 2026) and "How to Use the Twitter/X Auto Follow"
  // (3 Jun 2026). Anything those pages do not say is "Not listed on phantombuster.com".
  {
    slug: "phantombuster",
    name: "PhantomBuster",
    site: "phantombuster.com",
    pricingUrl: "https://phantombuster.com/pricing",
    factsChecked: FACTS_CHECKED,
    answer: cheaperAnswer("PhantomBuster"),
    seoTitle: "PhantomBuster Alternative for X Auto Follow: GrowX",
    description:
      "Looking for a PhantomBuster alternative for X? Compare GrowX on auto follow, unfollow, safety and price, and see when PhantomBuster fits better. Try free.",
    h1: "A PhantomBuster alternative built for growing on X",
    lead:
      `GrowX is a PhantomBuster alternative for auto follow on X (Twitter). It is a ${BROWSERS} extension that finds people likely to follow you back, follows them at a human pace, cleans up non-followers, schedules posts and tracks who unfollowed you, with a free plan forever. PhantomBuster still fits better if you automate many platforms, need runs while your computer is off, or feed a CRM.`,
    blurb: "A cloud automation platform for many networks, compared with an X growth extension.",
    keywords: [
      "PhantomBuster alternative",
      "PhantomBuster alternatives",
      "PhantomBuster Twitter auto follow alternative",
      "PhantomBuster vs GrowX",
      "Twitter auto follow tool",
      "GrowX",
    ],
    summary: [
      "**PhantomBuster** is a cloud automation platform. Its automations, called Phantoms, extract data and take actions on more than 15 platforms, including LinkedIn, X (Twitter) and Instagram, and chains of them run as Workflows. On X, its Auto Follow Phantom follows the profile URLs you give it, from a single link, a Google Sheet or a CSV file, using your X session cookie connected through its browser extension.",
      `**GrowX** is a ${BROWSERS} extension built only for growing on X. It decides who to follow for you (the newest followers of accounts in your niche, scored 1-99 for follow-back), follows at a human pace with breaks and caps, and adds a post scheduler, an on-device AI writer, analytics, an unfollower tracker and cleanup.`,
      "Choose PhantomBuster for automation across many networks, cloud runs and CRM exports. Choose GrowX if X growth is the job and you want it planned, paced and measured in one place.",
    ],
    theyDoWell: [
      "**Many platforms in one place.** More than 15 platforms and over 100 automations and workflows, including LinkedIn and Sales Navigator automation.",
      "**Runs in the cloud.** Once a Phantom is launched, it keeps running with your browser closed.",
      "**Chains and schedules.** Launch a Phantom once, on a schedule or right after another one finishes, such as a follower collector feeding Auto Follow.",
      "**Data out.** Results go to a spreadsheet or a CRM, and integrations include HubSpot and other CRMs, Zapier, Make, n8n and an MCP server.",
    ],
    growxDiffers: [
      "**It picks who to follow.** PhantomBuster's Auto Follow follows the list you bring. GrowX finds the people: the newest followers of accounts in your niche, ranked by a follow-back score, with filters and a source leaderboard. [Auto follow](/features/twitter-auto-follow) explains how.",
      "**Pacing is built in.** Random delays, breaks, hourly and daily caps, a slow-down after any X warning and an emergency stop are always on, not settings to work out per launch.",
      "**Growth around the follows.** A post scheduler, GrowX AI, analytics with who followed back, an unfollower tracker and cleanup sit in the same dashboard and plan.",
      "**No session cookie to copy.** GrowX works inside the x.com tab you are already signed in to in your browser, and your queue, history and analytics stay in your browser.",
      byCard("**Prepaid pricing.** A free plan forever, then Premium for 30 days, 365 days or lifetime, prepaid in crypto. Nothing renews by itself.", "**Simple pricing.** A free plan forever, then Premium monthly, yearly or lifetime: by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews)."),
    ],
    table: [
      { label: "Free plan", them: "A 14-day free trial with no card (5 slots, 2 hours of execution time), then a Free plan: 30 minutes of execution time a month, 1 slot, exports capped at 10 rows", growx: GROWX.free },
      { label: "Starting price", them: "Start: $69 a month, or $56 a month billed yearly (Grow $159 or $128, Scale $439 or $352)", growx: GROWX.price },
      { label: "Platform", them: "Cloud automation platform for more than 15 networks, with a browser extension to connect accounts", growx: GROWX.platform },
      {
        label: "Auto follow",
        them: "Auto Follow Phantom: follows the X profile URLs you provide (one link, a Google Sheet, or a CSV on paid plans); its own guide suggests 50 to 80 follows or unfollows a day",
        growx: GROWX.follow,
      },
      { label: "Scheduler", them: "Twitter Auto Poster schedules and posts your pre-written tweets; any Phantom can run on a schedule", growx: GROWX.schedule },
      { label: "AI writing", them: "AI filtering and writing on every plan, using AI credits (1k on the trial, 10k a month on Start)", growx: GROWX.ai },
      { label: "Analytics", them: "Data extraction only (such as Tweet Extractor and Profile Scraper) to a spreadsheet or CRM. An X analytics dashboard is not listed on phantombuster.com", growx: GROWX.analytics },
      { label: "Unfollower tracking", them: "Not listed on phantombuster.com", growx: GROWX.unfollowers },
      { label: "Welcome DM to new followers", them: "No new-follower trigger: its Twitter Message Sender messages the profile URLs you give it, 10 per launch at most", growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "No built-in mode: you can chain its Follower Collector (up to 70 recent followers per account) with Auto Follow yourself", growx: GROWX.followBack },
      {
        label: "Unfollow non-followers",
        them: "Auto Follow can unfollow, or unfollow only if they don't follow you, for the profile URLs you give it",
        growx: "Cleanup: not following back, or no post for 30, 90, 180 or 365 days. Up to 30 an hour and 200 a day, each account re-checked first. 200 per run free, up to 5,000 at once on Premium",
      },
      { label: "How it reaches X", them: "Your X session cookie, connected through the PhantomBuster browser extension", growx: GROWX.connect },
      { label: "Runs while your computer is off", them: "Yes, it runs in the cloud", growx: "Auto follow and cleanup: no, they need your browser running. Single posts on Premium: yes, X's own scheduler sends them" },
      { label: "Billing", them: "Monthly or yearly subscription, charged at the start of each billing cycle; cancel any time", growx: GROWX.billing },
    ],
    pickThem: [
      "You automate more than X: LinkedIn, Sales Navigator, Instagram or other platforms, from one account.",
      "Your automations must keep running while your computer is off.",
      "You want results in a CRM, a spreadsheet or another tool through integrations or an API.",
      "You already have exact lists of profiles and want a tool that follows exactly those, on a schedule you set.",
      ...byCard(["You need to pay by card on a subscription."], []),
    ],
    pickGrowx: [
      "Growing on X is the job, and you want the tool to find people likely to follow back.",
      "You want pacing, caps and an emergency stop built in rather than tuned per launch.",
      "You want auto follow, cleanup, scheduling, AI writing and analytics in one plan.",
      `You would rather not copy a session cookie, and you work from ${ANY_BROWSER} on a computer.`,
      byCard("You prefer prepaid plans that never renew by themselves.", "You want to pay by card or prepay in crypto (crypto plans never renew)."),
    ],
    sections: [
      {
        heading: "Why people look for a PhantomBuster alternative for X",
        paragraphs: ["PhantomBuster is a strong general automation tool. People who mainly want to grow on X tend to look elsewhere for a few reasons:"],
        bullets: [
          "**They need the people, not only the follows.** Auto Follow follows the profiles you give it, so finding the right audience is still your job, or another Phantom's.",
          "**Execution time and slots.** Plans are measured in monthly execution time and automation slots. For one X account, that can be more machinery than the job needs.",
          "**Safety is up to you.** Its own guide recommends 50 to 80 follows or unfollows a day, spread across several launches, and about 10 profiles per launch to stay extra safe.",
          "**One job, one tool.** Growth on X also means posting, replying and checking what worked, which an automation platform leaves to other tools.",
        ],
      },
      {
        heading: "Auto follow: a list you bring vs. an audience GrowX finds",
        paragraphs: [
          "With PhantomBuster, you collect profile URLs first, for example with its Twitter Follower Collector, then feed them to Auto Follow on a schedule. Each launch processes a batch, 50 profiles by default.",
          "GrowX starts from **source profiles**: accounts your ideal audience already follows. It reads their newest followers every hour, follows the most recent ones first and ranks everyone else by a follow-back score from 1 to 99, with filters for private, photo-less, inactive or very large accounts. On Premium, sources can also be a post's reposts, replies and likes, searches and #hashtags, or X Lists. If you already have a list, [bulk follow](/features/bulk-follow-twitter) works through it at the same careful pace.",
        ],
      },
      {
        heading: "Pace and safety",
        paragraphs: [
          "Any tool that follows accounts for you carries some risk on X, and no tool can promise zero risk. PhantomBuster's guidance is to start slowly, stay around 50 to 80 actions a day and refresh your session cookie when asked.",
          "GrowX builds the pacing in. The Slow pace (about 100 follows a day, 50 to 120 seconds apart, a 20-minute break every 10) is free forever; Balanced, Turbo and X Premium paces are part of Premium. It slows down after any X warning, holds just under X's daily limit when X sets one, stops when your account needs attention, and **Alt+Shift+S** stops everything.",
        ],
      },
      {
        heading: "Price: execution time vs. a growth plan",
        paragraphs: [
          `PhantomBuster's paid plans start at $69 a month (or $56 a month billed yearly) for Start, with Grow at $159 ($128 billed yearly) and Scale at $439 ($352 billed yearly), each with a set amount of execution time, slots and credits. Its 14-day trial needs no card and moves to a Free plan afterwards. Prices checked on its pricing and help pages on ${CHECKED}.`,
          `GrowX has a free plan forever and a free ${TRIAL_DAYS}-day Premium trial, then Premium for ${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days or ${PRICES.lifetime} lifetime, ` + byCard("prepaid in crypto", "by card or prepaid in crypto") + ". See [pricing](/pricing) for what each plan includes.",
        ],
      },
    ],
    faq: [
      {
        q: "What is the best PhantomBuster alternative for X (Twitter)?",
        a: `For growing an X account, GrowX: a ${BROWSERS} extension that finds people likely to follow back, follows them at a human pace and adds scheduling, AI writing, analytics and cleanup, with a free plan forever. For automation across many platforms or CRM exports, PhantomBuster remains the stronger fit.`,
      },
      {
        q: "Does PhantomBuster have a free plan?",
        a: `It has a 14-day free trial with no card, after which the workspace moves to a Free plan with 30 minutes of execution time a month, 1 slot and result files capped at 10 rows, according to its help center on ${CHECKED}.`,
      },
      {
        q: "How many people does PhantomBuster recommend following per day on X?",
        a: "Its Auto Follow guide recommends no more than 50 to 80 follows or unfollows a day, spread across several launches. GrowX's free Slow pace allows about 100 a day with breaks and caps built in.",
      },
      {
        q: "Does GrowX run in the cloud like PhantomBuster?",
        a: "No. Auto follow and cleanup run in your own browser, inside the x.com tab you are signed in to, so the browser must be running. That is also why GrowX never needs your X password or a session cookie. Scheduling is the exception: with Premium, X's own scheduler sends your single posts, even when your computer is off.",
      },
      {
        q: "Can I use GrowX and PhantomBuster together?",
        a: "Yes, but run only one tool that follows or unfollows at a time, so your daily activity stays at a careful level. Many people keep PhantomBuster for other platforms and use GrowX for X.",
      },
    ],
    relatedPosts: ["why-twitter-auto-follow-tools-broke", "mass-follow-twitter-limits", "best-twitter-growth-tools"],
    relatedFeatures: ["twitter-auto-follow", "twitter-list-follow", "twitter-unfollow-tool"],
  },
  // Fedica: every detail read on its own pages on 13 Dec 2026, re-checked 20 Dec 2026: fedica.com/signup/ (where fedica.com/pricing redirects),
  // fedica.com/twitter/who-unfollowed and fedica.com/twitter/tweet-scheduler. Anything else is "Not listed on <domain>".
  {
    slug: "fedica",
    name: "Fedica",
    site: "fedica.com",
    pricingUrl: "https://fedica.com/signup/",
    factsChecked: FACTS_CHECKED,
    answer: cheaperAnswer("Fedica"),
    seoTitle: "Fedica Alternative for X (Twitter): GrowX Compared",
    description:
      "Need a Fedica alternative? Compare GrowX on auto follow, unfollow tracking, scheduling, analytics and price, and see when Fedica fits better. Try it free.",
    h1: "A Fedica alternative that grows your X account",
    lead:
      `GrowX is a Fedica alternative for growing an X (Twitter) account. It is a ${BROWSERS} extension that follows the right people for you, cleans up non-followers, schedules posts and threads, writes with on-device AI and tracks who unfollowed you, with follower tracking on the free plan. Fedica still fits better if you publish to many networks or need deep audience research.`,
    blurb: "A publishing and audience analytics platform, compared with an X growth extension.",
    keywords: ["Fedica alternative", "Fedica alternatives", "Fedica vs GrowX", "Twitter unfollow tracker", "X analytics tool", "GrowX"],
    summary: [
      "**Fedica** is a web platform for publishing, analytics and listening across 15 networks, including X (Twitter), Bluesky, Instagram, LinkedIn, Threads and YouTube. Its scheduler is free on every plan, with threads, polls, replies and reposts, and its paid plans add follower tracking, demographics, audience research and listening.",
      `**GrowX** is a ${BROWSERS} extension built only for growing on X. It follows the newest followers of accounts in your niche, scored 1-99 for follow-back, at a human pace, and adds a post scheduler, an on-device AI writer, analytics, an unfollower tracker and cleanup, with a free plan forever.`,
      "Choose Fedica for multi-network publishing and deep audience analysis. Choose GrowX if you want X growth itself: finding and following the right people, then measuring and cleaning up.",
    ],
    theyDoWell: [
      "**Publishing to many networks.** One plan covers 15 networks, and the free plan already schedules threads, polls and reposts.",
      "**A generous free scheduler on X.** Threads with automatic numbering, posted all at once or spread over time, plus polls and replies.",
      "**Audience analysis.** Demographics, follower segmentation, top interactors, fake or low quality followers and inactive accounts, depending on the plan.",
      "**Unfollow tracking with reasons.** It tells apart an unfollow, a deactivated account and a suspension, and can email you daily, weekly or monthly briefs.",
    ],
    growxDiffers: [
      "**Growth, not only measurement.** [Auto follow](/features/twitter-auto-follow) finds and follows people likely to follow you back, at a human pace with breaks and caps. Analysis alone does not bring new followers.",
      "**Follower tracking on the free plan.** GrowX's daily follower tracker and who followed back are free (7 days of history); Fedica's unfollow tracking needs its Grow plan or higher.",
      "**No X app connection.** GrowX works inside the x.com tab you are already signed in to, and your queue, history and analytics stay in your browser.",
      "**AI on your computer.** By default GrowX AI (Premium) uses the AI model built into Chrome, so drafts are not sent to GrowX and there is no API key.",
      byCard("**Prepaid pricing.** A free plan forever, then Premium for 30 days, 365 days or lifetime, prepaid in crypto. Nothing renews by itself.", "**Simple pricing.** A free plan forever, then Premium monthly, yearly or lifetime: by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews)."),
    ],
    table: [
      { label: "Free plan", them: "Yes: 12 accounts (1 per network), up to 10 scheduled posts at a time, threads, polls and reposts, unlimited drafts", growx: GROWX.free },
      { label: "Starting price", them: "Publish: $10 a month billed yearly, or $15 month to month (Grow $19 or $29, Research $79 or $129)", growx: GROWX.price },
      { label: "Platform", them: "Web platform for 15 networks, including X, Bluesky, Instagram, LinkedIn, Threads and YouTube", growx: GROWX.platform },
      { label: "Auto follow", them: "Not listed on fedica.com", growx: GROWX.follow },
      { label: "Scheduler", them: "On every plan, free included: posts, threads, polls, replies and reposts; up to 10 waiting free, 100 on Publish, 2,000 on Grow", growx: GROWX.schedule },
      { label: "AI writing", them: "AI to improve your messaging and an AI Optimizer in its publishing tools", growx: GROWX.ai },
      { label: "Analytics", them: "Engagement metrics on Publish; follower growth, demographics and best times to post on Grow; research and listening on higher plans", growx: GROWX.analytics },
      { label: "Unfollower tracking", them: "Yes, on the Grow plan or higher: who unfollowed, why (unfollow, deactivation or suspension), dated history and email briefs", growx: GROWX.unfollowers },
      { label: "Welcome DM to new followers", them: "No: Fedica says it stopped offering DM campaigns because sending DMs in bulk is no longer allowed", growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "No: it suggests accounts to follow back, and you follow them yourself", growx: GROWX.followBack },
      {
        label: "Unfollow non-followers",
        them: "Flags everyone who doesn't follow back and unfollows them in a click from Fedica (Grow plan or higher)",
        growx: "Cleanup: not following back, or no post for 30, 90, 180 or 365 days. Up to 30 an hour and 200 a day, each account re-checked first. 200 per run free, up to 5,000 at once on Premium",
      },
      { label: "How it reaches X", them: "You connect your X account to Fedica", growx: GROWX.connect },
      { label: "Posts while your computer is off", them: "Yes: Fedica publishes your scheduled posts", growx: GROWX.offline },
      { label: "Billing", them: "Monthly or yearly plans, minimum one month", growx: GROWX.billing },
    ],
    pickThem: [
      "You publish to several networks, such as Bluesky, LinkedIn or Instagram, not only X.",
      "You want a free scheduler with threads and polls and do not need growth tools.",
      "You need audience research: demographics, segmentation, competitor analysis or listening.",
      "Your scheduled threads, not only single posts, must go out while your computer is off.",
      byCard("You need to pay by card, or you work as a team with several users.", "You work as a team with several users."),
    ],
    pickGrowx: [
      "You want to grow an X account, not only measure it: follow the right people, reply early and clean up.",
      "You want follower tracking and who followed back on a free plan.",
      "You want auto follow, cleanup, scheduling, AI writing and analytics in one plan.",
      `You would rather not connect an X app, and you work from ${ANY_BROWSER} on a computer.`,
      byCard("You prefer prepaid plans that never renew by themselves.", "You want to pay by card or prepay in crypto (crypto plans never renew)."),
    ],
    sections: [
      {
        heading: "Why people look for a Fedica alternative",
        paragraphs: ["Fedica covers publishing and analysis well. People usually look further for one of these reasons:"],
        bullets: [
          "**They want new followers, not only reports.** Knowing who left and who engages is useful, but someone still has to find and follow new people.",
          "**Unfollow tracking costs extra.** On Fedica it needs the Grow plan or higher.",
          "**X is their only network.** A tool built for 15 networks has a lot they will never use.",
          "**Privacy and access.** Some prefer a tool that works inside their own browser to one that connects to their X account.",
        ],
      },
      {
        heading: "Unfollow tracking and cleanup",
        paragraphs: [
          "Fedica's tracker shows who unfollowed you, flags everyone who doesn't follow back and unfollows them in a click, with a dated history and a reason for each drop: an unfollow, a deactivated account or a suspension. Tracking starts when you connect your account and needs the Grow plan or higher. To see which other tools show who left, read our list of [Circleboom alternatives](/blog/circleboom-alternatives).",
          "GrowX's [follower tracker](/features/twitter-follower-tracker) checks once a day who followed and who unfollowed you, free with 7 days of history, and Premium keeps the full history with one-click unfollow back. **Cleanup** scans your following for non-followers and inactive accounts and unfollows the ones you select at a careful pace, and Premium's [auto unfollow](/features/auto-unfollow-non-followers) removes GrowX's own follows that didn't follow back after 2, 5 or 7 days.",
        ],
      },
      {
        heading: "Scheduling, AI and analytics",
        paragraphs: [
          "Both schedule threads. Fedica's scheduler is free on every plan, posts threads all at once or spread out, picks a best time by region and can pull posts from RSS or an API. GrowX schedules posts and threads of up to 25 parts with a best-time heat map from your own posts, up to 10 waiting on the free plan and unlimited on Premium, from your own browser.",
          "For analysis, Fedica goes deeper into your audience: demographics, segmentation and, on higher plans, research and listening. GrowX focuses on what to do next: post analytics, who followed back, a Growth Score with an AI Growth Coach, [audience quality](/features/twitter-audience-quality) and [top fans](/features/twitter-top-fans).",
        ],
      },
      {
        heading: "Price",
        paragraphs: [
          `Fedica's free plan schedules up to 10 posts at a time. Publish is $10 a month billed yearly or $15 month to month, Grow (which adds follower tracking) $19 or $29, and Research $79 or $129. Prices checked on its pricing page on ${CHECKED}.`,
          `GrowX has a free plan forever and a free ${TRIAL_DAYS}-day Premium trial, then Premium for ${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days or ${PRICES.lifetime} lifetime, ` + byCard("prepaid in crypto", "by card or prepaid in crypto") + ". See [pricing](/pricing).",
        ],
      },
    ],
    faq: [
      {
        q: "What is the best Fedica alternative for X (Twitter)?",
        a: `For growing an X account, GrowX: a ${BROWSERS} extension that follows the right people for you and adds scheduling, AI writing, analytics, an unfollower tracker and cleanup, with a free plan forever. For publishing to many networks or deep audience research, Fedica remains the stronger fit.`,
      },
      {
        q: "Is Fedica's unfollow tracker free?",
        a: "No. According to its own page, unfollow tracking needs Fedica's Grow plan or higher. GrowX's follower tracker is free with 7 days of history.",
      },
      {
        q: "Does Fedica have auto follow?",
        a: `Auto follow is not listed on fedica.com (checked on ${CHECKED}). Its Grow plan helps you find accounts relevant to your community. GrowX follows people likely to follow you back, at a human pace.`,
      },
      {
        q: "Does GrowX post while my computer is off?",
        a: OFFLINE_POSTS_ANSWER,
      },
      {
        q: "Can I use GrowX and Fedica together?",
        a: "Yes. Some people keep Fedica for publishing to other networks and use GrowX for growing on X. Just run only one tool that follows or unfollows at a time.",
      },
    ],
    relatedPosts: ["who-unfollowed-me-on-twitter", "twitter-analytics-tools", "best-twitter-growth-tools"],
    relatedFeatures: ["twitter-unfollower-tracker", "twitter-analytics", "twitter-auto-follow"],
  },
  // SocialDog: every detail read on its own pages on 13 Dec 2026, re-checked 20 Dec 2026: social-dog.net/en/pricing/, social-dog.net/en/help/ (was help.social-dog.net) (Free
  // Plan overview, plan features, security). Prices are in US dollars and exclude tax. Anything else is "Not listed on <domain>".
  {
    slug: "socialdog",
    name: "SocialDog",
    site: "social-dog.net",
    pricingUrl: "https://social-dog.net/en/pricing/",
    factsChecked: FACTS_CHECKED,
    answer: cheaperAnswer("SocialDog"),
    seoTitle: "SocialDog Alternative for X (Twitter): GrowX Compared",
    description:
      "Looking for a SocialDog alternative? Compare GrowX on auto follow, follower management, scheduling, AI and price, and see when SocialDog fits better.",
    h1: "A SocialDog alternative for growing on X",
    lead:
      `GrowX is a SocialDog alternative for growing on X (Twitter). It is a ${BROWSERS} extension that follows people likely to follow you back at a human pace, cleans up non-followers, schedules posts and threads, writes with on-device AI and tracks unfollowers, with a free plan forever. SocialDog still fits better if you manage several social networks or work as a team.`,
    blurb: "A social media management suite with follower tools, compared with an X growth extension.",
    keywords: ["SocialDog alternative", "SocialDog alternatives", "SocialDog vs GrowX", "Twitter follower management tool", "X growth tool", "GrowX"],
    summary: [
      "**SocialDog** is a social media management tool for X, Instagram, Threads, Facebook, YouTube, TikTok and LinkedIn. It schedules posts, tracks your followers every day (who followed and who unfollowed you), lists non-followers and inactive accounts, analyzes posts, and adds campaigns, listening, competitor analysis and team approvals on higher plans.",
      `**GrowX** is a ${BROWSERS} extension built only for growing on X. It follows the newest followers of accounts in your niche, scored 1-99 for follow-back, at a human pace, and adds a post scheduler, an on-device AI writer, analytics, an unfollower tracker and cleanup, with a free plan forever.`,
      "Choose SocialDog to manage several networks or a team. Choose GrowX if X growth is the job and you want the following itself done for you, carefully.",
    ],
    theyDoWell: [
      "**Follower management.** Daily follower data, new followers, and lists of accounts that don't follow back or are inactive, with follow and unfollow buttons.",
      "**Many networks and teams.** Seven networks, team members and post approval workflows on its Business plan and above.",
      "**AI help on every plan.** Writing Assist AI checks text and generates post text, even on the Free plan.",
      "**Campaigns and listening.** Prize campaigns, mention monitoring and competitor analysis on higher plans.",
    ],
    growxDiffers: [
      "**It does the following for you.** SocialDog lets you follow and unfollow from its lists, and its Free plan allows 25 follows a day. GrowX's [auto follow](/features/twitter-auto-follow) finds people likely to follow back and follows them at a human pace, about 100 a day free on the Slow pace.",
      "**Built for X growth.** Sources, a follow-back score, a source leaderboard, who followed back and cleanup are all aimed at one job.",
      "**No X app connection.** GrowX works inside the x.com tab you are already signed in to, and your queue, history and analytics stay in your browser.",
      "**AI on your computer.** By default GrowX AI (Premium) uses the AI model built into Chrome, so drafts are not sent to GrowX and there is no API key.",
      byCard("**Prepaid pricing.** A free plan forever, then Premium for 30 days, 365 days or lifetime, prepaid in crypto. Nothing renews by itself.", "**Simple pricing.** A free plan forever, then Premium monthly, yearly or lifetime: by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews)."),
    ],
    table: [
      { label: "Free plan", them: "Yes, forever: 2 accounts (1 X account), 10 scheduled posts, 2 weeks of analysis, Writing Assist AI, basic follower management; 25 follows and 100 unfollows a day", growx: GROWX.free },
      { label: "Starting price", them: "Personal: $9 a month billed yearly, or $14 month to month, plus tax (7-day free trial on paid plans)", growx: GROWX.price },
      { label: "Platform", them: "Web service with iPhone and Android apps, for X, Instagram, Threads, Facebook, YouTube, TikTok and LinkedIn", growx: GROWX.platform },
      { label: "Auto follow", them: "You follow and unfollow from its lists yourself: 25 follows and 100 unfollows a day free, 250 and 1,000 on Personal", growx: GROWX.follow },
      { label: "Scheduler", them: "Posts with images and videos, bulk scheduling by CSV on higher plans; 10 scheduled posts free (1 scheduled thread per account), 30 on Personal, unlimited on Professional", growx: GROWX.schedule },
      { label: "AI writing", them: "Writing Assist AI: text check and post text generation, on every plan", growx: GROWX.ai },
      { label: "Analytics", them: "Post engagement and follower growth, with longer analysis periods and reports on higher plans", growx: GROWX.analytics },
      { label: "Unfollower tracking", them: "Yes: daily follower data showing who followed or unfollowed you and when", growx: GROWX.unfollowers },
      { label: "Welcome DM to new followers", them: "No: its help pages say automatically sending DMs or replies to users who follow you is not possible", growx: GROWX.welcomeDm },
      { label: "Auto follow back", them: "No: you follow back from its lists yourself", growx: GROWX.followBack },
      {
        label: "Unfollow non-followers and inactive accounts",
        them: "Lists accounts that don't follow back or are inactive, and you unfollow from the list",
        growx: "Cleanup: not following back, or no post for 30, 90, 180 or 365 days. Up to 30 an hour and 200 a day, each account re-checked first. 200 per run free, up to 5,000 at once on Premium",
      },
      { label: "X accounts", them: "Up to 1 X account on the Free, Personal and Professional plans; Business and Enterprise allow 5 and 10 accounts in total", growx: `2 X accounts free per GrowX account, up to ${MAX_PURCHASED_X_ACCOUNT_SLOTS} extra slots at ${X_ACCOUNT_SLOT_PRICE_LABEL} each, a workspace per account on Premium` },
      { label: "Posts while your computer is off", them: "Yes: SocialDog publishes your scheduled posts and RSS auto-posts", growx: GROWX.offline },
      { label: "Billing", them: "Monthly or yearly plans, prices exclude tax; pay with a card or by invoice", growx: GROWX.billing },
    ],
    pickThem: [
      "You manage several networks, such as Instagram, TikTok or LinkedIn, next to X.",
      "You work as a team and need approvals, permissions and reports.",
      "You run prize campaigns or need mention monitoring and competitor analysis.",
      "Your scheduled threads, not only single posts, must go out while your computer is off.",
      byCard("You prefer to follow and unfollow by hand from a list, or need to pay by card.", "You prefer to follow and unfollow by hand from a list."),
    ],
    pickGrowx: [
      "You want to grow an X account and want the following done for you, at a careful pace.",
      "You want auto follow, cleanup, scheduling, AI writing and analytics in one plan.",
      `You want more than one X account without a business plan: 2 are free, and extra slots cost ${X_ACCOUNT_SLOT_PRICE_LABEL} once.`,
      `You would rather not connect an X app, and you work from ${ANY_BROWSER} on a computer.`,
      byCard("You prefer prepaid plans that never renew by themselves.", "You want to pay by card or prepay in crypto (crypto plans never renew)."),
    ],
    sections: [
      {
        heading: "Why people look for a SocialDog alternative",
        paragraphs: ["SocialDog is a capable management tool. People who mainly want growth on X tend to look further because:"],
        bullets: [
          "**Following is manual.** You follow from its lists yourself, within daily limits, rather than having a tool find and follow people for you.",
          "**One X account on the lower plans.** The Free, Personal and Professional plans include up to 1 X account.",
          "**X is their only network.** A suite for seven networks and teams has a lot they will not use.",
          "**Limits for bigger accounts.** SocialDog says some features may not be available for X accounts with 30,000 or more followers.",
        ],
      },
      {
        heading: "Follower management vs. auto follow",
        paragraphs: [
          "SocialDog's follower management tracks your follower data every day, shows new followers and lists accounts that don't follow back or are inactive, so you can follow or unfollow from the list. On the Free plan the daily limits are 25 follows and 100 unfollows, and SocialDog notes that X or its own safety limits can stop you earlier. Our list of [Circleboom alternatives](/blog/circleboom-alternatives) shows which tools follow for you and which leave it to you.",
          "GrowX does the following itself: it reads the newest followers of accounts in your niche, ranks them by a follow-back score and follows them one at a time with random delays, breaks and caps, about 100 a day free on the Slow pace. Its [follower tracker](/features/twitter-follower-tracker) and **Cleanup** cover the same daily record and non-follower lists, and Premium's [auto unfollow](/features/auto-unfollow-non-followers) tidies up GrowX's own follows.",
        ],
      },
      {
        heading: "Scheduling, AI and analytics",
        paragraphs: [
          "SocialDog schedules posts with images and videos, with 10 scheduled posts on the Free plan, 30 on Personal and unlimited on Professional, and its Writing Assist AI checks and drafts text on every plan. Analysis periods grow with the plan, from 2 weeks free to unlimited on Business.",
          "GrowX schedules posts and threads of up to 25 parts, with up to 10 waiting free and unlimited on Premium, a best-time heat map and queue slots. GrowX AI (Premium) writes on your computer. Analytics cover your latest 30 posts free, who followed back, a Growth Score and an AI Growth Coach.",
        ],
      },
      {
        heading: "Price",
        paragraphs: [
          `SocialDog's Free plan is free forever. Personal is $9 a month billed yearly or $14 month to month, Professional $49 or $64, Business $149 or $199 and Enterprise $299 or $399, all excluding tax, with a 7-day free trial on paid plans. Prices checked on its English pricing page on ${CHECKED}.`,
          `GrowX has a free plan forever and a free ${TRIAL_DAYS}-day Premium trial, then Premium for ${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days or ${PRICES.lifetime} lifetime, ` + byCard("prepaid in crypto", "by card or prepaid in crypto") + ". See [pricing](/pricing).",
        ],
      },
    ],
    faq: [
      {
        q: "What is the best SocialDog alternative for X (Twitter)?",
        a: `For growing an X account, GrowX: a ${BROWSERS} extension that follows people likely to follow you back, at a human pace, and adds scheduling, AI writing, analytics, an unfollower tracker and cleanup, with a free plan forever. For managing several networks or a team, SocialDog remains the stronger fit.`,
      },
      {
        q: "How many follows a day does SocialDog's free plan allow?",
        a: "Its Free Plan overview lists 25 follows and 100 unfollows a day, and notes that limits from X or SocialDog's own safety rules may stop you earlier. GrowX's free Slow pace allows about 100 follows a day with breaks and caps built in.",
      },
      {
        q: "Does SocialDog follow people automatically?",
        a: `Its follower management lets you follow and unfollow from its lists. Automatic following is not listed on its pricing and help pages (checked on ${CHECKED}). GrowX finds and follows people for you at a careful pace.`,
      },
      {
        q: "Can I manage more than one X account?",
        a: `SocialDog's Free, Personal and Professional plans include up to 1 X account. GrowX links 2 X accounts free per GrowX account, with up to ${MAX_PURCHASED_X_ACCOUNT_SLOTS} extra slots at ${X_ACCOUNT_SLOT_PRICE_LABEL} each, one time, and a workspace per account on Premium.`,
      },
      {
        q: "Can I use GrowX and SocialDog together?",
        a: "Yes. Just run only one tool that follows or unfollows at a time, so your daily activity stays at a careful level.",
      },
    ],
    relatedPosts: ["unfollow-inactive-accounts-twitter", "best-twitter-growth-tools", "who-unfollowed-me-on-twitter"],
    relatedFeatures: ["twitter-auto-follow", "twitter-unfollower-tracker", "twitter-unfollow-tool"],
  },
];

export function getAlternative(slug: string): AlternativePage | undefined {
  return alternativePages.find((a) => a.slug === slug);
}
