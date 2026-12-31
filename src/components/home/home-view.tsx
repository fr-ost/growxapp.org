"use client";

import Link from "next/link";
import { PostCardView, type PostSummary } from "@/components/blog/post-card";
import { CtaBand } from "@/components/home/cta-band";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { PopularTools } from "@/components/home/popular-tools";
import { alsoInGrowX, featureRows } from "@/components/home/features";
import { IconCheck } from "@/components/icons";
import { PACE_PRESETS } from "@/config/paces";
import { Kbd } from "@/components/motion/kbd";
import { Screenshot } from "@/components/marketing/screenshot";
import { Testimonials } from "@/components/testimonials";
import { LinkButton } from "@/components/ui/button";
import { IntentLink } from "@/components/ui/intent-link";
import { Container, Section, SectionHeading } from "@/components/ui/primitives";
import { toolNav } from "@/config/nav";
import { getTier, TRIAL_DAYS } from "@/config/pricing";
import { APP_LANGUAGE_COUNT, PRICES } from "@/config/site-facts";
import { faqs } from "@/content/home-faqs";

const steps = [
  { title: "Add GrowX to your browser", body: "Install the free extension. It works inside your own x.com session and never asks for your X password." },
  { title: "Add sources, pick a pace", body: "Name a few accounts in your niche, or let GrowX find them. Pick a pace (Slow is free forever) and press Start." },
  { title: "Post, reply and measure", body: "Queue a few posts for your best times, reply early to fresh posts and see what brings followers." },
];

const safety = [
  "Random delays and regular breaks",
  "Rolling hourly and daily caps",
  "Optional active hours and warm-up",
  "Slows down by itself after any X warning",
  "Checks that follows really stick",
  "Posting cap and gap between posts",
  "Runs in the background, resumes after restarts",
  "Emergency stop from any tab",
];

const privacy = [
  { title: "No X password", body: "GrowX works in the x.com session already signed in to Chrome. No password, no X OAuth." },
  { title: "Stored in your browser", body: "Your queue, history, posts and analytics live in Chrome's storage on your computer. Export a backup any time." },
  { title: "AI on your computer", body: "GrowX AI uses the model built into Chrome by default, with no API key. Prefer OpenAI? Add your own key. Your drafts are never sent to GrowX." },
];

const free = ["Slow auto follow, about 100 a day", "Schedule up to 10 posts at a time", "Who followed back and your Growth Score", "Who unfollowed you (7 days)", "Fresh posts to reply to, cleanup scan"];
const premium = ["Everything in Free", "Balanced, Turbo and X Premium paces", "GrowX AI writer, AI replies, unlimited scheduling", "Full analytics, weekly report, follower quality", "Bulk unfollow and automatic cleanup"];

