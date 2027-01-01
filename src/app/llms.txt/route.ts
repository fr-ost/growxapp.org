import { alternativePages } from "@/content/alternatives";
import { featurePages } from "@/content/feature-pages";
import { JOB_GROUPS, jobPages } from "@/content/job-pages";
import { releases } from "@/content/releases";
import { getPost } from "@/content/posts";
import { PLAN_SUMMARY } from "@/config/pricing";
import { X_PROFILE_URL, site } from "@/config/site";
import {
  AI_LANGUAGE_COUNT,
  APP_LANGUAGES_LINE,
  BROWSERS,
  CURRENT_VERSION,
  CWS_URL,
  EDGE_STORE_URL,
  EDGE_VERSION,
  HAS_EDGE,
  OFFLINE_POSTS_ANSWER,
  PRICES,
  SLOT_FACTS,
  SOFTWARE_REQUIREMENTS,
  STORE_NAME,
  TEMPLATE_LANGUAGE_COUNT,
  TRIAL_DAYS,
  X_FOLLOW_RULE,
  edgePendingLine,
} from "@/config/site-facts";
import { byCard } from "@/config/payment-copy";

/** Built once at build time from the config, so it never goes stale. */
export const dynamic = "force-static";

/** The guides worth reading first (any that no longer exist are skipped). */
const TOP_GUIDES = [
  "how-to-grow-on-x",
  "how-to-get-more-followers-on-twitter",
  "twitter-growth-hacks",
  "how-to-schedule-tweets",
  "mass-follow-twitter-limits",
  "auto-follow-back-twitter",
  "auto-dm-new-followers-twitter",
  "why-twitter-auto-follow-tools-broke",
  "who-unfollowed-me-on-twitter",
  "twitter-algorithm-explained",
  "circleboom-alternatives",
  "circleboom-pricing",
];

/** "Jobs GrowX does": every job page (the landing pages that are not one of the feature pages above), in menu order. */
const featureSlugs = new Set(featurePages.map((f) => f.slug as string));
const jobBySlug = new Map(jobPages.map((j) => [j.slug as string, j]));
const JOBS = JOB_GROUPS.map((g) => ({
  label: g.label,
  pages: g.pages.filter((s) => !featureSlugs.has(s)).flatMap((s) => (jobBySlug.has(s) ? [jobBySlug.get(s)!] : [])),
})).filter((g) => g.pages.length);

/** The 10 most useful pages, in order. */
const KEY_PAGES: [string, string][] = [
  ["Home", "/"],
  ["Pricing", "/pricing"],
  ["All features", "/features"],
  ["How it works", "/how-it-works"],
  ["FAQ", "/faq"],
  ["GrowX at a glance (fact sheet)", "/press"],
  ["Auto follow", "/features/twitter-auto-follow"],
  ["Unfollower tracker", "/features/twitter-unfollower-tracker"],
  ["Tweet scheduler", "/features/twitter-post-scheduler"],
  ["What's new", "/whats-new"],
];

/**
 * /llms.txt (llmstxt.org): a short, factual markdown summary of GrowX with its key links, for AI assistants. Every fact
 * comes from src/config/site-facts.ts and src/config/pricing.ts, and the route is static, so it is rebuilt with every
 * deploy and cannot drift from the pages. Never indexed (X-Robots-Tag: noindex).
 */
