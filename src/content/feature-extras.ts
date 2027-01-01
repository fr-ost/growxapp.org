import { X_FOLLOW_RULE_LINKED } from "@/config/site-facts";
import type { FeatureSlug } from "./feature-slugs";

/**
 * Two blocks every feature page shows (A5), kept apart from the long-form copy in feature-pages.ts:
 *   - SAFETY: "Is it safe?", the pace, caps and limits of one feature, each line a fact the page itself already states
 *     (feature-pages.ts, docs/PRODUCT_FACTS.md, checked against the extension source on 27 Nov 2026).
 *   - MANUAL_COMPARISONS: "GrowX vs doing it by hand". Every GrowX cell repeats a fact from that page's highlights and
 *     limits; the "by hand" cells describe the manual way without numbers or promises.
 * Inline text supports **bold**, `code` and [label](/path).
 */
export interface ManualComparisonRow {
  task: string;
  byHand: string;
  growx: string;
}

export const MANUAL_COMPARISONS: Record<FeatureSlug, ManualComparisonRow[]> = {
  "twitter-auto-follow": [
    { task: "Find people to follow", byHand: "Scroll other accounts' follower lists and pick names yourself.", growx: "Reads the newest followers of the source profiles you add: people active on X right now." },
    { task: "Decide who is worth it", byHand: "Guess from a quick look at each profile.", growx: "Scores every candidate 1-99 for follow-back and skips anyone below your minimum (55 by default)." },
    { task: "Keep a careful pace", byHand: "Easy to follow too many in a burst.", growx: "Random delays, breaks, hourly and daily caps, a slow-down after any X warning and an Alt+Shift+S emergency stop." },
    { task: "Learn what works", byHand: "Keep notes, if you remember to.", growx: "The source leaderboard shows the follow-back rate, retention and cost of each source." },
  ],
  "twitter-post-scheduler": [
    { task: "Post at the right time", byHand: "Be online at that moment and post yourself.", growx: "Pick an exact time or add to the queue; GrowX fills your next free slot (09:00, 13:00 and 18:30 by default)." },
    { task: "Know your best hours", byHand: "Guess, or check each post's numbers one by one.", growx: "A week-by-hour heat map from your own posts' engagement and the hours your followers are active." },
    { task: "Post while you are away", byHand: "Schedule each post on x.com yourself.", growx: "With Premium, GrowX hands single posts to X's own scheduler, and X sends them even when your computer is off." },
    { task: "Post a thread", byHand: "Post each part and reply to yourself in order.", growx: "Threads of up to 25 parts, up to 4 images per post, counted the way X counts characters." },
    { task: "Reuse your best posts", byHand: "Remember them and post them again.", growx: "Evergreen recycling posts them again every N days with rotating variants (Premium)." },
  ],
  "ai-tweet-writer": [
    { task: "Start from a blank page", byHand: "Wait for an idea, then draft and redraft.", growx: "Write and Improve turn an idea or a rough draft into a post that follows your own style (Premium)." },
    { task: "Write a strong opening", byHand: "Try a few first lines on your own.", growx: "Hooks gives several opening lines for the same idea." },
    { task: "Turn notes into a thread", byHand: "Split the text and count characters yourself.", growx: "Thread it turns notes into a numbered thread that fits X's character rules (free without AI)." },
    { task: "Post in another language", byHand: "Translate it yourself and hope it sounds natural.", growx: "Pick one of 54 languages and GrowX AI writes in it (Premium). The 52 free templates come in 22." },
    { task: "Keep drafts private", byHand: "Your drafts stay with you.", growx: "By default GrowX AI runs on your computer with the model built into Chrome: no API key, nothing sent to GrowX." },
  ],
  "twitter-analytics": [
    { task: "See how posts did", byHand: "Open each post's numbers on X, one at a time.", growx: "Views, likes, reposts, replies, bookmarks and engagement rate for your recent posts in one place." },
    { task: "Find what works", byHand: "Compare posts in your head.", growx: "How questions, images, text, threads and links compare, plus a best-time heat map." },
    { task: "Know who followed back", byHand: "Check each account you followed.", growx: "Everyone who followed you back after GrowX followed them: when, how long it took and from which source." },
    { task: "Track the trend", byHand: "Write your follower count down each week.", growx: "A Growth Score from 0 to 100 from six parts of your own numbers, with weekly trends." },
  ],
  "twitter-unfollower-tracker": [
    { task: "See who unfollowed you", byHand: "Compare your follower list with an older copy yourself.", growx: "Once a day GrowX compares your follower list with the previous one and lists new followers and unfollowers." },
    { task: "Look back", byHand: "Only what you saved.", growx: "7 days of history free; the full history on Premium." },
    { task: "Unfollow someone who left", byHand: "Open their profile and unfollow.", growx: "One-click unfollow back from the tracker (Premium)." },
    { task: "Spot your top fans", byHand: "Scroll your notifications.", growx: "See who likes and replies to your posts most." },
  ],
  "twitter-unfollow-tool": [
    { task: "Find who does not follow back", byHand: "Open profiles one by one.", growx: "Every account you follow that does not follow you back, with filters, search and sorting." },
    { task: "Find inactive accounts", byHand: "Check each account's last post.", growx: "Accounts whose latest post is older than 30, 90, 180 or 365 days; unknown activity is never labelled inactive." },
    { task: "Avoid mistakes", byHand: "Easy to unfollow someone you meant to keep.", growx: "Nothing is unfollowed until you select it, and each account is re-checked right before the unfollow." },
    { task: "Keep a careful pace", byHand: "Easy to go too fast.", growx: "Up to 30 unfollows an hour and 200 a day on the free plan; Balanced (45 an hour, 320 a day) on Premium." },
  ],
  "twitter-reply-targets": [
    { task: "Find fresh posts to reply to", byHand: "Refresh timelines and hope you are early.", growx: "Posts younger than 120 minutes from your sources, VIPs and accounts you add, ranked by freshness." },
    { task: "Write the reply", byHand: "Write each one from scratch.", growx: "GrowX AI drafts a reply that fits the post, in your tone and the post's own language (Premium). You approve every one." },
    { task: "Avoid weak replies", byHand: "Check each reply yourself.", growx: "No repeat of a reply from the last 14 days, no placeholders, nothing over 280 characters, a warning on generic text." },
    { task: "Answer the people who reply to you", byHand: "Keep opening your post to look for new replies.", growx: "First 2 hours lists who replied to your new post and still waits for you. With Premium, GrowX tells you." },
    { task: "Stay in control", byHand: "You press Reply.", growx: "Nothing goes out until you press the button. GrowX never replies by itself." },
  ],
  "twitter-list-follow": [
    { task: "Follow a list of accounts", byHand: "Open each profile and press Follow.", growx: "Paste names, @mentions or x.com links, or drop a CSV or TXT file; GrowX follows them in order." },
    { task: "Keep a careful pace", byHand: "Easy to follow too many in a burst.", growx: "Random delays, breaks, hourly and daily caps and a stop on any warning from X." },
    { task: "Keep track", byHand: "Lose your place in a long list.", growx: "Every account is marked followed, requested or skipped with the reason; Stop keeps your progress." },
    { task: "Long lists", byHand: "Hours of clicking.", growx: "Lists of 50 at a time on the free plan, up to 5,000 on Premium." },
  ],
  "twitter-toolkit": [
    { task: "See what X held back", byHand: "Open X's monthly report and work out what each label means.", growx: "Account Health reads the report and says in plain words what was held back, why and what helps." },
    { task: "Remove bot followers", byHand: "Open each follower's profile and remove them one by one.", growx: "Followers cleanup finds likely bots, inactive and empty accounts and removes them at a careful pace: 50 per run free, 1,000 on Premium." },
    { task: "Delete old posts", byHand: "Scroll back through your profile and delete each post.", growx: "Delete and clean history filters by date and words, starts with a backup and deletes 100 per run free, 5,000 on Premium." },
    { task: "Keep an eye on an account", byHand: "Open its following list every few days and try to spot what changed.", growx: "The account watcher checks in the background and alerts you to new follows: 3 accounts every 24 hours free, 50 every 6 hours on Premium." },
    { task: "Track mentions of your brand", byHand: "Run the same X search again and again.", growx: "The mention and keyword monitor runs your search every hour (every 15 minutes on Premium) and keeps a feed with alerts." },
    { task: "Get a list out of X", byHand: "Copy names into a spreadsheet by hand.", growx: "The Export center saves any people list as a CSV file: the first 500 rows free, all rows on Premium." },
  ],
};

