"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * A moving line under the header while a clicked page is still on its way: a slow network, or a page made on request
 * (checkout, login, the dashboard). Without it a tap looked ignored, because next/link keeps the old page on screen until
 * the new one is there. The CSS (.wait-line) hides it for the first 150ms, so a page that is ready never flashes it, and
 * for good after 10 seconds. Plain links that load a new document have the browser's own indicator.
 */
export function PageWait() {
  const pathname = usePathname();
  const [click, setClick] = useState<{ from: string; id: number } | null>(null);
  if (click && click.from !== pathname) setClick(null); // arrived

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // next/link has already run (React listens on the document) and cancelled the browser's own navigation.
      const a = e.defaultPrevented && e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (a && a.origin === location.origin && a.pathname !== location.pathname) setClick({ from: location.pathname, id: e.timeStamp });
    };
    addEventListener("click", onClick);
    return () => removeEventListener("click", onClick);
  }, []);

  return click ? <span key={click.id} className="wait-line" aria-hidden="true" data-decor="" /> : null;
}
