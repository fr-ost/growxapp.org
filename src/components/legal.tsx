import type { ReactNode } from "react";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/json-ld";
import { Container, PageHero, Section } from "@/components/ui/primitives";

/**
 * Legal pages: the headline, then the text at a comfortable width. data-progress-article drives the header's reading
 * line. Headings keep clear of the fixed header when a link jumps to them.
 */
export function LegalPage({ title, path, description, updated, children }: { title: string; path: string; description: string; updated: string; children: ReactNode }) {
  return (
    <>
      <JsonLd data={[breadcrumbLd([{ name: "Home", path: "/" }, { name: title, path }]), webPageLd({ path, name: title, description, about: false })]} />
      <PageHero title={title}>Last updated {updated}</PageHero>
      <Section className="pt-10 sm:pt-14">
        <Container>
          <article
            data-progress-article=""
            className="max-w-[72ch] space-y-4 text-[1.0625rem] leading-relaxed text-text-2 [&_a]:font-semibold [&_a]:text-accent-ink [&_a]:underline [&_a]:decoration-accent-ink/30 [&_a]:underline-offset-2 [&_a:hover]:decoration-accent-ink [&_h2]:mt-12 [&_h2]:scroll-mt-20 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-text [&_h2:first-child]:mt-0 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_li]:marker:text-accent [&_strong]:text-text [&_ul]:space-y-2"
          >
            {children}
          </article>
        </Container>
      </Section>
    </>
  );
}