export function GET() {
  const guides = TOP_GUIDES.map(getPost).filter((p): p is NonNullable<ReturnType<typeof getPost>> => !!p);
  const latest = releases[0];
  const body = [
    `# ${site.name}`,
    "",
    `> ${site.definition}`,
    "",
    site.disambiguation,
    "",
    "## Facts",
    `- Store name: "${STORE_NAME}". Current version ${CURRENT_VERSION}${HAS_EDGE && EDGE_VERSION !== CURRENT_VERSION ? ` on the Chrome Web Store and ${EDGE_VERSION} on Microsoft Edge Add-ons` : ""}.`,
    `- Browsers: ${BROWSERS}. Requires ${SOFTWARE_REQUIREMENTS}. No mobile app.`,
    `- ${APP_LANGUAGES_LINE}. GrowX AI writes posts and replies in ${AI_LANGUAGE_COUNT} languages, and the 52 post templates come in ${TEMPLATE_LANGUAGE_COUNT}.`,
    `- [Chrome Web Store listing](${CWS_URL})`,
    ...(HAS_EDGE ? [`- [Microsoft Edge Add-ons listing](${EDGE_STORE_URL})`] : []),
    ...(X_PROFILE_URL ? [`- [GrowX on X, ${site.profiles.x}](${X_PROFILE_URL})`] : []),
    ...(edgePendingLine() ? [`- ${edgePendingLine()}`] : []),
    `- Latest release: ${latest.version} (${latest.date}), ${latest.title}. All releases: ${site.url}/whats-new`,
    "",
    "## Free vs Premium",
    `- Free: ${PRICES.free}, forever. ${PLAN_SUMMARY.FREE}`,
    `- Premium Monthly: ${PRICES.monthly} for 30 days.`,
    `- Premium Yearly: ${PRICES.yearly} for 365 days.`,
    `- Premium Lifetime: ${PRICES.lifetime} once.`,
    `- Free trial: ${TRIAL_DAYS} days of Premium, no credit card.`,
    `- Payment: ${byCard("prepaid in crypto, never renews by itself.", "by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews by itself).")}`,
    `- X accounts: ${SLOT_FACTS.short} ${SLOT_FACTS.swap}`,
    `- Details: ${site.url}/pricing`,
    "",
    "## Safety and privacy",
    "- Runs in your own signed-in x.com tab. It never asks for your X password and does not use X OAuth.",
    "- Your queue, history and analytics stay in your browser. GrowX AI runs on your computer with the AI model built into Chrome by default (no API key). You can pick OpenAI with your own API key instead; then your request goes to OpenAI, with a few of your own posts as style examples while Write like me is on. Drafts are never sent to GrowX.",
    `- What X allows: ${X_FOLLOW_RULE} GrowX is an independent extension that X has not approved, so auto follow carries some risk. Following by hand is the safest choice.`,
    "- Human pace: random delays, breaks, hourly and daily caps, a slow-down after any X warning and an emergency stop. Safety is never paywalled.",
    "- Replies and likes are only sent when you press the button. The only direct message GrowX sends is your own welcome to people who follow you, and only if you turn on New follower DM.",
    `- Scheduled posts while the computer is off: ${OFFLINE_POSTS_ANSWER}`,
    "- Background jobs run only while the browser is open and you are signed in to x.com; any warning from X pauses them all.",
    "- GrowX is independent and not affiliated with or endorsed by X Corp. No tool can promise zero risk.",
    "",
    "## Features",
    ...featurePages.map((f) => `- [${f.nav}](${site.url}/features/${f.slug}): ${f.blurb}`),
    "",
    "## Jobs GrowX does",
    ...JOBS.flatMap((g) => [`### ${g.label}`, ...g.pages.map((j) => `- [${j.nav}](${site.url}/features/${j.slug}): ${j.blurb}`)]),
    "",
    "## Key pages",
    ...KEY_PAGES.map(([label, path]) => `- [${label}](${site.url}${path === "/" ? "/" : path})`),
    "",
    "## Comparisons",
    "We make GrowX. Facts about the other tools come from their own sites, and each page shows the day we read them.",
    `- [All comparisons](${site.url}/alternatives)`,
    ...alternativePages.map((a) => `- [GrowX vs ${a.name}](${site.url}/alternatives/${a.slug}): ${a.blurb}`),
    "",
    "## Top guides",
    ...guides.map((p) => `- [${p.title}](${site.url}/blog/${p.slug})`),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
