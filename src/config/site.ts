import { BROWSERS } from "./browsers";

const trim = (v: string | undefined) => (v ?? "").trim();

export const PRODUCTION_URL = "https://www.growxapp.org";

const isLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(u);

/**
 * Canonical site URL. In a Vercel production deployment a localhost value
 * (e.g. copied from .env.example) is ignored, so production metadata and auth
 * links can never point at localhost. Local development keeps localhost.
 */
export function resolveSiteUrl(raw: string | undefined, vercelEnv: string | undefined): string {
  const v = trim(raw).replace(/\/$/, "");
  if (!v || !/^https?:\/\//i.test(v)) return PRODUCTION_URL;
  if (vercelEnv === "production" && isLocal(v)) return PRODUCTION_URL;
  return v;
}

export const isLocalUrl = isLocal;

export const site = {
  name: "GrowX",
  tagline: "The Ultimate X (Twitter) Growth Tool",
  /** Person shown in copyright, About and structured data. */
  author: "Shahriar Ahmed",
  authorUrl: "https://www.shahriarahmed.net",
  description:
    `GrowX is the all-in-one X (Twitter) growth tool for ${BROWSERS}: smart auto follow, a post scheduler, an on-device AI writer, analytics, an unfollower tracker and cleanup.`,
  /**
   * The one canonical definition of GrowX, said the same way everywhere: the home page intro, /about, /press, the
   * footer, the Organization and SoftwareApplication descriptions and llms.txt. Change it here only.
   */
  definition:
    `GrowX is a ${BROWSERS} extension for X (Twitter) that helps you grow your account with paced auto follow, a post scheduler, on-device AI writing and replies, analytics, and an unfollower tracker. It is free to start.`,
  /** Other names GrowX is known by (the Chrome Web Store name must not change). */
  alternateNames: ["Grow X", "GrowX App", "growxapp", "GrowX: The Ultimate X (Twitter) Growth Tool"],
  /** One factual line that tells GrowX apart from other products called GrowX (on /about and /press). */
  disambiguation:
    `GrowX (growxapp.org) is the ${BROWSERS} extension for X made by Shahriar Ahmed. It is not connected to other products or companies named GrowX.`,
  /** When GrowX first launched (YYYY-MM-DD). TODO: fill in; the fact sheet row stays hidden while it is empty. */
  launchDate: "" as string,
  /** The founder's own public profiles (Person sameAs). */
  founderProfiles: ["https://x.com/shahriar_bmb", "https://bd.linkedin.com/in/shahriar-bmb", "https://www.shahriarahmed.net"],
  /** The founder's X handle: twitter:creator on every page. */
  creatorHandle: "@shahriar_bmb",
  /**
   * GrowX's own profiles: the Organization's sameAs and the "Find GrowX on" block on /press. Fill a slot only with a
   * real URL for GrowX's own listing or account (never a guess). Empty slots are left out everywhere; twitter:site is set
   * only when `x` has a handle.
   */
  profiles: {
    /** GrowX's own X handle, with @: twitter:site, the Organization's sameAs, the footer, /about, /contact and /press. */
    x: "@growx_app" as string,
    /** The Product Hunt listing behind the badge on /featured (src/data/badges.ts). */
    productHunt: "https://www.producthunt.com/products/growx-smarter-audience-growth-on-x" as string,
    /** The GoodFirms listing, as given by the owner on 1 January 2027 (the site refuses automatic readers). */
    goodFirms: "https://www.goodfirms.co/software/growx" as string,
    /** TODO: the G2 listing URL once it exists. */
    g2: "" as string,
    /** TODO: the Capterra listing URL once it exists. */
    capterra: "" as string,
    /** TODO: the AlternativeTo listing URL once it exists. */
    alternativeTo: "" as string,
    /** TODO: the Crunchbase profile URL once it exists. */
    crunchbase: "" as string,
    /** TODO: the YouTube channel URL once it exists. */
    youtube: "" as string,
    /** TODO: the F6S profile URL once it exists. */
    f6s: "" as string,
  },
  /** Display names for `profiles` (the "Find GrowX on" block). */
  profileLabels: {
    x: "X",
    productHunt: "Product Hunt",
    goodFirms: "GoodFirms",
    g2: "G2",
    capterra: "Capterra",
    alternativeTo: "AlternativeTo",
    crunchbase: "Crunchbase",
    youtube: "YouTube",
    f6s: "F6S",
  },
  url: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL, process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV),
  supportEmail: trim(process.env.NEXT_PUBLIC_SUPPORT_EMAIL) || "support@growxapp.org",
  /** Google tag (Google Ads) ID, provided by the owner. Loaded only on the production deployment. */
  googleTagId: trim(process.env.NEXT_PUBLIC_GOOGLE_TAG_ID) || "AW-18494416712",
  /** Google Tag Manager container, provided by the owner. Loaded only on the production deployment. */
  googleTagManagerId: trim(process.env.NEXT_PUBLIC_GTM_ID) || "GTM-5XNK7H8N",
  /** Google Ads conversion actions ("AW-ID/label"). Sign-up is off until its label is provided. */
  googleConversions: {
    purchase: trim(process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE) || "AW-18494416712/XJfkCPCv4aEdEMjO6fJE",
    signup: trim(process.env.NEXT_PUBLIC_GOOGLE_ADS_SIGNUP),
    /** A click on "Add to Chrome" on a computer (src/components/site-analytics.tsx). */
    install: trim(process.env.NEXT_PUBLIC_GOOGLE_ADS_INSTALL) || "AW-18494416712/hnnyCNO48NEdEMjO6fJE",
  },
  /** Contact channel published by the extension itself (shared/config.js). */
  telegram: [
    { label: "Shahriar Ahmed", href: "https://t.me/igfrostt" },
  ],
  /** Browser and installed-app theme colour (meta theme-color and the web manifest): the page background behind the header. */
  themeColor: "#ffffff",
  /** Shown in legal drafts. Provided by the owner. */
  legalName: "Shahriar Ahmed Tushar",
  legalAddress: "Rajshahi, Bangladesh",
} as const;

/** The address of GrowX's own X account, or "" while the handle is empty: every link to it then stays hidden. */
export const X_PROFILE_URL = site.profiles.x ? `https://x.com/${site.profiles.x.replace(/^@/, "")}` : "";
