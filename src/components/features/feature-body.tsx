"use client";

import { Fragment } from "react";
import { IntentLink } from "@/components/ui/intent-link";
import { byCard } from "@/config/payment-copy";
import { PostCardView, type PostSummary } from "@/components/blog/post-card";
import { ComparisonTable } from "@/components/alternatives/comparison-table";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { LimitsTable } from "@/components/features/limits-table";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { IconArrowRight, IconCheck, IconStar } from "@/components/icons";
import { Screenshot } from "@/components/marketing/screenshot";
import { BorderBeam } from "@/components/motion/border-beam";
import { StepRail } from "@/components/motion/step-rail";
import { stagger } from "@/components/motion/stagger";
import { RichText } from "@/components/rich-text";
import { LinkButton } from "@/components/ui/button";
import { Badge, Container, Section, SectionHeading, type FarHeight } from "@/components/ui/primitives";
import { UseCaseLinks } from "@/components/use-case-links";
import type { FeatureIcon, PageSection } from "@/content/feature-types";
import type { UseCase } from "@/content/use-cases";

type Card = { href: string; icon: FeatureIcon; label: string; blurb: string };

/** Everything a feature or job page shows below its hero, as plain data (src/app/features/[slug]/page.tsx builds it). */
export interface FeatureBodyData {
  slug: string;
  /** The version this feature arrived in, for the closing store buttons (EdgeNote). */
  since?: string;
  nav: string;
  xHeading: string;
  highlights: { title: string; text: string; premium?: boolean }[];
  steps: { title: string; text: string }[];
  comparison: { label: string; them: string; growx: string }[] | null;
  sections: PageSection[];
  safety: { question: string; points: string[] };
  limits: { label: string; free: string; premium: string }[];
  plans: { free: string[]; premium: string[] } | null;
  prices: { monthly: string; yearly: string; lifetime: string };
  trialDays: number;
  faq: { q: string; a: string }[];
  jobs: Card[];
  related: Card[];
  cases: Pick<UseCase, "slug" | "nav" | "blurb">[];
  tools: { href: string; label: string; blurb: string }[];
  posts: PostSummary[];
}

/** The usual height of the long text and its pictures, from its length (within 7% on every feature page when this was written). */
function textHeight(sections: FeatureBodyData["sections"]): FarHeight {
  const blocks = sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]);
  const chars = blocks.join("").length;
  const gaps = 110 * sections.length + 25 * blocks.length;
  const pictures = sections.filter((s) => s.image).length;
  const wide = Math.round(0.45 * chars + gaps + 350 * pictures);
  return [Math.round(0.78 * chars + gaps + 200 * pictures), wide, wide];
}

/**
 * The feature page body below the hero. A client component with plain-data props, like PostCardView: the server still
 * renders all of it into the HTML, but the page's inline hydration data carries the copy once, as data, instead of a
 * second copy of the whole rendered tree (that second copy was most of a feature page's weight).
 */
