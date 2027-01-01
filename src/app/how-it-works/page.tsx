import Link from "next/link";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { JsonLd, abs, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { LastUpdated, dateModifiedFor } from "@/components/last-updated";
import { LinkButton } from "@/components/ui/button";
import { Screenshot } from "@/components/marketing/screenshot";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { PACE_PRESETS } from "@/config/paces";
import { pageMetadata } from "@/lib/seo";
import { BROWSERS, CURRENT_VERSION, EXTENSION_KIND, INSTALL_FROM, OFFLINE_POSTS_ANSWER, SOFTWARE_REQUIREMENTS } from "@/config/site-facts";

export const metadata = pageMetadata({
  title: "How GrowX Works: Grow on X (Twitter) Step by Step",
  description:
    `How GrowX works in ${BROWSERS}: auto follow at a human pace, schedule posts for your best times, reply early, read your analytics and clean up.`,
  path: "/how-it-works",
  defaultImage: false,
  keywords: ["how to grow on Twitter", "how GrowX works", "Twitter growth routine", "how X auto follow works", "X follow limits per day", "schedule tweets"],
});

const steps: { name: string; text: string; picture?: { src: string; alt: string } }[] = [
  { name: "Install GrowX and sign in to X", text: `Add the free extension from ${INSTALL_FROM} and make sure you are signed in at x.com. It needs ${SOFTWARE_REQUIREMENTS}. GrowX works through your own browser session: it never asks for your X password and does not use X OAuth.` },
  { name: "Run the setup wizard", text: "Tell GrowX what your account is about and set simple daily goals for posts, replies and new followers. The wizard points you to the right pages; it takes a few minutes." },
  { name: "Add sources and pick a pace", text: "Add accounts in your niche, or press Find sources for me. GrowX follows their newest followers first, then ranks everyone else by a follow-back score from 1 to 99. Pick a pace (Slow is free forever) and press Start.",
    picture: { src: "/screens/grow-280.webp", alt: "The GrowX Grow page: autopilot running at the Slow pace, with the next follow in 48 seconds and the faster paces to choose from (demo data)" } },
  { name: "GrowX follows at a careful, human pace", text: "One account at a time with random delays, breaks and rolling hourly and daily caps. It slows down by itself after any X warning, checks that follows stick and stops completely if X needs your attention." },
  { name: "Queue posts for your best times", text: "Write posts and threads with images, then post now, schedule or add them to your queue slots. GrowX learns your best time to post from your own posts and when your followers are active.",
    picture: { src: "/screens/calendar-280.webp", alt: "The GrowX queue: eight waiting posts, the next one first, listed by day (demo data)" } },
  { name: "Reply early to fresh posts", text: "The AI Reply Assistant lists fresh posts from big accounts in your niche, ranked by how fast they take off. Reply and like from GrowX, or let GrowX AI draft replies in your tone (Premium). You approve every reply.",
    picture: { src: "/screens/ai-reply-264.webp", alt: "The AI Reply Assistant settings in GrowX: tone, length and approach of the replies, and the button Draft replies for all (demo data)" } },
  { name: "Check your analytics every week", text: "See who followed you back and how fast, your Growth Score and the AI Growth Coach's next steps, every post's numbers, who followed and who unfollowed you, and which sources bring follow-backs. Keep what works and drop the rest.",
    picture: { src: "/screens/analytics-280.webp", alt: "GrowX Analytics: a heat map of the best times to post, and which kinds of posts work best (demo data)" } },
  { name: "Clean up when you are ready", text: "Scan your following list for accounts that don't follow back or went quiet, review the results and unfollow the ones you pick at a careful pace.",
    picture: { src: "/screens/cleanup-280.webp", alt: "The GrowX Cleanup page: accounts that don't follow back and inactive ones, with four selected to review and unfollow (demo data)" } },
];

const practices = [
  { name: "Start with a few close sources", text: "Three to five accounts that closely match your audience are a good start. Not sure which ones? Press Find sources for me." },
  { name: "Start slow", text: "Use the free Slow pace, and turn on warm-up for a new or quiet account. Move up to Balanced (Premium) only once the account has a clean history." },
  { name: "Keep the defaults for a few days", text: "Leave the default filters and minimum score on at first. If the queue looks too noisy, raise the minimum score in small steps." },
  { name: "Give the autopilot a rhythm", text: "Active hours are off by default. Turn them on (08:00 to 23:30 by default) to keep following to the hours a real person is awake." },
  { name: "Stay well under X's limits", text: "X's Help Center gives a technical limit of 400 follows a day. X can change its limits and automation rules, and you are responsible for following them. The faster presets are for aged accounts, and the X Premium pace is only for accounts with X Premium." },
  { name: "Respect warnings", text: "If GrowX rests after a warning from X, let it rest. Do not restart at full speed." },
  { name: "Post and reply", text: "Keep a steady queue of posts and reply early to fresh posts in your niche. Following brings people to your profile, and what they find there decides whether they follow back." },
  { name: "Check your numbers weekly", text: "Once a week, look at Who followed back, the source leaderboard and your Growth Score. Keep the best sources and replace the weakest." },
  { name: "Unfollow slowly", text: "Run Cleanup after 7 to 14 days, and not on the same day as heavy following." },
];

const faqs = [
  { q: "How many people can GrowX follow per day?", a: "It depends on the pace: about 100 a day on Slow (free forever), and with Premium 280 on Balanced, 390 on Turbo and 800 on the X Premium pace, always within rolling hourly and daily caps. X's Help Center gives a technical limit of 400 follows a day and does not allow automated following at any pace, so a faster preset means more risk. The higher ones are only for aged accounts or accounts with X Premium." },
  { q: "Does GrowX work if I close the popup or the X tab?", a: "Yes. The engine runs in the extension's background service worker and keeps going until you press Stop. It uses an open x.com tab or a small pinned one, and resumes after Chrome restarts. Chrome itself needs to stay open." },
  { q: "Do scheduled posts go out when my computer is off?", a: OFFLINE_POSTS_ANSWER },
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
            description: "Set up the GrowX extension, auto follow likely follow-backs at a human pace, schedule posts for your best times, reply early and measure what works.",
            totalTime: "PT10M",
            tool: [{ "@type": "HowToTool", name: `GrowX ${EXTENSION_KIND}` }],
            step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text, url: `${abs("/how-it-works")}#step-${i + 1}` })),
          },
          faqLd(faqs),
        ]}
      />
      <PageHero title="Grow on X with GrowX, step by step.">
        <p>From install to your weekly check-in: what the GrowX {EXTENSION_KIND} does for you, and the few minutes a day it leaves to you.</p>
        <LastUpdated path="/how-it-works" />
      </PageHero>

      <Section>
        <Container>
          <SectionHeading title="Eight steps from setup to cleanup" />
          <ol className="steps mt-12">
            {steps.map((s, i) => (
              <li key={s.name} id={`step-${i + 1}`} className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                <span aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="pt-2 text-xl font-bold">{s.name}</h3>
                  <p className="mt-3 text-[1.0625rem] leading-relaxed text-text-2">{s.text}</p>
                </div>
                {s.picture ? <Screenshot src={s.picture.src} alt={s.picture.alt} sizes="(min-width: 1024px) 560px, 88vw" /> : null}
              </li>
            ))}
          </ol>
          <p className="mt-14 text-lg text-text-2">
            Want the details? Read{" "}
            <Link href="/features/twitter-auto-follow" className="text-link">how GrowX auto follow works</Link>,{" "}
            <Link href="/blog/how-to-schedule-tweets" className="text-link">how to schedule tweets</Link> or see every{" "}
            <Link href="/features" className="text-link">feature</Link>. For settings that fit a new account, crypto, or creators and founders,
            open the <Link href="/use-cases" className="text-link">use cases</Link>.
          </p>
        </Container>
      </Section>

      <Section className="on-ink bg-ink text-white">
        <Container>
          <div className="max-w-2xl">
            <h2 className="text-section font-extrabold">Four paces, one set of safety rules</h2>
            <p className="mt-4 text-lg leading-relaxed text-white/80">
              Values from the current extension (v{CURRENT_VERSION}). Every pace adds occasional longer pauses, rolling caps and automatic slow-down.
            </p>
          </div>
          <div className="mt-10">
            <table className="lanes-table lanes-stack">
              <caption className="sr-only">The four follow paces of GrowX</caption>
              <thead>
                <tr>
                  <th scope="col">Pace</th>
                  <th scope="col">Seconds between follows</th>
                  <th scope="col">Break</th>
                  <th scope="col">Follows an hour</th>
                  <th scope="col">Follows a day, about</th>
                  <th scope="col" className="md:max-lg:hidden">Best for</th>
                </tr>
              </thead>
              <tbody>
                {PACE_PRESETS.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">
                      {p.name} <span>{p.premium ? "Premium" : "Free forever"}</span>
                    </th>
                    <td data-label="Seconds between follows">
                      {p.delay[0]} to {p.delay[1]}
                    </td>
                    <td data-label="Break">
                      {p.restMinutes} min every {p.restEvery} follows
                    </td>
                    <td data-label="Follows an hour">{p.perHour}</td>
                    <td data-label="Follows a day, about">{p.perDay}</td>
                    <td data-label="Best for" className="md:max-lg:hidden">
                      <span className="block whitespace-normal font-medium">{p.note}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 max-w-3xl leading-relaxed text-white/80">
            Slow is free forever; Balanced, Turbo and X Premium are part of Premium and the 14-day trial. The X Premium pace is only for accounts with X&apos;s own
            Premium subscription. No tool can promise zero risk on X; you remain responsible for following X&apos;s rules.
          </p>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading title="Nine habits for careful growth">
            Practical tips for your first weeks with GrowX. They lower the risk, but no tool can promise zero risk on X.
          </SectionHeading>
          <ul className="mt-11 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {practices.map((p) => (
              <li key={p.name} className="border-t-[3px] border-accent pt-4">
                <h3 className="text-lg font-bold">{p.name}</h3>
                <p className="mt-2 leading-relaxed text-text-2">{p.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <SectionHeading title="How GrowX works: common questions">
              More questions? <Link href="/contact" className="text-link">Contact support</Link>.
            </SectionHeading>
            <div className="mt-7 flex flex-wrap gap-3">
              <LinkButton href="/features" variant="secondary">All features</LinkButton>
              <LinkButton href="/pricing" variant="secondary">Pricing</LinkButton>
            </div>
          </div>
          <Faq items={faqs} />
        </Container>
      </Section>
      <CtaBand campaign="how-it-works" />
    </>
  );
}
