import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * Delete and clean history (All Tools, new in 2.6.0): From your profile, Delete with archive and Auto-delete. Every
 * claim is from docs/PRODUCT_FACTS.md: All Tools (Delete and clean history), the safety engine and Background jobs.
 * The archive path deletes posts only; never claim it removes likes.
 */
export const page: JobPage = {
  slug: "delete-old-tweets",
  since: FEATURE_VERSIONS.allTools.since,
  group: "cleanup",
  parent: "twitter-toolkit",
  nav: "Delete old tweets",
  blurb: "Delete old tweets and replies, undo reposts and remove likes, with a backup first.",
  icon: "broom",
  primaryKeyword: "delete old tweets",
  seoTitle: "Delete Old Tweets in Bulk, With a Backup First",
  description:
    "Delete old tweets in bulk, plus replies, reposts and likes. GrowX saves a backup first and reads your X archive on your computer to reach older posts.",
  keywords: [
    "delete old tweets",
    "bulk delete tweets",
    "delete tweets from Twitter archive",
    "auto delete tweets",
    "remove likes on X",
    "clean up Twitter history",
    "GrowX",
  ],
  eyebrow: "Delete and clean history · New in 2.6.0",
  h1: "Delete old tweets, replies, reposts and likes in bulk",
  lead:
    "To delete old tweets in bulk, open Delete and clean history in GrowX's All Tools. Choose posts, replies, reposts or likes and filter by date or words. GrowX saves a backup first, then deletes what you confirm. For older posts your profile no longer shows, it reads your X archive on your computer. Deleting on X is permanent, so keep that backup.",
  image: {
    src: "/screens/delete-260.webp",
    alt: "GrowX Delete and clean history: From your profile, Delete with archive and Auto-delete tabs, Posts, Replies, Reposts and Likes, Read from X, and Filters",
  },
  xHeading: "Clean up your history on X (Twitter), backup first",
  highlights: [
    { title: "Posts, replies, reposts, likes", text: "Delete posts and replies, undo reposts and remove likes, from what X shows on your profile." },
    { title: "A backup comes first", text: "GrowX saves a CSV and JSON backup before it deletes, unless you confirm you don't want one." },
    { title: "You type to confirm", text: "From your profile, a run starts only after you type `DELETE` and the number of items." },
    { title: "Pinned post and keep list stay", text: "When you delete from your profile, both are always left out. If X doesn't say which post is pinned, nothing is deleted." },
    { title: "Old posts from your archive", text: "Delete with archive reads the ZIP X prepares for you, on your computer, and reaches posts your profile no longer shows." },
    { title: "Auto-delete by age", text: "Deletes posts and replies older than the age you choose, once a day, and asks you first by default.", premium: true },
  ],
  steps: [
    { title: "Choose what to delete", text: "Open **All Tools**, then **Delete and clean history**. Pick Posts, Replies, Reposts or Likes and press **Read from X**." },
    { title: "Filter the list", text: "Narrow it by dates, words, media, links, threads, likes or views below a number, and language. Your pinned post and keep list are left out." },
    { title: "Back up and confirm", text: "GrowX saves the backup (CSV and JSON) first. Type `DELETE` and the number of items, and it works through the list one item at a time." },
  ],
  sections: [
    {
      heading: "From your profile: recent posts, replies, reposts and likes",
      paragraphs: [
        "X now calls tweets posts, and so does GrowX. The **From your profile** tab works on what X shows on your profile: it deletes posts and replies, undoes reposts and removes likes, from the list you pick.",
        "X shows only your most recent items this way, so this tab suits recent history. Filters keep the list to what you mean: dates, words a post contains or doesn't contain, media, links, threads, likes and views below a number you set, and language.",
        "Before anything is deleted, GrowX saves a backup as CSV and JSON files on your computer, or you confirm that you don't want one. Then you type `DELETE` and the number of items. The free plan handles 100 items per run, [Premium](/pricing) 5,000.",
      ],
    },
    {
      heading: "Delete with archive: reach your oldest posts",
      paragraphs: [
        "To go further back than your profile shows, use your X data archive, the ZIP file X prepares for you. Request it in X's settings; X then prepares it, which can take a while. When it's ready, choose the file in **Delete with archive**.",
        "GrowX reads the ZIP on your computer with the browser's own unzip and deletes the posts you choose by id, including old ones your profile no longer shows. Nothing is uploaded, and an archive from another X account is refused.",
        "This path is for posts; likes are removed from the From your profile tab. The free plan deletes 200 posts per run, Premium 10,000.",
      ],
    },
    {
      heading: "Auto-delete: keep only recent posts (Premium)",
      paragraphs: [
        "**Auto-delete** keeps your history short without a cleanup by hand. It is off until you turn it on. Choose an age from 7 days to 10 years (90 days by default), and once a day it deletes posts and replies older than that. Exceptions cover your pinned post, your keep list, posts above a number of likes, posts with words you pick, and threads.",
        "By default it asks first: you get a notification and confirm before anything is deleted. Fully automatic is a separate choice, and it needs you to type `AUTO DELETE`. A backup log is kept for 90 days, and restoring a GrowX backup file brings Auto-delete back in ask-first mode, never fully automatic.",
        "Like every background job, it runs only while Chrome is open and you're signed in to x.com, and any warning from X pauses it. **Settings > Background jobs** shows when it runs next, with a switch to turn it off.",
      ],
    },
    {
      heading: "Before you delete: decide what stays",
      paragraphs: [
        "Deleting on X is permanent, and GrowX has no undo for it. Keep the backup files somewhere safe, and decide what stays before you start:",
      ],
      bullets: [
        "**Your pinned post** stays when you delete from your profile or with Auto-delete, so make it a good one. These [pinned tweet ideas](/blog/pinned-tweet-ideas) can help.",
        "**Posts you still want seen**, like an introduction or your best thread: add them to your keep list.",
        "**Your story.** If you're clearing old posts for a fresh start, our guide to [personal branding on X](/blog/personal-branding-on-twitter) helps you decide what your profile should say now.",
        "**What comes next.** A cleared profile can look empty, so plan a few new posts in the [post scheduler](/features/twitter-post-scheduler) and run the free [profile checker](/tools/x-profile-checker) for other fixes.",
      ],
    },
  ],
  safety: {
    question: "Is it safe to delete old tweets in bulk?",
    points: [
      "Every delete goes through GrowX's safety engine. Deleting a post or undoing a repost waits 25 to 60 seconds, with an 8-minute break every 25, and stops at 60 an hour and 500 a day.",
      "Removing likes waits 20 to 50 seconds, with an 8-minute break every 30, and stops at 70 an hour and 600 a day.",
      "A run starts only from a list you previewed and confirmed, and deletes begin only after the backup step.",
      "A rate limit, an automation warning, a challenge, a sign-out, a locked or suspended account, an account switch or a refused request stops the run. Nothing is retried around it, and Resume waits for X: 15 minutes after a rate limit, 6 hours after an automation warning.",
      "A run never overlaps the autopilot, List follow, an unfollow run or a read. It continues after a Chrome restart, and **Alt+Shift+S** stops it.",
    ],
  },
  limits: [
    { label: "From your profile", free: "100 items per run", premium: "5,000 items per run" },
    { label: "Delete with archive", free: "200 posts per run", premium: "10,000 posts per run" },
    { label: "Auto-delete", free: "-", premium: "Once a day, asks first by default" },
    { label: "Delete pace", free: "25 to 60 s apart, 60 an hour, 500 a day", premium: "Same" },
  ],
  faq: [
    {
      q: "Can I get deleted tweets back?",
      a: "No. Deleting on X is permanent, and GrowX can't undo it. That's why it saves a backup first (CSV and JSON files on your computer), unless you confirm you don't want one, and why you type `DELETE` and the number of items before a run starts.",
    },
    {
      q: "How do I delete tweets older than my profile shows?",
      a: "Use Delete with archive. Request your data archive in X's settings; X prepares the ZIP, which can take a while. GrowX then reads it on your computer with the browser's own unzip and deletes the posts you choose by id. Nothing is uploaded.",
    },
    {
      q: "Can GrowX delete old tweets automatically?",
      a: "Yes, with Auto-delete (Premium, off until you turn it on). Once a day it deletes posts and replies older than the age you pick, from 7 days to 10 years. By default it asks first by notification; fully automatic needs you to type `AUTO DELETE`. It runs only while Chrome is open and you're signed in to x.com.",
    },
    {
      q: "Will it delete my pinned post?",
      a: "Not from your profile: your pinned post and your keep list are always left out there, and if X doesn't say which post is pinned, GrowX deletes nothing rather than guess. Auto-delete skips them too, and with your archive only the posts you choose are deleted.",
    },
    {
      q: "How many tweets can I delete for free?",
      a: "Delete and clean history is free with limits: 100 items per run from your profile and 200 posts per run with your archive. [Premium](/pricing) raises those to 5,000 and 10,000 and adds Auto-delete. Either way, the pace allows at most 500 post deletes a day.",
    },
  ],
  tools: ["/tools/x-profile-checker"],
  relatedPosts: ["personal-branding-on-twitter", "pinned-tweet-ideas"],
  related: ["remove-twitter-followers", "twitter-bookmarks-manager", "export-twitter-followers", "twitter-post-scheduler"],
};
