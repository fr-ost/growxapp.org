import type { ComponentProps, ReactNode } from "react";
import { ExternalButton } from "@/components/ui/button";
import { StoreButtonPair } from "@/components/store-buttons";
import { cwsReviewsUrl, cwsUrl, type CwsLinkSpec } from "@/lib/cws";
import { edgeUrl } from "@/lib/edge-store";

type ButtonProps = Omit<ComponentProps<typeof ExternalButton>, "href"> &
  CwsLinkSpec & {
    /** The extension version of the feature this page is about. Newer than the Edge version: Chrome only (add <EdgeNote>). */
    since?: string;
  };

/**
 * A store button ("Add to Chrome") with the page and placement in its UTM tags. Opens in a new tab (noopener). An
 * "Add to Edge" button with the same UTM tags sits beside it (not on phones), and it becomes the main button for
 * visitors using Microsoft Edge.
 */
export function CwsButton({ campaign, content, since, children, ...props }: ButtonProps) {
  const edge = edgeUrl({ campaign, content }, since);
  if (edge) {
    return (
      <StoreButtonPair chromeHref={cwsUrl({ campaign, content })} edgeHref={edge} {...props}>
        {children}
      </StoreButtonPair>
    );
  }
  return (
    <ExternalButton href={cwsUrl({ campaign, content })} {...props}>
      {children}
    </ExternalButton>
  );
}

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
