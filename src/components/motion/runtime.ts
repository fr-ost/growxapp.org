/**
 * The only global motion JS. Pure DOM, delegated over data attributes; no React, no rAF loop.
 * (a) in-view reveals: below-the-fold reveals and decorative one-shots play once when they enter
 * (b) [data-ambient] gets data-live while on screen (its loops run only then)
 * (c) [data-demo] gets data-demo-play once it is >= 35% visible and scrolling has paused (removed when fully out)
 * (d) [data-count] count-ups (real facts only; the true value is already in the HTML)
 * (e) fine-pointer spotlight / tilt / magnetic, one passive listener, <= 1 rAF per frame
 * (f) html[data-scrolling] while the page scrolls (fine pointers): hover effects wait until it stops
 * (g) a link to a place on the same page glides there; page changes and Back never do
 *
 * Positions come from IntersectionObserver entries, never from getBoundingClientRect() over a list of elements: reading
 * a position inside a content-visibility: auto section makes the browser lay that whole section out, which cost the home
 * page seven extra layouts while it started up and again each time scrolling stopped.
 */
import { layOut } from "./far-sections";
import { readStoredReduce } from "./motion-prefs";

const REVEALS = ".reveal,.reveal-heading,.reveal-scale,.reveal-clip";
/** Decorative effects that play once on entry (start state: .inview-pending, played: .inview). */
const ONE_SHOTS =
  ".draw-x,.rail-fill-x,.rail-fill-y,.fill-x,.fill-y,.fill-up,.marker-sweep,.wordmark,.rise-in,.rail-node-lit,.h-rule,.stage-3d--inline,.ink-stage__bg[data-curtain],.key-press,.border-beam[data-mode='scroll']";
/** One-shots whose start state is clipped or scaled to nothing. An observer may never see those, so the box they fill stands in. */
const FROM_NOTHING = ".draw-x,.fill-up,.fill-x,.fill-y,.rail-fill-x,.rail-fill-y";
/** Reaches far above the viewport, so an element scrolled past between two frames still counts as entered. */
const ABOVE = "1000000px 0px";
/**
 * Scrolling faster than this (px per ms) shows elements at once instead of fading them in. A reveal takes 560ms, so above
 * this speed an element has crossed most of the screen before it is fully visible: the reader sees gaps, and the browser
 * restyles dozens of half-finished reveals on every frame.
 */
const FAST_SCROLL = 1.4;
/** The spotlight's border glow is a 240px circle: cards farther than this from the pointer show none of it. */
const GLOW_REACH = 260;
const POINTER_VARS = ["--mx", "--my", "--tilt-x", "--tilt-y", "--mag-x", "--mag-y"] as const;

/** Apply the stored "Reduce motion" choice. Only writes when the value differs (avoids observer loops). */
export function applyStoredMotionPref(): void {
  const root = document.documentElement;
  const want = readStoredReduce();
  const has = root.dataset.motion === "reduce";
  if (want && !has) root.dataset.motion = "reduce";
  else if (!want && has) delete root.dataset.motion;
}

export function motionAllowed(): boolean {
  return !matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.motion !== "reduce";
}

