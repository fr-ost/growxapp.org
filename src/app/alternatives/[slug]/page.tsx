import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ComparisonTable } from "@/components/alternatives/comparison-table";
import { PostCard, formatPostDate } from "@/components/blog";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { IconCheck } from "@/components/icons";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import { X_FOLLOW_RISK_LINKED, edgePendingLine } from "@/config/site-facts";
import { GROWX_COLUMN_NEWER, alternativePages, getAlternative, type ComparisonSection } from "@/content/alternatives";
import { lastModifiedFor } from "@/app/sitemap";
import { getFeaturePage } from "@/content/feature-pages";
import { getPost } from "@/content/posts";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return alternativePages.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getAlternative((await params).slug);
  if (!page) return {};
  return pageMetadata({ title: page.seoTitle, description: page.description, path: `/alternatives/${page.slug}`, defaultImage: false, keywords: page.keywords });
}

function Prose({ text }: { text: string }) {
  return (
    <p>
      <RichText text={text} />
    </p>
  );
}

function Bullets({ items, as: List = "ul" }: { items: readonly string[]; as?: "ul" | "ol" }) {
  return (
    <List>
      {items.map((t) => (
        <li key={t}>
          <RichText text={t} />
        </li>
      ))}
    </List>
  );
}

function SectionBody({ section }: { section: ComparisonSection }) {
  return (
    <div className="dd-body">
      {section.paragraphs.map((t) => (
        <Prose key={t} text={t} />
      ))}
      {section.bullets?.length ? <Bullets items={section.bullets} /> : null}
      {section.steps?.length ? <Bullets as="ol" items={section.steps} /> : null}
    </div>
  );
}

