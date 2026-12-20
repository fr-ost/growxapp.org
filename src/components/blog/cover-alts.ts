/**
 * What each post's cover illustration shows, for its alt text. PostCover ships in client bundles, so this module holds
 * only these short strings and none of the drawing code: cover-motifs.tsx draws the same slugs and cover-art.tsx the
 * category fallbacks (tests/post-cover.test.ts checks the lists match). Write plain phrases without dashes.
 */
import type { Post } from "@/content/posts";

type Category = Post["category"];

/** By slug: the illustration drawn for that post in cover-motifs.tsx. */
export const COVER_DESCRIPTIONS: Record<string, string> = {
  "auto-dm-new-followers-twitter": "a new follower avatar with a plus badge, an arrow to a welcome message bubble and a heart badge",
  "auto-follow-back-twitter": "an avatar following back a real follower marked with a check, while a faded bot avatar is skipped with a minus badge",
  "why-twitter-auto-follow-tools-broke": "a plug pulled out of its socket with a spark in the gap and a minus badge",
  "circleboom-pricing": "a price tag next to three bars of rising height, like plan tiers, with a check badge",
  "how-to-get-more-followers-on-twitter": "three overlapping avatars with a plus badge in front of a trend line rising to an arrow",
  "unfollow-inactive-accounts-twitter": "a faded profile card with a dashed outline and a crescent moon badge, as if the account is asleep",
  "best-chrome-extensions-for-twitter": "a browser window with a large puzzle piece extension plugged into its corner",
  "twitter-growth-plan": "a four week calendar grid filling up day by day, a check badge for each finished week and an arrow curving upward",
  "typefully-vs-tweet-hunter": "three tool cards side by side for comparison, the middle one raised and highlighted with ticks and a star",
  "how-to-get-verified-on-twitter": "a scalloped verified badge with a large check mark, surrounded by sparkles",
  "how-to-find-your-niche-on-twitter": "an arrow in the bullseye of a target, with small topic dots scattered around it",
  "how-to-build-a-twitter-follow-list": "a clipboard holding a checklist of accounts, three rows ticked, with a plus badge to add more",
  "grow-on-twitter-in-your-language": "a globe between two speech bubbles, one with lines of text and one with a different script of dots",
  "twitter-engagement-groups": "six avatars linked in a ring around a heart",
  "first-1000-followers-on-x": "a dotted trail climbing a mountain to a milestone flag on the summit",
  "mass-follow-twitter-limits": "a speedometer gauge with its needle in the safe zone, away from the limit, and a check badge",
  "best-twitter-growth-tools": "a gear and a wrench, like a toolkit",
  "follow-for-follow-twitter": "two avatars side by side with arrows swapping between them",
  "twitter-follower-ratio": "a balance scale weighing one avatar against three",
  "twitter-shadowban": "a ghost beside a badge showing a crossed out eye",
  "twitter-bio-ideas": "a profile card with a banner, an avatar and bio lines, and a pencil writing the last line",
  "twitter-lists-guide": "a list with avatars as its bullets under a list header, and a plus badge to add one more",
  "x-communities-guide": "six avatars gathered inside a rounded frame with a plus badge to join",
  "twitter-marketing-strategy": "a megaphone sending out sound waves",
  "personal-branding-on-twitter": "an avatar with a star badge standing in a spotlight on a stage, with an audience around",
  "build-in-public-on-twitter": "a wall of bricks with one more brick being placed on top, above a progress bar",
  "how-to-grow-on-x": "a sprout with two leaves growing from a pot, next to a small rising line",
  "twitter-algorithm-explained": "a small network of nodes feeding a ranked stack of post cards with up and down arrows",
  "how-to-go-viral-on-twitter": "a rocket taking off along a dotted trail, among sparkles",
  "twitter-hashtags-guide": "a large hash sign made of bars, with small topic tags floating around it",
  "pinned-tweet-ideas": "a post card held in place by a pushpin",
  "how-to-schedule-tweets": "a calendar page with one slot marked, next to a clock",
  "best-time-to-post-on-twitter": "a clock ringed by heat map segments, its hand pointing at the hottest one",
  "how-to-write-a-twitter-thread": "three post cards joined by a vertical thread line through their avatars",
  "twitter-content-calendar": "a wide calendar page with coloured post chips planned across the week",
  "repurpose-content-for-twitter": "a document turning into a thread of post cards through circular recycle arrows",
  "tweet-ideas": "a glowing lightbulb with sparks around it",
  "twitter-hooks": "a fishing hook holding up a post card whose first line is highlighted",
  "how-often-to-post-on-twitter": "a metronome beside a week of posting dots in a steady rhythm",
  "twitter-reply-strategy": "a post card with a curved arrow leading to a reply bubble that has a heart badge",
  "how-to-increase-twitter-engagement": "a post card with like, repost and reply badges popping out of it",
  "how-to-get-more-likes-on-twitter": "a large heart with smaller hearts floating up and away",
  "how-to-get-more-reposts-on-twitter": "a post card inside two looping repost arrows",
  "who-unfollowed-me-on-twitter": "an avatar with a minus badge and an arrow leading out through an open door",
  "twitter-analytics-guide": "a line chart with one peak highlighted and a tooltip above it",
  "twitter-analytics-tools": "a magnifying glass over a bar chart, showing a rising trend inside the lens",
  "how-to-get-more-views-on-twitter": "an open eye next to rising bar chart columns",
};

/** By category: the fallback motif in cover-art.tsx, for a post without its own illustration. */
const CATEGORY_DESCRIPTIONS: Record<Category, string> = {
  Guides: "a rising stepped line with milestone dots that ends in an arrow",
  Create: "a post card with text lines beside a clock",
  Engage: "a reply bubble answering a faded speech bubble",
  Insights: "a bar chart with one highlighted bar beside a grid of heat cells",
  "How it works": "three step cards joined by arrows",
  Features: "a grid of feature tiles with one tile lifted",
  Roadmap: "a timeline of milestone dots, some done and one current",
};

/** What the cover of this post shows. */
export const coverDescription = (slug: string, category: Category) =>
  Object.hasOwn(COVER_DESCRIPTIONS, slug) ? COVER_DESCRIPTIONS[slug] : CATEGORY_DESCRIPTIONS[category];

/** Alt text for the front layer, the illustration itself. */
export const coverAlt = (slug: string, title: string, category: Category) => `Cover illustration for "${title}": ${coverDescription(slug, category)}`;

/** Alt text for the back layer (decorative, so PostCover also hides it from assistive technology). */
export const coverBackAlt = (title: string) => `Background shapes behind the "${title}" cover illustration`;
