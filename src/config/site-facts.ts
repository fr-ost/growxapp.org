import { ANY_BROWSER, BROWSERS, EDGE_SOON, EDGE_STORE_URL, EDGE_VERSION, HAS_EDGE, edgeSoon, onEdge } from "@/config/browsers";
import { CWS_URL } from "@/lib/cws";
import { BASE_X_ACCOUNT_SLOTS, TRIAL_DAYS, X_ACCOUNT_SLOT_PRICE_LABEL, YEARLY_PER_MONTH, getTier, yearlySavings } from "@/config/pricing";
import { MAX_PURCHASED_X_ACCOUNT_SLOTS } from "@/config/x-account-slots";

/**
 * Site facts: the one place for the facts that pages, the JSON-LD and /llms.txt repeat. Change a fact here (or in the
 * file named next to it) and every page follows. Prices and plan limits stay in src/config/pricing.ts (the billing
 * catalog reads them too) and the slot purchase limit in src/config/x-account-slots.ts (the database repeats it); this
 * file re-exports them and builds the sentences that say them.
 *
 * Plain English only, and never the em dash or en dash characters.
 */

/** The extension version on the stores (the extension's manifest.json). /whats-new keeps the history in releases.ts. */
export const CURRENT_VERSION = "2.8.0";

/** The store listing name. It must not change. */
export const STORE_NAME = "GrowX: The Ultimate X (Twitter) Growth Tool";

/** Oldest desktop Chrome the extension supports (manifest minimum_chrome_version). */
export const MIN_CHROME_VERSION = 116;

/** The Chrome Web Store listing URL and every UTM link are built in src/lib/cws.ts (CWS_URL, cwsUrl). */
export { CWS_URL };

/** The Edge Add-ons listing, the version live there and "Chrome" or "Chrome and Microsoft Edge": see browsers.ts. */
export { ANY_BROWSER, BROWSERS, EDGE_SOON, EDGE_STORE_URL, EDGE_VERSION, HAS_EDGE, edgeSoon, onEdge };

/** How many languages GrowX AI writes posts and replies in (since 2.6.4). The list is AI_LANGUAGES in src/content/ai-languages.ts. */
export const AI_LANGUAGE_COUNT = 54;
/** How many languages the 52 post templates come in (since 2.6.4): TEMPLATE_LANGUAGES in src/content/ai-languages.ts. */
export const TEMPLATE_LANGUAGE_COUNT = 22;

/**
 * The version each newer feature arrived in, as in the release notes (src/content/releases.ts, a test compares them), with
 * its name for a sentence. Pages take their `since` from here, so a feature that Edge does not have yet is handled the
 * same way everywhere. Oldest first.
 */
export const FEATURE_VERSIONS = {
  allTools: { since: "2.6.0", name: "All Tools" },
  openAi: { since: "2.6.1", name: "OpenAI with your own API key" },
  newFollowerDm: { since: "2.6.2", name: "New follower DM" },
  autoFollowBack: { since: "2.6.3", name: "Auto follow back" },
  aiLanguages: { since: "2.6.4", name: `GrowX AI in ${AI_LANGUAGE_COUNT} languages` },
  writeLikeMe: { since: "2.6.4", name: "Write like me" },
  templateLanguages: { since: "2.6.4", name: `post templates in ${TEMPLATE_LANGUAGE_COUNT} languages` },
  xSchedule: { since: "2.7.0", name: "scheduled posts with the computer off" },
  accountHealth: { since: "2.7.0", name: "Account Health" },
  postCheck: { since: "2.7.0", name: "Post check" },
  firstHours: { since: "2.8.0", name: "First 2 hours" },
  rising: { since: "2.8.0", name: "Rising in your niche" },
} as const satisfies Record<string, { since: string; name: string }>;
export type FeatureVersionKey = keyof typeof FEATURE_VERSIONS;

