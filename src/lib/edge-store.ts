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

type UaBrands = { brands?: { brand: string }[] };

/** Microsoft Edge on this device: User-Agent Client Hints brands first, then "Edg/" in the user agent string. */
export function isEdgeBrowser(nav: { userAgent?: string; userAgentData?: UaBrands } | undefined = typeof navigator === "undefined" ? undefined : (navigator as never)): boolean {
  if (!nav) return false;
  if (nav.userAgentData?.brands?.some((b) => /microsoft edge/i.test(b.brand))) return true;
  return /\bEdg(A|iOS)?\//.test(nav.userAgent ?? "");
}
