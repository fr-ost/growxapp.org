import type { ReactNode } from "react";
import { AfterMount } from "./after-mount";
import { cssVars } from "./stagger";

/**
 * Capability ticker: two identical lists translate by -50% in a linear loop (edges masked).
 * Pauses on hover, focus-within and off-screen. With motion off: one wrapped, centred list.
 * Product facts only: never logos, never "trusted by". The aria-hidden second list is filled in the browser after
 * hydration (AfterMount), so the HTML carries the items once.
 */
export function Marquee({ items, label, speed = 48, className = "" }: { items: readonly ReactNode[]; label: string; speed?: number; className?: string }) {
  return (
    <div className={`marquee ${className}`} data-ambient="" style={cssVars({ "--marquee-d": `${speed}s` })}>
      <div className="marquee-track">
        <ul aria-label={label} className="flex flex-wrap justify-center gap-3 motion-ok:shrink-0 motion-ok:flex-nowrap motion-ok:justify-start">
          {items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
        <ul className="marquee-dup shrink-0 gap-3" aria-hidden="true" data-decor="">
          <AfterMount>
            {items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </AfterMount>
        </ul>
      </div>
    </div>
  );
}
