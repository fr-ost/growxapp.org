import type { ComponentProps, ReactNode } from "react";
import { IconChrome, IconEdge } from "@/components/icons";
import { ExternalButton } from "@/components/ui/button";
import { HAS_EDGE } from "@/config/browsers";
import { cwsReviewsUrl, cwsUrl, type CwsLinkSpec } from "@/lib/cws";
import { edgeUrl, storeClass } from "@/lib/edge-store";

type ButtonProps = Omit<ComponentProps<typeof ExternalButton>, "href" | "children"> &
  CwsLinkSpec & {
    /** The extension version of the feature this page is about. Newer than the Edge version: no Edge button (add <EdgeNote>). */
    since?: string;
    /** What the button says in Chrome ("Add to Chrome, free"). In Microsoft Edge it says the same with "Edge". */
    children: string;
  };

const ICON_SIZE = { sm: 16, md: 18, lg: 20 };

/**
 * A store button ("Add to Chrome") with the page and placement in its UTM tags. Opens in a new tab (noopener). Microsoft
 * Edge shows the same button for its own store instead ("Add to Edge"). Both are in the HTML, and a visitor only ever sees
 * the one for the browser they are using (storeClass), on phones too.
 */
export function CwsButton({ campaign, content, since, children, size = "md", className = "", ...props }: ButtonProps) {
  const edge = edgeUrl({ campaign, content }, since);
  return (
    <>
      <ExternalButton href={cwsUrl({ campaign, content })} size={size} className={`${className} ${storeClass.chrome}`.trim()} {...props}>
        <IconChrome size={ICON_SIZE[size]} />
        {children}
      </ExternalButton>
      {edge ? (
        <ExternalButton href={edge} size={size} className={`${className} ${storeClass.edge}`.trim()} {...props}>
          <IconEdge size={ICON_SIZE[size]} />
          {children.replace("Chrome", "Edge")}
        </ExternalButton>
      ) : null}
    </>
  );
}

/** The browser the visitor is using: the Chrome icon, or the Edge icon in Microsoft Edge. */
export const IconBrowser = ({ className = "", ...props }: ComponentProps<typeof IconChrome>) => (
  <>
    <IconChrome className={`${className} ${storeClass.chrome}`.trim()} {...props} />
    {HAS_EDGE ? <IconEdge className={`${className} ${storeClass.edge}`.trim()} {...props} /> : null}
  </>
);

type LinkProps = Omit<ComponentProps<"a">, "href" | "target" | "rel"> & CwsLinkSpec & { reviews?: boolean; children: ReactNode };

/** A plain text link to the store listing (or its reviews tab), tagged the same way. Opens in a new tab (noopener). */
export function CwsLink({ campaign, content, reviews = false, children, ...props }: LinkProps) {
  const href = reviews ? cwsReviewsUrl({ campaign, content }) : cwsUrl({ campaign, content });
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}

/** The same text link to the Microsoft Edge Add-ons listing. Renders nothing while there is no Edge listing. */
export function EdgeLink({ campaign, content, children, ...props }: Omit<LinkProps, "reviews">) {
  const href = edgeUrl({ campaign, content });
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ) : null;
}