export function initMotion(): () => void {
  const root = document.documentElement;
  const motionOK = motionAllowed();
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cleanups: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, type: string, f: EventListener, o?: AddEventListenerOptions) => {
    t.addEventListener(type, f, o);
    cleanups.push(() => t.removeEventListener(type, f, o));
  };
  /** True while the page scrolls (until 150ms after the last scroll event). */
  let scrolling = false;
  const onScrollStart: Array<() => unknown> = [];
  const onScrollEnd: Array<() => unknown> = [];

  let sampledAt = 0;
  let pageY = 0;
  let viewport = 0;
  /** Whether the page is moving too fast for a reveal. */
  let fast = false;
  /**
   * Reads the scroll position and the viewport height, once per frame (entries computed in the same frame share their
   * time). Observer callbacks call it first: layout is up to date there, while reading either one after a class was
   * written makes the browser lay the page out again.
   */
  const sample = ([e]: IntersectionObserverEntry[]) => {
    if (e.time === sampledAt) return;
    const y = scrollY;
    fast = Math.abs(y - pageY) > FAST_SCROLL * (e.time - sampledAt);
    pageY = y;
    viewport = innerHeight;
    sampledAt = e.time;
  };
  /**
   * An observer's first report about an element: true when it starts below the fold (so it may be hidden and played in).
   * An element without a box is inside a section the browser skips (.cv-auto, always far from the viewport), or it is
   * display: none, which stays as it is.
   */
  const startsBelow = (e: IntersectionObserverEntry) => {
    const r = e.boundingClientRect;
    return r.width || r.height ? r.top > viewport : e.target.closest(".cv-auto") !== null;
  };

  // (a) in-view reveals. Time-based and one-shot on purpose: a scroll-linked (view()) animation never
  // finishes, so every element using one stays a separate compositor layer for the whole visit, which
  // is what made scrolling stutter. Only elements starting below the fold are hidden, so nothing above
  // the fold (or anything without JS) ever waits for this.
  if (motionOK) {
    /** Per watched element what plays when it comes on screen: itself (one element can carry both kinds), or what fills it. */
    const plays = new Map<Element, { el: Element; pending: string; done: string }[]>();
    const add = (sel: string, pending: string, done: string) =>
      document.querySelectorAll(sel).forEach((el) => {
        const watched = (el.matches(FROM_NOTHING) && el.parentElement) || el;
        plays.set(watched, [...(plays.get(watched) ?? []), { el, pending, done }]);
      });
    add(REVEALS, "reveal-pending", "reveal-in");
    add(ONE_SHOTS, "inview-pending", "inview");
    const waiting = new Set<Element>();
    const unobserve = (watched: Element) => {
      io.unobserve(watched);
      end.unobserve(watched);
    };
    const show = (watched: Element, animate: boolean) => {
      unobserve(watched);
      if (!waiting.delete(watched)) return;
      for (const { el, pending, done } of plays.get(watched) ?? []) {
        if (animate) el.classList.add(done);
        else el.classList.remove(pending); // simply its final state: no transition, no layer
      }
    };
    const look = (es: IntersectionObserverEntry[]) => {
      sample(es);
      for (const e of es) {
        if (waiting.has(e.target)) {
          // Already past the top of the screen, or flying by: just there, nothing to play.
          if (e.isIntersecting) show(e.target, !fast && e.boundingClientRect.bottom > 0);
        } else if (!e.isIntersecting && startsBelow(e)) {
          waiting.add(e.target);
          plays.get(e.target)?.forEach(({ el, pending }) => el.classList.add(pending));
        } else unobserve(e.target);
      }
    };
    // Played once 6% of the screen height above its lower edge. Every page ends with the footer, whose last strip never gets
    // that far up (the wordmark on a phone): there the edge itself counts.
    const io = new IntersectionObserver(look, { rootMargin: `${ABOVE} -6% 0px` });
    const end = new IntersectionObserver(look, { rootMargin: `${ABOVE} 0px 0px` });
    for (const watched of plays.keys()) (watched.closest("footer") ? end : io).observe(watched);
    on(window, "beforeprint", () => [...waiting].forEach((watched) => show(watched, false)));
    cleanups.push(() => {
      io.disconnect();
      end.disconnect();
      for (const { el, pending, done } of [...plays.values()].flat()) el.classList.remove(pending, done);
    });
  }

  // (b) ambient loops run only while on screen. They start off (CSS), so a loop far down the page never starts at
  // all; data-live is left in place on cleanup so a visible loop doesn't jump back to its first frame on a re-init.
  const amb = new IntersectionObserver(
    (es) => {
      for (const e of es) e.target.toggleAttribute("data-live", e.isIntersecting);
    },
    { rootMargin: "120px" },
  );
  cleanups.push(() => amb.disconnect());

  // (c) demos: play once >= 35% visible and the page has stopped moving (a demo that only passes by costs nothing, and the
  // reader sees it from its first frame); reset to the poster frame when fully out
  let demo: IntersectionObserver | null = null;
  if (motionOK) {
    const ready = new Set<Element>();
    const play = () => {
      ready.forEach((el) => el.setAttribute("data-demo-play", ""));
      ready.clear();
    };
    demo = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.intersectionRatio >= 0.35) ready.add(e.target);
          else {
            ready.delete(e.target);
            if (!e.isIntersecting) e.target.removeAttribute("data-demo-play");
          }
        }
        if (!scrolling) play();
      },
      { threshold: [0, 0.35] },
    );
    onScrollEnd.push(play);
    cleanups.push(() => {
      demo?.disconnect();
      document.querySelectorAll("[data-demo-play]").forEach((el) => el.removeAttribute("data-demo-play"));
    });
  }

  // Both also watch what mounts later: the demos load as their own chunks after this has run, and a page behind a loading
  // state streams its content in.
  const watch = (root: Element | Document) => {
    const each = (sel: string, f: (el: Element) => void) => {
      if (root instanceof Element && root.matches(sel)) f(root);
      root.querySelectorAll(sel).forEach(f);
    };
    each("[data-ambient]", (el) => amb.observe(el));
    each("[data-demo]", (el) => demo?.observe(el));
  };
  watch(document);
  const late = new MutationObserver((records) => {
    for (const r of records) r.addedNodes.forEach((n) => n instanceof Element && watch(n));
  });
  late.observe(document.body, { childList: true, subtree: true });
  cleanups.push(() => late.disconnect());

  // (d) count-ups
  if (motionOK) {
    /** Counters reset to their start value, with the frame that is counting them (0 = waiting to be seen). */
    const counting = new Map<Element, number>();
    const final = (el: Element) => el.getAttribute("data-count") ?? "";
    // Only when the number changes, and into the same text node: a new text node on every frame meant a layout on every frame.
    const write = (el: Element, v: string) => {
      const text = el.firstChild;
      if (el.textContent === v) return;
      if (text instanceof Text && !text.nextSibling) text.data = v;
      else el.textContent = v;
    };
    const run = (el: Element) => {
      const to = Number(final(el));
      const from = Number(el.getAttribute("data-count-from") || 0);
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, Math.max(0, now - t0) / 900);
        write(el, String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))));
        if (k < 1) counting.set(el, requestAnimationFrame(step));
        else counting.delete(el);
      };
      counting.set(el, requestAnimationFrame(step));
    };
    const io = new IntersectionObserver(
      (es) => {
        sample(es);
        for (const e of es) {
          const el = e.target;
          if (counting.has(el)) {
            if (!e.isIntersecting) continue;
            io.unobserve(el);
            if (!fast && e.boundingClientRect.bottom > 0) run(el);
            else {
              counting.delete(el);
              write(el, final(el));
            }
          } else if (!e.isIntersecting && startsBelow(e)) {
            counting.set(el, 0);
            write(el, el.getAttribute("data-count-from") || "0");
          } else io.unobserve(el);
        }
      },
      { rootMargin: `${ABOVE} 0px 0px`, threshold: 0.6 },
    );
    document.querySelectorAll("[data-count]").forEach((el) => io.observe(el));
    const restore = () => {
      for (const [el, frame] of counting) {
        cancelAnimationFrame(frame);
        io.unobserve(el);
        write(el, final(el));
      }
      counting.clear();
    };
    on(window, "beforeprint", restore);
    cleanups.push(() => {
      restore();
      io.disconnect();
    });
  }

  // (e) pointer effects: fine pointer + motion only
  if (motionOK && fine) {
    let ev: PointerEvent | null = null;
    let frame = 0;
    let touched = new Set<HTMLElement>();
    /** Group cards out of the glow's reach, parked with the glow centre far outside them (written once, not per move). */
    const parked = new WeakSet<HTMLElement>();
    let rects = new WeakMap<Element, DOMRect>();
    const rect = (el: Element) => {
      let r = rects.get(el);
      if (!r) {
        r = el.getBoundingClientRect();
        rects.set(el, r);
      }
      return r;
    };
    const reset = (el: HTMLElement) => {
      POINTER_VARS.forEach((p) => el.style.removeProperty(p));
      parked.delete(el);
    };
    const clear = () => {
      touched.forEach(reset);
      touched = new Set();
    };
    const apply = () => {
      frame = 0;
      if (!ev) return;
      const t = ev.target instanceof Element ? ev.target : null;
      const x = ev.clientX;
      const y = ev.clientY;
      const next = new Set<HTMLElement>();
      const group = t?.closest("[data-spotlight-group]");
      const single = t?.closest<HTMLElement>("[data-spotlight]");
      const cards: HTMLElement[] = group ? [...group.querySelectorAll<HTMLElement>("[data-spotlight]")] : single ? [single] : [];
      const tilt = t?.closest<HTMLElement>("[data-tilt]");
      const mag = t?.closest<HTMLElement>("[data-magnetic]");
      // Every position first, then every write: a read after a write restyles the page, once per card in a long grid.
      const boxes = cards.map(rect);
      const tiltBox = tilt ? rect(tilt) : null;
      const magBox = mag ? rect(mag) : null;
      // Only the cards near the pointer follow it; the rest of a long grid is parked once instead of being restyled and
      // repainted on every move.
      cards.forEach((c, i) => {
        const r = boxes[i];
        const dx = Math.max(r.left - x, 0, x - r.right);
        const dy = Math.max(r.top - y, 0, y - r.bottom);
        if (c === single || dx * dx + dy * dy <= GLOW_REACH * GLOW_REACH) {
          c.style.setProperty("--mx", `${(x - r.left).toFixed(0)}px`);
          c.style.setProperty("--my", `${(y - r.top).toFixed(0)}px`);
          parked.delete(c);
        } else if (!parked.has(c)) {
          c.style.setProperty("--mx", "-999px");
          c.style.setProperty("--my", "-999px");
          parked.add(c);
        }
        next.add(c);
      });
      if (tilt && tiltBox) {
        const max = Number(tilt.getAttribute("data-tilt")) || 2.5;
        const nx = (x - tiltBox.left) / tiltBox.width - 0.5;
        const ny = (y - tiltBox.top) / tiltBox.height - 0.5;
        tilt.style.setProperty("--tilt-y", `${(nx * 2 * max).toFixed(2)}deg`);
        tilt.style.setProperty("--tilt-x", `${(-ny * 2 * max).toFixed(2)}deg`);
        next.add(tilt);
      }
      if (mag && magBox) {
        const max = Number(mag.getAttribute("data-magnetic")) || 6;
        const clamp = (v: number) => Math.max(-max, Math.min(max, v));
        mag.style.setProperty("--mag-x", `${clamp((x - (magBox.left + magBox.width / 2)) * 0.25).toFixed(1)}px`);
        mag.style.setProperty("--mag-y", `${clamp((y - (magBox.top + magBox.height / 2)) * 0.25).toFixed(1)}px`);
        next.add(mag);
      }
      touched.forEach((el) => {
        if (!next.has(el)) reset(el);
      });
      touched = next;
    };
    on(
      document,
      "pointermove",
      ((e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        ev = e;
        if (!frame) frame = requestAnimationFrame(apply);
      }) as EventListener,
      { passive: true },
    );
    const forget = () => {
      rects = new WeakMap();
    };
    on(window, "scroll", forget, { passive: true });
    on(window, "resize", forget, { passive: true });
    on(root, "pointerleave", clear);
    on(window, "blur", clear);
    cleanups.push(() => {
      cancelAnimationFrame(frame);
      clear();
    });

    // (f) While the page scrolls under a resting pointer, every card sliding beneath it would start its hover
    // transitions (lift, spotlight, cover parallax) and restyle on each frame. html[data-scrolling] turns those hover
    // effects off (see the fx variant and the pointer effects in globals.css) until scrolling has stopped for 150ms.
    onScrollStart.push(() => (root.dataset.scrolling = ""));
    onScrollEnd.push(() => delete root.dataset.scrolling);
    cleanups.push(() => delete root.dataset.scrolling);
  }

  // (g) Smooth scrolling is on only while such a jump starts. As a page-wide setting (html { scroll-behavior: smooth }) it
  // also slid every page change up from the old position, and Back down through the whole page, for 1.3 seconds each.
  if (motionOK) {
    let off = 0;
    const plain = () => root.style.removeProperty("scroll-behavior");
    on(window, "click", (e) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href*='#']") : null;
      if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
      // Sections on the way that are still skipped get their real heights now: as estimates they moved the target mid-glide.
      document.querySelectorAll<HTMLElement>("main .cv-auto").forEach(layOut);
      root.style.scrollBehavior = "smooth";
      clearTimeout(off);
      off = window.setTimeout(plain, 500); // by then the jump has started, and a started one keeps gliding
    });
    cleanups.push(() => {
      clearTimeout(off);
      plain();
    });
  }

  // One listener for everything that starts or waits while the page scrolls. It never reads the scroll position: that
  // forces a style and layout pass on every scroll event.
  if (onScrollStart.length || onScrollEnd.length) {
    let idle = 0;
    on(
      window,
      "scroll",
      () => {
        clearTimeout(idle);
        if (!scrolling) {
          scrolling = true;
          onScrollStart.forEach((f) => f());
        }
        idle = window.setTimeout(() => {
          scrolling = false;
          onScrollEnd.forEach((f) => f());
        }, 150);
      },
      { passive: true },
    );
    cleanups.push(() => clearTimeout(idle));
  }

  return () => {
    cleanups.splice(0).forEach((f) => f());
  };
}
