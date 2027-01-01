"use client";

import { Fragment } from "react";
import { IntentLink } from "@/components/ui/intent-link";
import { byCard } from "@/config/payment-copy";
import { PostCardView, type PostSummary } from "@/components/blog/post-card";
import { ComparisonTable } from "@/components/alternatives/comparison-table";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { LimitsTable } from "@/components/features/limits-table";
import { CtaBand } from "@/components/home/cta-band";
import { CwsButton } from "@/components/cws-link";
import { Faq } from "@/components/home/faq";
import { IconCheck, IconStar } from "@/components/icons";
import { Screenshot } from "@/components/marketing/screenshot";
import { RichText } from "@/components/rich-text";
import { LinkButton } from "@/components/ui/button";
import { Badge, Container, Section, SectionHeading, type FarHeight } from "@/components/ui/primitives";
import { UseCaseLinks } from "@/components/use-case-links";
import { plainText } from "@/lib/plain-text";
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
  /** A store button under the steps (FeaturePage.install). */
  install?: { title: string; text: string };
  comparison: { label: string; them: string; growx: string }[] | null;
  sections: PageSection[];
  safety: { question: string; rule?: string; points: string[] };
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

/**
 * The height each part usually has (phone, tablet, computer), from how much it holds. Measured on all 36 feature pages in
 * December 2026: within about 12% of the real one, so the scrollbar hardly moves when a part is laid out.
 */
type Counted = [count: number, phone: number, tablet: number, desktop: number];
const add = (...parts: Counted[]) => [1, 2, 3].map((at) => Math.round(parts.reduce((sum, p) => sum + p[0] * p[at], 0))) as unknown as FarHeight;
const letters = (texts: string[]) => plainText(texts.join("")).length;

/** What the store button under the steps adds (phones do not show it: nothing to install there). */
const INSTALL = [0, 111, 111];

function heights(d: FeatureBodyData) {
  const text = d.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]);
  const lists = [d.jobs, d.related, d.cases, d.tools, d.posts];
  const threes = lists.map((l) => Math.ceil(l.length / 3));
  return {
    steps: add([1, 557, 326, 278], [d.install ? 1 : 0, INSTALL[0], INSTALL[1], INSTALL[2]]),
    byHand: add([d.comparison?.length ?? 0, 297, 150, 107], [1, -109, 16, 115]),
    text: add([letters(text), 0.79, 0.38, 0.42], [d.sections.length, 135, 107, 62], [text.length, 27, 25, 25], [d.sections.filter((s) => s.image).length, 283, 496, 540]),
    safety: add([letters([d.safety.question, d.safety.rule ?? "", ...d.safety.points]), 0.5, 0.3, 0.33], [d.safety.points.length, 92, 32, 37], [1, 62, 138, 0]),
    plans: add([d.limits.length, 174, 65, 57], [(d.plans?.free.length ?? 0) + (d.plans?.premium.length ?? 0), 76, 44, 31], [1, 316, 316, 319]),
    faq: [540, 470, 400] as FarHeight,
    more: add(
      [lists.filter((l) => l.length).length, 50, 71, 108],
      [d.jobs.length, 167, 0, 0], [threes[0], 0, 223, 147],
      [d.related.length, 157, 0, 0], [d.related.length === 4 ? 2 : threes[1], 0, 254, 0], [d.related.length === 4 ? 1 : threes[1], 0, 0, 174],
      [d.cases.length, 165, 0, 0], [threes[2], 0, 318, 97],
      [d.tools.length, 120, 0, 0], [threes[3], 0, 286, 252],
      [d.posts.length, 495, 0, 0], [threes[4], 0, 286, 252],
    ),
  };
}

/**
 * The feature page body below the hero. A client component with plain-data props, like PostCardView: the server still
 * renders all of it into the HTML, but the page's inline hydration data carries the copy once, as data, instead of a
 * second copy of the whole rendered tree (that second copy was most of a feature page's weight).
 */
