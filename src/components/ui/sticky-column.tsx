"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A column that stays on screen (lg) while the longer one beside it scrolls. A column taller than the screen first
 * scrolls until its end is visible and stays there: with a fixed `top` its lower part would be out of reach until the
 * whole section had passed. CSS cannot know the column's own height, so it is measured into --col-h.
 */
export function StickyColumn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const size = new ResizeObserver(([e]) => el.style.setProperty("--col-h", `${Math.ceil(e.borderBoxSize[0].blockSize)}px`));
    size.observe(el);
    return () => size.disconnect();
  }, []);
  return (
    <div ref={ref} className="lg:sticky lg:top-[min(9rem,calc(100vh-var(--col-h,0px)-2rem))] lg:self-start">
      {children}
    </div>
  );
}
