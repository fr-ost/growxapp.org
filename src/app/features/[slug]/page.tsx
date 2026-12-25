import type { Metadata } from "next";
import { IntentLink } from "@/components/ui/intent-link";
import { formatPostDate } from "@/components/blog";
import { postSummary } from "@/components/blog/post-summary";
import { FeatureBody, type FeatureBodyData } from "@/components/features/feature-body";
import { notFound } from "next/navigation";
import { FeatureIcon } from "@/components/feature-icon";
import { IconChrome } from "@/components/icons";
import { JsonLd, abs, breadcrumbLd, faqLd, softwareLdFor, webPageLd } from "@/components/json-ld";
import { Screenshot } from "@/components/marketing/screenshot";
import { Backdrop } from "@/components/motion/backdrop";
import { FEATURE_DEMO } from "@/components/motion/demos/demo-map";
import { LazyDemo } from "@/components/motion/demos/lazy-demo";
import { Stage3D } from "@/components/motion/stage";
import { stagger } from "@/components/motion/stagger";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { EdgeNote } from "@/components/edge-note";
import { LinkButton } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/primitives";
import { toolNav } from "@/config/nav";
import { TRIAL_DAYS, getTier } from "@/config/pricing";
import { getFeaturePage } from "@/content/feature-pages";
import { getLanding, landingCard, landingPages } from "@/content/landing";
import { jobPages } from "@/content/job-pages";
import { getPost } from "@/content/posts";
import { MANUAL_COMPARISONS, SAFETY } from "@/content/feature-extras";
import { useCases } from "@/content/use-cases";
import { lastModifiedFor } from "@/app/sitemap";
import { pageMetadata } from "@/lib/seo";
import { TrustStrip } from "@/components/trust-strip";

export const dynamicParams = false;

export function generateStaticParams() {
  return landingPages.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getLanding((await params).slug)?.page;
  if (!page) return {};
  return pageMetadata({ title: page.seoTitle, description: page.description, path: `/features/${page.slug}`, defaultImage: false, keywords: page.keywords });
}