export function FeatureBody({ d }: { d: FeatureBodyData }) {
  const far = heights(d);
  return (
    <>
      {/* HIGHLIGHTS */}
      <Section>
        <Container>
          <SectionHeading title={d.xHeading} />
          <ul className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {d.highlights.map((h) => (
              <li key={h.title} className="border-t-[3px] border-accent pt-4">
                <h3 className="flex items-start justify-between gap-3 text-lg font-bold">
                  {h.title}{" "}
                  {h.premium ? (
                    <Badge tone="accent">
                      <IconStar size={12} /> Premium
                    </Badge>
                  ) : null}
                </h3>
                <p className="mt-2 leading-relaxed text-text-2">
                  <RichText text={h.text} />
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* STEPS */}
      <Section far={far.steps} className="bg-tint">
        <Container>
          <SectionHeading title="Three steps." />
          <ol className="steps steps-row mt-12">
            {d.steps.map((s, i) => (
              <li key={s.title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-text-2">
                  <RichText text={s.text} />
                </p>
              </li>
            ))}
          </ol>
          {d.install ? (
            <div className="mt-12 flex flex-col gap-5 border-t border-hairline-strong pt-8 pointer-coarse:hidden sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xl font-bold">{d.install.title}</p>
                <p className="mt-1 text-text-2">{d.install.text}</p>
              </div>
              <CwsButton campaign={`feature-${d.slug}`} content="inline-cta" since={d.since} size="lg" className="shrink-0">
                Add to Chrome, free
              </CwsButton>
            </div>
          ) : null}
        </Container>
      </Section>

      {/* GROWX VS DOING IT BY HAND (feature pages) */}
      {d.comparison ? (
        <Section far={far.byHand}>
          <Container>
            <SectionHeading title={`${d.nav} or doing it by hand?`}>
              What changes when GrowX does the repetitive part. You still decide what to keep, post and follow.
            </SectionHeading>
            <div className="mt-10">
              <ComparisonTable name="By hand" firstColumn="Task" rows={d.comparison} caption={`${d.nav}: doing it by hand and with GrowX compared`} />
            </div>
          </Container>
        </Section>
      ) : null}

      {/* DEEP DIVE (long-form copy: static) */}
      <Section far={far.text}>
        <Container>
          <div className="split-list">
            {d.sections.map((s) => (
              <section key={s.heading} id={s.id} className="split scroll-mt-24">
                <h2 className="dd-h2">{s.heading}</h2>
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
                    <ul>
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
      <Section far={far.safety} className="on-ink bg-ink text-white">
        <Container className="grid gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className="text-section font-extrabold">{d.safety.question}</h2>
            {d.safety.rule ? (
              <p className="mt-5 text-lg leading-relaxed">
                <RichText text={d.safety.rule} />
              </p>
            ) : null}
            <p className="mt-5 leading-relaxed text-white/80">
              No tool can promise zero risk on X. GrowX is independent and not affiliated with X Corp. Read{" "}
              <IntentLink href="/how-it-works" className="text-link">
                how GrowX works
              </IntentLink>{" "}
              for the full safety model.
            </p>
          </div>
          <ul className="space-y-4 text-[1.0625rem] leading-relaxed">
            {d.safety.points.map((t) => (
              <li key={t} className="flex gap-3">
                <IconCheck size={20} className="mt-1 shrink-0 text-accent-on-ink" />{" "}
                <span>
                  <RichText text={t} />
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* PLANS */}
      <Section far={far.plans}>
        <Container>
          <SectionHeading title="What's free, what's Premium">
            Every Premium feature is included in the free {d.trialDays}-day trial. No credit card.
          </SectionHeading>
          <div className="mt-9">
            <LimitsTable name={d.nav} rows={d.limits} />
          </div>
          {d.plans ? (
            <div className="mt-8 grid overflow-clip rounded-3xl md:grid-cols-2">
              <div className="border border-hairline-strong p-7 max-md:rounded-t-3xl max-md:border-b-0 md:rounded-l-3xl md:border-r-0">
                <h3 className="text-lg font-bold">
                  Free, <span className="tabular-nums">$0</span> forever
                </h3>
                <ul className="mt-5 space-y-3 text-text-2">
                  {d.plans.free.map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <IconCheck size={18} className="mt-1 shrink-0 text-accent" />{" "}
                      <span>
                        <RichText text={t} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="on-ink bg-accent p-7 text-white">
                <h3 className="text-lg font-bold">
                  Premium, <span className="tabular-nums">{d.prices.yearly}</span> a year
                </h3>
                <ul className="mt-5 space-y-3">
                  {d.plans.premium.map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <IconCheck size={18} className="mt-1 shrink-0" />{" "}
                      <span>
                        <RichText text={t} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <p className="mt-7 text-text-2">
              {byCard(
                <>Free plan forever. Premium from {d.prices.monthly} for 30 days, {d.prices.yearly} for 365 days or {d.prices.lifetime} lifetime, prepaid.</>,
                <>Free plan forever. Premium from {d.prices.monthly} a month, {d.prices.yearly} a year or {d.prices.lifetime} lifetime, by card or crypto.</>,
              )}
            </p>
          )}
          <LinkButton href="/pricing" variant="secondary" className="mt-8">
            See all plans
          </LinkButton>
        </Container>
      </Section>

      {/* FAQ */}
      <Section far={far.faq} className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title={`${d.nav}: your questions`} />
          <Faq items={d.faq} />
        </Container>
      </Section>

      {/* MORE */}
      <Section far={far.more}>
        <Container>
          {d.jobs.length ? (
            <>
              <h2 className="text-2xl font-extrabold">What you can do with {d.nav}</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {d.jobs.map((j) => (
                  <li key={j.href}>
                    <FeatureLinkCard href={j.href} icon={j.icon} label={j.label} blurb={j.blurb} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {d.related.length ? (
            <>
              <h2 className={`text-2xl font-extrabold ${d.jobs.length ? "mt-14" : ""}`}>More from GrowX</h2>
              <ul className={`mt-6 grid gap-4 ${d.related.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"}`}>
                {d.related.map((r) => (
                  <li key={r.href}>
                    <FeatureLinkCard href={r.href} icon={r.icon} label={r.label} blurb={r.blurb} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {d.cases.length ? (
            <>
              <h2 className="mt-14 text-2xl font-extrabold">Use cases</h2>
              <UseCaseLinks cases={d.cases} />
            </>
          ) : null}
          {d.tools.length ? (
            <>
              <h2 className="mt-14 text-2xl font-extrabold">Free tools for this job</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {d.tools.map((t) => (
                  <li key={t.href}>
                    <IntentLink href={t.href} className="tool-card">
                      <span className="font-bold">{t.label}</span>
                      <span className="mt-1 text-[0.9375rem] text-text-2">{t.blurb}. Free, no sign-up.</span>
                    </IntentLink>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {d.posts.length ? (
            <>
              <h2 className="mt-14 text-2xl font-extrabold">Related guides</h2>
              <ul className="mt-6 grid gap-6 md:grid-cols-3">
                {d.posts.map((p) => (
                  <li key={p.slug} className="relative">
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