/** "In Microsoft Edge, New follower DM and Auto follow back come with the next update." Empty when Edge has them all. */
export function edgePendingLine(keys: readonly FeatureVersionKey[] = Object.keys(FEATURE_VERSIONS) as FeatureVersionKey[]): string {
  const names = keys.filter((k) => edgeSoon(FEATURE_VERSIONS[k].since)).map((k) => FEATURE_VERSIONS[k].name);
  if (!names.length) return "";
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
  return `In Microsoft Edge, ${list} ${names.length > 1 || /^(post templates|scheduled posts)/.test(names[0]) ? "come" : "comes"} with the next update.`;
}
const EDGE_PENDING = edgePendingLine();

/** schema.org operatingSystem. */
export const OPERATING_SYSTEM = HAS_EDGE ? "Chrome, Microsoft Edge" : "Chrome";
/** schema.org softwareRequirements and the short requirement line in copy. */
export const SOFTWARE_REQUIREMENTS = HAS_EDGE
  ? `Chrome ${MIN_CHROME_VERSION} or newer, or Microsoft Edge, on desktop`
  : `Chrome ${MIN_CHROME_VERSION} or newer on desktop`;

/** The answer to "Which browsers does GrowX work on?" (FAQ, /features). Inline links render on the page; JSON-LD gets plain text. */
export const BROWSER_SUPPORT_ANSWER = HAS_EDGE
  ? `GrowX works in desktop Chrome ${MIN_CHROME_VERSION} or newer and in Microsoft Edge. It runs on Windows, macOS and Linux, and Chrome also on ChromeOS. Install it from the [Chrome Web Store](${CWS_URL}) or from [Microsoft Edge Add-ons](${EDGE_STORE_URL}). ${EDGE_PENDING ? `${EDGE_PENDING} ` : ""}There is no mobile app, although the website dashboard has phone and tablet layouts.`
  : `GrowX is an extension for desktop Chrome ${MIN_CHROME_VERSION} or newer on Windows, macOS, Linux and ChromeOS. Other Chromium browsers may install Chrome extensions, but only Chrome is supported. There is no mobile app, although the website dashboard has phone and tablet layouts.`;

/** The short browser badge in the site footer, next to the version. */
export const BROWSER_BADGE = HAS_EDGE ? `Chrome ${MIN_CHROME_VERSION}+ · Edge` : `Chrome ${MIN_CHROME_VERSION}+`;

/** The requirement line in the home page facts strip. */
export const BROWSER_REQUIREMENT_LINE = HAS_EDGE ? `Chrome ${MIN_CHROME_VERSION}+ or Edge · desktop` : `Chrome ${MIN_CHROME_VERSION}+ · desktop`;

/** Where the extension runs, for the press sheet and the comparison tables. */
export const PLATFORM_LINE = HAS_EDGE
  ? `Desktop Chrome ${MIN_CHROME_VERSION} or newer and Microsoft Edge, on Windows, macOS and Linux (Chrome also on ChromeOS)`
  : `Desktop Chrome ${MIN_CHROME_VERSION} or newer, on Windows, macOS, Linux and ChromeOS`;

/** Where to install GrowX, for a sentence. */
export const INSTALL_FROM = HAS_EDGE ? "the Chrome Web Store or Microsoft Edge Add-ons" : "the Chrome Web Store";

/**
 * Do scheduled posts go out while the computer is off? Since 2.7.0, with Premium, for single posts (X's own scheduler sends
 * them). Said the same way in every FAQ and comparison (docs/PRODUCT_FACTS.md, "Posts with the computer off").
 */
export const OFFLINE_POSTS_ANSWER =
  "On Premium, single posts go out even when your computer is off, since version 2.7.0: GrowX hands them to X's own scheduler, and X sends them at their time. Threads, polls, long posts and everything on the free plan go out from your own browser, so the computer must be on with the browser open. A post that is more than 6 hours late is never posted by itself; it waits for you as missed.";

/**
 * What X says about tools that follow for you. Both pages were read on 1 January 2027; read them again before you change a
 * word. Every page that talks about following by a tool says it in these words, so no two pages disagree.
 */
