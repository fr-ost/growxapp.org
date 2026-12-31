import { AI_LANGUAGE_COUNT, BROWSERS, EDGE_VERSION, EXTENSION_KIND, HAS_EDGE, PLATFORM_LINE, PRICES, TEMPLATE_LANGUAGE_COUNT, edgePendingLine } from "@/config/site-facts";
import { CtaBand } from "@/components/home/cta-band";
import { IconDownload } from "@/components/icons";
import { Screenshot } from "@/components/marketing/screenshot";
import { JsonLd, breadcrumbLd, sameAsLinks, webPageLd } from "@/components/json-ld";
import { CopyButton } from "@/components/tools/ui";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { PLAN_SUMMARY, pricingTiers, TRIAL_DAYS } from "@/config/pricing";
import { X_PROFILE_URL, site } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { LANGUAGES, releases } from "@/content/releases";
import { lastModifiedFor } from "@/app/sitemap";
import { formatPostDate } from "@/components/blog/format-date";
import { CwsLink, EdgeLink } from "@/components/cws-link";
import { CWS_ID } from "@/lib/cws";
import Link from "next/link";
import type { ReactNode } from "react";
import { byCard } from "@/config/payment-copy";

export const metadata = pageMetadata({
  title: "GrowX at a Glance: Fact Sheet and Press Kit",
  description: `GrowX at a glance: what the ${EXTENSION_KIND} for X (Twitter) does, who makes it, version, plans and prices, how its AI works, privacy, safety and press kit.`,
  path: "/press",
  defaultImage: false,
  keywords: ["GrowX press kit", "GrowX logo", "GrowX screenshots", "about GrowX", "X growth tool press"],
});

/** The one-line description is the canonical definition (src/config/site.ts), said the same way everywhere. */
const oneLine = site.definition;
const short = `GrowX is the all-in-one X (Twitter) growth tool for ${BROWSERS}. It follows people likely to follow you back at a safe, human pace, schedules posts and threads for your best times, writes in your own voice with an AI that runs on your computer by default, and shows which posts bring followers and who unfollowed you. Free plan forever, with a ${TRIAL_DAYS}-day Premium trial and no credit card.`;
const long = `GrowX is an independent extension for ${BROWSERS}, built by ${site.author}, that brings the daily work of growing an X (Twitter) account into one dashboard. Its smart auto follow reads the newest followers of accounts in your niche, scores every candidate for follow-back likelihood and follows one account at a time with random delays, breaks, rolling caps and an automatic slow-down after any warning from X. A post and thread scheduler with queue slots and a best-time heat map keeps you posting consistently; the GrowX AI writer suggests ideas, hooks and threads in your own voice and language, by default with the AI model built into Chrome, so nothing leaves your computer unless you pick OpenAI with your own key. Analytics shows who followed you back after GrowX followed them, a Growth Score from your own numbers, every post's numbers, the topics and formats that work, and who followed or unfollowed you, while the AI Reply Assistant surfaces fresh posts in your niche to reply to early and, with Premium, drafts replies you approve, also through tone buttons beside X's own reply box. GrowX works inside your own signed-in x.com session and never asks for your X password. The free plan stays free; Premium starts at ${PRICES.monthly} for 30 days, with a ${TRIAL_DAYS}-day free trial.`;

const shots = [
  { src: "/screens/overview-280.webp", name: "Home: Growth Score and goals" },
  { src: "/screens/grow-280.webp", name: "Grow: sources and pace" },
  { src: "/screens/studio-280.webp", name: "Write: composer and GrowX AI" },
  { src: "/screens/calendar-280.webp", name: "Queue: posts by day" },
  { src: "/screens/analytics-280.webp", name: "Analytics: best time to post" },
  { src: "/screens/followers-280.webp", name: "Followers: new and lost" },
  { src: "/screens/cleanup-280.webp", name: "Cleanup: who can go" },
  { src: "/screens/growth-280.webp", name: "Growth Score, part by part" },
  { src: "/screens/promo-260.webp", name: "Promo banner (1400 x 560)" },
];

