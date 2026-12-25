"use client";

/*
 * A client component with no props on purpose: its HTML is still rendered on the server (every link is in the page
 * source), but the page's RSC payload carries a reference instead of a second copy of the footer. Directory badges are
 * not in the footer: they are listed only on /featured (linked as "Featured on" in the Company column).
 */
import { CookieSettingsButton } from "@/components/consent/consent-banner";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IntentLink } from "@/components/ui/intent-link";
import { Logo } from "@/components/logo";
import { IconChrome, IconMail, IconXLogo } from "@/components/icons";
import { Aurora } from "@/components/motion/aurora";
import { MotionToggle } from "@/components/motion/motion-toggle";
import { Wordmark } from "@/components/motion/wordmark";
import { Container } from "@/components/ui/primitives";
import { AD_LANDING_PATH, featureMenu, featureNav, toolNav } from "@/config/nav";
import { FEATURE_SLUGS } from "@/content/feature-slugs";
import { X_PROFILE_URL, site } from "@/config/site";
import { CURRENT_VERSION } from "@/content/releases";
import { BROWSER_BADGE } from "@/config/site-facts";
import { FooterStoreLink } from "@/components/footer-store-link";
import { byCard } from "@/config/payment-copy";

/** Footer links for the pages in some menu groups: job pages only, or (withFeatures) feature pages too. */
function jobLinks(groups: typeof featureMenu, withFeatures: boolean) {
  return groups.flatMap((g) =>
    g.items.filter((i) => withFeatures || !(FEATURE_SLUGS as readonly string[]).includes(i.slug)).map((i) => ({ href: `/features/${i.slug}`, label: i.label })),
  );
}

const cols = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "All features" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/use-cases", label: "Use cases" },
      { href: "/pricing", label: "Pricing" },
      { href: "/tools", label: "Free tools" },
      { href: "/blog", label: "Blog" },
      { href: "/earn", label: "Affiliate program" },
      { href: "/whats-new", label: "What's new" },
      { href: "/alternatives", label: "Compare tools" },
      { href: "/faq", label: "FAQ" },
      { href: "/signup", label: "Start free" },
    ],
  },
  { title: "Free tools", links: toolNav.map((t) => ({ href: t.href, label: t.label })) },
  {
    title: "Features",
    links: [
      ...featureNav.map((f) => ({ href: `/features/${f.slug}`, label: f.label })),
      { href: "/features/twitter-list-follow", label: "List follow" },
      // All Tools (2.6.0) and its tool pages sit here, so the "By job" column stays about as long as the others.
      ...jobLinks(featureMenu.filter((g) => g.id === "tools"), true),
    ],
  },
  { title: "By job", links: jobLinks(featureMenu.filter((g) => g.id !== "tools"), false) },
  {
    title: "Guides",
    links: [
      { href: "/blog/how-to-get-more-followers-on-twitter", label: "How to grow on Twitter" },
      { href: "/blog/first-1000-followers-on-x", label: "Your first 1,000 followers" },
      { href: "/blog/how-to-schedule-tweets", label: "How to schedule tweets" },
      { href: "/blog/best-time-to-post-on-twitter", label: "Best time to post on X" },
      { href: "/blog/who-unfollowed-me-on-twitter", label: "Who unfollowed me?" },
      { href: "/blog/twitter-algorithm-explained", label: "The X algorithm explained" },
      { href: "/blog/best-twitter-growth-tools", label: "Best growth tools" },
      { href: "/blog", label: "All articles" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/press", label: "Press kit" },
      { href: "/featured", label: "Featured on" },
      { href: "/contact", label: "Support" },
      { href: "/login", label: "Log in" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
      { href: "/refund-policy", label: "Refund policy" },
    ],
  },
];

/** The ad landing page keeps who is behind GrowX, the policies and support, without 80 links away from the page. */
function SlimFooter() {
  return (
    <footer className="on-ink mt-auto bg-ink py-8 text-sm text-white/70">
      <Container className="flex flex-col items-center justify-between gap-4 text-center lg:flex-row lg:text-left">
        <p suppressHydrationWarning>
          &copy; {new Date().getFullYear()} GrowX · {site.author} · Independent, not affiliated with or endorsed by X Corp.
        </p>
        <nav aria-label="Policies and support" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {[
            { href: "/pricing", label: "Pricing" },
            { href: "/privacy", label: "Privacy policy" },
            { href: "/terms", label: "Terms of service" },
            { href: "/refund-policy", label: "Refund policy" },
            { href: "/contact", label: "Support" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="ft-link underline-offset-4 hover:underline">
              {l.label}
            </Link>
          ))}
          <CookieSettingsButton className="ft-link underline-offset-4 hover:underline" />
        </nav>
      </Container>
    </footer>
  );
}

export function SiteFooter() {
  if (usePathname() === AD_LANDING_PATH) return <SlimFooter />;
  return (
    <footer className="relative mt-auto overflow-clip bg-ink text-white/70 on-ink">
      <Aurora tone="ink" />
      <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" data-decor="" />
      <div
        className="draw-x absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,#ff5a68,transparent)]"
        aria-hidden="true"
        data-decor=""
      />
      <Container className="relative grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(6,1fr)]">
        <div>
          <Logo tone="light" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
            {site.definition}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <FooterStoreLink className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink transition-[translate] duration-200 ease-glide hover:-translate-y-0.5">
              <IconChrome size={16} /> Chrome Web Store
            </FooterStoreLink>
            <a
              href={`mailto:${site.supportEmail}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white hover:border-white/40"
            >
              <IconMail size={16} /> Email us
            </a>
            {X_PROFILE_URL ? (
              <a
                href={X_PROFILE_URL}
                target="_blank"
                rel="me noopener"
                aria-label={`GrowX on X, ${site.profiles.x} (opens in a new tab)`}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white hover:border-white/40"
              >
                <IconXLogo size={14} /> {site.profiles.x}
              </a>
            ) : null}
          </div>
          <p className="mt-6 max-w-xs text-xs leading-relaxed text-white/60">GrowX is independent and not affiliated with or endorsed by X Corp.</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-sm font-bold text-white">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  <IntentLink href={l.href} className="link-draw ft-link">
                    {l.label}
                  </IntentLink>
                </li>
              ))}
              {c.title === "Company" ? (
                <li>
                  <CookieSettingsButton className="link-draw ft-link" />
                </li>
              ) : null}
            </ul>
          </nav>
        ))}
      </Container>
      <div className="relative border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-3 py-6 text-center text-xs text-white/60 lg:flex-row lg:text-left">
          <p suppressHydrationWarning>&copy; {new Date().getFullYear()} GrowX · {site.author}</p>
          <p>Free plan forever · 14-day Premium trial, no credit card · {byCard("Premium paid in crypto via NOWPayments", "Premium paid by card or crypto")}</p>
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <span className="rounded-full border border-white/15 px-2.5 py-1 font-mono text-[11px] text-white/70">v{CURRENT_VERSION} · {BROWSER_BADGE}</span>
            <MotionToggle />
          </div>
        </Container>
      </div>
      <Wordmark className="pointer-events-none relative px-4 text-center" />
    </footer>
  );
}
