import type { Metadata } from "next";
import { IntentLink } from "@/components/ui/intent-link";
import { formatPostDate } from "@/components/blog";
import { postSummary } from "@/components/blog/post-summary";
import { FeatureBody, type FeatureBodyData } from "@/components/features/feature-body";
import { notFound } from "next/navigation";
import { JsonLd, abs, breadcrumbLd, faqLd, softwareLdFor, webPageLd } from "@/components/json-ld";
import { Screenshot } from "@/components/marketing/screenshot";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { EdgeNote } from "@/components/edge-note";
import { PhoneHandoff } from "@/components/phone-handoff";
import { LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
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
import { FEATURE_FACTS, TrustStrip } from "@/components/trust-strip";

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
  const posts = page.relatedPosts.map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 3);
  const related = (job ? [job.parent, ...job.related.filter((s) => s !== job.parent)] : found.page.related)
    .map((s) => landingCard(s))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const tools = page.tools.map((href) => toolNav.find((t) => t.href === href)).filter((t): t is NonNullable<typeof t> => !!t);
  const path = `/features/${page.slug}`;
  const updated = lastModifiedFor(path);
  const comparison = found.kind === "feature" ? MANUAL_COMPARISONS[found.page.slug].map((r) => ({ label: r.task, them: r.byHand, growx: r.growx })) : null;
  const safety = found.kind === "feature" ? SAFETY[found.page.slug] : found.page.safety;
  const install = found.kind === "feature" ? found.page.install : undefined;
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
    install,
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

      <section className="track-edge track-straight">
        <Container className="grid items-center gap-x-14 gap-y-10 py-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <nav aria-label="Breadcrumb" className="text-[0.9375rem] text-muted">
              <IntentLink href="/features" className="hover:text-accent-ink">Features</IntentLink> <span aria-hidden="true">/</span>{" "}
              {parent ? (
                <>
                  <IntentLink href={`/features/${parent.slug}`} className="hover:text-accent-ink">{parent.nav}</IntentLink> <span aria-hidden="true">/</span>{" "}
                </>
              ) : null}
              {page.nav}
            </nav>
            <h1 className="mt-4 text-page font-extrabold">{page.h1}</h1>
            <p className="mt-5 text-lg leading-relaxed text-text-2">
              <RichText text={page.lead} />
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CwsButton campaign={`feature-${page.slug}`} content="hero" since={page.since} size="lg" className={install ? "pointer-coarse:hidden" : ""}>
                Add to Chrome, free
              </CwsButton>
              <LinkButton href="/signup" variant="secondary" size="lg">
                Try Premium free for {TRIAL_DAYS} days
              </LinkButton>
            </div>
            {install ? <PhoneHandoff path={path} className="mt-5" /> : null}
            <EdgeNote since={page.since} newer={page.newer} className="mt-4" />
            <TrustStrip campaign={`feature-${page.slug}`} facts={FEATURE_FACTS} className="mt-5" />
            {updated ? (
              <p className="mt-3 text-sm text-muted">
                Last updated <time dateTime={updated}>{formatPostDate(updated)}</time>
              </p>
            ) : null}
          </div>
          <div>
            <Screenshot edge src={page.image.src} alt={page.image.alt} priority sizes="(min-width: 1024px) 50vw, 38rem" />
            <p className="mt-3 text-sm text-muted">Screenshot shows demo data.</p>
          </div>
        </Container>
      </section>

      <FeatureBody d={body} />
    </>
  );
}
