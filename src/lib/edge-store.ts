import { EDGE_STORE_URL, HAS_EDGE, onEdge } from "@/config/browsers";
import { withUtm, type CwsLinkSpec } from "@/lib/cws";

/**
 * Microsoft Edge Add-ons links, tagged like the Chrome Web Store links (src/lib/cws.ts):
 * utm_source=growxapp.org&utm_medium=website&utm_campaign=<page>&utm_content=<position>.
 * Null while there is no Edge listing, or when the page is about a feature (`since`) newer than the version live on Edge
 * (EDGE_VERSION in src/config/browsers.ts).
 */
export const edgeUrl = (spec: CwsLinkSpec, since?: string): string | null => (onEdge(since) ? withUtm(EDGE_STORE_URL, spec) : null);

/** True for any link to the Edge listing (with or without parameters). */
export const isEdgeStoreUrl = (href: string): boolean => HAS_EDGE && href.startsWith(EDGE_STORE_URL);

/** Microsoft Edge on a computer ("Edg/"), Android ("EdgA/") or iPhone ("EdgiOS/"). */
const EDGE = /\bEdg(A|iOS)?\//;

/**
 * Sets <html data-browser="edge"> in Microsoft Edge. The pages are static, so the server cannot know the browser. The script
 * runs in <head>, before anything is drawn (src/app/layout.tsx); markEdge does the same later, for <EdgeMark>.
 */
export const EDGE_SCRIPT = `if(${EDGE}.test(navigator.userAgent))document.documentElement.dataset.browser="edge"`;
export function markEdge() {
  if (EDGE.test(navigator.userAgent)) document.documentElement.dataset.browser = "edge";
}

/**
 * Who sees a link to each store (the `edge:` variant in globals.css reads the mark above): Edge visitors only Edge's,
 * everyone else only Chrome's. While there is no Edge listing, Chrome's is for everyone.
 */
export const storeClass = { chrome: HAS_EDGE ? "edge:hidden" : "", edge: "not-edge:hidden" };