export interface SafetyBlock {
  /** The section heading, asked the way people search it. */
  question: string;
  /** What X itself says about this job, shown first, right under the question. */
  rule?: string;
  points: string[];
}

export const SAFETY: Record<FeatureSlug, SafetyBlock> = {
  "twitter-auto-follow": {
    question: "Is GrowX smart auto follow safe to use?",
    points: [
      "Starts on the free **Slow** pace: about 100 follows a day, with random delays, breaks and rolling hourly and daily caps.",
      "An optional warm-up starts the daily cap at 60 and raises it by 20 a day. Active hours keep GrowX to the hours and days you pick.",
      "Slows down after any warning from X and checks every follow as it goes. **Alt+Shift+S** stops everything at once.",
      "Every safety control is on the free plan. Safety is never paywalled.",
      "Works in the x.com tab you are already signed in to and never asks for your X password.",
    ],
  },
  "twitter-post-scheduler": {
    question: "Is the GrowX post scheduler safe to use?",
    points: [
      "Posts at most 20 times a day by default, with at least 5 minutes between posts.",
      "Pauses posting if X shows any warning.",
      "On the free plan Chrome must be running at the scheduled time. With Premium, X's own scheduler sends single posts, even when your computer is off.",
      "A post that goes out from your Chrome and is more than 6 hours late waits as missed.",
      "Up to 10 posts can wait in the queue on the free plan. Premium has no limit.",
    ],
  },
  "ai-tweet-writer": {
    question: "Is the GrowX AI writer safe to use?",
    points: [
      "Runs on your computer by default, with the AI model built into Chrome: no API key, and nothing is sent to GrowX. OpenAI gets a request only if you pick it and add your own key.",
      "Write like me takes a few of your own posts as examples. With on-device AI they stay on your computer. With OpenAI up to 6 are sent along, and one switch in Settings turns that off.",
      "Never posts by itself. It fills the composer or drafts replies, and you decide what to post.",
      "Built not to make up facts: where a detail only you know would make the post, it may leave one `{placeholder}` for you to fill in. No AI is right every time, so read a draft before you post it.",
      "Needs a recent desktop Chrome with room for the built-in model. Without it, the AI buttons fall back to templates and the thread splitter.",
      "GrowX AI is part of Premium. The 52 templates and the plain Thread it splitter are free.",
    ],
  },
  "twitter-analytics": {
    question: "Is GrowX analytics safe to use?",
    points: [
      "Reads your posts and followers through an x.com tab you already have open, one small step per minute at most.",
      "Never asks for your X password. Your analytics stay in Chrome's storage on your computer, not on a GrowX server.",
      "Post stats refresh every 3 hours while x.com is open, so they are not real time.",
      "The free plan covers your latest 30 posts. Premium unlocks full analytics.",
    ],
  },
  "twitter-unfollower-tracker": {
    question: "Is the GrowX unfollower tracker safe to use?",
    points: [
      "Checks once a day by comparing your follower list with the previous check.",
      "Someone who follows and unfollows between two checks will not show up, and an unfollow is only known to the day.",
      "Needs Chrome running with an x.com tab open, so no check happens on a day your computer stays off.",
      "Reads your list inside your signed-in x.com session and never asks for your X password.",
      "7 days of history on the free plan. The full history and one-click unfollow back come with Premium.",
    ],
  },
  "twitter-unfollow-tool": {
    question: "Is the GrowX unfollow tool safe to use?",
    rule: `${X_FOLLOW_RULE_LINKED} A run that GrowX works through for you is automated un-following, so it always carries some risk.`,
    points: [
      "Nothing is unfollowed until you select it, and each account is re-checked right before the unfollow.",
      "One account at a time: up to 30 an hour and 200 a day on the free plan, or 45 an hour and 320 a day on Premium's Balanced pace. A big run takes several days because the caps stay in place.",
      "Accounts whose activity GrowX cannot see are marked unknown, never inactive. An interrupted scan is marked unverified and select-all is switched off.",
      "Automatic cleanup (Premium) only unfollows accounts GrowX followed for you, never accounts you followed yourself or imported.",
      "Never asks for your X password, and does not post, like or send DMs while cleaning up.",
    ],
  },
  "twitter-reply-targets": {
    question: "Is the GrowX AI Reply Assistant safe to use?",
    points: [
      "You approve every reply. GrowX never replies by itself.",
      "Approved replies go out one at a time, 45 to 90 seconds apart, up to 10 at once and 80 a day. GrowX stops by itself when X asks for a break.",
      "Each reply is checked first: no repeat of a reply from the last 14 days, no placeholders left, nothing over 280 characters, and a warning on generic text.",
      "AI drafts (Premium) are written on your computer by default, with the AI model built into Chrome, or by OpenAI with your own API key if you pick it.",
    ],
  },
  "twitter-list-follow": {
    question: "Is GrowX List follow safe to use?",
    rule: `${X_FOLLOW_RULE_LINKED} List follow is automated following, so it always carries some risk, at any pace.`,
    points: [
      "The same pace presets and safety as the autopilot: random delays, breaks, hourly and daily caps and a stop on any warning from X.",
      "Only one of List follow and the autopilot runs at a time.",
      "Accounts you already follow are skipped, and protected accounts get a follow request.",
      "Stop keeps your progress, and every account shows what happened to it.",
      "Lists of 50 at a time on the free plan, up to 5,000 on Premium.",
    ],
  },
  "twitter-toolkit": {
    question: "Is GrowX All Tools safe to use?",
    points: [
      "Every change on X (remove, block, mute, delete, unlike, list changes, unbookmark) has its own delays, breaks and rolling hourly and daily caps.",
      "A rate limit, an automation warning, a challenge, a sign-out or an account switch stops the run. Resume waits for X: 15 minutes after a rate limit, 6 hours after an automation warning.",
      "Runs start only from a list you previewed and confirmed. Deletes start with a backup, and you type `DELETE` and the number to confirm.",
      "Never runs at the same time as the autopilot, List follow or an unfollow run, and **Alt+Shift+S** stops everything.",
      "Background jobs run only while Chrome is open and you are signed in to x.com, and any warning from X pauses every job. No tool can promise zero risk on X.",
    ],
  },
};
