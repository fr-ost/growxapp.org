"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Logo } from "@/components/logo";
import { IconChevronDown } from "@/components/icons";
import { CwsButton } from "@/components/cws-link";
import { AD_LANDING_PATH } from "@/config/nav";
import { PageWait } from "@/components/page-wait";
import { LinkButton } from "@/components/ui/button";
import { IntentLink } from "@/components/ui/intent-link";
import { Container } from "@/components/ui/primitives";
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

/** Desktop nav link: the page you are on is red. */
const navLink = (on: boolean) => `nav-pill ${on ? "text-accent-ink" : "text-text"}`;

/** Pages whose header progress bar follows the article ([data-progress-article]) rather than the whole page. */
const isArticle = (path: string) => /^\/blog\/[^/]+$/.test(path) || ["/privacy", "/terms", "/refund-policy"].includes(path);

export function SiteHeader() {
  const pathname = usePathname();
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
      <header className="sticky top-0 z-50 border-b border-hairline bg-white">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Logo />
          <span className="flex items-center gap-2 pointer-coarse:hidden">
            <CwsButton campaign="get" content="nav" size="sm">
              Add to Chrome, free
            </CwsButton>
          </span>
        </Container>
      </header>
    );
  }

  return (
    // Plain white, no blur: a blurred sticky header is blurred again on every scroll frame.
    <header className="sticky top-0 z-50 border-b border-hairline bg-white">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="relative hidden items-center lg:flex" onClick={closeAll}>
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
            <div id={menuId} hidden={!menu} className="absolute left-1/2 top-full w-[58rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 pt-2" onKeyDown={onMenuKey}>
              {menu ? (
                <div
                  ref={menuPanelRef}
                  className="grid grid-cols-[minmax(0,1fr)_13.5rem] gap-3 rounded-3xl bg-white p-3 shadow-float motion-ok:transition-[opacity,translate] motion-ok:duration-150 motion-ok:ease-glide motion-ok:starting:-translate-y-1.5 motion-ok:starting:opacity-0"
                >
                  <div className="grid grid-cols-3 content-start gap-x-2 gap-y-4 p-1">
                    {featureMenu.map((g) => (
                      // All Tools (2.6.0) has the most items: it spans two columns and lists them in two, so the panel stays short.
                      <div key={g.id} className={g.id === "tools" ? "col-span-2" : undefined}>
                        <p className="px-2.5 text-sm font-bold text-accent-ink">{g.label}</p>
                        <ul className={`mt-1 grid${g.id === "tools" ? " grid-cols-2 gap-x-2" : ""}`}>
                          {g.items.map((it) => (
                            <li key={it.slug}>
                              <IntentLink
                                href={`/features/${it.slug}`}
                                aria-current={pathname === `/features/${it.slug}` ? "page" : undefined}
                                className="block rounded-lg px-2.5 py-1.5 text-[0.9375rem] font-medium text-text hover:bg-tint focus-visible:bg-tint aria-[current=page]:text-accent-ink"
                              >
                                {it.label}
                              </IntentLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col justify-between rounded-2xl bg-tint p-5">
                    <div>
                      <p className="font-bold leading-snug">Try every Premium feature free for {TRIAL_DAYS} days</p>
                      <LinkButton href="/signup" size="sm" className="mt-4 w-full">
                        Start free
                      </LinkButton>
                    </div>
                    <div className="mt-8 grid gap-2.5 text-[0.9375rem]">
                      <Link href="/features" className="text-link justify-self-start">
                        All features
                      </Link>
                      <Link href="/whats-new" className="text-link justify-self-start">
                        What&apos;s new in {CURRENT_VERSION}
                      </Link>
                      <Link href="/tools" className="text-link justify-self-start">
                        {toolNav.length} free tools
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
        <div className="hidden items-center gap-1 lg:flex">
          {signedIn ? (
            <LinkButton href="/dashboard" variant="dark" size="sm">
              Dashboard
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm">
                Log in
              </LinkButton>
              <LinkButton href="/signup" variant="dark" size="sm">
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
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-full lg:hidden"
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <span aria-hidden="true" className="relative block h-3 w-6">
            <span className={`absolute left-0 top-0 h-[2.5px] w-6 rounded bg-text motion-ok:transition-[translate,rotate] motion-ok:duration-200 motion-ok:ease-glide ${open ? "translate-y-[5px] rotate-45" : ""}`} />
            <span className={`absolute left-0 top-2.5 h-[2.5px] w-6 rounded bg-text motion-ok:transition-[translate,rotate] motion-ok:duration-200 motion-ok:ease-glide ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </Container>
      {isArticle(pathname) ? <span className="read-line" aria-hidden="true" data-decor="" /> : null}
      <PageWait />
      <div
        id={panelId}
        hidden={!open}
        className="fixed inset-x-0 bottom-0 top-16 overflow-y-auto overscroll-contain border-t border-hairline bg-white px-5 pb-10 pt-5 sm:px-7 lg:hidden motion-ok:transition-[opacity,translate] motion-ok:duration-150 motion-ok:ease-glide motion-ok:starting:-translate-y-2 motion-ok:starting:opacity-0"
      >
        {open ? (
          <>
            {/* What most people open the menu for comes first: the main pages and the account, then the long list of features. */}
            <div className="grid grid-cols-2 gap-3" onClick={closeAll}>
              {signedIn ? (
                <LinkButton href="/dashboard" className="col-span-2">
                  Go to dashboard
                </LinkButton>
              ) : (
                <>
                  <LinkButton href="/signup">Start free</LinkButton>
                  <LinkButton href="/login" variant="secondary">
                    Log in
                  </LinkButton>
                </>
              )}
            </div>
            <nav aria-label="Mobile" onClick={closeAll}>
              <ul className="mt-5 border-t border-hairline">
                {[{ href: "/features", label: "All features" }, ...links].map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={isActive(l.href) ? "page" : undefined}
                      className="block border-b border-hairline py-3.5 text-lg font-bold aria-[current=page]:text-accent-ink"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              {featureMenu.map((g) => (
                <div key={g.id} className="mt-7">
                  <p className="text-[0.9375rem] font-bold text-accent-ink">{g.label}</p>
                  <ul className="mt-1.5 grid grid-cols-2 gap-x-4">
                    {g.items.map((it) => (
                      <li key={it.slug}>
                        <IntentLink href={`/features/${it.slug}`} className="block py-2 text-[0.9375rem] font-medium">
                          {it.label}
                        </IntentLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="mt-7">
                <p className="text-[0.9375rem] font-bold text-accent-ink">Free tools</p>
                <ul className="mt-1.5 grid grid-cols-2 gap-x-4">
                  {toolNav.map((t) => (
                    <li key={t.href}>
                      <IntentLink href={t.href} className="block py-2 text-[0.9375rem] font-medium">
                        {t.label}
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          </>
        ) : null}
      </div>
    </header>
  );
}
