import { consentNow } from "@/lib/consent";
import { withUtm } from "@/lib/cws";

/**
 * Visits that come from a paid ad. The ad's own source and campaign are kept for the browser session and put on the
 * store links that visitor clicks, so the Chrome Web Store listing's Google Analytics property can say which campaign
 * an install came from (the store forwards utm_source, utm_medium and utm_campaign to its `install` event:
 * https://developer.chrome.com/docs/webstore/google-analytics). Click ids (gclid and friends) are only looked at, never
 * stored or passed on.
 */
export interface AdVisit {
  source: string;
  campaign: string;
}

const KEY = "gx_ad";
/** The ad this page load came from. Memory only: it survives moving around the site, not a reload. */
let landed: AdVisit | null = null;
const CLICK_IDS = ["gclid", "gbraid", "wbraid"];
const PAID_MEDIUM = /^(cpc|ppc|paid.*)$/i;

/** Campaign names come from the address bar: keep them short and plain. */
const clean = (v: string | null): string =>
  (v ?? "")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

/** The ad a landing URL's query string names, or null when the visit did not come from an ad. */
export function adVisitFrom(search: string): AdVisit | null {
  const q = new URLSearchParams(search);
  const google = CLICK_IDS.some((k) => q.get(k));
  if (!google && !PAID_MEDIUM.test(q.get("utm_medium") ?? "")) return null;
  return {
    source: clean(q.get("utm_source")) || (google ? "google" : "ad"),
    campaign: clean(q.get("utm_campaign")) || clean(q.get("gad_campaignid")) || "untagged-ad",
  };
}

/** Remembers the ad this visit came from (this tab only, until it closes). It is stored only once advertising is allowed. */
export function rememberAdVisit(search: string): void {
  landed = adVisitFrom(search) ?? landed;
  if (!landed || !consentNow().ads) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(landed));
  } catch {
    // storage blocked: it still works until a reload
  }
}

/** The ad this visit came from: the current URL first, then what was remembered on the landing page. */
export function currentAdVisit(): AdVisit | null {
  const here = adVisitFrom(location.search);
  if (here) return here;
  if (landed) return landed;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<AdVisit> | null;
    return saved && typeof saved.source === "string" && typeof saved.campaign === "string" ? { source: saved.source, campaign: saved.campaign } : null;
  } catch {
    return null;
  }
}

/** A store link (src/lib/cws.ts) retagged with the ad. The page and placement move into utm_content. */
export function withAd(href: string, ad: AdVisit): string {
  const tags = new URL(href).searchParams;
  const url = new URL(withUtm(href, { campaign: ad.campaign, content: "hero" }));
  url.searchParams.set("utm_source", ad.source);
  url.searchParams.set("utm_medium", "cpc");
  url.searchParams.set("utm_content", [tags.get("utm_campaign"), tags.get("utm_content")].filter(Boolean).join("-"));
  return url.toString();
}
