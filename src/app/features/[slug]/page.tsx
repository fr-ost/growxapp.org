import type { Metadata } from "next";
import { IntentLink } from "@/components/ui/intent-link";
import { notFound } from "next/navigation";
import { PostCard, formatPostDate } from "@/components/blog";
import { ComparisonTable } from "@/components/alternatives/comparison-table";
import { FeatureIcon } from "@/components/feature-icon";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { LimitsTable } from "@/components/features/limits-table";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { IconArrowRight, IconCheck, IconChrome, IconStar } from "@/components/icons";
import { JsonLd, abs, breadcrumbLd, faqLd, softwareLdFor, webPageLd } from "@/components/json-ld";
import { Screenshot } from "@/components/marketing/screenshot";
import { Backdrop } from "@/components/motion/backdrop";
import { BorderBeam } from "@/components/motion/border-beam";
import { demoForFeature } from "@/components/motion/demos/demo-map";
import { Stage3D } from "@/components/motion/stage";
import { StepRail } from "@/components/motion/step-rail";
import { stagger } from "@/components/motion/stagger";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { Badge, Container, Eyebrow, Section, SectionHeading } from "@/components/ui/primitives";
import { toolNav } from "@/config/nav";
import { TRIAL_DAYS, getTier } from "@/config/pricing";
import { getFeaturePage } from "@/content/feature-pages";
import { getLanding, landingCard, landingPages } from "@/content/landing";
import { jobPages } from "@/content/job-pages";
import { getPost } from "@/content/posts";
import { MANUAL_COMPARISONS, SAFETY } from "@/content/feature-extras";
import { useCases } from "@/content/use-cases";
import { UseCaseLinks } from "@/components/use-case-links";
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
  const posts = page.relatedPosts.map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 6);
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
          // The trust strip shows the rating; the plan cards and limits show $0 and "Premium from $1.99".
          softwareLdFor(["FREE", "PRO_MONTHLY"]),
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
            <div className="hero-settle mt-8 flex flex-col gap-3 sm:flex-row" style={stagger(4)}>
              <CwsButton campaign={`feature-${page.slug}`} content="hero" size="lg" data-magnetic="6">
                <IconChrome size={20} /> Add to Chrome, free
              </CwsButton>
              <LinkButton href="/signup" variant="secondary" size="lg">
                Try Premium free for {TRIAL_DAYS} days
              </LinkButton>
            </div>
            <TrustStrip variant="feature" campaign={`feature-${page.slug}`} className="hero-settle mt-5" style={stagger(5)} />
            {updated || parent ? (
              <p className="hero-settle mt-3 text-sm text-muted" style={stagger(6)}>
                {updated ? (
                  <>
                    Updated <time dateTime={updated}>{formatPostDate(updated)}</time>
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
              <div className="absolute -bottom-8 -left-6 z-10 hidden w-[19rem] lg:block">{demoForFeature(demoSlug, { size: "sm" })}</div>
            </Stage3D>
            <div className="mx-auto mt-8 max-w-sm lg:hidden">{demoForFeature(demoSlug, { size: "sm" })}</div>
          </div>
        </Container>
      </section>

      {/* HIGHLIGHTS */}
      <Section>
        <Container>
          <SectionHeading eyebrow="What you get" title={page.xHeading} center />
          <ul data-spotlight-group="" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {page.highlights.map((h, i) => (
              <li key={h.title} className="reveal" style={stagger(i % 3)}>
                <div data-spotlight="" className="lift h-full rounded-3xl border border-hairline bg-white p-6 shadow-[var(--shadow-hair)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent-ink ring-1 ring-accent/10">
                      <IconCheck size={18} />
                    </span>
                    {h.premium ? (
                      <Badge tone="accent">
                        <IconStar size={12} /> Premium
                      </Badge>
                    ) : null}
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{h.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-2">
                    <RichText text={h.text} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* STEPS */}
      <Section className="border-y border-hairline bg-surface-2">
        <Container>
          <SectionHeading eyebrow="How it works" title="Three steps." center />
          <StepRail
            orientation="responsive"
            className="mx-auto mt-14 max-w-5xl"
            steps={page.steps.map((s, i) => ({
              key: s.title,
              marker: i + 1,
              content: (
                <div className="reveal md:pr-6">
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-text-2 [text-wrap:pretty]">
                    <RichText text={s.text} />
                  </p>
                </div>
              ),
            }))}
          />
        </Container>
      </Section>

      {/* GROWX VS DOING IT BY HAND (feature pages) */}
      {comparison ? (
      <Section>
        <Container className="max-w-5xl">
          <SectionHeading eyebrow="Compared" title={`${page.nav} or doing it by hand?`} center>
            What changes when GrowX does the repetitive part. You still decide what to keep, post and follow.
          </SectionHeading>
          <div className="reveal mt-10">
            <ComparisonTable name="By hand" firstColumn="Task" stack rows={comparison} caption={`${page.nav}: doing it by hand and with GrowX compared`} />
          </div>
        </Container>
      </Section>
      ) : null}

      {/* DEEP DIVE (long-form copy: static) */}
      <Section>
        <Container className="max-w-[68ch]">
          <div className="space-y-14">
            {page.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="h-rule text-2xl font-extrabold tracking-tight [text-wrap:balance] sm:text-3xl">{s.heading}</h2>
                <div className="mt-4 space-y-4 text-[1.05rem] leading-8 text-text-2 [text-wrap:pretty]">
                  {s.paragraphs.map((p) => (
                    <p key={p}>
                      <RichText text={p} />
                    </p>
                  ))}
                  {s.bullets?.length ? (
                    <ul className="list-disc space-y-2 pl-6 marker:text-accent">
                      {s.bullets.map((b) => (
                        <li key={b}>
                          <RichText text={b} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        </Container>
      </Section>

      {/* SAFETY AND LIMITS */}
      <Section className="border-t border-hairline">
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="Safety and limits" title={safety.question} center />
          <ul className="reveal mx-auto mt-10 space-y-3 text-[1.05rem] leading-relaxed text-text-2">
            {safety.points.map((t) => (
              <li key={t} className="flex gap-3">
                <IconCheck size={20} className="mt-1 shrink-0 text-ok" /> <span><RichText text={t} /></span>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center text-sm text-muted [text-wrap:pretty]">
            No tool can promise zero risk on X. GrowX is independent and not affiliated with X Corp. Read{" "}
            <IntentLink href="/how-it-works" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              how GrowX works
            </IntentLink>{" "}
            for the full safety model.
          </p>
        </Container>
      </Section>

      {/* PLANS (prices never move: only the bullet lists reveal) */}
      <Section className="border-y border-hairline bg-surface-2">
        <Container className="max-w-4xl">
          <SectionHeading eyebrow="Plans" title="What's free, what's Premium" center>
            Every Premium feature is included in the free {TRIAL_DAYS}-day trial. No credit card.
          </SectionHeading>
          <div className="reveal mt-10">
            <LimitsTable name={page.nav} rows={page.limits} />
          </div>
          {plans ? (
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <div className="lift h-full rounded-3xl border border-hairline bg-white p-7 shadow-[var(--shadow-hair)]">
              <h3 className="flex items-center justify-between text-lg font-bold">
                Free <Badge tone="ok">$0 forever</Badge>
              </h3>
              <ul className="reveal mt-5 space-y-3 text-sm text-text-2" style={stagger(0)}>
                {plans.free.map((t) => (
                  <li key={t} className="flex gap-2">
                    <IconCheck size={18} className="shrink-0 text-ok" /> <span><RichText text={t} /></span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div aria-hidden="true" data-decor="" className="glow-soft -bottom-8 left-[12%] right-[12%] h-20 [--glow:rgba(225,29,46,0.22)]" />
              <div className="relative h-full rounded-3xl border border-accent/25 bg-white p-7 shadow-[var(--shadow-float)]">
                <BorderBeam mode="scroll" />
                <h3 className="flex items-center justify-between text-lg font-bold">
                  Premium <Badge tone="solid">from $1.99</Badge>
                </h3>
                <ul className="reveal mt-5 space-y-3 text-sm text-text-2" style={stagger(1)}>
                  {plans.premium.map((t) => (
                    <li key={t} className="flex gap-2">
                      <IconStar size={18} className="shrink-0 text-accent" /> <span><RichText text={t} /></span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          ) : (
            <p className="mt-8 text-center text-text-2">
              Free plan forever. Premium from {getTier("PRO_MONTHLY").priceLabel} for 30 days, {getTier("PRO_YEARLY").priceLabel} for 365 days or{" "}
              {getTier("PRO_LIFETIME").priceLabel} lifetime, prepaid.
            </p>
          )}
          <div className="mt-10 text-center">
            <LinkButton href="/pricing" variant="secondary">
              See all plans <IconArrowRight size={16} className="nudge" />
            </LinkButton>
          </div>
        </Container>
      </Section>

      {/* FAQ */}
      <Section>
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="FAQ" title={`${page.nav}: your questions`} />
          </div>
          <div className="reveal">
            <Faq items={page.faq} />
          </div>
        </Container>
      </Section>

      {/* MORE */}
      <Section className="border-t border-hairline bg-surface-2">
        <Container>
          {jobs.length ? (
            <>
              <h2 className="reveal-heading text-2xl font-extrabold tracking-tight">What you can do with {page.nav}</h2>
              <ul data-spotlight-group="" className="mt-6 grid gap-4 md:grid-cols-3">
                {jobs.map((j, i) => (
                  <li key={j.slug} className="reveal" style={stagger(i % 3)}>
                    <FeatureLinkCard href={`/features/${j.slug}`} icon={j.icon} label={j.nav} blurb={j.blurb} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {related.length ? (
            <>
              <h2 className={`reveal-heading text-2xl font-extrabold tracking-tight ${jobs.length ? "mt-14" : ""}`}>More from GrowX</h2>
              <ul data-spotlight-group="" className={`mt-6 grid gap-4 ${related.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"}`}>
                {related.map((r, i) => (
                  <li key={r.href} className="reveal" style={stagger(i % 3)}>
                    <FeatureLinkCard href={r.href} icon={r.icon} label={r.label} blurb={r.blurb} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {cases.length ? (
            <>
              <h2 className="reveal-heading mt-14 text-2xl font-extrabold tracking-tight">Use cases</h2>
              <UseCaseLinks cases={cases} />
            </>
          ) : null}
          {tools.length ? (
            <>
              <h2 className="reveal-heading mt-14 text-2xl font-extrabold tracking-tight">Free tools for this job</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {tools.map((t, i) => (
                  <li key={t.href} className="reveal" style={stagger(i % 3)}>
                    <IntentLink
                      href={t.href}
                      className="group lift flex h-full flex-col rounded-3xl border border-hairline bg-white p-5 shadow-[var(--shadow-hair)]"
                    >
                      <span className="font-bold group-hover:text-accent-ink">{t.label}</span>
                      <span className="mt-1 flex-1 text-sm text-text-2">{t.blurb}. Free, no sign-up.</span>
                      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent-ink">
                        Open tool <IconArrowRight size={15} className="nudge" />
                      </span>
                    </IntentLink>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {posts.length ? (
            <>
              <h2 className="reveal-heading mt-14 text-2xl font-extrabold tracking-tight">Related guides</h2>
              <ul data-spotlight-group="" className="mt-6 grid gap-6 md:grid-cols-3">
                {posts.map((p, i) => (
                  <li key={p.slug} className="relative" style={stagger(i % 3)}>
                    <PostCard post={p} headingLevel="h3" />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Container>
      </Section>

      <CtaBand campaign={`feature-${page.slug}`} />
    </>
  );
}
