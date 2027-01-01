import { toolNav } from "@/config/nav";
import { alternativePages } from "./alternatives";
import { getLanding } from "./landing";
import { getPost, type Block, type Post } from "./posts";

/**
 * Keyword links for blog posts (docs/keyword-map.md, Task 5): the first natural mention of a mapped keyword in a post
 * links to the page that owns it. One link per target page per post, never to the post itself, never inside a
 * heading, bold text, code or an existing link, and a target the post already links is left alone. Applied when the
 * post page renders (src/app/blog/[slug]/page.tsx), so the authored copy stays readable and new posts get links too.
 *
 * Targets are checked in this order, so the more specific page wins a phrase both could claim ("reply guy extension"
 * before "reply guy strategy"). Within a target, the earliest mention in the post wins.
 */
export const KEYWORD_LINKS: readonly { href: string; phrases: readonly string[] }[] = [
  // Unfollow and cleanup
  { href: "/blog/who-unfollowed-me-on-twitter", phrases: ["how to see who unfollowed you on X", "see who unfollowed you on X", "who unfollowed you on X"] },
  { href: "/features/twitter-unfollower-tracker", phrases: ["who unfollowed me on Twitter", "who unfollowed me on X", "Twitter unfollow tracker", "Twitter unfollower tracker", "X unfollower tracker", "unfollower tracker", "who unfollowed you"] },
  { href: "/features/twitter-follow-back-checker", phrases: ["Twitter follow back checker", "follow back checker", "who doesn't follow me back", "who doesn't follow you back", "who does not follow you back", "don't follow you back", "not following back"] },
  { href: "/features/mass-unfollow-twitter", phrases: ["mass unfollow", "unfollow everyone on Twitter at once", "bulk unfollow"] },
  { href: "/features/auto-unfollow-non-followers", phrases: ["Twitter auto unfollow", "auto unfollow", "automatic cleanup"] },
  { href: "/blog/unfollow-inactive-accounts-twitter", phrases: ["inactive Twitter accounts I follow", "inactive accounts you follow", "find inactive accounts on X"] },
  { href: "/features/unfollow-inactive-twitter-accounts", phrases: ["unfollow inactive Twitter accounts", "unfollow inactive accounts"] },
  { href: "/features/twitter-unfollow-tool", phrases: ["Twitter unfollow tool", "X unfollow tool", "unfollow tool", "unfollow non-followers", "cleanup scan"] },
  // Other tools: the list first, because its plural phrase is the more specific one
  { href: "/blog/circleboom-alternatives", phrases: ["Circleboom alternatives"] },
  { href: "/alternatives/circleboom", phrases: ["Circleboom alternative"] },
  { href: "/blog/circleboom-pricing", phrases: ["Circleboom pricing"] },
  { href: "/features/twitter-giveaway-picker", phrases: ["Twitter giveaway picker", "giveaway picker"] },
  { href: "/features/export-twitter-followers", phrases: ["export Twitter followers", "export your followers"] },
  // Follow
  { href: "/features/twitter-auto-follow", phrases: ["Twitter auto follow extension", "X auto follow extension", "auto follow extension", "Twitter auto follow", "smart auto follow", "auto follow"] },
  { href: "/blog/mass-follow-twitter-limits", phrases: ["Twitter follow limit per day", "follow limit per day", "Twitter follow limit", "follow limits", "follow limit"] },
  // Analytics
  { href: "/features/twitter-follower-tracker", phrases: ["Twitter follower tracker", "follower tracker", "Twitter growth tracker"] },
  { href: "/features/twitter-audience-quality", phrases: ["fake follower check", "fake follower checker", "fake followers", "follower quality"] },
  { href: "/features/twitter-analytics", phrases: ["X analytics free", "Twitter analytics free", "Twitter analytics extension", "free X analytics", "Twitter analytics", "Growth Score"] },
  // Write and reply
  { href: "/features/x-reply-buttons", phrases: ["reply guy extension", "one-click AI replies", "AI reply buttons"] },
  { href: "/features/twitter-reply-targets", phrases: ["AI Twitter reply generator", "Twitter reply generator", "AI reply generator", "AI Reply Assistant", "AI reply drafts"] },
  { href: "/features/ai-tweet-writer", phrases: ["AI tweet generator", "AI tweet writer", "AI Twitter post generator", "GrowX AI writer", "GrowX AI"] },
  { href: "/features/twitter-thread-scheduler", phrases: ["Twitter thread scheduler", "thread scheduler", "schedule Twitter threads", "schedule a thread"] },
  { href: "/features/twitter-post-scheduler", phrases: ["Twitter scheduler extension", "free Twitter scheduler", "Twitter scheduler", "post scheduler", "tweet scheduler"] },
  { href: "/tools/twitter-shadowban-checker", phrases: ["Twitter shadowban checker", "X shadowban checker", "shadowban checker", "Twitter shadowban test", "shadowban test"] },
  // Guides
  { href: "/blog/twitter-reply-strategy", phrases: ["reply guy strategy", "get followers by replying", "reply guy"] },
  { href: "/blog/twitter-growth-hacks", phrases: ["Twitter growth hacks", "Twitter growth hack", "growth hacks"] },
  { href: "/blog/how-to-grow-on-x", phrases: ["how to grow on X", "grow your X account", "grow on X"] },
  { href: "/blog/how-to-get-more-followers-on-twitter", phrases: ["how to get more followers on Twitter", "get more followers on Twitter", "get more followers on X", "get more followers"] },
  { href: "/blog/best-time-to-post-on-twitter", phrases: ["best time to post on Twitter", "best time to tweet"] },
];

