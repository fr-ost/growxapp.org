import { featurePages } from "@/content/feature-pages";
import { releases } from "@/content/releases";
import { getPost } from "@/content/posts";
import { PLAN_SUMMARY } from "@/config/pricing";
import { site } from "@/config/site";
import {
  APP_LANGUAGES_LINE,
  BROWSERS,
  CURRENT_VERSION,
  CWS_URL,
  EDGE_STORE_URL,
  HAS_EDGE,
  PRICES,
  SLOT_FACTS,
  SOFTWARE_REQUIREMENTS,
  STORE_NAME,
  TRIAL_DAYS,
} from "@/config/site-facts";
import { byCard } from "@/config/payment-copy";

/** Built once at build time from the config, so it never goes stale. */
export const dynamic = "force-static";

/** The guides worth reading first (any that no longer exist are skipped). */
const TOP_GUIDES = [
  "how-to-grow-on-x",
  "how-to-get-more-followers-on-twitter",
  "first-1000-followers-on-x",
  "twitter-growth-plan",
  "mass-follow-twitter-limits",
  "who-unfollowed-me-on-twitter",
  "how-to-schedule-tweets",
  "best-time-to-post-on-twitter",
  "twitter-algorithm-explained",
  "twitter-analytics-guide",
];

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
    `- Store name: "${STORE_NAME}". Current version ${CURRENT_VERSION}.`,
    `- Browsers: ${BROWSERS}. Requires ${SOFTWARE_REQUIREMENTS}. No mobile app.`,
    `- ${APP_LANGUAGES_LINE}.`,
    `- [Chrome Web Store listing](${CWS_URL})`,
    ...(HAS_EDGE ? [`- [Microsoft Edge Add-ons listing](${EDGE_STORE_URL})`] : []),
    `- Latest release: ${latest.version} (${latest.date}), ${latest.title}. All releases: ${site.url}/whats-new`,
    "",
    "## Free vs Premium",
    `- Free: ${PRICES.free}, forever. ${PLAN_SUMMARY.FREE}`,
    `- Premium Monthly: ${PRICES.monthly} for 30 days.`,
    `- Premium Yearly: ${PRICES.yearly} for 365 days.`,
    `- Premium Lifetime: ${PRICES.lifetime} once (early bird ${PRICES.earlyBird} for the first ${PRICES.earlyBirdLimit} lifetime buyers).`,
    `- Free trial: ${TRIAL_DAYS} days of Premium, no credit card.`,
    `- Payment: ${byCard("prepaid in crypto, never renews by itself.", "by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews by itself).")}`,
    `- X accounts: ${SLOT_FACTS.short} ${SLOT_FACTS.swap}`,
    `- Details: ${site.url}/pricing`,
    "",
    "## Safety and privacy",
    "- Runs in your own signed-in x.com tab. It never asks for your X password and does not use X OAuth.",
    "- Your queue, history and analytics stay in your browser. GrowX AI runs on your computer with the AI model built into Chrome: no API key, drafts are not sent to GrowX.",
    "- Human pace: random delays, breaks, hourly and daily caps, a slow-down after any X warning and an emergency stop. Safety is never paywalled.",
    "- Background jobs run only while the browser is open and you are signed in to x.com; any warning from X pauses them all.",
    "- GrowX is independent and not affiliated with or endorsed by X Corp. No tool can promise zero risk.",
    "",
    "## Features",
    ...featurePages.map((f) => `- [${f.nav}](${site.url}/features/${f.slug}): ${f.blurb}`),
    "",
    "## Key pages",
    ...KEY_PAGES.map(([label, path]) => `- [${label}](${site.url}${path === "/" ? "/" : path})`),
    "",
    "## Top guides",
    ...guides.map((p) => `- [${p.title}](${site.url}/blog/${p.slug})`),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
