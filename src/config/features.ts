/**
 * Features of GrowX extension v2.8.0 and the Free / Premium split (from the extension's shared/plan.js,
 * shared/toolkit-limits.js and docs/PRODUCT_FACTS.md). Used by /features and the pricing comparison.
 */
import { AI_LANGUAGE_COUNT, APP_LANGUAGE_COUNT, TEMPLATE_LANGUAGE_COUNT, TOOL_LIMITS } from "@/config/site-facts";
import type { FeatureSlug } from "@/content/feature-slugs";

export type Tier = "free" | "premium";

export interface Feature {
  id: string;
  title: string;
  description: string;
  /** Which plan includes the feature. */
  tier: Tier;
}

export interface FeatureGroup {
  id: "grow" | "create" | "ai" | "engage" | "insights" | "cleanup" | "tools" | "more";
  title: string;
  /** The same in one or two words, for the bar on /features. */
  short: string;
  summary: string;
  /** Longer, factual explanation shown on the features page. */
  detail: string[];
  /** Landing page with the full story, if any. */
  page?: FeatureSlug;
  features: Feature[];
}

export const featureGroups: readonly FeatureGroup[] = [
  {
    id: "grow",
    title: "Grow: smart auto follow",
    short: "Auto follow",
    summary: "Follows the newest followers of accounts in your niche, the people most likely to follow you back, at a human pace.",
    detail: [
      "Add source profiles, or press Find sources for me. GrowX reads each source's newest followers every hour and follows the most recent ones first. Everyone else is ranked by a follow-back score from 1 to 99 and must pass your filters.",
      "It runs in the background with random delays, breaks and rolling hourly and daily caps, slows down by itself after any warning from X, and stops when your account needs attention. If X limits follows for the day, GrowX waits just under the number X allowed, then returns to your full pace by itself.",
      "List follow (in All Tools since 2.6.0) follows exactly the accounts on your own list, pasted or from a CSV or TXT file, with the same pace and safety, and the autopilot can take over when the list is done. GrowX no longer stops at 5,000 following by itself: X decides.",
      "Since 2.6.2 and 2.6.3, both free and turned on in Settings: New follower DM sends your own welcome message to people who follow you, and Auto follow back follows them back. Both only act on people who follow you after you turn them on, one at a time, and every follow-back counts toward your daily follow limit.",
    ],
    page: "twitter-auto-follow",
    features: [
      { id: "pace-free", title: "Slow pace, free forever", description: "About 100 follows a day, 50 to 120 seconds apart, with a break every 10 follows and an hourly cap built in.", tier: "free" },
      { id: "sources", title: "Sources, Find sources for me, recent followers first", description: "Follow the newest followers of accounts in your niche; GrowX can suggest sources for you.", tier: "free" },
      { id: "score", title: "Follow-back score and core filters", description: "A 1-99 score plus audience size, ratio, photo, activity, age and exclude-keyword filters.", tier: "free" },
      { id: "safety", title: "Safety controls", description: "Active hours, warm-up, adaptive slow-down, follow verification, a rest whenever X refuses a follow and Alt+Shift+S stop.", tier: "free" },
      { id: "leaderboard", title: "Source leaderboard", description: "Follow-back rate, retention and cost of every source.", tier: "free" },
      { id: "list-follow", title: "List follow", description: "Follow exactly the accounts on your own list: paste names or links, or bring a CSV or TXT file. Up to 50 at a time, then the autopilot can take over.", tier: "free" },
      { id: "auto-follow-back", title: "Auto follow back", description: "Follow back people who follow you, one at a time, at most 15 an hour and 50 a day unless you change it, inside your daily follow limit.", tier: "free" },
      { id: "new-follower-dm", title: "New follower DM", description: "Your own welcome message to people who follow you, up to 3 versions, at most 6 an hour and 20 a day unless you change it.", tier: "free" },
      { id: "fast-pace", title: "Balanced, Turbo and X Premium paces", description: "About 280 a day (Balanced), 390 (Turbo) or 800 on accounts with X Premium; custom limits faster than Slow.", tier: "premium" },
      { id: "smart-score", title: "Smart score", description: "The follow-back score learns from your own results.", tier: "premium" },
      { id: "more-sources", title: "More source types", description: "A post's reposts, replies and likes, searches and #hashtags, and X Lists.", tier: "premium" },
      { id: "advanced-filters", title: "Advanced filters and list import", description: "Include, location and verified filters, account age and last-active rules; paste a list to follow first.", tier: "premium" },
      { id: "big-lists", title: "Big lists for List follow", description: "Follow lists of up to 5,000 accounts.", tier: "premium" },
      { id: "auto-replace", title: "Auto-replace weak sources", description: "Weak sources are swapped for the best auto-found ones while the autopilot runs.", tier: "premium" },
    ],
  },
  {
    id: "create",
    title: "AI Creator Studio: posts and threads",
    short: "Posts and threads",
    summary: "Write posts and threads with images, then post now, schedule or fill your queue slots.",
    detail: [
      "The composer counts characters the way X does, splits long text into threads and keeps drafts. Add to queue takes the next free slot; GrowX suggests your best time to post from your own posts and when your followers are active.",
      "New in 2.7.0: with Premium, single posts go out even when your computer is off, because GrowX hands them to X's own scheduler. Threads, polls and long posts still need Chrome open. Post check shows what could hold a post back before you send it.",
      "New in 2.8.0: Rising in your niche finds posts that do far better than usual for the person who wrote them, so you can write your own take.",
      "Since 2.6.0: polls, bulk scheduling from a CSV file (rows without a date fill your next free slots) and hashtag ideas from your own best posts.",
      "Posting has its own safety rules: a daily cap, a minimum gap between posts and a pause on any warning from X. A post that is more than six hours late is never posted by itself.",
    ],
    page: "twitter-post-scheduler",
    features: [
      { id: "composer", title: "Posts, threads and images", description: "Up to 25 posts per thread and 4 images per post, with X's own character counting.", tier: "free" },
      { id: "schedule", title: "Schedule and queue slots", description: "Post now, pick a time or add to your queue. Up to 10 posts waiting at once.", tier: "free" },
      { id: "best-time", title: "Best time to post, calendar and drafts", description: "A weekly heat map from your own numbers, plus a calendar and drafts.", tier: "free" },
      { id: "templates", title: `52 templates in ${TEMPLATE_LANGUAGE_COUNT} languages`, description: "Hooks, threads, lists and stories to fill in, and your own templates.", tier: "free" },
      { id: "polls", title: "Polls and hashtag ideas", description: "Schedule polls (2 to 4 choices, open up to 7 days) and get up to 3 hashtags from your own best posts.", tier: "free" },
      { id: "csv-import", title: "CSV bulk scheduling", description: "Import posts, threads, images and polls from one CSV file, 10 rows at a time.", tier: "free" },
      { id: "post-check", title: "Post check", description: "What could hold a post back on X, before you send it, with one-click fixes for some of it.", tier: "free" },
      { id: "rising", title: "Rising in your niche", description: "The top 3 posts that do far better than usual for whoever wrote them, from the accounts you watch and 1 topic.", tier: "free" },
      { id: "x-schedule", title: "Posts go out with the computer off", description: "X itself sends your scheduled single posts at their time. Threads, polls and long posts still need Chrome open.", tier: "premium" },
      { id: "post-check-plus", title: "Post check with your own numbers", description: "See how each draft compares with your own posts before you publish it.", tier: "premium" },
      { id: "rising-plus", title: "Everything that is rising", description: "Every rising post and up to 6 topics, read again every 6 hours while you use the page.", tier: "premium" },
      { id: "unlimited", title: "Unlimited scheduling", description: "Keep as many posts, threads and polls in your queue as you like.", tier: "premium" },
      { id: "csv-big", title: "Big CSV imports and AI hashtags", description: "Import up to 1,000 rows at once, and GrowX AI adds hashtag ideas to yours.", tier: "premium" },
      { id: "evergreen", title: "Evergreen recycling", description: "Your best posts go out again every few weeks, with rotating variants.", tier: "premium" },
      { id: "auto-plug", title: "Auto-plug", description: "When a post takes off, GrowX replies to it with your call to action.", tier: "premium" },
    ],
  },
  {
    id: "ai",
    title: "GrowX AI writer",
    short: "AI writer",
    summary: "Ideas, rewrites, hooks, threads and replies, written by AI on your computer or by OpenAI with your own key.",
    detail: [
      "By default GrowX AI uses the AI model built into Chrome: private, free to run and no API key. Since 2.6.1 you can pick OpenAI instead, with your own API key, which OpenAI bills you for. Your drafts are never sent to GrowX. It writes in your voice and niche from Settings and is built not to make up facts.",
      `Since 2.6.4, Write like me picks up the rhythm and words of your own posts, and GrowX AI writes in the language of your topic or of the post you answer, or in one of ${AI_LANGUAGE_COUNT} languages you pick. OpenAI writes them all; on-device AI writes English, Spanish, Japanese, German and French itself and uses Chrome's own translator for others.`,
      "When the model isn't available on a computer and no OpenAI key is set, the AI buttons fall back to templates and the plain thread splitter, so GrowX never depends on it.",
    ],
    page: "ai-tweet-writer",
    features: [
      { id: "ai-write", title: "Write, Improve, Hooks and Thread it", description: "Turn an idea or notes into posts and threads, sharpen a draft or get stronger openings.", tier: "premium" },
      { id: "ai-voice", title: `Write like me and ${AI_LANGUAGE_COUNT} languages`, description: "GrowX AI picks up the style of your own posts and writes in the language you pick.", tier: "premium" },
      { id: "ai-summary", title: "Weekly summary", description: "A written summary of your week from GrowX AI.", tier: "premium" },
      { id: "ai-engine", title: "On-device AI or OpenAI", description: "On-device AI by default, with no API key, or OpenAI with your own API key, billed by OpenAI.", tier: "premium" },
    ],
  },
  {
    id: "engage",
    title: "AI Creator Studio: AI Reply Assistant and people",
    short: "Replies",
    summary: "Fresh posts from the accounts you care about, ranked so you can reply early, with GrowX AI drafting replies you approve.",
    detail: [
      "The AI Reply Assistant collects new posts from your sources, VIPs and anyone you add, ranked by how fresh they are and how fast they take off. Reply and like by hand for free; with Premium, GrowX AI drafts a reply to each post in your tone and the post's own language, on your computer or with OpenAI and your own key.",
      "New in 2.8.0: First 2 hours shows who replied to your new post and still waits for your answer, while they are still around. With Premium, GrowX watches every new post by itself and tells you when someone replies.",
      "Since 2.6.4, GrowX AI works out what a post is before it answers. A question gets an answer, a joke gets played along with and good news gets a kind word.",
      "AI reply buttons also sit right beside X's own reply box. You read and approve every reply; GrowX never replies by itself. The AI Reply Assistant and People live in AI Creator Studio, next to the composer and the queue.",
    ],
    page: "twitter-reply-targets",
    features: [
      { id: "targets", title: "Fresh posts to reply to", description: "Ranked by freshness and momentum, with reply and like buttons you press yourself.", tier: "free" },
      { id: "people", title: "People list", description: "Tags, notes, VIPs, mutuals and fans you don't follow back yet.", tier: "free" },
      { id: "first-hours", title: "First 2 hours", description: "Who replied to your new post and still waits for your answer, checked when you open the page or press Check now.", tier: "free" },
      { id: "ai-reply", title: "AI Reply Assistant", description: "GrowX AI drafts a reply to each fresh post in your tone and the post's language; approve several and they go out one at a time (up to 80 a day).", tier: "premium" },
      { id: "ai-reply-x", title: "AI reply buttons on X", description: "Tone buttons beside X's own reply box write a reply into it; you press X's Reply.", tier: "premium" },
      { id: "first-hours-auto", title: "First 2 hours, by itself", description: "GrowX watches every new post for two hours, tells you when someone replies and drafts answers you check and send.", tier: "premium" },
      { id: "vip-alerts", title: "VIP alerts", description: "A notification the moment someone on your VIP list posts.", tier: "premium" },
    ],
  },
  {
    id: "insights",
    title: "Analytics: follow-backs, growth and followers",
    short: "Analytics",
    summary: "Who followed you back, your Growth Score and what to do next, every post's numbers, and who followed or unfollowed you.",
    detail: [
      "Analytics opens on who followed you back after GrowX followed them, with how long it took and the source. Growth Score 2.0 turns six parts of your own numbers into one score from 0 to 100, and the AI Growth Coach lists the most useful next steps.",
      "GrowX reads your recent posts' views, likes, reposts, replies and bookmarks through an x.com tab that is already open, every three hours. Once a day it compares your full follower list to show who followed and who unfollowed you.",
      "Since 2.6.0, Audience shows where your followers are, what they write about and how real they look, from public profiles, on your computer. It never guesses gender, age, religion or anything sensitive.",
    ],
    page: "twitter-analytics",
    features: [
      { id: "followed-back", title: "Who followed back", description: "Everyone who followed you back after GrowX followed them: when, how fast and from which source, with CSV export.", tier: "free" },
      { id: "growth-score", title: "Growth Score, dashboard and coach", description: "A 0-100 score from six parts of your own numbers, weekly trends and the most useful next steps.", tier: "free" },
      { id: "audience", title: "Audience", description: "Your followers' countries, writing scripts, account age, follower sizes, quality and bio words, worked out on your computer; save a segment and export it.", tier: "free" },
      { id: "post-analytics", title: "Post analytics", description: "Views, likes, reposts, replies, bookmarks and engagement rate for your latest 30 posts.", tier: "free" },
      { id: "what-works", title: "Topics and formats that work", description: "Questions, images, text, threads and links compared by engagement.", tier: "free" },
      { id: "tracker", title: "Unfollower tracker", description: "Who followed and who unfollowed you, with 7 days of history.", tier: "free" },
      { id: "goals", title: "Goals, streaks and milestones", description: "Daily goals for posts, replies and new followers, plus a growth chart.", tier: "free" },
      { id: "full-analytics", title: "Full analytics and weekly report", description: "Every post's numbers over time, which posts brought followers and a weekly report.", tier: "premium" },
      { id: "full-tracker", title: "Full follower history and quality", description: "Unlimited history, one-click unfollow back, and real / inactive / likely bot analysis.", tier: "premium" },
      { id: "ai-plan", title: "This week's plan from GrowX AI", description: "The AI Growth Coach asks GrowX AI for a short plan from your numbers, on your computer by default.", tier: "premium" },
      { id: "segments", title: "Segments you can act on", description: "Save any number of audience segments and act on one: follow back, add to an X List, tag or clean up.", tier: "premium" },
    ],
  },
  {
    id: "cleanup",
    title: "Cleanup: unfollow tool",
    short: "Cleanup",
    summary: "Find accounts that don't follow you back or went quiet, review them, then unfollow at a careful pace.",
    detail: [
      "The scan reads who you follow and your followers, then sorts accounts into not following back and inactive (no post in 30, 90, 180 or 365 days). Unknown activity is never called inactive, and partial scans are marked unverified.",
      "You choose who to unfollow. Each account is checked with X right before it is unfollowed, at a careful pace with rolling caps.",
    ],
    page: "twitter-unfollow-tool",
    features: [
      { id: "scan", title: "Cleanup scan and review", description: "Not following back and inactive accounts, with search, filters and sorting.", tier: "free" },
      { id: "manual", title: "Careful unfollow runs", description: "Up to 200 per run at the Safe pace (30 an hour, 200 a day).", tier: "free" },
      { id: "bulk", title: "Bulk unfollow and Balanced pace", description: "Select all and unfollow up to 5,000 in one run, up to 45 an hour and 320 a day.", tier: "premium" },
      { id: "auto-clean", title: "Automatic cleanup", description: "Unfollows GrowX's own follows that didn't follow back after 2, 5 or 7 days.", tier: "premium" },
    ],
  },
  {
    id: "tools",
    title: "All Tools: twelve tools in one place",
    short: "All Tools",
    summary: "See what X held back, watch accounts, monitor mentions, clean up followers, delete old posts, export lists and pick giveaway winners, each with a Free with limits or Premium badge.",
    detail: [
      "New in 2.7.0: Account Health reads the report X makes about your account once a month and says in plain words what X held back, why, and what to do about it.",
      "One page for every tool, since 2.6.0. The Account watcher shows who any X account follows next, and the Mention and keyword monitor tracks mentions, keywords, hashtags and $cashtags in the background while Chrome is open.",
      "Every write (remove, block, mute, delete, unlike, add to a list) goes through the same safety engine: its own pace, breaks, hourly and daily caps, and a full stop on any warning from X. Deletes always offer a backup first.",
    ],
    page: "twitter-toolkit",
    features: [
      { id: "account-health", title: "Account Health", description: "What X held back last month and why, in plain words, and what to do about it. Checked when you press Check now.", tier: "free" },
      { id: "watcher", title: "Account watcher", description: "See who any X account follows next, with alerts: 3 accounts, checked every 24 hours.", tier: "free" },
      { id: "monitor", title: "Mention and keyword monitor", description: "Mentions, keywords, hashtags and $cashtags, with an inbox and grouped alerts: 2 monitors, checked every hour.", tier: "free" },
      { id: "fcleanup", title: "Followers cleanup", description: "Remove, block or mute bot and inactive followers, 50 per run; unblock or unmute anytime.", tier: "free" },
      { id: "delete", title: "Delete and clean history", description: "Delete posts and replies, undo reposts and remove likes, with a backup first: 100 per run, or 200 from your X archive.", tier: "free" },
      { id: "exports", title: "Export center", description: `Download any people list as a CSV file: followers, unfollowers, non-followers and more. The first ${TOOL_LIMITS.exportRows.free} rows.`, tier: "free" },
      { id: "giveaway", title: "Giveaway picker and My X Circle", description: `Fair winners from up to ${TOOL_LIMITS.giveawayEntries.free} entries with a draw receipt, and a shareable image of your circle.`, tier: "free" },
      { id: "lists-bookmarks", title: "X List manager and Bookmarks manager", description: "Manage 2 X Lists (100 adds per run), and read, search and export up to 200 bookmarks.", tier: "free" },
      { id: "jobs", title: "Background jobs", description: "See what runs and when, pause everything with one switch, and set quiet hours for alerts.", tier: "free" },
      { id: "account-health-plus", title: "Account Health, every month", description: "GrowX reads each new report by itself, tells you when X held something back and keeps every month.", tier: "premium" },
      { id: "exporter", title: "Audience exporter", description: "The followers or following of any public account as a CSV, up to 50,000 rows, or straight into List follow.", tier: "premium" },
      { id: "autodelete", title: "Auto-delete", description: "Deletes posts older than you choose once a day, asking first unless you turn on fully automatic.", tier: "premium" },
      { id: "tools-plus", title: "Bigger tool limits", description: "Watch 50 accounts every 6 hours with Smart follows, 25 monitors every 15 minutes, 1,000 per cleanup run and 5,000 deletes per run.", tier: "premium" },
      { id: "tools-more", title: "All rows, folders and no mark", description: "Every export row, 20,000 giveaway entries and bookmarks, bulk bookmark removal and folders, any number of X Lists, no mark on your X Circle.", tier: "premium" },
    ],
  },
  {
    id: "more",
    title: "Everything else",
    short: "Everything else",
    summary: "The little things that make GrowX pleasant to use every day.",
    detail: [
      `The extension is available in ${APP_LANGUAGE_COUNT} languages and picks your browser's language by itself. A setup wizard, 8 colour themes and dark mode, a command palette (Ctrl+K), phone and tablet layouts, a quick post box in the popup, backup and restore, and optional sync of your settings through Chrome.`,
      "Your GrowX account stays signed in on one device or Chrome profile per X account slot (2 for everyone, one more for every extra slot), and Settings, Accounts & sync lists them so you can sign any of them out.",
    ],
    features: [
      { id: "languages", title: `${APP_LANGUAGE_COUNT} languages`, description: "English, Español, Português, Français, Deutsch, 日本語, 한국어, 中文, हिन्दी, العربية, Türkçe and more; Arabic reads right to left.", tier: "free" },
      { id: "ux", title: "Themes, dark mode and Ctrl+K", description: "8 colour themes, dark mode, density and font options and a command palette.", tier: "free" },
      { id: "sync", title: "Backup, restore and Chrome sync", description: "Export a backup file with your people, templates, drafts and tools' settings, or sync settings, sources and templates through Chrome.", tier: "free" },
      { id: "trial-results", title: "Trial results", description: "Home shows the new followers, follow-backs and posts since your free trial began, from real counts only.", tier: "free" },
      { id: "devices", title: "Your devices", description: "Signed in on one device per X account slot (2 for everyone); see them all and sign any of them out.", tier: "free" },
      { id: "workspaces", title: "Multiple X accounts", description: "A separate workspace (sources, queue and posts) for every X account you use.", tier: "premium" },
    ],
  },
] as const;

export const freeFeatures = featureGroups.flatMap((g) => g.features.filter((f) => f.tier === "free"));
export const premiumFeatures = featureGroups.flatMap((g) => g.features.filter((f) => f.tier === "premium"));
