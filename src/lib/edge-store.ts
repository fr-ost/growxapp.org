import { EDGE_STORE_URL, HAS_EDGE } from "@/config/site-facts";
import { withUtm, type CwsLinkSpec } from "@/lib/cws";

/**
 * Microsoft Edge Add-ons links, tagged like the Chrome Web Store links (src/lib/cws.ts):
 * utm_source=growxapp.org&utm_medium=website&utm_campaign=<page>&utm_content=<position>.
 * Everything here is off while EDGE_STORE_URL (src/config/site-facts.ts) is empty.
 */
export const edgeUrl = (spec: CwsLinkSpec): string | null => (HAS_EDGE ? withUtm(EDGE_STORE_URL, spec) : null);

/** True for any link to the Edge listing (with or without parameters). */
export const isEdgeStoreUrl = (href: string): boolean => HAS_EDGE && href.startsWith(EDGE_STORE_URL);

type UaBrands = { brands?: { brand: string }[] };

/** Microsoft Edge on this device: User-Agent Client Hints brands first, then "Edg/" in the user agent string. */
export function isEdgeBrowser(nav: { userAgent?: string; userAgentData?: UaBrands } | undefined = typeof navigator === "undefined" ? undefined : (navigator as never)): boolean {
  if (!nav) return false;
  if (nav.userAgentData?.brands?.some((b) => /microsoft edge/i.test(b.brand))) return true;
  return /\bEdg(A|iOS)?\//.test(nav.userAgent ?? "");
}
