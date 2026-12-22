"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Logo } from "@/components/logo";
import { IconArrowRight, IconChevronDown, IconChrome, IconTool } from "@/components/icons";
import { CwsButton } from "@/components/cws-link";
import { AD_LANDING_PATH } from "@/config/nav";
import { GrowthLine } from "@/components/motion/growth-line";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { stagger } from "@/components/motion/stagger";
import { PageWait } from "@/components/page-wait";
import { LinkButton } from "@/components/ui/button";
import { IntentLink } from "@/components/ui/intent-link";
import { featureMenu, toolNav } from "@/config/nav";
import { TRIAL_DAYS } from "@/config/pricing";
import { CURRENT_VERSION } from "@/content/releases";

const links = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/tools", label: "Free tools" },
  { href: "/blog", label: "Blog" },
  { href: "/earn", label: "Earn" },
  { href: "/faq", label: "FAQ" },
];

/**
 * UI hint only: Supabase SSR session cookies are readable by JS. This decides
 * whether to show "Dashboard" or "Log in"; it is never used for authorisation.
 */
const noopSubscribe = () => () => {};

function hasSessionCookie() {
  return /(?:^|;\s*)sb-[^=]+-auth-token(?:\.0)?=/.test(document.cookie);
}

/** Desktop nav link: instant colour, a fine-pointer-only hover pill (opacity + scale), a static dot when active. */
const navLink = (on: boolean) =>
  `nav-pill ${
    on
      ? "text-accent-ink after:absolute after:bottom-0.5 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-accent"
      : "text-text-2 hover:text-text"
  }`;

