import Link from "next/link";
import { FeatureLinkCard } from "@/components/features/feature-card";
import { FeatureGroups } from "@/components/feature-lists";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { IconChrome } from "@/components/icons";
import { JsonLd, abs, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { GROUP_DEMO } from "@/components/motion/demos/demo-map";
import { LazyDemo } from "@/components/motion/demos/lazy-demo";
import { ScrollSpy } from "@/components/motion/scroll-spy";
import { stagger } from "@/components/motion/stagger";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { featureGroups } from "@/config/features";
import { featureMenu } from "@/config/nav";
import { landingCard } from "@/content/landing";
import { CURRENT_VERSION } from "@/content/releases";
import { TRIAL_DAYS } from "@/config/pricing";
import { pageMetadata } from "@/lib/seo";

/** Illustrative demos for the sticky group column (lg only). */
/** Loaded in the browser at lg and up only, where the sticky column shows them. */
const groupDemos = Object.fromEntries(featureGroups.map((g) => [g.id, <LazyDemo key={g.id} name={GROUP_DEMO[g.id]} size="md" minWidth={1024} />]));

export const metadata = pageMetadata({
  title: "GrowX Features: Auto Follow, Scheduler, AI & Analytics",
  description:
    "Every GrowX feature: smart auto follow, X post scheduler, AI writer, AI Reply Assistant, analytics, unfollower tracker and cleanup. See what's free.",
  path: "/features", defaultImage: false,
  keywords: ["X growth tool features", "Twitter auto follow", "Twitter scheduler", "AI tweet writer", "Twitter analytics", "Twitter unfollower tracker", "Twitter unfollow tool"],
});

const faqs = [
  { q: "How do the GrowX features work together?", a: "They cover three jobs: choosing who to follow, tracking what works and cleaning up afterwards. Smart auto follow and List follow bring people to your profile, and AI Creator Studio keeps it active with scheduled posts, GrowX AI and fresh posts to reply to. Analytics shows who followed you back and which sources work, and Cleanup unfollows the accounts that never followed back, at a safe pace. In the extension they sit in Home, Grow, List follow, AI Creator Studio, Analytics, Cleanup and Settings." },
  { q: "Which GrowX features are free?", a: "The free plan includes auto follow at the Slow pace (about 100 a day, free forever), sources and core filters, scheduling with up to 10 posts waiting, best time to post, 52 templates, fresh posts to reply to, analytics for your latest 30 posts, who followed back, your Growth Score and the AI Growth Coach, 7 days of follower history, goals, List follow (50 at a time) and the cleanup scan with up to 200 unfollows per run." },
  { q: "What does Premium add?", a: "The Balanced, Turbo and X Premium paces, GrowX AI, unlimited scheduling, evergreen recycling and auto-plug, the smart score, more source types, advanced filters and list import, lists of up to 5,000 for List follow, full analytics with the weekly report, full follower history and quality, VIP alerts, bulk unfollow, automatic cleanup and a workspace per X account." },
  { q: `Can I try Premium before paying?`, a: `Yes. Every new GrowX account gets a free ${TRIAL_DAYS}-day trial of all Premium features as soon as it is created. No credit card is needed and nothing renews.` },
  { q: "Does GrowX work on Firefox, Edge or mobile?", a: "GrowX is a Chrome extension for desktop Chrome 116 or newer on Windows, macOS, Linux and ChromeOS. Other Chromium browsers may install Chrome extensions, but only Chrome is supported, and there is no mobile app." },
  { q: "Does GrowX post or reply by itself?", a: "Only what you schedule. Scheduled posts go out at the time you chose. Replies and likes from AI Creator Studio are only sent when you press the button, and GrowX never sends direct messages." },
];

export default function FeaturesPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Features", path: "/features" }]),
          webPageLd({ path: "/features", type: "CollectionPage", name: "GrowX features", description: "Every GrowX feature for growing on X (Twitter), grouped by job, with what is Free and what is Premium." }),
          {
            "@type": "ItemList",
            "@id": `${abs("/features")}#pages`,
            name: "GrowX features by job",
            itemListElement: featureMenu
              .flatMap((g) => g.items)
              .map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, url: abs(`/features/${it.slug}`) })),
          },
          faqLd(faqs),
        ]}
      />
      <PageHero
        eyebrow="Features"
        title={<>Every tool you need to <span className="text-gradient">grow on X.</span></>}
        actions={
          <>
            <CwsButton campaign="features" content="hero" size="lg" data-magnetic="6">
              <IconChrome size={20} /> Add to Chrome, free
            </CwsButton>
            <LinkButton href="/pricing" variant="secondary" size="lg">
              Compare plans
            </LinkButton>
          </>
        }
      >
        <p>
          Auto follow, List follow, a post scheduler, the GrowX AI writer, the AI Reply Assistant, analytics, an unfollower tracker and
          cleanup tools, grouped by the job you want done: everything in the GrowX Chrome extension, and what is Free versus Premium.{" "}
          <Link href="/whats-new" className="link-draw font-semibold text-accent-ink">
            What&apos;s new in {CURRENT_VERSION}
          </Link>
          .
        </p>
      </PageHero>

      {/* THE HUB: every landing page, grouped by the job it does (src/config/nav.ts featureMenu). */}
      <Section className="pb-12 sm:pb-16 lg:pb-16">
        <Container>
          <div className="space-y-12">
            {featureMenu.map((g) => (
              <section key={g.id} aria-labelledby={`job-${g.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <h2 id={`job-${g.id}`} className="text-2xl font-extrabold tracking-tight">
                    {g.label}
                  </h2>
                  <p className="text-text-2">{g.summary}</p>
                </div>
                <ul data-spotlight-group="" className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((it, i) => {
                    const c = landingCard(it.slug);
                    return c ? (
                      <li key={it.slug} className="reveal" style={stagger(i % 3)}>
                        <FeatureLinkCard href={c.href} icon={c.icon} label={it.label} blurb={c.blurb} />
                      </li>
                    ) : null;
                  })}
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
          <Container>
            <FeatureGroups demos={groupDemos} />
            <p className="mt-20 text-center text-text-2">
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
