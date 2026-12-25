import Link from "next/link";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { PaceCards } from "@/components/conversion/pace-cards";
import { IconArrowRight, IconBroom, IconChart, IconMessage, IconPen, IconShield, IconSparkles, IconTarget } from "@/components/icons";
import { JsonLd, abs, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { IconBrowser } from "@/components/cws-link";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { LinkButton } from "@/components/ui/button";
import { stagger } from "@/components/motion/stagger";
import { StepRail } from "@/components/motion/step-rail";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { pageMetadata } from "@/lib/seo";
import { BROWSERS, CURRENT_VERSION, EXTENSION_KIND, INSTALL_FROM, SOFTWARE_REQUIREMENTS } from "@/config/site-facts";

export const metadata = pageMetadata({
  title: "How GrowX Works: Grow on X (Twitter) Step by Step",
  description:
    `How GrowX works in ${BROWSERS}: auto follow safely, schedule posts for your best times, reply early, read your analytics and clean up.`,
  path: "/how-it-works",
  defaultImage: false,
  keywords: ["how to grow on Twitter", "how GrowX works", "Twitter growth routine", "how X auto follow works", "X follow limits per day", "schedule tweets"],
});

const steps = [
  { icon: IconBrowser, name: "Install GrowX and sign in to X", text: `Add the free extension from ${INSTALL_FROM} and make sure you are signed in at x.com. It needs ${SOFTWARE_REQUIREMENTS}. GrowX works through your own browser session: it never asks for your X password and does not use X OAuth.` },
  { icon: IconSparkles, name: "Run the setup wizard", text: "Tell GrowX what your account is about and set simple daily goals for posts, replies and new followers. The wizard points you to the right pages; it takes a few minutes." },
  { icon: IconTarget, name: "Add sources and pick a pace", text: "Add accounts in your niche, or press Find sources for me. GrowX follows their newest followers first, then ranks everyone else by a follow-back score from 1 to 99. Pick a pace (Slow is free forever) and press Start." },
  { icon: IconShield, name: "GrowX follows at a careful, human pace", text: "One account at a time with random delays, breaks and rolling hourly and daily caps. It slows down by itself after any X warning, checks that follows stick and stops completely if X needs your attention." },
  { icon: IconPen, name: "Queue posts for your best times", text: "Write posts and threads with images, then post now, schedule or add them to your queue slots. GrowX learns your best time to post from your own posts and when your followers are active." },
  { icon: IconMessage, name: "Reply early to fresh posts", text: "The AI Reply Assistant lists fresh posts from big accounts in your niche, ranked by how fast they take off. Reply and like from GrowX, or let GrowX AI draft replies in your tone (Premium). You approve every reply." },
  { icon: IconChart, name: "Check your analytics every week", text: "See who followed you back and how fast, your Growth Score and the AI Growth Coach's next steps, every post's numbers, who followed and who unfollowed you, and which sources bring follow-backs. Keep what works and drop the rest." },
  { icon: IconBroom, name: "Clean up when you are ready", text: "Scan your following list for accounts that don't follow back or went quiet, review the results and unfollow the ones you pick at a safe pace." },
];

const practices = [
  { name: "Start with a few close sources", text: "Three to five accounts that closely match your audience are a good start. Not sure which ones? Press Find sources for me." },
  { name: "Start slow", text: "Use the free Slow pace, and turn on warm-up for a new or quiet account. Move up to Balanced (Premium) only once the account has a clean history." },
  { name: "Keep the defaults for a few days", text: "Leave the default filters and minimum score on at first. If the queue looks too noisy, raise the minimum score in small steps." },
  { name: "Give the autopilot a rhythm", text: "Active hours are off by default. Turn them on (08:00 to 23:30 by default) to keep following to the hours a real person is awake." },
  { name: "Stay well under X's limits", text: "X sets and changes its own limits and automation rules, and you are responsible for following them. The faster presets are for aged accounts, and the X Premium pace is only for accounts with X Premium." },
  { name: "Respect warnings", text: "If GrowX rests after a warning from X, let it rest. Do not restart at full speed." },
  { name: "Post and reply", text: "Keep a steady queue of posts and reply early to fresh posts in your niche. Following brings people to your profile, and what they find there decides whether they follow back." },
  { name: "Check your numbers weekly", text: "Once a week, look at Who followed back, the source leaderboard and your Growth Score. Keep the best sources and replace the weakest." },
  { name: "Unfollow slowly", text: "Run Cleanup after 7 to 14 days, and not on the same day as heavy following." },
];

const presets = [
  { name: "Slow", delay: "50-120 s", rest: "every 10 follows, 20 min", hourly: "14", daily: "~100", who: "Free forever; gentle on new or warming-up accounts" },
  { name: "Balanced", delay: "30-75 s", rest: "every 18 follows, 14 min", hourly: "28", daily: "~280", who: "Premium; recommended for most accounts" },
  { name: "Turbo", delay: "18-45 s", rest: "every 25 follows, 10 min", hourly: "40", daily: "~390", who: "Premium; aged accounts with a clean record" },
  { name: "X Premium pace", delay: "12-32 s", rest: "every 35 follows, 8 min", hourly: "60", daily: "~800", who: "Premium; accounts with X's own Premium subscription" },
];

const faqs = [
  { q: "How many people can GrowX follow per day?", a: "It depends on the pace: about 100 a day on Slow (free forever), and with Premium 280 on Balanced, 390 on Turbo and 800 on the X Premium pace, always within rolling hourly and daily caps. X allows roughly 400 follows a day on a normal account, so the higher presets are meant for aged accounts or accounts with X Premium." },
  { q: "Does GrowX work if I close the popup or the X tab?", a: "Yes. The engine runs in the extension's background service worker and keeps going until you press Stop. It uses an open x.com tab or a small pinned one, and resumes after Chrome restarts. Chrome itself needs to stay open." },
  { q: "Do scheduled posts go out when my computer is off?", a: "No. GrowX posts through your signed-in x.com tab in Chrome, so Chrome must be running. A post that is more than six hours late is never posted by itself: it waits for you as missed." },
  { q: "What happens if X shows a warning?", a: "GrowX backs off automatically: it lowers its limits and rests before continuing, and posting pauses too. If you are signed out, the account is locked or X issues repeated automation warnings, it stops completely and never clicks through a challenge." },
  { q: "Is my data uploaded anywhere?", a: "Your settings, sources, queue, posts, history and analytics are stored in your browser. GrowX talks to x.com for your account and does not upload your X data, and the tools in All Tools keep what they find in your browser too. GrowX AI runs on your computer by default; if you pick OpenAI with your own key, the text you ask about and, while Write like me is on, a few of your own posts go to OpenAI, never to GrowX. Anonymous usage counts are optional, and feature usage is shared only if you say yes; both can be switched off." },
  { q: "Does GrowX need my X password or API keys?", a: "No. It works through the X session already signed in to your browser. It does not ask for, see or store your X password and does not use X OAuth or X API keys." },
];

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "How it works", path: "/how-it-works" }]),
          webPageLd({ path: "/how-it-works", name: "How GrowX works", description: metadata.description as string, extra: dateModifiedFor("/how-it-works") }),
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: "Grow on X (Twitter) with GrowX, step by step",
            description: "Set up the GrowX extension, auto follow likely follow-backs at a safe pace, schedule posts for your best times, reply early and measure what works.",
            totalTime: "PT10M",
            tool: [{ "@type": "HowToTool", name: `GrowX ${EXTENSION_KIND}` }],
            step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text, url: `${abs("/how-it-works")}#step-${i + 1}` })),
          },
          faqLd(faqs),
        ]}
      />
      <PageHero eyebrow="How it works" title={<>Grow on X with GrowX, <span className="text-gradient">step by step.</span></>}>
        <p>From install to your weekly check-in: what the GrowX {EXTENSION_KIND} does for you, and the few minutes a day it leaves to you.</p>
        <LastUpdated path="/how-it-works" />
      </PageHero>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="The routine" title="Eight steps from setup to cleanup" />
          </div>
          <div>
            <StepRail
              orientation="vertical"
              steps={steps.map((s, i) => ({
                key: s.name,
                id: `step-${i + 1}`,
                marker: <s.icon size={20} />,
                content: (
                  <div className="reveal rounded-3xl border border-hairline bg-white p-6 shadow-hair" style={stagger(0)}>
                    <span className="font-mono text-xs font-semibold tabular-nums text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="mt-1.5 text-lg font-bold">{s.name}</h3>
                    <p className="mt-2 leading-relaxed text-text-2">{s.text}</p>
                  </div>
                ),
              }))}
            />
            <p className="mt-10 text-text-2">
              Want the details? Read{" "}
              <Link href="/features/twitter-auto-follow" className="link-draw font-semibold text-accent-ink">how GrowX auto follow works</Link>,{" "}
              <Link href="/blog/how-to-schedule-tweets" className="link-draw font-semibold text-accent-ink">how to schedule tweets</Link> or see every{" "}
              <Link href="/features" className="link-draw font-semibold text-accent-ink">feature</Link>.
            </p>
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <SectionHeading eyebrow="Best practices" title="Nine habits for growing safely" center>
            Practical tips for your first weeks with GrowX. They lower the risk, but no tool can promise zero risk on X.
          </SectionHeading>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {practices.map((p, i) => (
              <li key={p.name} className="reveal rounded-3xl border border-hairline bg-white p-6 shadow-hair" style={stagger(i % 3)}>
                <span className="font-mono text-xs font-semibold tabular-nums text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-1.5 text-lg font-bold">{p.name}</h3>
                <p className="mt-2 leading-relaxed text-text-2">{p.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="bg-surface-2">
        <Container>
          <SectionHeading eyebrow="Pacing" title="Four paces, one set of safety rules" center>
            Values from the current extension (v{CURRENT_VERSION}). Every preset adds occasional longer pauses, rolling caps and automatic slow-down.
          </SectionHeading>
          <div className="mt-12">
            <PaceCards />
          </div>
          <div className="reveal mt-6 overflow-x-auto rounded-3xl border border-hairline bg-white shadow-hair">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">GrowX pace presets</caption>
              <thead>
                <tr className="border-b border-hairline bg-surface-2">
                  {["Pace", "Delay between follows", "Break", "Per hour", "Per day", "Best for"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {presets.map((p) => (
                  <tr key={p.name} className="border-t border-hairline">
                    <th scope="row" className="px-4 py-3.5 font-bold text-accent-ink">{p.name}</th>
                    <td className="px-4 py-3.5">{p.delay}</td>
                    <td className="px-4 py-3.5">{p.rest}</td>
                    <td className="px-4 py-3.5 tabular-nums">{p.hourly}</td>
                    <td className="px-4 py-3.5 tabular-nums">{p.daily}</td>
                    <td className="px-4 py-3.5 text-text-2">{p.who}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-xs text-muted">Slow is free forever; Balanced, Turbo and X Premium are part of Premium and the 14-day trial. No tool can promise zero risk on X; you remain responsible for following X&apos;s rules.</p>
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="FAQ" title="How GrowX works: common questions">
              More questions? <Link href="/contact" className="link-draw font-semibold text-accent-ink">Contact support</Link>.
            </SectionHeading>
          </div>
          <div className="reveal"><Faq items={faqs} /></div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container className="flex flex-wrap justify-center gap-3">
          <LinkButton href="/features" variant="secondary">All features <IconArrowRight size={16} className="nudge" /></LinkButton>
          <LinkButton href="/pricing" variant="secondary">Pricing <IconArrowRight size={16} className="nudge" /></LinkButton>
        </Container>
      </Section>
      <CtaBand campaign="how-it-works" />
    </>
  );
}
