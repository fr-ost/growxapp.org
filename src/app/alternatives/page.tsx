import Link from "next/link";
import { IntentLink } from "@/components/ui/intent-link";
import { PostCard, formatPostDate } from "@/components/blog";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { JsonLd, abs, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { TRIAL_DAYS, getTier } from "@/config/pricing";
import { BROWSERS, EXTENSION_KIND, SOFTWARE_REQUIREMENTS, edgePendingLine } from "@/config/site-facts";
import { alternativePages } from "@/content/alternatives";
import { getPost } from "@/content/posts";
import { pageMetadata } from "@/lib/seo";
import { byCard } from "@/config/payment-copy";

const checkedDates = alternativePages.map((a) => a.factsChecked).sort();

const description =
  "Compare GrowX with Circleboom, Tweet Hunter, Fedica, SocialDog, Typefully, Hypefury and PhantomBuster: prices, features and who should pick which.";

export const metadata = pageMetadata({
  title: "X (Twitter) Tool Alternatives: GrowX Compared",
  description,
  path: "/alternatives",
  defaultImage: false,
  keywords: [
    ...alternativePages.map((a) => `${a.name} alternative`),
    "Twitter tool alternatives",
    "X growth tool comparison",
    "GrowX",
  ],
});

const differences: { title: string; text: string }[] = [
  {
    title: "No X password, no X OAuth",
    text: "GrowX works inside the x.com tab you are already signed in to. It never asks for your X password, and your queue, history and analytics stay in your browser's storage on your computer.",
  },
  {
    title: "AI that runs on your computer",
    text: "GrowX AI (Premium) uses the AI model built into Chrome by default: no API key, no per-use fee, and your drafts are not sent to GrowX. If you prefer, pick OpenAI with your own API key. Without either, the buttons fall back to templates.",
  },
  {
    title: "Smart auto follow",
    text: "GrowX follows the newest followers of accounts in your niche, ranks everyone else by a follow-back score from 1 to 99 and works at a human pace with random delays, breaks and hourly and daily caps.",
  },
  {
    title: byCard("Prepaid, no subscription", "Card or crypto, your choice"),
    text: byCard(`A free plan forever, then Premium for 30 days, 365 days or lifetime, prepaid in crypto. Nothing renews by itself, and every Premium feature can be tried free for ${TRIAL_DAYS} days first.`, `A free plan forever, then Premium monthly, yearly or lifetime, by card (monthly and yearly renew until you cancel) or prepaid in crypto (never renews). Every Premium feature can be tried free for ${TRIAL_DAYS} days first.`),
  },
];

const faqs = [
  {
    q: "Which X tools does GrowX replace?",
    a: `GrowX covers scheduling posts and threads, AI writing, post analytics, an unfollower tracker, an AI Reply Assistant, cleanup and smart auto follow in one ${EXTENSION_KIND}. Many people still keep a separate writing app and use GrowX for growth.`,
  },
  {
    q: "What does GrowX not do that web apps do?",
    a: `Web apps post everything from their own servers. With GrowX, only single posts on Premium go out while your computer is off, sent by X's own scheduler. Threads, polls and the free plan need your browser running at the scheduled time. GrowX is also built only for X. It needs ${SOFTWARE_REQUIREMENTS}, and it has no phone app.`,
  },
  {
    q: "Are these comparisons fair?",
    a: 'We make GrowX, so we show where every fact comes from. We say what each tool does well, and we read every fact about another tool on its own site, on the day shown on the page. Where a site does not say, the table shows "Not listed on" and the name of that site. Each page links to the tool\'s own pricing page. Products change, so confirm the details there before you buy.',
  },
];

/** Hub for the "[tool] alternative" pages. */
export default function AlternativesPage() {
  const yearly = getTier("PRO_YEARLY");
  const edgeLine = edgePendingLine(["openAi", "xSchedule"]);
  const guides = ["typefully-vs-tweet-hunter", "best-twitter-growth-tools", "best-chrome-extensions-for-twitter", "twitter-analytics-tools"]
    .map((s) => getPost(s))
    .filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Alternatives", path: "/alternatives" },
          ]),
          webPageLd({
            path: "/alternatives",
            type: "CollectionPage",
            name: "GrowX compared with other X (Twitter) tools",
            description,
            extra: {
              mainEntity: {
                "@type": "ItemList",
                itemListElement: alternativePages.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/alternatives/${a.slug}`), name: `${a.name} alternative` })),
              },
            },
          }),
          faqLd(faqs),
        ]}
      />

      <PageHero
        title="Looking for an alternative? Compare GrowX."
        actions={
          <>
            <CwsButton campaign="alternatives" content="hero" size="lg">
              Add to Chrome, free
            </CwsButton>
            <LinkButton href="/pricing" variant="secondary" size="lg">
              See pricing
            </LinkButton>
          </>
        }
      >
        <p>
          Side-by-side comparisons of GrowX with popular X (Twitter) tools: what each one does well, where GrowX is different and who should pick
          which. We make GrowX, so every fact about another tool comes from its own site.
        </p>
      </PageHero>

      <Section>
        <Container>
          <SectionHeading title="Pick the tool you are comparing">
            {checkedDates[0] === checkedDates[checkedDates.length - 1]
              ? `Facts about every other tool were checked on its own site on ${formatPostDate(checkedDates[0])}. Each page links its source.`
              : `Facts about other tools were checked on their own sites between ${formatPostDate(checkedDates[0])} and ${formatPostDate(checkedDates[checkedDates.length - 1])}. Each page shows its own date and source.`}
          </SectionHeading>
          <ul className="mt-10 border-b border-hairline-strong">
            {alternativePages.map((a) => (
              <li key={a.slug} className="border-t border-hairline-strong">
                <IntentLink href={`/alternatives/${a.slug}`} className="group grid gap-x-16 gap-y-1 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  <h3 className="text-xl font-bold group-hover:text-accent-ink sm:text-2xl">{a.name} alternative</h3>
                  <p className="leading-relaxed text-text-2">{a.blurb}</p>
                </IntentLink>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[76ch] leading-relaxed text-text-2">
            Not sure which one fits? Our list of{" "}
            <Link href="/blog/circleboom-alternatives" className="text-link">
              Circleboom alternatives
            </Link>{" "}
            puts GrowX and the six tools you can still sign up for in one table: free plan, cheapest plan and what each tool does for you.
          </p>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="split-list">
          <section className="split">
            <div>
              <h2 className="dd-h2">What makes GrowX different</h2>
              <p className="mt-4 leading-relaxed text-text-2">
                Most X tools are web apps for writing and scheduling. GrowX is a {BROWSERS} extension that does the daily work of growing an account,
                with a scheduler and an AI writer built in. Four differences come up in every comparison:
              </p>
              {edgeLine ? <p className="mt-3 text-sm text-text-2">{edgeLine}</p> : null}
            </div>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {differences.map((d) => (
                <section key={d.title}>
                  <h3 className="text-lg font-bold">{d.title}</h3>
                  <p className="mt-2 leading-relaxed text-text-2">{d.text}</p>
                </section>
              ))}
            </div>
          </section>

          <section className="split">
            <h2 className="dd-h2">How to choose an X tool</h2>
            <div className="dd-body">
              <p>Four honest questions usually settle it:</p>
              <ol>
                <li>
                  <RichText text="**Is your problem writing or reach?** If drafting is hard, a writing-first app helps. If you write fine but few people see it, you need growth: following the right people, replying early and posting at your best times." />
                </li>
                <li>
                  <RichText text="**Do you post to several networks?** GrowX is built only for X. Tools that cover several networks fit people who publish the same ideas everywhere." />
                </li>
                <li>
                  <RichText text="**Must posts go out while your computer is off?** Web apps that post from their servers can. GrowX Premium can too for single posts, which X's own scheduler sends. Threads, polls and the free plan need your browser running at the time." />
                </li>
                <li>
                  <RichText
                    text={`**What does a year cost?** Compare a full year, not one month. GrowX has a free plan forever and yearly Premium is ${yearly.priceLabel}, ${byCard("prepaid with no automatic renewal", "by card (renews until you cancel) or prepaid in crypto with no automatic renewal")}. For other tools, check their current pricing pages.`}
                  />
                </li>
              </ol>
              <p>
                No tool can promise zero risk on X, and X does not allow automated following. Read{" "}
                <Link href="/features/twitter-auto-follow#does-x-allow-auto-follow" className="text-link">
                  what X allows
                </Link>{" "}
                before you turn on auto follow in any tool. GrowX slows down by itself after any warning from X and stops completely if your account needs
                attention. Start with the free Slow pace.
              </p>
            </div>
          </section>

          <section className="split">
            <h2 className="dd-h2">Try GrowX next to what you use now</h2>
            <div className="dd-body">
              <p>
                You don&apos;t have to switch everything at once. Install the free extension, keep your current tool for drafting, and add a few source
                accounts in your niche on the free Slow pace. Let only one tool post any given post, so nothing goes out twice.
              </p>
              <p>
                After two weeks, open Analytics: who followed you back, which topics and formats worked, your best time to post, and who followed or unfollowed you. Every Premium
                feature can be tried free for {TRIAL_DAYS} days, no credit card. See{" "}
                <Link href="/features" className="text-link">
                  all features
                </Link>{" "}
                and{" "}
                <Link href="/pricing" className="text-link">
                  pricing
                </Link>
                .
              </p>
            </div>
          </section>
        </Container>
      </Section>

      <Section>
        <Container>
          <h2 className="text-2xl font-extrabold">Comparison guides</h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {guides.map((p) => (
              <li key={p.slug} className="relative">
                <PostCard post={p} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Comparison questions" />
          <Faq items={faqs} />
        </Container>
      </Section>

      <CtaBand campaign="alternatives" />
    </>
  );
}