export default async function FeatureLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const found = getLanding((await params).slug);
  if (!found) notFound();
  const page = found.page;
  // Job pages (src/content/job-pages.ts) share this template: they link their parent feature page, carry their own
  // safety block and skip the by-hand table and the plan cards.
  const job = found.kind === "job" ? found.page : null;
  const parent = job ? getFeaturePage(job.parent) : undefined;
  const demoSlug = found.kind === "feature" ? found.page.slug : found.page.parent;
  const posts = page.relatedPosts.map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 3);
  const related = (job ? [job.parent, ...job.related.filter((s) => s !== job.parent)] : found.page.related)
    .map((s) => landingCard(s))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const tools = page.tools.map((href) => toolNav.find((t) => t.href === href)).filter((t): t is NonNullable<typeof t> => !!t);
  const path = `/features/${page.slug}`;
  const updated = lastModifiedFor(path);
  const comparison = found.kind === "feature" ? MANUAL_COMPARISONS[found.page.slug].map((r) => ({ label: r.task, them: r.byHand, growx: r.growx })) : null;
  const safety = found.kind === "feature" ? SAFETY[found.page.slug] : found.page.safety;
  const plans = found.kind === "feature" ? found.page.plans : null;
  const cases = found.kind === "feature" ? useCases.filter((u) => u.features.includes(found.page.slug)) : [];
  // A feature page links every job page that names it as its parent.
  const jobs = found.kind === "feature" ? jobPages.filter((j) => j.parent === found.page.slug) : [];

  // Everything below the hero, as plain data for the client view (see FeatureBody for why).
  const body: FeatureBodyData = {
    slug: page.slug,
    since: page.since,
    nav: page.nav,
    xHeading: page.xHeading,
    highlights: page.highlights,
    steps: page.steps,
    comparison,
    sections: page.sections,
    safety,
    limits: page.limits,
    plans,
    prices: { monthly: getTier("PRO_MONTHLY").priceLabel, yearly: getTier("PRO_YEARLY").priceLabel, lifetime: getTier("PRO_LIFETIME").priceLabel },
    trialDays: TRIAL_DAYS,
    faq: page.faq,
    jobs: jobs.map((j) => ({ href: `/features/${j.slug}`, icon: j.icon, label: j.nav, blurb: j.blurb })),
    related,
    cases: cases.map((u) => ({ slug: u.slug, nav: u.nav, blurb: u.blurb })),
    tools: tools.map((t) => ({ href: t.href, label: t.label, blurb: t.blurb })),
    posts: posts.map(postSummary),
  };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Features", path: "/features" },
            ...(parent ? [{ name: parent.nav, path: `/features/${parent.slug}` }] : []),
            { name: page.nav, path },
          ]),
          webPageLd({
            path,
            name: page.h1,
            description: page.description,
            extra: { primaryImageOfPage: abs(page.image.src), ...(updated ? { dateModified: updated } : {}) },
          }),
          faqLd(page.faq),
          // The trust strip shows the rating; the plan cards show $0 and "$19.99 a year" (job pages list every price).
          softwareLdFor(["FREE", "PRO_YEARLY"]),
        ]}
      />

      {/* HERO */}
      <section className="relative overflow-clip border-b border-hairline">
        <Backdrop variant="page" beams={1} />
        <Container className="relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="hero-settle text-sm text-muted" style={stagger(0)}>
              <IntentLink href="/features" className="link-draw hover:text-text">Features</IntentLink> <span aria-hidden="true">/</span>{" "}
              {parent ? (
                <>
                  <IntentLink href={`/features/${parent.slug}`} className="link-draw hover:text-text">{parent.nav}</IntentLink> <span aria-hidden="true">/</span>{" "}
                </>
              ) : null}
              {page.nav}
            </nav>
            <div className="hero-settle mt-5 flex items-center gap-3" style={stagger(1)}>
              <span className="bg-brand-deep flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-[var(--shadow-red)]">
                <FeatureIcon name={page.icon} size={22} />
              </span>
              <Eyebrow>{page.eyebrow}</Eyebrow>
            </div>
            <h1 className="hero-settle mt-5 text-page font-extrabold [text-wrap:balance] lg:text-[3.4rem]" style={stagger(2)}>
              {page.h1}
            </h1>
            <p className="hero-settle mt-5 max-w-xl text-lg leading-relaxed text-text-2 [text-wrap:pretty]" style={stagger(3)}>
              <RichText text={page.lead} />
            </p>
            <div className="hero-settle mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={stagger(4)}>
              <CwsButton campaign={`feature-${page.slug}`} content="hero" since={page.since} size="lg" data-magnetic="6">
                <IconChrome size={20} /> Add to Chrome, free
              </CwsButton>
              <LinkButton href="/signup" variant="secondary" size="lg">
                Try Premium free for {TRIAL_DAYS} days
              </LinkButton>
            </div>
            <EdgeNote since={page.since} newer={page.newer} className="hero-settle mt-4" />
            <TrustStrip variant="feature" campaign={`feature-${page.slug}`} className="hero-settle mt-5" style={stagger(5)} />
            {updated || parent ? (
              <p className="hero-settle mt-3 text-sm text-muted" style={stagger(6)}>
                {updated ? (
                  <>
                    Last updated <time dateTime={updated}>{formatPostDate(updated)}</time>
                  </>
                ) : null}
                {updated && parent ? <span aria-hidden="true"> · </span> : null}
                {parent ? (
                  <>
                    Part of{" "}
                    <IntentLink href={`/features/${parent.slug}`} className="font-semibold text-accent-ink underline-offset-4 hover:underline">
                      {parent.nav}
                    </IntentLink>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
          <div className="min-w-0">
            <Stage3D
              variant="side"
              className="lg:pb-10"
              caption={<span className="block lg:text-right">Screenshot shows demo data.</span>}
            >
              <Screenshot src={page.image.src} alt={page.image.alt} priority sizes="(min-width: 1024px) 600px, 100vw" />
              {/* The demo is decorative extra on large screens only; it loads in the browser (no HTML, no RSC payload). */}
              {FEATURE_DEMO[demoSlug] ? (
                <div className="absolute -bottom-8 -left-6 z-10 hidden w-[19rem] lg:block">
                  <LazyDemo name={FEATURE_DEMO[demoSlug]} size="sm" minWidth={1024} reserve={false} />
                </div>
              ) : null}
            </Stage3D>
          </div>
        </Container>
      </section>

      <FeatureBody d={body} />
    </>
  );
}