/** Logo pack v1.1 files (public/brand, copied by scripts/make-icons.mjs), each shown on the background it is made for. */
const BRAND_FILES = [
  { name: "Logo for light backgrounds", src: "/brand/growx-logo-horizontal-onlight.svg", w: 121, h: 32, bg: "check", files: [{ href: "/brand/growx-logo-horizontal-onlight.svg", label: "SVG" }, { href: "/brand/growx-logo-horizontal-onlight.png", label: "PNG" }] },
  { name: "Logo for dark backgrounds", src: "/brand/growx-logo-horizontal-ondark.svg", w: 121, h: 32, bg: "ink", files: [{ href: "/brand/growx-logo-horizontal-ondark.svg", label: "SVG" }, { href: "/brand/growx-logo-horizontal-ondark.png", label: "PNG" }] },
  { name: "White logo for photos and brand colors", src: "/brand/growx-logo-horizontal-white.svg", w: 121, h: 32, bg: "ember", files: [{ href: "/brand/growx-logo-horizontal-white.svg", label: "SVG" }, { href: "/brand/growx-logo-horizontal-white.png", label: "PNG" }] },
  { name: "Stacked logo", src: "/brand/growx-logo-stacked-onlight.svg", w: 78, h: 64, bg: "check", files: [{ href: "/brand/growx-logo-stacked-onlight.svg", label: "SVG" }, { href: "/brand/growx-logo-stacked-onlight.png", label: "PNG" }] },
  { name: "Icon", src: "/brand/growx-icon.svg", w: 64, h: 64, bg: "check", files: [{ href: "/brand/growx-icon.svg", label: "SVG" }, { href: "/brand/growx-icon-1024.png", label: "PNG, 1024 px" }] },
  { name: "Badge", src: "/badges/growx-badge.svg", w: 140, h: 36, bg: "check", files: [{ href: "/badges/growx-badge.svg", label: "SVG" }] },
] as const;
const PREVIEW_BG = {
  check: "[background:repeating-conic-gradient(#f1ecee_0_25%,#fff_0_50%)_0_0/16px_16px]",
  ink: "bg-ink",
  ember: "[background:linear-gradient(135deg,#FF5C8A_0%,#F43F5E_55%,#FF7A3D_100%)]",
} as const;

/** Used only if the page has no date in src/content/page-dates.json yet. */
const FALLBACK_UPDATED = "2026-11-27";

const badge = `<a href="${site.url}/" title="GrowX: The Ultimate X (Twitter) Growth Tool"><img src="${site.url}/badges/growx-badge.svg" alt="Grow on X with GrowX" width="220" height="56"></a>`;
const textLink = `<a href="${site.url}/">GrowX, the X (Twitter) growth tool</a>`;

