"use client";

import { useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { ExternalButton } from "@/components/ui/button";
import { IconEdge } from "@/components/icons";
import { isMobileDevice } from "@/lib/device";
import { isEdgeBrowser } from "@/lib/edge-store";

type Props = Omit<ComponentProps<typeof ExternalButton>, "href" | "children"> & {
  chromeHref: string;
  edgeHref: string;
  children: ReactNode;
};

const noop = () => () => {};
/** Edge on a computer. Edge on a phone cannot install GrowX, so there the phone layout stays as it is. */
const isDesktopEdge = () => isEdgeBrowser() && !isMobileDevice();

/**
 * "Add to Chrome" with "Add to Edge" beside it. The server renders Chrome first as the main button; in Microsoft Edge the
 * Edge button becomes the main one and moves first after hydration. Phones and narrow screens keep the one Chrome button.
 */
export function StoreButtonPair({ chromeHref, edgeHref, children, variant = "primary", size = "md", ...props }: Props) {
  const edge = useSyncExternalStore(noop, isDesktopEdge, () => false);
  const iconSize = size === "lg" ? 20 : size === "sm" ? 16 : 18;
  const chrome = (
    <ExternalButton key="chrome" href={chromeHref} variant={edge ? "secondary" : variant} size={size} data-store="chrome" {...(edge ? {} : props)}>
      {children}
    </ExternalButton>
  );
  const edgeButton = (
    <ExternalButton
      key="edge"
      href={edgeHref}
      variant={edge ? variant : "secondary"}
      size={size}
      data-store="edge"
      {...(edge ? props : { className: "max-sm:hidden pointer-coarse:hidden" })}
    >
      <IconEdge size={iconSize} /> Add to Edge
    </ExternalButton>
  );
  return <>{edge ? [edgeButton, chrome] : [chrome, edgeButton]}</>;
}