/** A fair "[tool] alternative" page: what the other tool does well, where GrowX differs, a table and who should pick which. No review markup. */
export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const page = getAlternative((await params).slug);
  if (!page) notFound();
  const path = `/alternatives/${page.slug}`;
  const posts = page.relatedPosts.map((s) => getPost(s)).filter((p): p is NonNullable<typeof p> => !!p);
  const features = page.relatedFeatures.map((s) => getFeaturePage(s)).filter((f): f is NonNullable<typeof f> => !!f);
  const others = alternativePages.filter((a) => a.slug !== page.slug);
  const updated = lastModifiedFor(path);
  const edgeLine = edgePendingLine(page.newer ?? GROWX_COLUMN_NEWER);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Alternatives", path: "/alternatives" },
            { name: `${page.name} alternative`, path },
          ]),
          webPageLd({ path, name: page.h1, description: page.description, extra: { mentions: { "@type": "Thing", name: page.name }, ...(updated ? { dateModified: updated } : {}) } }),
          faqLd(page.faq),
        ]}
      />

      <PageHero
        title={page.h1}
        actions={
          <>
            <CwsButton campaign={`alt-${page.slug}`} content="hero" size="lg">
              Add to Chrome, free
            </CwsButton>
            <LinkButton href="/signup" variant="secondary" size="lg">
              Try Premium free for {TRIAL_DAYS} days
            </LinkButton>
          </>
        }
      >
        <p className="font-semibold text-text">{page.answer}</p>
        <p className="mt-4">{page.lead}</p>
        {page.more ? (
          <p className="mt-4">
            <RichText text={page.more} />
          </p>
        ) : null}
        <p className="mt-4 text-sm text-muted">
          We make GrowX. {page.name} facts checked on <time dateTime={page.factsChecked}>{formatPostDate(page.factsChecked)}</time> on{" "}
          <a href={page.pricingUrl} target="_blank" rel="nofollow noopener" className="text-link">
            {page.site}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          .{" "}
          {updated ? (
            <>
              Last updated <time dateTime={updated}>{formatPostDate(updated)}</time>.{" "}
            </>
          ) : null}
          See{" "}
          <Link href="/alternatives" className="text-link">
            all comparisons
          </Link>
          .
        </p>
      </PageHero>

      {/* WHAT CAN'T WAIT (Tweet Hunter: what to do before it closes) */}
      {page.first ? (
        <Section className="bg-tint">
          <Container>
            <section className="split">
              <h2 className="dd-h2">{page.first.heading}</h2>
              <SectionBody section={page.first} />
            </section>
          </Container>
        </Section>
      ) : null}

      {/* RENEWALS, CANCELING, REFUNDS (only where the other tool's own terms were read) */}
      {page.billingTerms ? (
        <Section id="billing" className="scroll-mt-24 bg-tint">
          <Container>
            <SectionHeading title={page.billingTerms.heading}>{page.billingTerms.intro}</SectionHeading>
            <div className="mt-10">
              <ComparisonTable name={page.name} rows={page.billingTerms.rows} caption={`${page.name} and GrowX: renewals, canceling and refunds`} firstColumn="Billing" />
            </div>
            <p className="mt-4 text-sm text-text-2">
              Checked on <time dateTime={page.billingTerms.checked}>{formatPostDate(page.billingTerms.checked)}</time>. Sources:{" "}
              {page.billingTerms.sources.map((s, i) => (
                <span key={s.href}>
                  {i ? ", " : ""}
                  <a href={s.href} target="_blank" rel="nofollow noopener" className="text-link">
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </span>
              ))}
            </p>
          </Container>
        </Section>
      ) : null}

      {/* SHORT ANSWER + STRENGTHS */}
      <Section>
        <Container className="split-list">
          <section className="split">
            <h2 className="dd-h2">The short answer</h2>
            <div className="dd-body">
              {page.summary.map((t) => (
                <Prose key={t} text={t} />
              ))}
            </div>
          </section>
          <section className="split">
            <h2 className="dd-h2">{page.theyDoWellHeading ?? `What ${page.name} does well`}</h2>
            <div className="dd-body">
              <Bullets items={page.theyDoWell} />
            </div>
          </section>
          <section className="split">
            <h2 className="dd-h2">Where GrowX is different</h2>
            <div className="dd-body">
              <Bullets items={page.growxDiffers} />
            </div>
          </section>
        </Container>
      </Section>

      {/* TABLE */}
      <Section className="bg-tint">
        <Container>
          <SectionHeading title={`${page.name} vs GrowX`}>
            Every {page.name} fact below comes from its own site and help pages. Where they do not say, the table says &ldquo;Not listed on{" "}
            {page.site}&rdquo; rather than guess.
          </SectionHeading>
          <div className="mt-10">
            <ComparisonTable name={page.name} rows={page.table} caption={`${page.name} and GrowX compared`} />
          </div>
          <p className="mt-4 text-sm text-text-2">
            {page.name} facts checked on <time dateTime={page.factsChecked}>{formatPostDate(page.factsChecked)}</time>. {page.alsoRead ? "Sources" : "Source"}:{" "}
            <a href={page.pricingUrl} target="_blank" rel="nofollow noopener" className="text-link">
              {page.alsoRead ? page.site : `${page.name} pricing`}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            {page.alsoRead ? (
              <>
                {" "}and{" "}
                <a href={page.alsoRead.href} target="_blank" rel="nofollow noopener" className="text-link">
                  {page.alsoRead.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </>
            ) : null}
            . GrowX details from our{" "}
            <Link href="/whats-new" className="text-link">
              release notes
            </Link>{" "}
            and{" "}
            <Link href="/pricing" className="text-link">
              pricing
            </Link>
            .{edgeLine ? ` ${edgeLine}` : ""}
          </p>
          <p className="mt-4 text-text-2">
            <RichText text={X_FOLLOW_RISK_LINKED} />
          </p>
        </Container>
      </Section>

      {/* WHO SHOULD PICK WHICH */}
      <Section>
        <Container>
          <SectionHeading title="Who should pick which" />
          <div className="mt-10 grid overflow-clip rounded-3xl md:grid-cols-2">
            <div className="border border-hairline-strong p-7 max-md:rounded-t-3xl max-md:border-b-0 sm:p-9 md:rounded-l-3xl md:border-r-0">
              <h3 className="text-xl font-bold">{page.pickThemHeading ?? `When to choose ${page.name} instead`}</h3>
              <ul className="mt-5 space-y-3 text-text-2">
                {page.pickThem.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <IconCheck size={18} className="mt-1 shrink-0 text-muted" /> <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="on-ink bg-accent p-7 text-white sm:p-9">
              <h3 className="text-xl font-bold">When to choose GrowX</h3>
              <ul className="mt-5 space-y-3">
                {page.pickGrowx.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <IconCheck size={18} className="mt-1 shrink-0" /> <span>{t}</span>
                  </li>
                ))}
              </ul>
              <LinkButton href="/pricing" variant="white" className="mt-7">
                See GrowX plans
              </LinkButton>
            </div>
          </div>
        </Container>
      </Section>

      {/* DEEP DIVE */}
      <Section className="pt-0 sm:pt-0">
        <Container className="split-list">
          {page.sections.map((s) => (
            <section key={s.heading} className="split">
              <h2 className="dd-h2">{s.heading}</h2>
              <SectionBody section={s} />
            </section>
          ))}
        </Container>
      </Section>

      {/* FAQ */}
      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title={`${page.name} alternative: questions`} />
          <Faq items={page.faq} />
        </Container>
      </Section>

      {/* MORE */}
      <Section>
        <Container>
          <h2 className="text-2xl font-extrabold">GrowX features in this comparison</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {features.map((f) => (
              <li key={f.slug}>
                <FeatureLinkCard href={`/features/${f.slug}`} icon={f.icon} label={f.nav} blurb={f.blurb} />
              </li>
            ))}
          </ul>
          <h2 className="mt-14 text-2xl font-extrabold">Related guides</h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug} className="relative">
                <PostCard post={p} headingLevel="h3" />
              </li>
            ))}
          </ul>
          <h2 className="mt-14 text-2xl font-extrabold">More comparisons</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.slug}>
                <LinkButton href={`/alternatives/${o.slug}`} variant="secondary">
                  {o.name} alternative
                </LinkButton>
              </li>
            ))}
            <li>
              <LinkButton href="/alternatives" variant="ghost">
                All comparisons
              </LinkButton>
            </li>
          </ul>
        </Container>
      </Section>

      <CtaBand campaign={`alt-${page.slug}`} />
    </>
  );
}
