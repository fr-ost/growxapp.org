import Link from "next/link";
import { CtaBand } from "@/components/home/cta-band";
import { IconChrome, IconEdge, IconXLogo } from "@/components/icons";
import { JsonLd, ORG_ID, breadcrumbLd, webPageLd } from "@/components/json-ld";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { ExternalButton, LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { X_PROFILE_URL, site } from "@/config/site";
import { BROWSERS, CURRENT_VERSION, HAS_EDGE, SOFTWARE_REQUIREMENTS, TRIAL_DAYS } from "@/config/site-facts";
import { storeClass } from "@/lib/edge-store";
import { pageMetadata } from "@/lib/seo";
import { CwsLink, EdgeLink } from "@/components/cws-link";

export const metadata = pageMetadata({
  title: "About GrowX: The X (Twitter) Growth Tool",
  description: `GrowX is an independent X (Twitter) growth tool for ${BROWSERS} by ${site.author}: careful pacing, private by design, free to start.`,
  path: "/about",
  defaultImage: false,
  keywords: ["about GrowX", "GrowX developer", "Shahriar Ahmed", "X growth Chrome extension developer"],
});

const principles = [
  { title: "Safety first", text: "Random delays, breaks, rolling caps, a posting cap and automatic slow-down are built in. When X shows a warning, GrowX backs off instead of pushing through." },
  { title: "Private by design", text: "Your settings, queue, posts and analytics live in your browser, and GrowX AI runs on your computer unless you choose OpenAI with your own key. GrowX uses your own x.com session, never asks for your X password and does not upload your X data." },
  { title: "Quality over volume", text: "Source targeting, hard filters and a 1-99 follow-back score aim your effort at relevant, active people rather than at the biggest possible number." },
  { title: "Honest claims", text: "No fake testimonials, user counts or guaranteed results. Prices, trial length and payment methods are stated plainly on the pricing page." },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }]),
          webPageLd({ path: "/about", type: "AboutPage", name: "About GrowX", description: `GrowX is an independent X (Twitter) growth tool for ${BROWSERS} by ${site.author}.`, about: false, extra: { mainEntity: { "@id": ORG_ID }, ...dateModifiedFor("/about") } }),
        ]}
      />
      <PageHero title="Growth tools built for careful people.">
        <p>{site.definition} It is independent, designed and developed by {site.author}. It runs in {SOFTWARE_REQUIREMENTS}.</p>
        <p className="mt-3 text-base">{site.disambiguation}</p>
        <LastUpdated path="/about" />
      </PageHero>

      <Section>
        <Container className="split">
          <h2 className="text-section font-extrabold">Why GrowX exists</h2>
          <div className="dd-body">
            <p>
              Growing an audience on X means a lot of repetitive work: finding relevant people, following them without hitting limits,
              posting at the right times, replying early, remembering who followed back and cleaning up later. Most people juggle several
              tools for that, and many auto follow tools simply go as fast as possible, which puts accounts at risk. GrowX takes the
              opposite approach:{" "}
              <strong className="font-semibold text-text">one simple extension that acts like a careful person, measures results and stops when X says stop</strong>.
            </p>
            <p>
              It started as an auto follow engine with source targeting, a follow-back score and cleanup tools. Over time it became a
              complete growth tool: a post and thread scheduler, the GrowX AI writer that runs on your computer by default and writes in
              your own voice and language, post analytics, an unfollower tracker, List follow for following exactly the accounts on your own
              list, and the AI Reply Assistant, which drafts replies in your tone that you approve. Today, in version {CURRENT_VERSION}, it also has AI Creator Studio, Analytics with who
              followed you back, a Growth Score and an AI Growth Coach, and All Tools: twelve tools in one place to see what X held back, watch accounts, monitor
              mentions, clean up followers, delete old posts, export lists and pick giveaway winners, each going through the same safety
              engine. This website adds free accounts, a {TRIAL_DAYS}-day Premium trial and paid plans, while a useful free plan stays free. The
              full history is on <Link href="/whats-new" className="text-link">What&apos;s new</Link>, and you can see{" "}
              <Link href="/featured" className="text-link">where GrowX has been featured</Link>. To see it at work for one kind of account, such
              as a new one, pick from the <Link href="/use-cases" className="text-link">use cases</Link>.
            </p>
            <p>
              If you like GrowX and want to recommend it, the free <Link href="/earn" className="text-link">GrowX affiliate program</Link> pays you a
              commission when people who sign up with your link buy Premium.
            </p>
            <p className="rounded-2xl bg-tint px-5 py-4 text-base leading-7">
              GrowX is <strong className="text-text">not affiliated with, endorsed by or sponsored by X Corp</strong>. It acts on your
              account at your request, and you are responsible for following X&apos;s rules.
            </p>
          </div>
        </Container>
      </Section>

      <Section className="on-ink bg-ink text-white">
        <Container>
          <h2 className="text-section font-extrabold">What we build by</h2>
          <ul className="mt-11 grid gap-x-16 gap-y-10 sm:grid-cols-2">
            {principles.map((p) => (
              <li key={p.title} className="border-t-[3px] border-lane-1 pt-5">
                <h3 className="text-xl font-bold">{p.title}</h3>
                <p className="mt-2.5 leading-relaxed text-white/80">{p.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <SectionHeading title={`Built by ${site.author}`}>
              GrowX is designed, developed and supported by {site.author}. Feature requests and bug reports go straight to the developer.
            </SectionHeading>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/contact">Contact support</LinkButton>
              <ExternalButton href={site.authorUrl} variant="secondary">Developer website</ExternalButton>
            </div>
          </div>
          <div className="border-t-[3px] border-accent pt-5">
            <h3 className="text-xl font-bold">Where to go next</h3>
            <ul className="mt-4 space-y-3 [&_a]:font-semibold [&_a]:text-accent-ink [&_a:hover]:underline [&_a]:underline-offset-4">
              {[
                { href: "/how-it-works", label: "How GrowX works" },
                { href: "/features", label: "Features and Free vs Premium" },
                { href: "/blog", label: "Guides and roadmap (blog)" },
                { href: "/pricing", label: "Pricing" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
              <li className={storeClass.chrome}>
                <CwsLink campaign="about" content="inline-cta" className="inline-flex items-center gap-2">
                  <IconChrome size={16} /> <span>Chrome Web Store</span>
                </CwsLink>
              </li>
              {HAS_EDGE ? (
                <li className={storeClass.edge}>
                  <EdgeLink campaign="about" content="inline-cta" className="inline-flex items-center gap-2">
                    <IconEdge size={16} /> <span>Microsoft Edge Add-ons</span>
                  </EdgeLink>
                </li>
              ) : null}
              {X_PROFILE_URL ? (
                <li>
                  <a href={X_PROFILE_URL} target="_blank" rel="me noopener" className="inline-flex items-center gap-2">
                    <IconXLogo size={14} /> <span>GrowX on X ({site.profiles.x})</span>
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </Container>
      </Section>
      <CtaBand campaign="about" />
    </>
  );
}
