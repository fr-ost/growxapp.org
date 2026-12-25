"use client";

import { usePathname } from "next/navigation";
import { IconChrome, IconEdge } from "@/components/icons";
import { campaignFor, cwsUrl } from "@/lib/cws";
import { edgeUrl, storeClass } from "@/lib/edge-store";

/**
 * The footer's store link: the Chrome Web Store, or Edge Add-ons in Microsoft Edge (storeClass). The footer is part of the
 * shared layout, which does not know the page, so this reads the path (also during prerendering, so the static HTML already
 * has the right links) and tags the link with that page.
 */
export function FooterStoreLink({ className }: { className: string }) {
  const spec = { campaign: campaignFor(usePathname() ?? "/"), content: "footer" } as const;
  const edge = edgeUrl(spec);
  return (
    <>
      <a href={cwsUrl(spec)} target="_blank" rel="noopener noreferrer" className={`${className} ${storeClass.chrome}`.trim()}>
        <IconChrome size={16} /> Chrome Web Store
      </a>
      {edge ? (
        <a href={edge} target="_blank" rel="noopener noreferrer" className={`${className} ${storeClass.edge}`}>
          <IconEdge size={16} /> <span>Edge <span className="whitespace-nowrap">Add-ons</span></span>
        </a>
      ) : null}
    </>
  );
}
