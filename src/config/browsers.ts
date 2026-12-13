/**
 * The Microsoft Edge Add-ons listing and the browser line built from it. Kept in its own file with no imports because
 * next.config.ts loads src/config/site.ts, which needs BROWSERS, and the config loader cannot follow "@/" imports.
 * src/config/site-facts.ts re-exports everything here, so import from there everywhere else.
 *
 * Empty until the owner pastes the live URL in EDGE_STORE_URL_DEFAULT (or sets NEXT_PUBLIC_EDGE_STORE_URL). While it
 * is empty the site says "Chrome" only and shows no Edge button; once it is set, every "Add to Chrome" button gets an
 * "Add to Edge" button, the copy says "Chrome and Microsoft Edge", and the JSON-LD and /llms.txt list Edge too.
 */
const EDGE_STORE_URL_DEFAULT = "";
export const EDGE_STORE_URL = ((process.env.NEXT_PUBLIC_EDGE_STORE_URL ?? "").trim() || EDGE_STORE_URL_DEFAULT).replace(/\/$/, "");
export const HAS_EDGE = EDGE_STORE_URL.length > 0;

/** "Chrome" or "Chrome and Microsoft Edge", for copy. */
export const BROWSERS = HAS_EDGE ? "Chrome and Microsoft Edge" : "Chrome";
