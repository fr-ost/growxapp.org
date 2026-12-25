import { IconEdge } from "@/components/icons";
import { EDGE_SOON, edgePendingLine, edgeSoon, type FeatureVersionKey } from "@/config/site-facts";

/**
 * One line under the store buttons, only while Microsoft Edge has an older GrowX version than Chrome (EDGE_VERSION in
 * src/config/browsers.ts). `since`: the page is about a feature Edge does not have yet, so it has no Edge button.
 * `newer`: the page is about an older feature with newer parts, so the Edge button stays and the line names those parts.
 * Hidden on phones, where GrowX cannot be installed.
 */
export function EdgeNote({ since, newer, tone = "light", className = "" }: { since?: string; newer?: readonly FeatureVersionKey[]; tone?: "light" | "ink"; className?: string }) {
  const text = edgeSoon(since) ? EDGE_SOON : newer?.length ? edgePendingLine(newer) : "";
  if (!text) return null;
  return (
    <p data-edge-note="" className={`flex items-start gap-1.5 text-sm max-sm:hidden pointer-coarse:hidden ${tone === "ink" ? "text-white/75" : "text-text-2"} ${className}`}>
      <IconEdge size={15} className="mt-0.5 shrink-0" /> <span>{text}</span>
    </p>
  );
}