export const X_RULES_URL = "https://help.x.com/en/rules-and-policies/x-rules-and-best-practices";
export const X_AUTOMATION_URL = "https://help.x.com/en/rules-and-policies/x-automation";
/** The day both pages were last read. */
export const X_RULES_CHECKED = "2027-01-01";
/** X's rule in one line, for pages where following or unfollowing is only part of the story. */
export const X_FOLLOW_RULE = `X's Help Center says "Automated proactive following and automated un-following are not allowed."`;
/** The same line with a link to X's page, for text that can hold links. */
export const X_FOLLOW_RULE_LINKED = X_FOLLOW_RULE.replace("X's Help Center", `[X's Help Center](${X_RULES_URL})`);
/** The full answer, opened in the words that fit the question ("No.", "Yes."). */
export const xFollowAnswer = (opening: string) =>
  `${opening} ${X_FOLLOW_RULE} GrowX is an independent extension that X has not approved, so auto follow puts your account at some risk, including limits or suspension. GrowX lowers that risk with a slow default pace, breaks, hourly and daily caps and a slow-down after any warning from X, but it cannot remove it. Following by hand is the safest choice.`;
/** "Does X allow auto follow tools?" */
export const X_ALLOWS_AUTO_FOLLOW_ANSWER = xFollowAnswer("No.");
/** One line for pages that compare tools: what X allows, with a link to the section that explains it. */
export const X_FOLLOW_RISK_LINKED =
  "No tool can promise zero risk on X, and X does not allow automated following. Read [what X allows](/features/twitter-auto-follow#does-x-allow-auto-follow) before you turn on auto follow in any tool.";
/** "Is GrowX safe for my X account?": the same answer, and which parts of GrowX it is not about. */
export const GROWX_SAFE_ANSWER = `${xFollowAnswer("Not without risk.")} The scheduler, analytics and the unfollower tracker never follow anyone, so you can use them with auto follow off.`;

/**
 * X's own limits on following, from two pages of its Help Center ("About X limits" and "About following on X", read on
 * 1 January 2027): "The technical follow limit is 400 per day", and after 5,000 follows the number "is different for each
 * account" and comes from the account's ratio of followers to following. X can change both; read the pages again before you
 * change a word. Some guides write the 400 out in their own sentences, so search src for "400" as well.
 */
export const X_LIMITS_URL = "https://help.x.com/en/rules-and-policies/x-limits";
export const X_FOLLOWING_URL = "https://help.x.com/en/using-x/x-follow-limit";
export const X_DAILY_FOLLOW_LIMIT = 400;
/** Every account can follow this many; after that its own ratio decides. */
export const X_RATIO_LIMIT_FROM = 5_000;
/** Both limits in two sentences, so no two pages disagree. */
export const X_FOLLOW_LIMITS = `X's Help Center gives a technical limit of ${X_DAILY_FOLLOW_LIMIT} follows a day. After ${X_RATIO_LIMIT_FROM.toLocaleString("en-US")} follows in total, your own ratio of followers to following decides how many more accounts you can follow.`;
/** The same with a link to X's page, for text that can hold links. */
export const X_FOLLOW_LIMITS_LINKED = X_FOLLOW_LIMITS.replace("X's Help Center", `[X's Help Center](${X_LIMITS_URL})`);
/** Goes with every text that offers the X Premium pace (about 800 follows a day), because that is above X's own number. */
export const X_PREMIUM_PACE_LIMIT = `X's own technical limit is ${X_DAILY_FOLLOW_LIMIT} follows a day, so X may refuse follows on the X Premium pace.`;

/** Limits of the All Tools pages that the copy repeats (docs/PRODUCT_FACTS.md, All Tools). */
export const TOOL_LIMITS = {
  giveawayEntries: { free: "2,000", premium: "20,000" },
  exportRows: { free: "500" },
} as const;

/** "Chrome extension" or "browser extension", for sentences that name the extension. */
export const EXTENSION_KIND = HAS_EDGE ? "browser extension" : "Chrome extension";

/** GrowX's SourceForge listing (Organization sameAs). */
export const SOURCEFORGE_URL = "https://sourceforge.net/software/product/GrowX/";