export default function PressPage() {
  const updated = lastModifiedFor("/press") ?? FALLBACK_UPDATED;
  const latest = releases[0];
  const premium = pricingTiers
    .filter((t) => t.priceCents)
    .map((t) => `${t.name}: ${t.priceLabel} ${t.cadence}`);
  const linkCls = "text-link";
  /** The fact sheet. Every value comes from the site's own config and copy; an unknown value (TODO) hides its row. */
  const facts: { label: string; value: ReactNode; show?: boolean }[] = [
    { label: "What it is", value: site.definition },
    { label: "Who makes it", value: <>{site.author}, an independent developer. <Link href="/about" className={linkCls}>About GrowX</Link></> },
    { label: "Not to be confused with", value: site.disambiguation },
    { label: "Website", value: <a href={site.url} className={linkCls}>{site.url.replace("https://", "")}</a> },
    {
      label: "Chrome Web Store",
      value: (
        <>
          <CwsLink campaign="press" content="inline-cta" className={linkCls}>
            {site.name}: {site.tagline}
          </CwsLink>{" "}
          (extension ID <code className="break-all font-mono text-xs">{CWS_ID}</code>)
        </>
      ),
    },
    {
      label: "Microsoft Edge Add-ons",
      show: HAS_EDGE,
      value: (
        <>
          <EdgeLink campaign="press" content="inline-cta" className={linkCls}>
            {site.name}: {site.tagline}
          </EdgeLink>
          , version {EDGE_VERSION}. {edgePendingLine()}
        </>
      ),
    },
    { label: "Current version", value: <>{latest.version}, {formatPostDate(latest.date)}. <Link href="/whats-new" className={linkCls}>Release notes</Link></> },
    { label: "Launched", value: site.launchDate ? formatPostDate(site.launchDate) : "", show: !!site.launchDate },
    { label: "Featured on", value: <>Product Hunt. See the <Link href="/featured" className={linkCls}>GrowX launch and badge</Link>.</> },
    { label: "Platforms", value: `${PLATFORM_LINE}. The browser must be running for the autopilot and for scheduled posts, except single posts on Premium, which X sends itself.` },
    { label: "Languages", value: `${LANGUAGES.length} languages in the extension: ${LANGUAGES.map((l) => l.english).join(", ")}. It picks the browser's language.` },
    { label: "Main features", value: "Smart auto follow, List follow, Auto follow back, New follower DM, a post and thread scheduler, the GrowX AI writer, the AI Reply Assistant, First 2 hours, Rising in your niche, analytics with a Growth Score and Audience, an unfollower tracker and cleanup, plus All Tools: twelve tools for account health, watching accounts, mentions, exports, follower cleanup, deleting old posts, X Lists, bookmarks and giveaways." },
    { label: "Free plan", value: PLAN_SUMMARY.FREE },
    {
      label: "Premium",
      value: (
        <>
          {premium.join("; ")}. {byCard("Prepaid in crypto, never renews by itself.", "Paid by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews by itself).")} A {TRIAL_DAYS}-day Premium trial, no credit card. <Link href="/pricing" className={linkCls}>Pricing</Link>
        </>
      ),
    },
    { label: "How the AI works", value: "GrowX AI (Premium) runs on your computer with the AI model built into Chrome by default, with no API key. You can pick OpenAI with your own API key instead. Drafts are never sent to GrowX." },
    { label: "AI languages", value: `GrowX AI writes posts and replies in ${AI_LANGUAGE_COUNT} languages, and the 52 free post templates come in ${TEMPLATE_LANGUAGE_COUNT}.` },
    { label: "Privacy", value: <>GrowX works inside the x.com tab you are already signed in to and never asks for your X password. Your queue, history and analytics stay in your browser. <Link href="/privacy" className={linkCls}>Privacy policy</Link></> },
    { label: "Safety", value: "A human pace: random delays, breaks, hourly and daily caps, a slow-down after any warning from X and an emergency stop. Safety is never paywalled. No tool can promise zero risk." },
    { label: "On X", value: <a href={X_PROFILE_URL} target="_blank" rel="me noopener" className={linkCls}>{site.profiles.x}</a>, show: !!X_PROFILE_URL },
    { label: "Support", value: <a href={`mailto:${site.supportEmail}`} className={linkCls}>{site.supportEmail}</a> },
    { label: "Logo and screenshots", value: <a href="#brand-assets" className={linkCls}>Download them below</a> },
  ];
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Press kit", path: "/press" }]),
          webPageLd({
            path: "/press",
            name: "GrowX at a glance: fact sheet and press kit",
            description: `Facts about GrowX, the ${EXTENSION_KIND} for X (Twitter), with logos, screenshots and descriptions.`,
            extra: { dateModified: updated },
          }),
        ]}
      />
      <PageHero eyebrow="Fact sheet and press kit" title="GrowX at a glance">
        <p>{site.definition}</p>
        <p className="mt-3 text-base">{site.disambiguation}</p>
        <p className="mt-3">
          Logos, screenshots, descriptions and facts, ready to use. Questions or interview requests:{" "}
          <a className="text-link" href={`mailto:${site.supportEmail}`}>
            {site.supportEmail}
          </a>
          .
        </p>
        <p className="mt-3 text-sm text-muted">
          Last updated <time dateTime={updated}>{formatPostDate(updated)}</time>
        </p>
      </PageHero>

      <Section>
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <SectionHeading title="Facts about GrowX" />
            {/* The same links as the Organization's sameAs (src/components/json-ld.tsx sameAsLinks). Empty profile slots in
                src/config/site.ts stay hidden. */}
            {sameAsLinks.length ? (
              <>
                <h2 className="mt-9 font-sans text-lg font-bold tracking-normal">Find GrowX on</h2>
                <ul className="mt-3 space-y-2">
                  {sameAsLinks.map((l) => (
                    <li key={l.url}>
                      <a href={l.url} target="_blank" rel="me noopener" className="text-link">
                        {l.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <table className="w-full border-separate border-spacing-0 text-left max-sm:block">
            <caption className="sr-only">GrowX fact sheet</caption>
            <tbody className="max-sm:block [&_tr>*]:border-t [&_tr>*]:border-hairline-strong">
              {facts
                .filter((f) => f.show !== false)
                .map((f) => (
                  <tr key={f.label} className="align-top max-sm:block">
                    <th scope="row" className="w-52 py-4 pr-6 font-semibold max-sm:block max-sm:w-auto max-sm:pb-1">
                      {f.label}
                    </th>
                    <td className="py-4 leading-relaxed text-text-2 max-sm:block max-sm:border-0! max-sm:pt-0">{f.value}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <SectionHeading title="Copy and paste" />
          <div className="space-y-4">
            {[
              ["One line", oneLine],
              ["Short (about 60 words)", short],
              ["Long (about 170 words)", long],
            ].map(([k, v]) => (
              <div key={k} className="rounded-3xl bg-white p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold">{k}</h3>
                  <CopyButton value={v} />
                </div>
                <p className="mt-3 leading-relaxed text-text-2">{v}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section id="brand-assets">
        <Container>
          <SectionHeading title="Logo, badge and screenshots" />
          <p className="mt-4 max-w-[80ch] leading-relaxed text-text-2">
            Use the logo files as they are: no stretching, rotating, recoloring, outlines, shadows or glows. Use the light-background logo on light colors, the dark-background logo on dark ones, and the white logo on photos or brand colors. Keep clear space of half the icon&apos;s height around the logo, show the horizontal logo at least 100 px wide, use the icon on its own at small sizes, and never place the logo right next to X&apos;s own logo. The main brand color is Ember Red, #F43F5E.
          </p>
          <ul className="mt-10 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {BRAND_FILES.map((a) => (
              <li key={a.src}>
                <div className={`grid h-40 place-items-center rounded-3xl border border-hairline-strong ${PREVIEW_BG[a.bg]}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- the logo file itself, as it is downloaded */}
                  <img src={a.src} alt={`GrowX ${a.name}`} width={a.w} height={a.h} loading="lazy" className="scale-125" />
                </div>
                <p className="mt-3 font-bold">{a.name}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {a.files.map((f) => (
                    <a key={f.href} href={f.href} download className="inline-flex items-center gap-1.5 font-semibold text-accent-ink underline-offset-4 hover:underline">
                      <IconDownload size={16} /> <span>{f.label}</span>
                    </a>
                  ))}
                </p>
              </li>
            ))}
          </ul>
          <ul className="mt-14 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {shots.map((s) => (
              <li key={s.src}>
                <div className="flex aspect-[3/2] items-center overflow-clip rounded-3xl border border-hairline-strong bg-surface-2">
                  <Screenshot src={s.src} alt={`GrowX screenshot: ${s.name} (demo data)`} sizes="(min-width: 1024px) 380px, 92vw" className="rounded-none border-0" />
                </div>
                <p className="mt-3 flex items-center justify-between gap-3">
                  <span className="font-bold">{s.name}</span>
                  <a href={s.src} download className="inline-flex items-center gap-1.5 font-semibold text-accent-ink underline-offset-4 hover:underline">
                    <IconDownload size={16} /> <span>WebP</span>
                  </a>
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-muted">Screenshots show demo data. Please do not present their numbers as real results.</p>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <SectionHeading title="Link or add the badge">
              Please link to the home page or the most relevant feature page. Thank you for mentioning GrowX.
            </SectionHeading>
            <p className="mt-6 leading-relaxed text-text-2">
              Press and partnerships:{" "}
              <a className="text-link" href={`mailto:${site.supportEmail}`}>
                {site.supportEmail}
              </a>
            </p>
          </div>
          <div className="space-y-4">
            {[
              ["Text link (HTML)", textLink],
              ["Badge (HTML)", badge],
            ].map(([k, v]) => (
              <div key={k} className="rounded-3xl bg-white p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold">{k}</h3>
                  <CopyButton value={v} label="Copy code" />
                </div>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all font-mono text-sm leading-relaxed text-text-2">{v}</pre>
              </div>
            ))}
          </div>
        </Container>
      </Section>
      <CtaBand campaign="press" />
    </>
  );
}
