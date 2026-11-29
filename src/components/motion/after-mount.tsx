"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

/** False on the server and while hydrating, true afterwards (no effect, no extra state). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/**
 * Renders its children only after hydration. For decorative repeats that only the browser needs, such as the second
 * copy of a marquee or the sticky stage's copy of each screenshot: rendered from a client component, they cost nothing
 * in the HTML or the inline payload. Never wrap anything a reader or a crawler needs.
 */
export function AfterMount({ children }: { children: ReactNode }) {
  return useHydrated() ? <>{children}</> : null;
}