/** The extension's interface languages (shared/i18n.js LANGS): BCP 47 code, native name, English name. */
export const LANGUAGES: { code: string; native: string; english: string }[] = [
  { code: "en", native: "English", english: "English" },
  { code: "es", native: "Español", english: "Spanish" },
  { code: "pt-BR", native: "Português (Brasil)", english: "Portuguese (Brazil)" },
  { code: "fr", native: "Français", english: "French" },
  { code: "de", native: "Deutsch", english: "German" },
  { code: "it", native: "Italiano", english: "Italian" },
  { code: "nl", native: "Nederlands", english: "Dutch" },
  { code: "pl", native: "Polski", english: "Polish" },
  { code: "tr", native: "Türkçe", english: "Turkish" },
  { code: "ru", native: "Русский", english: "Russian" },
  { code: "uk", native: "Українська", english: "Ukrainian" },
  { code: "ar", native: "العربية", english: "Arabic" },
  { code: "hi", native: "हिन्दी", english: "Hindi" },
  { code: "id", native: "Bahasa Indonesia", english: "Indonesian" },
  { code: "fil", native: "Filipino", english: "Filipino" },
  { code: "vi", native: "Tiếng Việt", english: "Vietnamese" },
  { code: "th", native: "ไทย", english: "Thai" },
  { code: "ja", native: "日本語", english: "Japanese" },
  { code: "ko", native: "한국어", english: "Korean" },
  { code: "zh-CN", native: "简体中文", english: "Chinese (Simplified)" },
  { code: "zh-TW", native: "繁體中文", english: "Chinese (Traditional)" },
];


/** How many languages the extension interface is available in. Say it as "The extension is available in 21 languages". */
export const APP_LANGUAGE_COUNT = LANGUAGES.length;
export const APP_LANGUAGES_LINE = `The extension is available in ${APP_LANGUAGE_COUNT} languages`;

/* Prices, trial and X account slots (values in pricing.ts and x-account-slots.ts). */
export { BASE_X_ACCOUNT_SLOTS, MAX_PURCHASED_X_ACCOUNT_SLOTS, TRIAL_DAYS, X_ACCOUNT_SLOT_PRICE_LABEL };

/** Most X accounts one GrowX account can link with paid slots: the free ones plus the most that can be bought (12). */
export const MAX_X_ACCOUNTS = BASE_X_ACCOUNT_SLOTS + MAX_PURCHASED_X_ACCOUNT_SLOTS;

/** The X account slot facts, said the same way everywhere. */
export const SLOT_FACTS = {
  /** "Every GrowX account links 2 X accounts for free. Extra slots cost $0.99 each, one time, up to 10 extra slots (12 X accounts in total)." */
  short: `Every GrowX account links ${BASE_X_ACCOUNT_SLOTS} X accounts for free. Extra slots cost ${X_ACCOUNT_SLOT_PRICE_LABEL} each, one time, up to ${MAX_PURCHASED_X_ACCOUNT_SLOTS} extra slots (${MAX_X_ACCOUNTS} X accounts in total).`,
  /** For a table cell. */
  cell: `${BASE_X_ACCOUNT_SLOTS} free, plus up to ${MAX_PURCHASED_X_ACCOUNT_SLOTS} extra slots at ${X_ACCOUNT_SLOT_PRICE_LABEL} each, one time (${MAX_X_ACCOUNTS} in total)`,
  /** The free move. Linked accounts are permanent; support moves a slot by hand (docs/X_ACCOUNTS.md). */
  swap: "If a linked X account is suspended, contact support and we move its slot to another X account for free.",
} as const;

/** The plan prices, for sentences ("Premium costs $19.99 a year"). */
export const PRICES = {
  free: "$0",
  monthly: getTier("PRO_MONTHLY").priceLabel,
  yearly: getTier("PRO_YEARLY").priceLabel,
  lifetime: getTier("PRO_LIFETIME").priceLabel,
  trialDays: TRIAL_DAYS,
  /** Yearly divided by 12, rounded to the cent ("$1.67"). */
  yearlyPerMonth: YEARLY_PER_MONTH,
  /** How much less Yearly costs than 12 Monthly payments, rounded down ("44%"). */
  yearlySavingPct: `${yearlySavings().pct}%`,
} as const;

/** One line with every price and the trial. */
export const PRICES_LINE = `Free costs ${PRICES.free}. Premium costs ${PRICES.monthly} for 30 days, ${PRICES.yearly} a year or ${PRICES.lifetime} once for lifetime. Every Premium feature can be tried free for ${TRIAL_DAYS} days, no card needed.`;
