import { IntentLink } from "@/components/ui/intent-link";
import type { ReactNode } from "react";
import { FeatureIcon } from "@/components/feature-icon";
import { IconArrowRight } from "@/components/icons";
import { LazyDemo } from "@/components/motion/demos/lazy-demo";
import { stagger } from "@/components/motion/stagger";
import { featureNav } from "@/config/nav";
import type { PillarSlug } from "@/content/feature-slugs";

const pillars: Record<PillarSlug, string> = {
  "twitter-auto-follow": "Follows the newest followers of accounts in your niche, the people most likely to follow you back.",
  "twitter-post-scheduler": "Queue posts and threads with images. GrowX posts them at your best times.",
  "ai-tweet-writer": "Ideas, rewrites, hooks and threads in your own voice and language, on your computer by default.",
  "twitter-analytics": "Every post's views, likes and engagement, plus the topics and formats that work for you.",
  "twitter-unfollower-tracker": "New followers and unfollowers, day by day, with follower quality and top fans.",
  "twitter-unfollow-tool": "Find accounts that don't follow back or went quiet. Review, then unfollow at a safe pace.",
  "twitter-reply-targets": "Fresh posts from big accounts in your niche, ranked so you can reply early.",
};

/** Grid placement at md/lg (a 4 x 3 bento at lg) and the decorative demo for each pillar. */
const layout: Record<PillarSlug, { li: string; demo: ReactNode }> = {
  "twitter-auto-follow": { li: "md:col-span-2 lg:row-span-2", demo: <LazyDemo name="follow-queue" size="lg" decorative /> },
  "twitter-post-scheduler": { li: "md:col-span-2", demo: <LazyDemo name="queue-slots" size="md" decorative /> },
  "ai-tweet-writer": { li: "", demo: <LazyDemo name="ai-draft" size="sm" decorative /> },
  "twitter-analytics": { li: "", demo: <LazyDemo name="heatmap" size="sm" decorative /> },
  "twitter-unfollower-tracker": { li: "", demo: <LazyDemo name="follower-diff" size="sm" decorative /> },
  "twitter-unfollow-tool": { li: "", demo: <LazyDemo name="cleanup" size="sm" decorative /> },
  "twitter-reply-targets": { li: "", demo: <LazyDemo name="reply-targets" size="sm" decorative /> },
};

const tile = "group lift flex h-full flex-col rounded-3xl border p-6";

function LearnMore({ label = "Learn more", tone = "light" }: { label?: string; tone?: "light" | "ink" }) {
  return (
    <span className={`mt-5 inline-flex items-center gap-1 text-sm font-semibold ${tone === "ink" ? "text-white" : "text-accent-ink"}`}>
      {label} <IconArrowRight size={15} className="nudge" />
    </span>
  );
}

/** What is new, back to 2.6.2: wide tiles after the bento, newest first. An even number keeps the last row full. */
const NEW_TILES = [
  {
    href: "/features/twitter-reply-targets",
    icon: "message",
    badge: "New in 2.8.0 · Free",
    title: "First 2 hours",
    text: "See who replied to your new post and still waits for your answer, while they are still around. With Premium, GrowX watches every new post and tells you.",
  },
  {
    href: "/features/ai-tweet-writer",
    icon: "chart",
    badge: "New in 2.8.0 · Free",
    title: "Rising in your niche",
    text: "Find posts that do far better than usual for the person who wrote them, then write your own take. Free shows the top 3, Premium all of them.",
  },
  {
    href: "/features/twitter-post-scheduler",
    icon: "calendar",
    badge: "New in 2.7.0 · Premium",
    title: "Posts go out with the computer off",
    text: "GrowX hands your scheduled posts to X's own scheduler, and X sends them at their time. Threads, polls and long posts still need Chrome open.",
  },
  {
    href: "/features/twitter-toolkit",
    icon: "eye",
    badge: "New in 2.7.0 · Free",
    title: "Account Health",
    text: "See what X held back last month and why, in plain words, and what to do about it. GrowX reads X's own monthly report about your account.",
  },
  {
    href: "/features/twitter-auto-follow-back",
    icon: "users",
    badge: "New in 2.6.3 · Free",
    title: "Auto follow back",
    text: "Follows back the people who follow you, one at a time, inside your daily follow limit. Bots and your never-follow list are skipped.",
  },
  {
    href: "/features/twitter-auto-dm",
    icon: "message",
    badge: "New in 2.6.2 · Free",
    title: "New follower DM",
    text: "Sends your own welcome message to new followers, at most 6 an hour and 20 a day by default. Nobody gets two.",
  },
] as const;

