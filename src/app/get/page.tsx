import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { IconCheck } from "@/components/icons";
import { Screenshot } from "@/components/marketing/screenshot";
import { CwsButton } from "@/components/cws-link";
import { PhoneHandoff } from "@/components/phone-handoff";
import { TrustStrip } from "@/components/trust-strip";
import { Container, Eyebrow, Section, SectionHeading } from "@/components/ui/primitives";
import { AD_LANDING_PATH } from "@/config/nav";
import { TRIAL_DAYS } from "@/config/pricing";
import { EXTENSION_KIND, SOFTWARE_REQUIREMENTS } from "@/config/site-facts";
import { faqs } from "@/content/home-faqs";
import { pageMetadata } from "@/lib/seo";

/** Where ads land. Not indexed and not in the sitemap: the home page is the page for search. */
export const metadata = pageMetadata({
  title: "Add GrowX to Your Browser: Grow Your X (Twitter) Account",
  description:
    "GrowX is a free Chrome extension for X (Twitter): schedule posts, write with AI, see what works and follow people in your niche.",
  path: AD_LANDING_PATH,
  noindex: true,
});

const jobs = [
  { title: "Schedule posts and threads", text: "Write when you have time and queue posts for your best hours. The free plan holds 10 waiting posts." },
  { title: "Write with AI", text: `Draft posts, hooks and threads in your own voice with GrowX AI. Part of Premium, free to try for ${TRIAL_DAYS} days.` },
  { title: "See what works", text: "Who followed back, who unfollowed you, and which posts did best, in one dashboard." },
  { title: "Follow people in your niche", text: "Name a few accounts your audience follows. GrowX follows people from there one at a time, at a careful pace you choose." },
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
      <section className="track-edge track-straight">
        <Container className="grid items-center gap-x-14 gap-y-10 py-10 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div>
            <Eyebrow>{`Free ${EXTENSION_KIND} for X (Twitter)`}</Eyebrow>
            <h1 className="text-page font-extrabold">Grow your X account without doing it all by hand</h1>
            <p className="mt-5 text-lg leading-relaxed text-text-2">
              Schedule posts and threads, write with AI, see what works and follow people in your niche at a careful pace. All from one extension in your own browser.
            </p>
            <div className="mt-8 flex flex-col gap-3 pointer-coarse:hidden sm:flex-row">
              <CwsButton campaign="get" content="hero" size="lg">
                Add to Chrome, it&apos;s free
              </CwsButton>
            </div>
            <PhoneHandoff className="mt-8" />
            <TrustStrip campaign="get" className="mt-6" />
            <ul className="mt-5 space-y-2 font-medium text-text-2">
              {["Free plan forever", `${TRIAL_DAYS}-day Premium trial, no credit card`, "Never asks for your X password"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <IconCheck size={18} className="shrink-0 text-accent" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Screenshot
              edge
              src="/screens/overview-280.webp"
              alt="The GrowX dashboard: Growth Score 91, 42 of 100 follows done today, today's goals and the posts that go out next (demo data)"
              priority
              sizes="(min-width: 1024px) 56vw, 38rem"
            />
            <p className="mt-3 text-sm text-muted">Screenshot shows demo data.</p>
          </div>
        </Container>
      </section>

      <Section>
        <Container>
          <ul className="grid gap-x-16 gap-y-10 md:grid-cols-2">
            {jobs.map((j) => (
              <li key={j.title} className="border-t-[3px] border-accent pt-5">
                <h2 className="text-2xl font-extrabold">{j.title}</h2>
                <p className="mt-2.5 text-[1.0625rem] leading-relaxed text-text-2">{j.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container>
          <SectionHeading title="Running in about five minutes" />
          <ol className="steps steps-row mt-12">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-text-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Before you install" />
          <Faq items={faqs.filter((f) => QUESTIONS.includes(f.q))} />
        </Container>
      </Section>

      {/* Phones cannot install it: they already have the link to send above. */}
      <div className="pointer-coarse:hidden">
        <CtaBand campaign="get" signup={false} body={`GrowX is free to install and has a free plan. Try every Premium feature for ${TRIAL_DAYS} days, with no credit card.`} />
      </div>
    </>
  );
}
