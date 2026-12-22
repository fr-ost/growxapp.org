"use client";

import Link from "next/link";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { FeatureGroups } from "@/components/feature-lists";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { GROUP_DEMO } from "@/components/motion/demos/demo-map";
import { LazyDemo } from "@/components/motion/demos/lazy-demo";
import { Screenshot } from "@/components/marketing/screenshot";
import { ScrollSpy } from "@/components/motion/scroll-spy";
import { stagger } from "@/components/motion/stagger";
import { Container, Section, SectionHeading } from "@/components/ui/primitives";
import { featureGroups } from "@/config/features";
import type { FeatureIcon } from "@/content/feature-types";

/**
 * Illustrative demos for the sticky group column: loaded in the browser at lg and up only, where the column shows them.
 * All Tools (2.6.0) has no animated demo: it shows the real All Tools page (a lazy image in a column hidden below lg).
 */
const groupDemos = Object.fromEntries(
  featureGroups.map((g) => [
    g.id,
    g.id === "tools" ? (
      <Screenshot key={g.id} src="/screens/tools-260.webp" alt="The GrowX All Tools page: List follow, Audience exporter, Giveaway picker and My X Circle tiles with their plan badges" sizes="(min-width: 1024px) 480px, 1px" />
    ) : (
      <LazyDemo key={g.id} name={GROUP_DEMO[g.id]} size="md" minWidth={1024} />
    ),
  ]),
);

export type HubGroup = { id: string; label: string; summary: string; items: { href: string; icon: FeatureIcon; label: string; blurb: string }[] };

/**
 * The /features page below its hero: the hub of every landing page by job, the feature groups, the FAQ and the closing
 * band. A client component with plain-data props (like FeatureBody): the HTML is the same, but the inline hydration
 * data carries the card data and the questions instead of a second copy of the rendered page.
 */
export function FeaturesHubView({ groups, faqs }: { groups: HubGroup[]; faqs: { q: string; a: string }[] }) {
  return (
    <>
      {/* THE HUB: every landing page, grouped by the job it does (src/config/nav.ts featureMenu). */}
      <Section className="pb-12 sm:pb-16 lg:pb-16">
        <Container>
          <div className="space-y-12">
            {groups.map((g) => (
              <section key={g.id} aria-labelledby={`job-${g.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <h2 id={`job-${g.id}`} className="text-2xl font-extrabold tracking-tight">
                    {g.label}
                  </h2>
                  <p className="text-text-2">{g.summary}</p>
                </div>
                <ul data-spotlight-group="" className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((c, i) => (
                    <li key={c.href} className="reveal" style={stagger(i % 3)}>
                      <FeatureLinkCard href={c.href} icon={c.icon} label={c.label} blurb={c.blurb} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Container>
      </Section>

      <div className="relative">
        <nav
          id="feature-sections"
          aria-label="Feature sections"
          className="sticky top-16 z-30 overflow-x-auto overscroll-x-contain border-y border-hairline bg-[rgba(255,252,251,0.94)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-20px_rgba(22,13,18,0.35)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ul className="mx-auto flex w-max gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
            {featureGroups.map((g) => (
              <li key={g.id}>
                <a
                  href={`#${g.id}`}
                  className="group relative block whitespace-nowrap rounded-full border border-hairline-strong bg-white px-4 py-1.5 text-sm font-semibold text-text-2 hover:border-text/30 hover:text-text aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-white"
                >
                  {g.title.split(":")[0]}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 bottom-[3px] h-0.5 scale-x-0 rounded-full bg-accent-on-ink group-aria-[current=true]:scale-x-100 motion-ok:transition-[scale] motion-ok:duration-200 motion-ok:ease-glide"
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ScrollSpy navId="feature-sections" />

        <Section className="pt-14 sm:pt-20 lg:pt-24">
          <FeatureGroups demos={groupDemos} />
          <Container>
            <p className="text-center text-text-2 lg:-mt-8">
              New here? See <Link href="/how-it-works" className="link-draw font-semibold text-accent-ink">how it works</Link>, read our{" "}
              <Link href="/blog" className="link-draw font-semibold text-accent-ink">growth guides</Link>, or compare{" "}
              <Link href="/pricing" className="link-draw font-semibold text-accent-ink">Free vs Premium</Link>.
            </p>
          </Container>
        </Section>
      </div>

      <Section className="bg-surface-2">
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="FAQ" title="Feature questions" center />
          <div className="reveal mt-10">
            <Faq items={faqs} />
          </div>
        </Container>
      </Section>
      <CtaBand campaign="features" />
    </>
  );
}
