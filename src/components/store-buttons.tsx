"use client";

import { useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { ExternalButton } from "@/components/ui/button";
import { IconEdge } from "@/components/icons";
import { isEdgeBrowser } from "@/lib/edge-store";

type Props = Omit<ComponentProps<typeof ExternalButton>, "href" | "children"> & {
  chromeHref: string;
  edgeHref: string;
  children: ReactNode;
};

const noop = () => () => {};

/**
 * "Add to Chrome" with "Add to Edge" beside it (only rendered once the Edge listing URL is set). The server renders Chrome
 * first as the main button; in Microsoft Edge the Edge button becomes the main one and moves first after hydration.
 */
export function StoreButtonPair({ chromeHref, edgeHref, children, variant = "primary", size = "md", ...props }: Props) {
  const edge = useSyncExternalStore(noop, () => isEdgeBrowser(), () => false);
  const iconSize = size === "lg" ? 20 : size === "sm" ? 16 : 18;
  const chrome = (
    <ExternalButton key="chrome" href={chromeHref} variant={edge ? "secondary" : variant} size={size} data-store="chrome" {...props}>
      {children}
    </ExternalButton>
  );
  const edgeButton = (
    <ExternalButton key="edge" href={edgeHref} variant={edge ? variant : "secondary"} size={size} data-store="edge">
      <IconEdge size={iconSize} /> Add to Edge, free
    </ExternalButton>
  );
  return <>{edge ? [edgeButton, chrome] : [chrome, edgeButton]}</>;
}