export function FeatureBody({ d }: { d: FeatureBodyData }) {
  return (
    <>
      {/* HIGHLIGHTS */}
      <Section>
        <Container>
          <SectionHeading eyebrow="What you get" title={d.xHeading} center />
          <ul data-spotlight-group="" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.highlights.map((h, i) => (
              <li key={h.title} className="reveal" style={stagger(i % 3)}>
                <div data-spotlight="" className="lift h-full card-hair p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="icon-box">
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
      <Section far={[595, 403, 357]} className="border-y border-hairline bg-surface-2">
        <Container>
          <SectionHeading eyebrow="How it works" title="Three steps." center />
          <StepRail
            orientation="responsive"
            className="mx-auto mt-14 max-w-5xl"
            steps={d.steps.map((s, i) => ({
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
      {d.comparison ? (
        <Section far={[1080, 636, 628]}>
          <Container className="max-w-5xl">
            <SectionHeading eyebrow="Compared" title={`${d.nav} or doing it by hand?`} center>
              What changes when GrowX does the repetitive part. You still decide what to keep, post and follow.
            </SectionHeading>
            <div className="reveal mt-10">
              <ComparisonTable name="By hand" firstColumn="Task" stack rows={d.comparison} caption={`${d.nav}: doing it by hand and with GrowX compared`} />
            </div>
          </Container>
        </Section>
      ) : null}

      {/* DEEP DIVE (long-form copy: static) */}
      <Section far={textHeight(d.sections)}>
        <Container className="max-w-[68ch]">
          <div className="space-y-14">
            {d.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="h-rule dd-h2">{s.heading}</h2>
                <div className="dd-body">
                  {s.paragraphs.map((p, i) => (
                    <Fragment key={p}>
                      <p>
                        <RichText text={p} />
                      </p>
                      {i === 0 && s.image ? <Screenshot src={s.image.src} alt={s.image.alt} sizes="(min-width: 700px) 640px, 92vw" /> : null}
                    </Fragment>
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
      <Section far={[718, 525, 553]} className="border-t border-hairline">
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="Safety and limits" title={d.safety.question} center />
          <ul className="reveal mx-auto mt-10 space-y-3 text-[1.05rem] leading-relaxed text-text-2">
            {d.safety.points.map((t) => (
              <li key={t} className="flex gap-3">
                <IconCheck size={20} className="mt-1 shrink-0 text-ok" />{" "}
                <span>
                  <RichText text={t} />
                </span>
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
      <Section far={[774, 631, 634]} className="border-y border-hairline bg-surface-2">
        <Container className="max-w-4xl">
          <SectionHeading eyebrow="Plans" title="What's free, what's Premium" center>
            Every Premium feature is included in the free {d.trialDays}-day trial. No credit card.
          </SectionHeading>
          <div className="reveal mt-10">
            <LimitsTable name={d.nav} rows={d.limits} />
          </div>
          {d.plans ? (
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              <div className="lift h-full card-hair p-7">
                <h3 className="flex items-center justify-between text-lg font-bold">
                  Free <Badge tone="ok">$0 forever</Badge>
                </h3>
                <ul className="reveal mt-5 space-y-3 text-sm text-text-2" style={stagger(0)}>
                  {d.plans.free.map((t) => (
                    <li key={t} className="flex gap-2">
                      <IconCheck size={18} className="shrink-0 text-ok" />{" "}
                      <span>
                        <RichText text={t} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative">
                <div aria-hidden="true" data-decor="" className="glow-soft -bottom-8 left-[12%] right-[12%] h-20 [--glow:rgba(225,29,46,0.22)]" />
                <div className="relative h-full rounded-3xl border border-accent/25 bg-white p-7 shadow-[var(--shadow-float)]">
                  <BorderBeam mode="scroll" />
                  <h3 className="flex items-center justify-between text-lg font-bold">
                    Premium <Badge tone="solid">{d.prices.yearly} a year</Badge>
                  </h3>
                  <ul className="reveal mt-5 space-y-3 text-sm text-text-2" style={stagger(1)}>
                    {d.plans.premium.map((t) => (
                      <li key={t} className="flex gap-2">
                        <IconStar size={18} className="shrink-0 text-accent" />{" "}
                        <span>
                          <RichText text={t} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-8 text-center text-text-2">
              {byCard(
                <>Free plan forever. Premium from {d.prices.monthly} for 30 days, {d.prices.yearly} for 365 days or {d.prices.lifetime} lifetime, prepaid.</>,
                <>Free plan forever. Premium from {d.prices.monthly} a month, {d.prices.yearly} a year or {d.prices.lifetime} lifetime, by card or crypto.</>,
              )}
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
      <Section far={[622, 536, 382]}>
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="FAQ" title={`${d.nav}: your questions`} />
          </div>
          <div className="reveal">
            <Faq items={d.faq} />
          </div>
        </Container>
      </Section>

      {/* MORE */}
      <Section far={[2250, 1290, 1110]} className="border-t border-hairline bg-surface-2">
        <Container>
          {d.jobs.length ? (
            <>
              <h2 className="reveal-heading text-2xl font-extrabold tracking-tight">What you can do with {d.nav}</h2>
              <ul data-spotlight-group="" className="mt-6 grid gap-4 md:grid-cols-3">
                {d.jobs.map((j, i) => (
                  <li key={j.href} className="reveal" style={stagger(i % 3)}>
                    <FeatureLinkCard href={j.href} icon={j.icon} label={j.label} blurb={j.blurb} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {d.related.length ? (
            <>
              <h2 className={`reveal-heading text-2xl font-extrabold tracking-tight ${d.jobs.length ? "mt-14" : ""}`}>More from GrowX</h2>
              <ul data-spotlight-group="" className={`mt-6 grid gap-4 ${d.related.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"}`}>
                {d.related.map((r, i) => (
                  <li key={r.href} className="reveal" style={stagger(i % 3)}>
                    <FeatureLinkCard href={r.href} icon={r.icon} label={r.label} blurb={r.blurb} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {d.cases.length ? (
            <>
              <h2 className="reveal-heading mt-14 text-2xl font-extrabold tracking-tight">Use cases</h2>
              <UseCaseLinks cases={d.cases} />
            </>
          ) : null}
          {d.tools.length ? (
            <>
              <h2 className="reveal-heading mt-14 text-2xl font-extrabold tracking-tight">Free tools for this job</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {d.tools.map((t, i) => (
                  <li key={t.href} className="reveal" style={stagger(i % 3)}>
                    <IntentLink href={t.href} className="group lift flex h-full flex-col card-hair p-5">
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
          {d.posts.length ? (
            <>
              <h2 className="reveal-heading mt-14 text-2xl font-extrabold tracking-tight">Related guides</h2>
              <ul data-spotlight-group="" className="mt-6 grid gap-6 md:grid-cols-3">
                {d.posts.map((p, i) => (
                  <li key={p.slug} className="relative" style={stagger(i % 3)}>
                    <PostCardView post={p} headingLevel="h3" />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Container>
      </Section>

      <CtaBand campaign={`feature-${d.slug}`} since={d.since} />
    </>
  );
}