/** Pages whose header progress bar follows the article ([data-progress-article]) rather than the whole page. */
const isArticle = (path: string) => /^\/blog\/[^/]+$/.test(path) || ["/privacy", "/terms", "/refund-policy"].includes(path);

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  // Another page closes both menus, however it was reached: after Back the phone menu stayed open over the page.
  const [shownOn, setShownOn] = useState(pathname);
  if (shownOn !== pathname) {
    setShownOn(pathname);
    setOpen(false);
    setMenu(false);
  }
  const menuRef = useRef<HTMLDivElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const featuresBtnRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const topRef = useRef<HTMLSpanElement>(null);
  const focusFirst = useRef(false);
  const leaveTimer = useRef<number | undefined>(undefined);
  /** The Features menu was opened by the pointer arriving on its button, and that button has not been clicked since. */
  const openedByHover = useRef(false);
  // Re-read on every render (route changes re-render the header).
  const signedIn = useSyncExternalStore(noopSubscribe, hasSessionCookie, () => false);
  const panelId = useId();
  const menuId = useId();

  // The ad landing page has one job: the logo and the install button, no menu.
  const slim = pathname === AD_LANDING_PATH;

  // The bar turns solid once the page has moved 8px: an 8px marker at the top of the page leaves the screen. No scroll
  // handler: reading window.scrollY in one forces a style and layout pass on every scroll event.
  useEffect(() => {
    const marker = topRef.current;
    if (!marker) return;
    const io = new IntersectionObserver((es) => setScrolled(!es[es.length - 1].isIntersecting));
    io.observe(marker);
    return () => io.disconnect();
  }, [slim]);

  useEffect(() => {
    if (!open && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) {
        setMenu(false);
        featuresBtnRef.current?.focus();
      }
      if (open) {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (menu && menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, menu]);

  // After a keyboard open, move focus into the menu once it is rendered (DOM only, no state).
  useEffect(() => {
    if (!menu || !focusFirst.current) return;
    focusFirst.current = false;
    menuPanelRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
  }, [menu]);

  // Lock page scroll behind the mobile sheet (DOM only). Turning a tablet to landscape hides the sheet and its button (lg),
  // so it closes: left open, it kept the page locked with nothing to unlock it.
  useEffect(() => {
    if (!open) return;
    const el = document.documentElement;
    const prev = el.style.overflow;
    el.style.overflow = "hidden";
    const wide = matchMedia("(min-width: 1024px)");
    const close = () => setOpen(false);
    wide.addEventListener("change", close);
    return () => {
      wide.removeEventListener("change", close);
      el.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    const timer = leaveTimer;
    return () => window.clearTimeout(timer.current);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const closeAll = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("a")) {
      setOpen(false);
      setMenu(false);
    }
  };
  const openWithFocus = () => {
    focusFirst.current = true;
    if (menu) menuPanelRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    else setMenu(true);
  };
  const onButtonKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      openWithFocus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (menu) setMenu(false);
      else openWithFocus();
    }
  };
  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menuPanelRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
    if (!items.length) return;
    const i = items.indexOf(document.activeElement as HTMLAnchorElement);
    let next = -1;
    if (e.key === "ArrowDown") next = i < 0 ? 0 : (i + 1) % items.length;
    else if (e.key === "ArrowUp") next = i <= 0 ? items.length - 1 : i - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setMenu(false);
      featuresBtnRef.current?.focus();
      return;
    }
    if (next >= 0) {
      e.preventDefault();
      items[next].focus();
    }
  };
  const onWrapperBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (menu && !e.currentTarget.contains(e.relatedTarget as Node | null)) setMenu(false);
  };
  const onButtonEnter = () => {
    if (!menu) openedByHover.current = true;
    setMenu(true);
  };
  // A click that follows the hover (also every tap: browsers send "mouse enter" just before the click) keeps the menu open;
  // toggling closed it again at once. The next click closes it.
  const onButtonClick = () => {
    const keep = openedByHover.current;
    openedByHover.current = false;
    setMenu((v) => keep || !v);
  };
  const onWrapperEnter = () => window.clearTimeout(leaveTimer.current);
  const onWrapperLeave = () => {
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      if (menuRef.current?.contains(document.activeElement)) return;
      openedByHover.current = false;
      setMenu(false);
    }, 120);
  };

  if (slim) {
    return (
      <header className="sticky top-0 z-50 border-b border-hairline bg-white/95">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <span className="flex items-center gap-2 pointer-coarse:hidden">
            <CwsButton campaign="get" content="nav" size="sm">
              <IconChrome size={16} /> Add to Chrome, free
            </CwsButton>
          </span>
        </div>
      </header>
    );
  }

  const solid = scrolled || open || menu;

  return (
    <>
      <span ref={topRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-2 w-px" />
      <header className="sticky top-0 z-50 isolate">
        {/* No backdrop-filter: a blurred sticky header is re-blurred on every scroll frame, a common cause of scroll stutter. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-white/80" />
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 border-b border-hairline bg-white/95 shadow-[var(--shadow-hair)] motion-ok:transition-opacity motion-ok:duration-200 ${solid ? "opacity-100" : "opacity-0"}`}
        />
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav aria-label="Main" className="relative hidden items-center gap-0.5 lg:flex" onClick={closeAll}>
            <div ref={menuRef} onMouseEnter={onWrapperEnter} onMouseLeave={onWrapperLeave} onBlur={onWrapperBlur}>
              <button
                ref={featuresBtnRef}
                type="button"
                aria-expanded={menu}
                aria-controls={menuId}
                onClick={onButtonClick}
                onMouseEnter={onButtonEnter}
                onKeyDown={onButtonKey}
                className={`${navLink(isActive("/features"))} inline-flex items-center gap-1`}
              >
                Features{" "}
                <IconChevronDown size={15} className={`motion-ok:transition-[rotate] motion-ok:duration-200 motion-ok:ease-glide ${menu ? "rotate-180" : ""}`} />
              </button>
              {/* The panel's links are rendered only while it is open: every page's HTML stays small (the footer carries the same links).
                  The long lists prefetch on intent: with plain <Link>, opening the menu requested 79 pages at once. */}
              <div id={menuId} hidden={!menu} className="absolute left-1/2 top-full w-[57rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 pt-3" onKeyDown={onMenuKey}>
                {menu ? (
                  <div
                    ref={menuPanelRef}
                    className="grid grid-cols-[minmax(0,1fr)_13rem] gap-2 rounded-3xl border border-hairline bg-white p-2.5 shadow-[var(--shadow-float)] motion-ok:transition-[opacity,translate,scale] motion-ok:duration-200 motion-ok:ease-glide motion-ok:starting:-translate-y-1.5 motion-ok:starting:scale-[.985] motion-ok:starting:opacity-0"
                  >
                    <div className="grid grid-cols-3 content-start gap-x-2 gap-y-3 p-1">
                      {featureMenu.map((g, gi) => (
                        <div
                          key={g.id}
                          style={stagger(gi)}
                          // All Tools (2.6.0) has the most items: it spans two columns and lists them in two, so the panel stays short.
                          className={`${g.id === "tools" ? "col-span-2 " : ""}motion-ok:transition-[opacity,translate] motion-ok:delay-[calc(var(--i)*18ms)] motion-ok:duration-200 motion-ok:ease-glide motion-ok:starting:translate-y-1 motion-ok:starting:opacity-0`}
                        >
                          <p className="px-2.5 pt-1 text-xs font-bold uppercase tracking-[0.12em] text-muted">{g.label}</p>
                          <ul className={`mt-1 grid${g.id === "tools" ? " grid-cols-2 gap-x-2" : ""}`}>
                            {g.items.map((it) => (
                              <li key={it.slug}>
                                <IntentLink
                                  href={`/features/${it.slug}`}
                                  aria-current={pathname === `/features/${it.slug}` ? "page" : undefined}
                                  className="block rounded-xl px-2.5 py-1.5 text-sm font-semibold text-text hover:bg-tint focus-visible:bg-tint aria-[current=page]:text-accent-ink"
                                >
                                  {it.label}
                                </IntentLink>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <Link href="/features" className="group col-span-3 flex items-center gap-3 rounded-2xl bg-surface-2 p-3 hover:bg-tint focus-visible:bg-tint">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                          <IconArrowRight size={18} className="nudge" />
                        </span>
                        <span>
                          <span className="block text-sm font-bold text-text">All features</span>
                          <span className="mt-0.5 block text-xs leading-snug text-muted">Everything in GrowX by job, Free vs Premium</span>
                        </span>
                      </Link>
                    </div>
                    <div className="on-ink relative flex flex-col justify-between overflow-clip rounded-2xl bg-ink p-5 text-white">
                      <GrowthLine className="pointer-events-none absolute -bottom-6 -right-6 size-36 text-white/10" strokeWidth={5} />
                      <p className="relative text-xs font-bold uppercase tracking-[0.12em] text-white/60">GrowX Premium</p>
                      <div className="relative mt-6 grid gap-3">
                        <IntentLink full href="/signup" className="group inline-flex items-start gap-2 text-sm font-bold leading-snug text-white hover:text-white">
                          <span>Try Premium free for {TRIAL_DAYS} days</span>
                          <IconArrowRight size={16} className="nudge mt-0.5 shrink-0 text-accent-on-ink" />
                        </IntentLink>
                        <Link href="/whats-new" className="group inline-flex items-center gap-2 text-sm font-semibold text-white/80 hover:text-white">
                          <span>What&apos;s new in {CURRENT_VERSION}</span>
                          <IconArrowRight size={16} className="nudge shrink-0 text-accent-on-ink" />
                        </Link>
                        <Link href="/tools" className="group inline-flex items-center gap-2 text-sm font-semibold text-white/80 hover:text-white">
                          <span>{toolNav.length} free tools</span>
                          <IconArrowRight size={16} className="nudge shrink-0 text-accent-on-ink" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
            {links.map(({ href, label }) => {
              const props = { href, "aria-current": isActive(href) ? ("page" as const) : undefined, className: navLink(isActive(href)) };
              // Earn is made on request. Signed out it says the same to everyone, so all of it can be fetched on intent.
              return href === "/earn" && !signedIn ? (
                <IntentLink key={href} full {...props}>{label}</IntentLink>
              ) : (
                <Link key={href} {...props}>{label}</Link>
              );
            })}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {signedIn ? (
              <LinkButton href="/dashboard" size="sm">
                Dashboard
              </LinkButton>
            ) : (
              <>
                <LinkButton href="/login" variant="ghost" size="sm">
                  Log in
                </LinkButton>
                <LinkButton href="/signup" size="sm">
                  Start free
                </LinkButton>
              </>
            )}
          </div>
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            data-menu-toggle
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline-strong bg-white lg:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span aria-hidden="true" className="relative block h-3.5 w-5">
              <span
                className={`absolute left-0 top-0 h-0.5 w-5 rounded bg-text motion-ok:transition-[translate,rotate] motion-ok:duration-200 motion-ok:ease-glide ${open ? "translate-y-1.5 rotate-45" : ""}`}
              />
              <span
                className={`absolute left-0 top-1.5 h-0.5 w-5 rounded bg-text motion-ok:transition-[scale,opacity] motion-ok:duration-200 motion-ok:ease-glide ${open ? "scale-x-0 opacity-0" : ""}`}
              />
              <span
                className={`absolute left-0 top-3 h-0.5 w-5 rounded bg-text motion-ok:transition-[translate,rotate] motion-ok:duration-200 motion-ok:ease-glide ${open ? "-translate-y-1.5 -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
        <ScrollProgress article={isArticle(pathname)} />
        <PageWait />
        <div
          id={panelId}
          hidden={!open}
          className="fixed inset-x-0 bottom-0 top-16 overflow-y-auto overscroll-contain border-t border-hairline bg-white px-4 pb-8 pt-4 lg:hidden motion-ok:transition-[opacity,translate] motion-ok:duration-200 motion-ok:ease-glide motion-ok:starting:-translate-y-2 motion-ok:starting:opacity-0"
        >
          {open ? (
            <>
              <nav aria-label="Mobile" onClick={closeAll}>
                {featureMenu.map((g, gi) => (
                  <div key={g.id} style={stagger(Math.min(gi, 10))} className={`${gi ? "mt-4" : ""} ${mobileItem}`}>
                    <p className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-muted">{g.label}</p>
                    <ul className="mt-1 grid">
                      {g.items.map((it) => (
                        <li key={it.slug}>
                          <IntentLink href={`/features/${it.slug}`} className="block rounded-xl px-1 py-2 font-semibold">
                            {it.label}
                          </IntentLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <Link href="/features" className="mt-3 flex items-center gap-3 rounded-2xl px-1 py-2.5 font-semibold text-accent-ink">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
                    <IconArrowRight size={17} />
                  </span>
                  All features
                </Link>
                <ul className="mt-4 border-t border-hairline pt-2">
                  {links.map((l, i) => (
                    <li key={l.href} style={stagger(Math.min(featureMenu.length + 1 + i, 10))} className={mobileItem}>
                      <Link
                        href={l.href}
                        aria-current={isActive(l.href) ? "page" : undefined}
                        className="flex items-center justify-between border-b border-hairline py-3.5 text-lg font-semibold aria-[current=page]:text-accent-ink"
                      >
                        {l.label}
                        <IconChevronDown size={18} className="-rotate-90 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="mt-3 grid gap-1">
                  {toolNav.map((t) => (
                    <li key={t.href}>
                      <IntentLink href={t.href} className="flex items-center gap-2 py-1.5 text-sm font-medium text-text-2">
                        <IconTool size={15} className="text-accent" /> {t.label}
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-5 grid gap-3" onClick={closeAll}>
                {signedIn ? (
                  <LinkButton href="/dashboard" size="lg">
                    Go to dashboard
                  </LinkButton>
                ) : (
                  <>
                    <LinkButton href="/signup" size="lg">
                      Start free
                    </LinkButton>
                    <LinkButton href="/login" variant="secondary" size="lg">
                      Log in
                    </LinkButton>
                  </>
                )}
              </div>
            </>
          ) : null}
        </div>
      </header>
    </>
  );
}

const mobileItem =
  "motion-ok:transition-[opacity,translate] motion-ok:delay-[calc(var(--i)*25ms)] motion-ok:duration-200 motion-ok:ease-glide motion-ok:starting:-translate-y-1 motion-ok:starting:opacity-0";