/** A few of the tools on the All Tools tile (decorative: the sentence above names them). */
const TOOL_CHIPS = ["Account Health", "Account watcher", "Mention monitor", "Followers cleanup", "Delete history", "Export center", "Giveaway picker"] as const;

/**
 * The seven pillars + the All Tools tile (new in 2.6.0) as a bento, then the wide tiles of NEW_TILES. Each tile is ONE
 * link (label, sentence, "Learn more" and an aria-hidden demo). Demos in tiles A-D only below 640px.
 */
export function Bento() {
  return (
    <ul data-spotlight-group="" className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      {featureNav.map((f, i) => {
        const hero = i === 0;
        const wide = i === 1;
        const l = layout[f.slug];
        const demoCls = hero ? "mt-auto pt-8" : wide ? "mt-6 sm:mt-0" : `mt-auto pt-6 ${i >= 4 ? "hidden sm:block" : ""}`;
        return (
          <li key={f.slug} className={`reveal ${l.li}`} style={stagger(i % 4)}>
            <IntentLink
              href={`/features/${f.slug}`}
              data-spotlight={hero ? "ink" : ""}
              className={`${tile} ${
                hero
                  ? "bg-brand-deep on-ink border-transparent text-white shadow-[var(--shadow-red)] sm:p-8"
                  : "border-hairline bg-white shadow-[var(--shadow-hair)]"
              } ${wide ? "sm:grid sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:items-center sm:gap-6" : ""}`}
            >
              <div className={`flex flex-col ${wide ? "sm:h-full" : ""}`}>
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    hero ? "bg-white/15 text-white ring-1 ring-white/25" : "bg-accent-soft text-accent-ink ring-1 ring-accent/15"
                  }`}
                >
                  <FeatureIcon name={f.icon} size={21} />
                </span>
                <h3 className={`mt-5 font-display font-bold tracking-tight [text-wrap:balance] ${hero ? "text-2xl sm:text-[1.75rem]" : "text-lg"}`}>{f.label}</h3>
                <p className={`mt-2 text-sm leading-relaxed [text-wrap:pretty] ${hero ? "max-w-md text-base text-white" : "text-text-2"}`}>{pillars[f.slug]}</p>
                <LearnMore tone={hero ? "ink" : "light"} />
              </div>
              <div className={demoCls}>{l.demo}</div>
            </IntentLink>
          </li>
        );
      })}
      <li className="reveal" style={stagger(featureNav.length % 4)}>
        <IntentLink href="/features/twitter-toolkit" data-spotlight="ink" className={`${tile} on-ink border-white/10 bg-ink text-white`}>
          <h3 className="font-display text-lg font-bold tracking-tight">All Tools: twelve more</h3>
          <p className="mt-2 text-sm leading-relaxed text-white/75 [text-wrap:pretty]">
            See what X held back, watch accounts, track mentions, remove bot followers, delete old posts, export lists and pick giveaway
            winners. Eleven are free with limits.
          </p>
          <ul aria-hidden="true" className="mt-auto hidden flex-wrap gap-1.5 pt-6 sm:flex">
            {TOOL_CHIPS.map((t) => (
              <li key={t} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85 ring-1 ring-white/15">
                {t}
              </li>
            ))}
          </ul>
          <LearnMore label="See All Tools" tone="ink" />
        </IntentLink>
      </li>
      {NEW_TILES.map((t, i) => (
        <li key={t.href} className="reveal md:col-span-2" style={stagger(i)}>
          <IntentLink href={t.href} className={`${tile} border-hairline bg-white shadow-[var(--shadow-hair)] sm:flex-row sm:items-start sm:gap-5`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink ring-1 ring-accent/15">
              <FeatureIcon name={t.icon} size={21} />
            </span>
            <span className="mt-5 flex flex-col sm:mt-0">
              <span className="text-xs font-semibold uppercase tracking-wide text-accent-ink">{t.badge}</span>
              <h3 className="mt-1 font-display text-lg font-bold tracking-tight">{t.title}</h3>
              <span className="mt-2 text-sm leading-relaxed text-text-2 [text-wrap:pretty]">{t.text}</span>
              <LearnMore />
            </span>
          </IntentLink>
        </li>
      ))}
    </ul>
  );
}
