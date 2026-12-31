import type { ReactNode } from "react";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { JsonLd, abs, breadcrumbLd, faqLd } from "@/components/json-ld";
import { ToolGlyph, toolKey } from "@/components/motion/tool-glyph";
import { IntentLink } from "@/components/ui/intent-link";
import { Container, Section, SectionHeading } from "@/components/ui/primitives";
import { toolNav } from "@/config/nav";
import { site } from "@/config/site";
import { campaignFor } from "@/lib/cws";

/** Shared layout for the free web tools: the tool itself right under its headline, then an explainer and a FAQ. */
export function ToolPage({
  path,
  name,
  title,
  lead,
  tool,
  children,
  faqs,
  cta,
  extraLd = [],
}: {
  path: string;
  name: string;
  title: ReactNode;
  lead: string;
  tool: ReactNode;
  children: ReactNode;
  faqs: { q: string; a: string }[];
  /** Overrides the closing call to action (the default is about writing and scheduling). */
  cta?: { title: string; body: string };
  /** Extra structured data for this tool, e.g. a HowTo. */
  extraLd?: object[];
}) {
  const others = toolNav.filter((t) => t.href !== path);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Free tools", path: "/tools" },
            { name, path },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            "@id": `${abs(path)}#app`,
            name,
            url: abs(path),
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any (runs in your web browser)",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            publisher: { "@id": `${site.url}/#organization` },
          },
          faqLd(faqs),
          ...extraLd,
        ]}
      />
      <section className="track-edge track-straight">
        <Container className="py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="text-[0.9375rem] text-muted">
            <IntentLink href="/tools" className="hover:text-accent-ink">
              Free tools
            </IntentLink>{" "}
            <span aria-hidden="true">/</span> {name}
          </nav>
          <h1 className="mt-4 max-w-3xl text-page font-extrabold">{title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-text-2">{lead}</p>
          <div className="mt-9">{tool}</div>
          <p className="mt-4 text-sm text-muted">Free, no sign-up. Runs entirely in your browser: nothing you type is sent anywhere.</p>
        </Container>
      </section>

      <Section>
        <Container>
          <div className="max-w-[68ch] space-y-5 text-[1.0625rem] leading-8 text-text-2 [&_h2]:mt-14 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-text sm:[&_h2]:text-3xl [&_h2:first-child]:mt-0 [&_li]:ml-6 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul_li]:marker:text-accent [&_a]:font-semibold [&_a]:text-accent-ink [&_a]:underline [&_a]:decoration-accent/35 [&_a]:underline-offset-4 [&_code]:rounded-md [&_code]:bg-surface-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em] [&_code]:text-text">
            {children}
          </div>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Common questions" />
          <Faq items={faqs} />
        </Container>
      </Section>
      <Section className="pb-0!">
        <Container>
          <h2 className="text-2xl font-extrabold sm:text-3xl">More free tools</h2>
          <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {others.map((t) => (
              <li key={t.href}>
                <IntentLink href={t.href} className="flex h-full flex-col gap-4 rounded-2xl border border-hairline-strong p-4 font-semibold leading-snug hover:border-text">
                  <ToolGlyph tool={toolKey(t.href)} /> {t.label}
                </IntentLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <CtaBand
        campaign={campaignFor(path)}
        title={cta?.title ?? "Write it here. Schedule it with GrowX."}
        body={
          cta?.body ??
          "GrowX's composer counts characters exactly like this tool, splits threads, adds images and posts at your best times. Free to start, with a 14-day Premium trial and no credit card."
        }
      />
    </>
  );
}
