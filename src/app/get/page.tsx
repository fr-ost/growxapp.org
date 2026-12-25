import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { IconCalendar, IconChart, IconCheck, IconChrome, IconSparkles, IconTarget } from "@/components/icons";
import { Screenshot } from "@/components/marketing/screenshot";
import { CwsButton } from "@/components/cws-link";
import { PhoneHandoff } from "@/components/phone-handoff";
import { TrustStrip } from "@/components/trust-strip";
import { Container, IconBubble, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { AD_LANDING_PATH } from "@/config/nav";
import { TRIAL_DAYS } from "@/config/pricing";
import { EXTENSION_KIND, SOFTWARE_REQUIREMENTS } from "@/config/site-facts";
import { faqs } from "@/content/home-faqs";
import { pageMetadata } from "@/lib/seo";

/** Where ads land. Not indexed and not in the sitemap: the home page is the page for search. */
export const metadata = pageMetadata({
  title: "Add GrowX to Chrome: Grow Your X (Twitter) Account",
  description:
    "GrowX is a free Chrome extension for X (Twitter): schedule posts, write with AI, see what works and follow people in your niche.",
  path: AD_LANDING_PATH,
  noindex: true,
});

const jobs = [
  { icon: IconCalendar, title: "Schedule posts and threads", text: "Write when you have time and queue posts for your best hours. The free plan holds 10 waiting posts." },
  { icon: IconSparkles, title: "Write with AI", text: `Draft posts, hooks and threads in your own voice with GrowX AI. Part of Premium, free to try for ${TRIAL_DAYS} days.` },
  { icon: IconChart, title: "See what works", text: "Who followed back, who unfollowed you, and which posts did best, in one dashboard." },
  { icon: IconTarget, title: "Follow people in your niche", text: "Name a few accounts your audience follows. GrowX follows people from there one at a time, at a careful pace you choose." },
];

const steps = [
  { title: "Add GrowX to your browser", text: `Press the button and confirm in the store. GrowX runs in ${SOFTWARE_REQUIREMENTS}.` },
  { title: "Open it while signed in to X", text: "GrowX works in your own x.com session. It never asks for your X password." },
  { title: "Follow the short setup", text: "Pick a few accounts in your niche, keep the free Slow pace and press Start." },
];

const QUESTIONS = ["Is GrowX free?", "Do I need to give GrowX my X password?", "Is it safe for my X account?", "How much is Premium?"];

export default function GetPage() {
  return (
    <>
      <PageHero
        eyebrow={`Free ${EXTENSION_KIND} for X (Twitter)`}
        title="Grow your X account without doing it all by hand"
        actions={
          <div className="flex flex-col justify-center gap-3 pointer-coarse:hidden sm:flex-row">
            <CwsButton campaign="get" content="hero" size="lg" data-magnetic="6">
              <IconChrome size={20} /> Add to Chrome, it&apos;s free
            </CwsButton>
          </div>
        }
      >
        <p>Schedule posts and threads, write with AI, see what works and follow people in your niche at a careful pace. All from one extension in your own browser.</p>
      </PageHero>

      <Section className="pt-8 sm:pt-10">
        <Container>
          <PhoneHandoff className="mb-8" />
          <TrustStrip campaign="get" className="flex justify-center text-center" />
          <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-text-2">
            {["Free plan forever", `${TRIAL_DAYS}-day Premium trial, no credit card`, "Never asks for your X password"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <IconCheck size={16} className="text-accent" /> {t}
              </li>
            ))}
          </ul>
          <Screenshot
            className="mx-auto mt-10 max-w-5xl"
            src="/screens/overview-251.webp"
            alt="GrowX dashboard: today's follows and goals, posts up next on X and this week's numbers (demo data)"
            priority
            sizes="(min-width: 1280px) 1024px, 100vw"
          />
          <p className="mt-3 text-center text-xs text-muted">Screenshot shows demo data.</p>
          <ul className="mt-14 grid gap-5 md:grid-cols-2">
            {jobs.map((j) => (
              <li key={j.title} className="rounded-3xl border border-hairline bg-white p-7 shadow-[var(--shadow-hair)]">
                <IconBubble>
                  <j.icon size={20} />
                </IconBubble>
                <h2 className="mt-5 text-lg font-bold">{j.title}</h2>
                <p className="mt-2 leading-relaxed text-text-2">{j.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="bg-surface-2">
        <Container className="max-w-3xl">
          <SectionHeading title="Running in about five minutes" center />
          <ol className="mt-10 space-y-4">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4 rounded-3xl border border-hairline bg-white p-5 shadow-hair">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-mono text-sm font-bold text-white">{i + 1}</span>
                <span>
                  <span className="block font-bold">{s.title}</span>
                  <span className="mt-1 block text-text-2">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <SectionHeading title="Before you install" center />
          <div className="mt-10">
            <Faq items={faqs.filter((f) => QUESTIONS.includes(f.q))} />
          </div>
        </Container>
      </Section>

      {/* Phones cannot install it: they already have the link to send above. */}
      <div className="pointer-coarse:hidden">
        <CtaBand campaign="get" signup={false} body={`GrowX is free to install and has a free plan. Try every Premium feature for ${TRIAL_DAYS} days, with no credit card.`} />
      </div>
    </>
  );
}