/** Whether `href` is a page of this site today, so that a link never points at a page that isn't there. */
export function isLivePage(href: string): boolean {
  const [, folder, slug] = href.split("/");
  if (folder === "blog") return !!getPost(slug);
  if (folder === "features") return !!getLanding(slug);
  if (folder === "alternatives") return alternativePages.some((a) => a.slug === slug);
  return toolNav.some((t) => t.href === href);
}

/** Bold, code and links: no link may start inside one (src/components/rich-text.tsx cannot nest them). */
const PROTECTED = /\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)/g;
const LINK_HREF = /\]\((\/[^)\s]*)\)/g;

const phraseRe = (phrase: string) =>
  new RegExp(
    `(?<![\\w-])${phrase
      .split(/[\s-]+/)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[\\s-]+")}(?![\\w-])`,
    "gi",
  );
const PATTERNS = KEYWORD_LINKS.map((t) => ({ href: t.href, res: t.phrases.map(phraseRe) }));

/** The first match of any of `res` in `text` that does not start inside bold, code or a link. */
function firstMention(text: string, res: RegExp[]): { at: number; match: string } | null {
  const shielded: [number, number][] = [...text.matchAll(PROTECTED)].map((m) => [m.index, m.index + m[0].length]);
  let best: { at: number; match: string } | null = null;
  for (const re of res) {
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const end = m.index + m[0].length;
      if (shielded.some(([a, b]) => m!.index < b && end > a)) continue;
      if (!best || m.index < best.at) best = { at: m.index, match: m[0] };
      break;
    }
  }
  return best;
}

/** Every text slot of a post's sections that may carry a link, in reading order. */
function slots(post: Post): { get: () => string; set: (t: string) => void }[] {
  const out: { get: () => string; set: (t: string) => void }[] = [];
  for (const s of post.sections)
    s.blocks.forEach((b: Block, bi) => {
      if (b.type === "p" || b.type === "note") out.push({ get: () => (s.blocks[bi] as typeof b).text, set: (t) => (s.blocks[bi] = { ...b, text: t }) });
      else if (b.type === "ul" || b.type === "ol")
        b.items.forEach((_, ii) =>
          out.push({
            get: () => (s.blocks[bi] as typeof b).items[ii],
            set: (t) => {
              const cur = s.blocks[bi] as typeof b;
              s.blocks[bi] = { ...cur, items: cur.items.map((x, k) => (k === ii ? t : x)) };
            },
          }),
        );
    });
  return out;
}

/**
 * A copy of `post` with keyword links added. `exists` says whether a target page is live (so a link never points at a
 * page that is not in the build yet).
 */
export function addKeywordLinks(post: Post, exists: (href: string) => boolean): Post {
  const copy: Post = { ...post, sections: post.sections.map((s) => ({ ...s, blocks: [...s.blocks] })) };
  const linked = new Set([...JSON.stringify(post.sections).matchAll(LINK_HREF)].map((m) => m[1]));
  const self = `/blog/${post.slug}`;
  const textSlots = slots(copy);
  for (const { href, res } of PATTERNS) {
    if (href === self || linked.has(href) || !exists(href)) continue;
    for (const slot of textSlots) {
      const text = slot.get();
      const hit = firstMention(text, res);
      if (!hit) continue;
      slot.set(`${text.slice(0, hit.at)}[${hit.match}](${href})${text.slice(hit.at + hit.match.length)}`);
      linked.add(href);
      break;
    }
  }
  return copy;
}
