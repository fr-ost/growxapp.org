import { planSummary, pricingTiers, type PricingTier } from "@/config/pricing";
import { X_PROFILE_URL, site } from "@/config/site";
import { CURRENT_VERSION, LANGUAGES } from "@/content/releases";
import { CWS_URL } from "@/lib/cws";
import { plainText } from "@/lib/plain-text";
import {
  AI_LANGUAGE_COUNT,
  APP_LANGUAGE_COUNT,
  BROWSERS,
  EDGE_STORE_URL,
  HAS_EDGE,
  OPERATING_SYSTEM,
  SOFTWARE_REQUIREMENTS,
  SOURCEFORGE_URL,
  TEMPLATE_LANGUAGE_COUNT,
} from "@/config/site-facts";

/** Serialises structured data safely for an inline <script> (escapes "<" so content can't close the tag). */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(new RegExp(String.fromCharCode(0x2028), "g"), "\\u2028")
    .replace(new RegExp(String.fromCharCode(0x2029), "g"), "\\u2029");
}

export const abs = (path: string) => `${site.url}${path === "/" ? "" : path}`;

/** Stable entity ids. The site-wide entities are defined in every page's graph; #software is defined on the home page only. */
export const ORG_ID = `${site.url}/#organization`;
export const WEBSITE_ID = `${site.url}/#website`;
export const PERSON_ID = `${site.url}/#founder`;
export const SOFTWARE_ID = `${site.url}/#software`;
export const LOGO_URL = `${site.url}/icon-512.png`;

type Node = Record<string, unknown>;

/** Drops a node's own "@context" (the graph carries one). */
const bare = (n: unknown): unknown => {
  if (!n || typeof n !== "object" || Array.isArray(n)) return n;
  const { "@context": _ctx, ...rest } = n as Node;
  void _ctx;
  return rest;
};

/**
 * One JSON-LD script per page: a single @graph with the Organization, founder and WebSite, then the page's own nodes.
 * Nodes reference each other by @id (the software entity is defined once, on the home page).
 */
export function JsonLd({ data }: { data: unknown }) {
  const nodes = (Array.isArray(data) ? data : [data]).map(bare);
  const graph = { "@context": "https://schema.org", "@graph": [organizationLd, founderLd, websiteLd, ...nodes] };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }} />;
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${abs(items[items.length - 1]?.path ?? "/")}#breadcrumb`,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

/** Use only where the same questions and answers are visible on the page (scripts/seo-check.mjs verifies this). */
export function faqLd(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: plainText(f.q), acceptedAnswer: { "@type": "Answer", text: plainText(f.a) } })),
  };
}

/** The page itself: part of the website and, unless `about` is false, about the GrowX extension. */
export function webPageLd(opts: { path: string; name: string; description: string; type?: string; about?: boolean; extra?: Node }) {
  return {
    "@context": "https://schema.org",
    "@type": opts.type ?? "WebPage",
    "@id": `${abs(opts.path)}#webpage`,
    url: abs(opts.path),
    name: opts.name,
    description: opts.description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    ...(opts.about === false ? {} : { about: { "@id": SOFTWARE_ID } }),
    ...(opts.path === "/" ? {} : { breadcrumb: { "@id": `${abs(opts.path)}#breadcrumb` } }),
    ...opts.extra,
  };
}

/** The author of every post and the founder of GrowX. */
export const authorLd = { "@type": "Person", "@id": PERSON_ID, name: site.author, url: site.authorUrl };

export const founderLd = {
  ...authorLd,
  jobTitle: "Founder and developer",
  worksFor: { "@id": ORG_ID },
  sameAs: [...site.founderProfiles],
};

type ProfileKey = keyof typeof site.profiles;
const profileUrl = (k: ProfileKey) => (k === "x" ? X_PROFILE_URL : site.profiles[k].trim());

/** GrowX's own profiles that exist (src/config/site.ts `profiles`), with display names; empty TODO slots are left out. */
export const profileLinks: { label: string; url: string }[] = (Object.keys(site.profiles) as ProfileKey[])
  .map((k) => ({ label: site.profileLabels[k], url: profileUrl(k) }))
  .filter((p) => p.url);

export const orgProfiles = profileLinks.map((p) => p.url);

/** Every page that says who GrowX is elsewhere: the Organization's sameAs, and the "Find GrowX on" block on /press. */
export const sameAsLinks: { label: string; url: string }[] = [
  { label: "Chrome Web Store", url: CWS_URL },
  ...(HAS_EDGE ? [{ label: "Microsoft Edge Add-ons", url: EDGE_STORE_URL }] : []),
  ...profileLinks,
  { label: "SourceForge", url: SOURCEFORGE_URL },
];

/** Names people and other sites use for GrowX, so search and AI engines join them to this entity. */
const ORG_ALTERNATE_NAMES = [...new Set([...site.alternateNames, "GrowX for X", "GrowX X (Twitter) growth tool", "GrowX Chrome extension"])];

/** Tells GrowX apart from other products with the same name. */
export const DISAMBIGUATING_DESCRIPTION = `GrowX is a ${BROWSERS} extension for growing an X (Twitter) account. It is not related to other products named GrowX.`;

export const organizationLd = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: site.name,
  alternateName: ORG_ALTERNATE_NAMES,
  description: site.definition,
  disambiguatingDescription: DISAMBIGUATING_DESCRIPTION,
  url: site.url,
  logo: { "@type": "ImageObject", "@id": `${site.url}/#logo`, url: LOGO_URL, contentUrl: LOGO_URL, width: 512, height: 512, caption: site.name },
  image: { "@id": `${site.url}/#logo` },
  email: site.supportEmail,
  contactPoint: [
    { "@type": "ContactPoint", contactType: "customer support", email: site.supportEmail, url: abs("/contact"), availableLanguage: ["English"] },
  ],
  founder: { "@id": PERSON_ID },
  sameAs: sameAsLinks.map((p) => p.url),
};

