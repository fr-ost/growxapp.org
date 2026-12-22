/**
 * A long page is there sooner when the browser skips the sections far below the screen (.cv-auto, see <Section far>); each
 * stands in with an estimated height. This looks after them once the page is mounted:
 *
 * - Back builds the page anew, so everything above the reader was an estimate again and they came back up to four screens
 *   away from where they had been. The real heights are remembered while a page is open and handed back when it returns, in
 *   the same commit as the page, before anything is painted.
 * - Once the page has loaded and the browser is idle, the sections are laid out after all, bit by bit. Scrolling then
 *   meets sections that are ready, and whoever reads the page as text (an assistant in a browser, a reading tool) gets all of
 *   it: the text of a skipped section is missing from innerText.
 */
const pages = new Map<string, { width: number; heights: number[] }>();

/** Lays a section out for good. It stays a paint area of its own, as it is while the browser may skip it. */
export function layOut(el: HTMLElement): void {
  el.style.contain = "content";
  el.style.contentVisibility = "visible";
}

function layOutWhenIdle(sections: HTMLElement[]): () => void {
  const todo = [...sections];
  let stopped = false;
  /** What the last section took in ms. A computer does several between two frames, a slow phone waits for a real pause. */
  let cost = 10;
  /** From this moment on the next section no longer waits for a pause that is long enough. */
  let due = 0;
  const next = (pause?: IdleDeadline) => {
    if (stopped) return;
    while (todo.length && (!pause || performance.now() > due || pause.timeRemaining() > Math.min(cost, 40))) {
      const el = todo.shift() as HTMLElement;
      const t0 = performance.now();
      // Above the reader, a height other than the estimate moves the page, unless the browser makes up for it.
      if (CSS.supports("overflow-anchor", "auto") || el.getBoundingClientRect().top > 0) layOut(el);
      void el.offsetHeight; // lays it out here and now, so the time is known
      cost = performance.now() - t0;
      due = performance.now() + 400;
      if (!pause) break;
    }
    if (todo.length) soon();
  };
  const soon = () => ("requestIdleCallback" in window ? requestIdleCallback(next, { timeout: 400 }) : setTimeout(next, 200));
  const start = () => {
    due = performance.now() + 2000; // the animations at the top of a page are over by then
    soon();
  };
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
  return () => {
    stopped = true;
    removeEventListener("load", start);
  };
}

/** Call when a page has mounted. Returns the clean-up for when it leaves. */
export function lookAfterFarSections(path: string): () => void {
  const sections = [...document.querySelectorAll<HTMLElement>(".cv-auto")];
  const before = pages.get(path);
  // outerWidth, not innerWidth: reading that one makes the browser lay the new page out first.
  if (before?.width === outerWidth)
    sections.forEach((el, i) => before.heights[i] && el.style.setProperty("contain-intrinsic-block-size", `auto ${before.heights[i]}px`));
  const now = { width: outerWidth, heights: before?.heights ?? [] };
  pages.set(path, now);
  const sizes = new ResizeObserver((entries) => {
    now.width = outerWidth;
    for (const e of entries) now.heights[sections.indexOf(e.target as HTMLElement)] = e.contentRect.height;
  });
  sections.forEach((el) => sizes.observe(el));
  const stop = layOutWhenIdle(sections);
  return () => {
    stop();
    sizes.disconnect();
  };
}
