"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { layOut, lookAfterFarSections } from "./far-sections";

/**
 * A link to a place on the same page glides there. Smooth scrolling is on only while such a jump starts: as a page-wide
 * setting (html { scroll-behavior: smooth }) it also slid every page change up from the old position, and Back down through
 * the whole page, for 1.3 seconds each.
 */
function glideToPlacesOnThisPage(): () => void {
  const root = document.documentElement;
  let off = 0;
  const plain = () => root.style.removeProperty("scroll-behavior");
  const onClick = (e: MouseEvent) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href*='#']") : null;
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Sections on the way that are still skipped get their real heights now: as estimates they moved the target mid-glide.
    document.querySelectorAll<HTMLElement>("main .cv-auto").forEach(layOut);
    root.style.scrollBehavior = "smooth";
    clearTimeout(off);
    off = window.setTimeout(plain, 500); // by then the jump has started, and a started one keeps gliding
  };
  addEventListener("click", onClick);
  return () => {
    removeEventListener("click", onClick);
    clearTimeout(off);
    plain();
  };
}

/** What every page needs and CSS cannot do yet. Rendered once, in the root layout. No React state. */
export function PageRuntime(): null {
  const pathname = usePathname();
  // A layout effect, so that after Back the heights are there before the browser puts the scroll position back.
  useLayoutEffect(() => lookAfterFarSections(pathname), [pathname]);
  useEffect(glideToPlacesOnThisPage, []);
  return null;
}