export const websiteLd = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: site.name,
  alternateName: [...site.alternateNames],
  url: site.url,
  description: site.definition,
  inLanguage: "en",
  publisher: { "@id": ORG_ID },
};

const DURATION_DAYS: Partial<Record<PricingTier["id"], number>> = { PRO_MONTHLY: 30, PRO_YEARLY: 365 };

/** The real plans from src/config/pricing.ts, as schema.org Offers (the same text as the /pricing plans table). */
const offerFor = (t: PricingTier) => ({
  "@type": "Offer",
  name: t.name,
  price: t.priceCents ? (t.priceCents / 100).toFixed(2) : "0",
  priceCurrency: t.currency,
  url: abs("/pricing"),
  availability: "https://schema.org/InStock",
  description: planSummary(t),
  ...(DURATION_DAYS[t.id] ? { eligibleDuration: { "@type": "QuantitativeValue", value: DURATION_DAYS[t.id], unitCode: "DAY" } } : {}),
});
export const softwareOffers = pricingTiers.map(offerFor);

/*
 * No aggregateRating: the rating shown on the site ("Rated 4.9 on the Chrome Web Store", linked to the reviews) comes
 * from the Chrome Web Store, and Google's review snippet guidelines ask sites not to mark up ratings collected on
 * another website. The visible line stays; the structured data leaves it out.
 */

/**
 * The GrowX extension. Defined in full on the pages that show the trust strip (home, pricing, feature and use-case
 * pages, see softwareLdFor); every other page refers to it by SOFTWARE_ID. No ratings, reviews or user counts.
 */
export const softwareLd = {
  "@type": "SoftwareApplication",
  "@id": SOFTWARE_ID,
  name: site.name,
  alternateName: `${site.name}: ${site.tagline}`,
  description: site.definition,
  applicationCategory: "BrowserApplication",
  applicationSubCategory: "Social media growth tool",
  softwareVersion: CURRENT_VERSION,
  releaseNotes: abs("/whats-new"),
  inLanguage: LANGUAGES.map((l) => l.code),
  operatingSystem: OPERATING_SYSTEM,
  softwareRequirements: SOFTWARE_REQUIREMENTS,
  browserRequirements: `Requires ${SOFTWARE_REQUIREMENTS}`,
  url: site.url,
  image: abs("/opengraph-image"),
  screenshot: abs("/screens/overview-251.webp"),
  downloadUrl: HAS_EDGE ? [CWS_URL, EDGE_STORE_URL] : CWS_URL,
  installUrl: HAS_EDGE ? [CWS_URL, EDGE_STORE_URL] : CWS_URL,
  author: { "@id": PERSON_ID },
  publisher: { "@id": ORG_ID },
  offers: softwareOffers,
  featureList: [
    "Auto follow: follows the newest followers of accounts in your niche, with a follow-back score from 1 to 99 and a human pace",
    "Unfollow tool: unfollows people who do not follow back or no longer post, at a careful pace",
    "Unfollower tracker: shows who followed and who unfollowed you, day by day",
    "Tweet scheduler: posts, threads and polls with queue slots, a calendar, CSV bulk import and the best time to post; with Premium, single posts go out even when the computer is off",
    "Post check: shows what could hold a post back on X before it is sent",
    "First 2 hours: shows who replied to a new post and still waits for an answer",
    "Rising in your niche: posts that do far better than usual for whoever wrote them",
    "Analytics: post numbers, who followed back, a Growth Score, an AI Growth Coach and Audience quality",
    "AI replies: the AI Reply Assistant finds fresh posts to reply to early and drafts replies you approve, plus AI reply buttons on X",
    "AI writer: GrowX AI writes posts and threads in your own voice, on your computer with the AI model built into Chrome, or with OpenAI and your own API key",
    `Languages: AI posts and replies in ${AI_LANGUAGE_COUNT} languages, 52 post templates in ${TEMPLATE_LANGUAGE_COUNT} languages and an interface in ${APP_LANGUAGE_COUNT} languages`,
    "Auto follow back: follows back people who follow you, one at a time and inside your daily follow limit, turned on in Settings",
    "New follower DM: sends your own welcome message to people who follow you, one at a time, turned on in Settings",
    "All Tools: twelve tools in one place, including Account Health, an account watcher, a mention monitor, followers cleanup, delete old posts, an export center and a giveaway picker",
    "Safety: random delays, breaks, hourly and daily caps and a stop on any warning from X",
  ],
};

/**
 * The software node with only the offers a page shows in its visible text, so the structured data never claims a price
 * the page does not show (scripts/check-structured-data.ts checks it). Without ids: every plan (home and /pricing).
 */
export function softwareLdFor(ids?: readonly PricingTier["id"][]) {
  if (!ids) return softwareLd;
  // A lean node (the full one, with featureList and plan descriptions, is on home and /pricing): what a
  // SoftwareApplication result needs and the offers this page shows.
  const { featureList: _f, inLanguage: _l, releaseNotes: _r, screenshot: _s, ...lean } = softwareLd;
  void _f;
  void _l;
  void _r;
  void _s;
  return {
    ...lean,
    offers: pricingTiers
      .filter((t) => ids.includes(t.id))
      .map((t) => {
        const { description: _d, ...offer } = offerFor(t);
        void _d;
        return offer;
      }),
  };
}
