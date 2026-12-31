"use client";

import Link from "next/link";
import { FeatureGroups } from "@/components/feature-lists";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { ScrollSpy } from "@/components/motion/scroll-spy";
import { Container, Section, SectionHeading } from "@/components/ui/primitives";
import { featureGroups } from "@/config/features";
import type { FeatureIcon } from "@/content/feature-types";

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
      <Section>
        <Container className="space-y-14">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`job-${g.id}`}>
              <h2 id={`job-${g.id}`} className="text-2xl font-extrabold sm:text-3xl">
                {g.label}
              </h2>
              <p className="mt-2 text-lg text-text-2">{g.summary}</p>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((c) => (
                  <li key={c.href}>
                    <FeatureLinkCard href={c.href} icon={c.icon} label={c.label} blurb={c.blurb} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Container>
      </Section>

      <div className="relative">
        <nav
          id="feature-sections"
          aria-label="Feature sections"
          className="sticky top-16 z-30 overflow-x-auto overscroll-x-contain border-y border-hairline bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ul className="mx-auto flex w-max gap-1 px-5 py-2.5 sm:px-7">
            {featureGroups.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="chip">
                  {g.short}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ScrollSpy navId="feature-sections" />

        <div className="py-4 sm:py-8">
          <FeatureGroups />
          <Container>
            <p className="pb-10 text-text-2">
              All pictures show demo data. New here? See <Link href="/how-it-works" className="text-link">how it works</Link>, read our{" "}
              <Link href="/blog" className="text-link">growth guides</Link>, or compare{" "}
              <Link href="/pricing" className="text-link">Free vs Premium</Link>.
            </p>
          </Container>
        </div>
      </div>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Feature questions" />
          <Faq items={faqs} />
        </Container>
      </Section>
      <CtaBand campaign="features" />
    </>
  );
}
