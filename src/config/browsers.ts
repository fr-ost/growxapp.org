/**
 * The Microsoft Edge Add-ons listing and the browser line built from it. Kept in its own file with no imports because
 * next.config.ts loads src/config/site.ts, which needs BROWSERS, and the config loader cannot follow "@/" imports.
 * src/config/site-facts.ts re-exports everything here, so import from there everywhere else.
 *
 * The listing is live since December 2026. With a URL here, visitors in Microsoft Edge see "Add to Edge" instead of "Add
 * to Chrome", the copy says "Chrome and Microsoft Edge", and the JSON-LD and /llms.txt list Edge too. If the listing ever
 * goes away, make EDGE_STORE_URL_DEFAULT empty and the whole site says "Chrome" only again.
 */
const EDGE_STORE_URL_DEFAULT = "https://microsoftedge.microsoft.com/addons/detail/growx-the-ultimate-x-tw/lggdbcaefmmbnimcehcjmfdiopnpmjaa";
export const EDGE_STORE_URL = ((process.env.NEXT_PUBLIC_EDGE_STORE_URL ?? "").trim() || EDGE_STORE_URL_DEFAULT).replace(/\/$/, "");
export const HAS_EDGE = EDGE_STORE_URL.length > 0;

/** "Chrome" or "Chrome and Microsoft Edge", for copy. */
export const BROWSERS = HAS_EDGE ? "Chrome and Microsoft Edge" : "Chrome";
/** "Chrome" or "Chrome or Microsoft Edge", for sentences about the one browser you use. */
export const ANY_BROWSER = HAS_EDGE ? "Chrome or Microsoft Edge" : "Chrome";

/**
 * The version live on Microsoft Edge Add-ons. It can be behind the Chrome Web Store (CURRENT_VERSION in site-facts.ts).
 * Change it on the day Microsoft publishes an update: pages about features the Edge version does not have yet have no
 * "Add to Edge" button and say EDGE_SOON, and they get the button back by themselves.
 */
export const EDGE_VERSION: string = "2.6.0";

/** The one line on pages about a feature that is not in the Edge version yet. */
export const EDGE_SOON = "Coming to Microsoft Edge with the next update.";

/** True when version `a` ("2.6.4") is `b` or newer. */
export function versionAtLeast(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d > 0;
  }
  return true;
}

/** True when a feature that arrived in version `since` is in the Edge version too (no `since`: an older feature, so yes). */
export const onEdge = (since?: string): boolean => HAS_EDGE && (!since || versionAtLeast(EDGE_VERSION, since));

/** True when the page should say EDGE_SOON: Edge is supported, but its version does not have this feature yet. */
export const edgeSoon = (since?: string): boolean => HAS_EDGE && !onEdge(since);