function Ticks({ items, className = "", tick = "text-accent" }: { items: readonly string[]; className?: string; tick?: string }) {
  return (
    <ul className={className}>
      {items.map((t) => (
        <li key={t} className="flex gap-2.5">
          <IconCheck size={18} className={`mt-[0.2em] shrink-0 ${tick}`} /> <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The home page body. A client component with plain-data props (like PostCardView and FeatureBody): the server still
 * renders all of it into the HTML, but the inline hydration data carries three small props instead of a second copy
 * of the whole rendered page. Only the JSON-LD stays on the server (src/app/page.tsx).
 */
export function HomeView({ posts, release, definition }: { posts: PostSummary[]; release: { version: string; title: string }; definition: string }) {
  return (
    <>
      <Hero
        definition={definition}
        news={
          <p>
            <Link href="/whats-new" className="text-link">
              New in {release.version}: {release.title}
            </Link>
          </p>
        }
      />

      {/* WHAT IT DOES: the dashboard, then one row per job. Every picture runs off the right edge of the screen, like the lanes. */}
      <Section>
        <Container>
          <SectionHeading title="Seven growth tools. One simple dashboard.">
            Stop juggling a follow tool, a scheduler, an analytics app and a tweet deleter. GrowX does the daily work of growing on X in one place.
          </SectionHeading>
          <Screenshot
            src="/screens/overview-280.webp"
            alt="The GrowX dashboard: 42 of 100 follows done today, a Growth Score of 91, a 13-day streak, the next posts on X and this week's new followers (demo data)"
            sizes="(min-width: 1240px) 1184px, 100vw"
            className="mt-10 max-sm:rounded-2xl"
          />
          <p className="mt-3 text-sm text-muted">All pictures of GrowX show demo data.</p>
        </Container>
      </Section>
      {featureRows.map((r) => (
        <Section key={r.title} far={r.far} className="overflow-clip pt-0 sm:pt-0">
          <Container className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div>
              <h3 className="font-display text-[1.625rem] font-extrabold leading-[1.12] sm:text-[2.125rem]">{r.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-text-2">{r.body}</p>
              <Ticks items={r.points} className="mt-5 space-y-2.5 text-text-2" />
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                {r.links.map((l) => (
                  <IntentLink key={l.href} href={l.href} className="text-link">
                    {l.label}
                  </IntentLink>
                ))}
              </p>
            </div>
            <Screenshot edge src={r.image} alt={r.alt} sizes="(min-width: 1024px) 58vw, 38rem" />
          </Container>
        </Section>
      ))}
      <Section far={[1750, 900, 560]} className="pt-0 sm:pt-0">
        <Container>
          <h2 className="text-2xl font-extrabold sm:text-3xl">Also in GrowX</h2>
          <ul className="mt-8 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {alsoInGrowX.map((t) => (
              <li key={t.title} className="border-t-[3px] border-accent pt-4">
                <h3 className="font-bold">
                  <IntentLink href={t.href} className="hover:text-accent-ink hover:underline underline-offset-4">
                    {t.title}
                  </IntentLink>
                </h3>
                {t.since ? <p className="mt-0.5 text-sm font-medium text-accent-ink">{t.since}</p> : null}
                <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-text-2">{t.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-3xl leading-relaxed text-text-2">
            And the small things: post check, polls and CSV scheduling, evergreen posts, an audience report, a command palette (Ctrl + K), daily goals and
            streaks, a workspace for each X account, dark mode and 8 colour themes, Chrome sync, backups, and the extension itself in {APP_LANGUAGE_COUNT} languages.{" "}
            <Link href="/features" className="text-link">
              See all features
            </Link>
          </p>
        </Container>
      </Section>

      <Testimonials />

      {/* SAFETY: the paces as four straight lanes */}
      <Section far={[1000, 730, 500]} className="on-ink bg-ink text-white" aria-labelledby="safety-title">
        <Container className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 id="safety-title" className="text-section font-extrabold">
              Paced like a careful person, not a bot
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/80">
              GrowX respects the limits X signals. When X shows a warning it backs off by itself, and it stops completely when your account needs your
              attention. It never clicks through a challenge.
            </p>
            <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2 font-semibold">
              Emergency stop: <Kbd tone="ink">Alt</Kbd> + <Kbd tone="ink">Shift</Kbd> + <Kbd tone="ink">S</Kbd>
            </p>
            <p className="mt-6 text-white/80">No tool can promise zero risk. Start with the free Slow pace.</p>
          </div>
          <div>
            <table className="lanes-table">
              <thead>
                <tr>
                  <th scope="col">Pace</th>
                  <th scope="col">Seconds between follows</th>
                  <th scope="col" className="max-sm:hidden">Follows an hour</th>
                  <th scope="col">Follows a day, about</th>
                </tr>
              </thead>
              <tbody>
                {PACE_PRESETS.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">
                      {p.name} <span>{p.premium ? "Premium" : "Free forever"}</span>
                    </th>
                    <td>
                      {p.delay[0]} to {p.delay[1]}
                    </td>
                    <td className="max-sm:hidden">{p.perHour}</td>
                    <td>{p.perDay}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Ticks items={safety} tick="text-accent-on-ink" className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2" />
          </div>
        </Container>
      </Section>

      {/* HOW IT WORKS */}
      <Section far={[690, 480, 430]}>
        <Container>
          <SectionHeading title="Set up in five minutes">A setup wizard walks you through it. After that, GrowX works in the background.</SectionHeading>
          <ol className="steps steps-row mt-12">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-text-2">{s.body}</p>
              </li>
            ))}
          </ol>
          <LinkButton href="/how-it-works" variant="secondary" className="mt-10">
            See the full walkthrough
          </LinkButton>
        </Container>
      </Section>

      {/* PRIVACY */}
      <Section far={[530, 270, 220]} className="bg-tint">
        <Container>
          <h2 className="text-section font-extrabold">Your data stays with you</h2>
          <ul className="mt-9 grid gap-x-12 gap-y-8 md:grid-cols-3">
            {privacy.map((p) => (
              <li key={p.title}>
                <h3 className="text-xl font-bold">{p.title}</h3>
                <p className="mt-2 leading-relaxed text-text-2">{p.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* PRICES */}
      <Section far={[1100, 650, 530]}>
        <Container className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Free forever. Premium when you want more.">
            Start free and try every Premium feature for {TRIAL_DAYS} days. No credit card needed.
          </SectionHeading>
          <div className="grid overflow-clip rounded-3xl sm:grid-cols-2">
            <div className="flex flex-col border border-hairline-strong p-7 max-sm:rounded-t-3xl max-sm:border-b-0 sm:rounded-l-3xl sm:border-r-0">
              <h3 className="text-lg font-bold">Free</h3>
              <p className="mt-2">
                <span className="font-display text-[2.75rem] font-extrabold leading-none tabular-nums">{PRICES.free}</span> <span className="text-text-2">forever</span>
              </p>
              <Ticks items={free} className="mb-8 mt-6 space-y-2.5 text-[0.9375rem] text-text-2" />
              <LinkButton href="/signup" variant="secondary" className="mt-auto w-full">
                Get started free
              </LinkButton>
            </div>
            <div className="on-ink flex flex-col bg-accent p-7 text-white">
              <h3 className="text-lg font-bold">Premium</h3>
              <p className="mt-2">
                <span className="font-display text-[2.75rem] font-extrabold leading-none tabular-nums">{getTier("PRO_YEARLY").priceLabel}</span> a year
              </p>
              <p className="mt-2 text-[0.9375rem] tabular-nums">
                {PRICES.yearlySavingPct} less than {PRICES.monthly} every 30 days. Lifetime {PRICES.lifetime}.
              </p>
              <Ticks items={premium} tick="text-white" className="mb-8 mt-5 space-y-2.5 text-[0.9375rem]" />
              <LinkButton href="/pricing" variant="white" className="mt-auto w-full">
                See plans
              </LinkButton>
            </div>
          </div>
        </Container>
      </Section>

      {/* FREE TOOLS */}
      <Section far={[780, 610, 380]} className="pt-0 sm:pt-0">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <SectionHeading title="Free X (Twitter) tools, right in your browser">No sign-up, nothing to install, nothing you type leaves your computer.</SectionHeading>
            <LinkButton href="/tools" variant="secondary" className="mt-7">
              All {toolNav.length} free tools
            </LinkButton>
          </div>
          <ul className="border-t border-hairline">
            {toolNav.slice(0, 7).map((t) => (
              <li key={t.href} className="border-b border-hairline">
                <IntentLink href={t.href} className="group grid gap-x-6 py-3.5 sm:grid-cols-[14rem_1fr] sm:items-baseline">
                  <h3 className="font-bold group-hover:text-accent-ink group-hover:underline group-hover:underline-offset-4">{t.label}</h3>
                  <p className="text-[0.9375rem] text-text-2">{t.blurb}</p>
                </IntentLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* BLOG */}
      <Section far={[1390, 540, 510]} className="bg-tint">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-section font-extrabold">Learn to grow on X</h2>
            <Link href="/blog" className="text-link">
              All articles
            </Link>
          </div>
          <ul className="mt-9 grid gap-6 md:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <PostCardView post={p} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* FAQ */}
      <Section far={[720, 650, 530]}>
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Questions, answered">
            More answers in the{" "}
            <Link href="/faq" className="text-link">
              full FAQ
            </Link>
            , or{" "}
            <Link href="/contact" className="text-link">
              contact support
            </Link>
            .
          </SectionHeading>
          <Faq items={faqs} />
        </Container>
      </Section>

      <CtaBand campaign="home" />
      <PopularTools />
    </>
  );
}
