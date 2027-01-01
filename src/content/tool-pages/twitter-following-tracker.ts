import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * Account watcher (All Tools, 2.6.0). Facts: docs/PRODUCT_FACTS.md, "All Tools" (Account watcher) and "Background jobs".
 * A background job: never real time, only while Chrome is open and signed in to x.com.
 */
export const page: JobPage = {
  slug: "twitter-following-tracker",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "Account watcher",
  blurb: "A Twitter following tracker: see who any X account follows next, with an alert when it does.",
  icon: "eye",
  primaryKeyword: "Twitter following tracker",
  seoTitle: "Twitter Following Tracker: See Who They Follow",
  description:
    "A Twitter following tracker in Chrome: GrowX watches any X account and alerts you when it follows someone new. Free for 3 accounts, checked every 24 hours.",
  keywords: [
    "Twitter following tracker",
    "see who someone follows on Twitter",
    "track new follows on X",
    "Twitter follow alerts",
    "watch competitors on X",
    "GrowX",
  ],
  eyebrow: "Account watcher · New in 2.6.0",
  h1: "Twitter following tracker: see who any account follows next",
  lead:
    "GrowX's Account watcher is a Twitter following tracker for any X account you choose: a creator, a competitor, an investor or a community account in your niche. It checks in the background while Chrome is open and alerts you when the account follows or unfollows someone. The free plan watches 3 accounts every 24 hours; Premium watches 50 every 6 hours.",
  image: {
    src: "/screens/watcher-260.webp",
    alt: "GrowX Account watcher: Watch an account box, From my People list, Check now and Export CSV, Watched accounts and a Feed with New follows and Smart follows",
  },
  xHeading: "Know who any account on X follows next",
  highlights: [
    { title: "Any X account", text: "Watch a creator, a competitor, an investor or a community account. Add a username, a profile link or several at once." },
    { title: "New follows and unfollows", text: "GrowX alerts you when a watched account follows or unfollows someone, and new follows land in the Feed." },
    { title: "No flood of old follows", text: "The first check only saves a starting point. From then on, you see only what is new." },
    { title: "New followers of smaller accounts", text: "For accounts under 5,000 followers, the watcher can also track who starts following them." },
    { title: "A feed you can export", text: "Kept for up to 90 days on Free and 365 days on Premium, and ready to export as a CSV file." },
    { title: "Smart follows", text: "Accounts that 2 or more of your watched accounts just followed, in their own tab.", premium: true },
  ],
  steps: [
    {
      title: "Add the accounts to watch",
      text: "Open **All Tools**, then **Account watcher**. Type a @username, paste a profile link or add several at once, or pick people **From my People list**.",
    },
    {
      title: "Let the first check set a starting point",
      text: "The first check saves where each list is now, so old follows don't flood your feed. Keep Chrome open and stay signed in to x.com.",
    },
    {
      title: "Read the feed and decide",
      text: "New follows land in the **Feed**, with an alert. Open the profiles that look interesting and decide what to do yourself. GrowX only reads.",
    },
  ],
  sections: [
    {
      heading: "Why track who other accounts follow",
      paragraphs: [
        "What an account follows on X (Twitter) says a lot about what it pays attention to. When a creator in your niche follows a new voice, a competitor follows a new partner or an investor follows a young startup, you could spot it in their following list. But only by opening that list and scrolling, every day.",
        "A Twitter following tracker does that checking for you. You pick the accounts, GrowX checks them on a schedule and the new follows come to you. It is a simple way to find new people worth knowing, keep an eye on competitors and see who is getting attention in your niche. The [X Lists guide](/blog/twitter-lists-guide) shows how to keep your best finds in one place.",
      ],
    },
    {
      heading: "How the Account watcher checks an account",
      paragraphs: [
        "The first check of an account only saves a starting point: where its following list is now. You don't get a flood of old follows, only the changes from then on. After that, each check reads the top 200 of the list at X's pace and tells you who was followed or unfollowed since the last one.",
        "The free plan checks each watched account every 24 hours, and Premium every 6 hours. It is not real time: a new follow shows up at the next check, not the minute it happens. For an account under 5,000 followers, the watcher can also track its new followers, which helps with a small community or a new project you care about.",
      ],
    },
    {
      heading: "Smart follows: when several accounts you watch agree",
      paragraphs: [
        "On Premium, the **Smart follows** tab lists accounts that 2 or more of your watched accounts just followed. One follow can be noise. When several people you respect follow the same new account, it is usually worth a look.",
        "Premium also raises the watcher from 3 to 50 accounts, checks every 6 hours instead of every 24 and keeps your feed for up to 365 days instead of 90. Every new GrowX account gets a 14-day [Premium](/pricing) trial with no card, so you can try Smart follows on your own niche first.",
      ],
    },
    {
      heading: "Account watcher, follower tracker or unfollower tracker?",
      paragraphs: [
        "GrowX has a few trackers, and each answers a different question. The Account watcher looks at **other** accounts: who they follow or unfollow next and, for smaller accounts, who follows them. The [follower tracker](/features/twitter-follower-tracker) looks at **your** followers over time, once a day, and the [unfollower tracker](/features/twitter-unfollower-tracker) shows who unfollowed **you**.",
        "The watcher only reads. It never follows anyone for you. If it finds accounts you want to follow, follow them yourself or paste them into [List follow](/features/twitter-list-follow), which follows exactly the accounts on your list at a human pace. And if a watched account's audience fits you, add it as a source to [follow its newest followers](/features/follow-followers-of-any-account).",
      ],
    },
  ],
  safety: {
    question: "Is the Account watcher safe for my X account?",
    points: [
      "The watcher only reads. It never follows or unfollows anyone for you.",
      "Checks run as background jobs, through one queue at X's pace: at most 150 reads an hour, 2.5 to 6 seconds apart, never at the same time as a follow or a delete.",
      "Any warning from X pauses every background job.",
      "Jobs run only while Chrome is open and you are signed in to x.com, never with Chrome closed or the computer off.",
      "**Settings > Background jobs** shows what runs and when, with Run now, a switch per job, one switch to pause everything and quiet hours for alerts.",
      "GrowX never asks for your X password and uses no X app connection. Your watched accounts and feed stay in your browser.",
    ],
  },
  limits: [
    { label: "Watched accounts", free: "3", premium: "50" },
    { label: "Checks", free: "Every 24 hours", premium: "Every 6 hours" },
    { label: "Feed kept", free: "Up to 90 days", premium: "Up to 365 days" },
    { label: "Smart follows", free: "-", premium: "Included" },
  ],
  faq: [
    {
      q: "Can I see who someone follows on Twitter?",
      a: "You can open an account's following list on X, but X doesn't tell you when it changes. GrowX's Account watcher checks the accounts you choose and alerts you to new follows and unfollows: every 24 hours on the free plan, every 6 hours on Premium.",
    },
    {
      q: "Will I get all their old follows on the first check?",
      a: "No. The first check only saves a starting point, so there is no flood of old follows. From the next check on, you see who each account followed or unfollowed since the last one.",
    },
    {
      q: "Is the Account watcher real time?",
      a: "No. It checks every 24 hours on the free plan and every 6 hours on Premium, and only while Chrome is open and you are signed in to x.com. A new follow shows up at the next check.",
    },
    {
      q: "How many accounts can I watch for free?",
      a: "Three, each checked every 24 hours, with the feed kept for up to 90 days. Premium watches 50 accounts every 6 hours, keeps the feed for up to 365 days and adds Smart follows. Every new GrowX account gets a 14-day Premium trial with no card.",
    },
    {
      q: "Does the watcher follow the accounts it finds?",
      a: "No. It only reads and tells you what changed. To follow someone it found, follow them yourself, or paste them into List follow, which follows exactly the accounts on your list at a human pace.",
    },
  ],
  tools: ["/tools/twitter-follower-ratio-calculator"],
  relatedPosts: ["how-to-find-your-niche-on-twitter", "twitter-lists-guide", "twitter-marketing-strategy"],
  related: ["twitter-mention-tracker", "twitter-follower-tracker", "export-twitter-followers", "twitter-list-manager"],
};
