import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/blog";
import { formatPostDate } from "@/components/blog/format-date";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { dateOfUseCase } from "@/app/sitemap";
import { JsonLd, breadcrumbLd, faqLd, softwareLdFor, webPageLd } from "@/components/json-ld";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { TrustStrip } from "@/components/trust-strip";
import { LinkButton } from "@/components/ui/button";
import { IntentLink } from "@/components/ui/intent-link";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { toolNav } from "@/config/nav";
import { TRIAL_DAYS, getTier } from "@/config/pricing";
import { featurePages } from "@/content/feature-pages";
import { getPost } from "@/content/posts";
import { getUseCase, useCases } from "@/content/use-cases";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return useCases.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const u = getUseCase((await params).slug);
  if (!u) return {};
  return pageMetadata({ title: u.seoTitle, description: u.description, path: `/use-cases/${u.slug}`, keywords: u.keywords, defaultImage: false });
}

/** A use-case page: how one kind of account grows on X with GrowX (content: src/content/use-cases.ts). */
export default async function UseCasePage({ params }: { params: Promise<{ slug: string }> }) {
  const u = getUseCase((await params).slug);
  if (!u) notFound();
  const path = `/use-cases/${u.slug}`;
  const updated = dateOfUseCase(u);
  const campaign = `use-case-${u.slug}`;
  const features = u.features.map((s) => featurePages.find((f) => f.slug === s)).filter((f): f is NonNullable<typeof f> => !!f);
  const tools = u.tools.map((href) => toolNav.find((t) => t.href === href)).filter((t): t is NonNullable<typeof t> => !!t);
  const posts = u.posts.map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Use cases", path: "/use-cases" },
            { name: u.nav, path },
          ]),
          webPageLd({ path, name: u.h1, description: u.description, extra: { dateModified: updated } }),
          faqLd(u.faq),
          // The trust strip shows the rating; the line under it shows the free plan and Premium from the monthly price.
          softwareLdFor(["FREE", "PRO_MONTHLY"]),
        ]}
      />
      <PageHero
        eyebrow={u.eyebrow}
        title={u.h1}
        actions={
          <>
            <CwsButton campaign={campaign} content="hero" size="lg">
              Add to Chrome, free
            </CwsButton>
            <LinkButton href="/signup" variant="secondary" size="lg">
              Try Premium free for {TRIAL_DAYS} days
            </LinkButton>
          </>
        }
      >
        <p>
          <RichText text={u.answer} />
        </p>
        <TrustStrip campaign={campaign} className="mt-4" />
        <p className="mt-2 text-sm text-muted">
          Free plan forever, Premium from {getTier("PRO_MONTHLY").priceLabel} for 30 days. Last updated{" "}
          <time dateTime={updated}>{formatPostDate(updated)}</time>.
        </p>
      </PageHero>

      <Section>
        <Container className="split-list">
          {u.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="split scroll-mt-24">
              <h2 id={`${s.id}-h`} className="dd-h2">
                {s.heading}
              </h2>
              <div className="dd-body">
                {s.paragraphs.map((p) => (
                  <p key={p}>
                    <RichText text={p} />
                  </p>
                ))}
                {s.bullets ? (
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
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="How to do it with GrowX" />
          <ol className="steps">
            {u.workflow.map((w, i) => (
              <li key={w.title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3 className="pt-2 text-xl font-bold">{w.title}</h3>
                <p className="mt-2 leading-relaxed text-text-2">
                  <RichText text={w.text} />
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading title="The GrowX features this uses" />
          <ul className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <li key={f.slug}>
                <FeatureLinkCard href={`/features/${f.slug}`} icon={f.icon} label={f.nav} blurb={f.blurb} />
              </li>
            ))}
          </ul>
          {tools.length ? (
            <p className="mt-8 text-text-2">
              Free tools that help:{" "}
              {tools.map((t, i) => (
                <span key={t.href}>
                  {i ? ", " : ""}
                  <IntentLink href={t.href} className="text-link">
                    {t.label}
                  </IntentLink>
                </span>
              ))}
              .
            </p>
          ) : null}
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Questions" />
          <Faq items={u.faq} />
        </Container>
      </Section>

      {posts.length ? (
        <Section>
          <Container>
            <SectionHeading title="Read next" />
            <ul className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <li key={p.slug}>
                  <PostCard post={p} headingLevel="h3" />
                </li>
              ))}
            </ul>
            <p className="mt-8">
              <IntentLink href="/use-cases" className="text-link">
                All use cases
              </IntentLink>
            </p>
          </Container>
        </Section>
      ) : null}
      <CtaBand campaign={campaign} />
    </>
  );
}
