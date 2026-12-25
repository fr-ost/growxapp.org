import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * Mention and keyword monitor (All Tools, 2.6.0). Facts: docs/PRODUCT_FACTS.md, "All Tools" (Mention and keyword
 * monitor) and "Background jobs". A background job: never real time ("every hour", "every 15 minutes"), never replies.
 */
export const page: JobPage = {
  slug: "twitter-mention-tracker",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "Mention tracker",
  blurb: "A Twitter mention tracker for your name, keywords, hashtags and $cashtags, with grouped alerts.",
  icon: "at",
  primaryKeyword: "Twitter mention tracker",
  seoTitle: "Twitter Mention Tracker and Keyword Alerts",
  description:
    "A Twitter mention tracker in Chrome: watch mentions, keywords, hashtags and $cashtags on X, with an inbox and grouped alerts. Free: 2 monitors, every hour.",
  keywords: [
    "Twitter mention tracker",
    "Twitter keyword alerts",
    "track mentions on X",
    "Twitter hashtag tracker",
    "cashtag alerts on X",
    "GrowX",
  ],
  eyebrow: "Mention and keyword monitor · New in 2.6.0",
  h1: "Twitter mention tracker with keyword and hashtag alerts",
  lead:
    "GrowX's Mention and keyword monitor is a Twitter mention tracker that checks X's Latest search in the background while Chrome is open. Track mentions of you or your brand, keywords, exact phrases, hashtags and $cashtags. Each monitor keeps an inbox and sends grouped alerts. The free plan runs 2 monitors, checked every hour; Premium runs 25, checked every 15 minutes.",
  image: {
    src: "/screens/monitor-260.webp",
    alt: "GrowX New monitor form: words, exact phrase, mentions, hashtags, cashtags, from these accounts, language, likes and replies, and The X search it runs",
  },
  xHeading: "Know when X talks about you, your brand or your topic",
  highlights: [
    { title: "Mentions and keywords", text: "Track @mentions, your name, your brand or product, any keyword and exact phrases." },
    { title: "Hashtags and $cashtags", text: "Watch a campaign #hashtag or a $cashtag, alone or mixed with words." },
    { title: "Filters that cut the noise", text: "Posts from or not from certain accounts, a language, a minimum of likes or replies, and no reposts or replies if you like." },
    { title: "An inbox per monitor", text: "New matches land in a feed you can mark read or unread, and export as a CSV file anytime." },
    { title: "Grouped alerts, daily counts", text: "Alerts come grouped instead of one per post, and each monitor counts its matches per day." },
    { title: "25 monitors, every 15 minutes", text: "More monitors, checked more often, with 90 days of matches and counter charts.", premium: true },
  ],
  steps: [
    {
      title: "Create a monitor",
      text: "Open **All Tools**, then **Mention and keyword monitor**. Give it a name and fill in only what you need: words, a phrase, mentions, hashtags, cashtags, accounts or a language.",
    },
    {
      title: "Check the search it runs",
      text: "The form shows **The X search it runs**, so you see exactly what GrowX will look for. Leave out reposts or replies if you like, and switch on **Alert me** to get alerts.",
    },
    {
      title: "Read your inbox and reply yourself",
      text: "The first check doesn't alert you. After that, new matches land in the monitor's inbox, with grouped alerts. When a post deserves an answer, reply on X yourself.",
    },
  ],
  sections: [
    {
      heading: "What you can track with a Twitter mention tracker",
      paragraphs: [
        "People talk about you on X (Twitter) without tagging you. They write your name without the @, mention your product, ask about your topic or use your campaign hashtag. A mention tracker finds those posts because it searches for the words you choose, not only your @username. Each monitor can combine:",
      ],
      bullets: [
        "**Words and phrases**: all of these words, any of these words, this exact phrase, and none of these words to drop false matches.",
        "**Mentions**: your @username, a teammate's or a competitor's.",
        "**Hashtags and $cashtags**: a campaign tag, a community tag or a ticker.",
        "**Accounts**: posts from certain accounts, or leave certain accounts out.",
        "**Filters**: a language, at least this many likes or replies, and leave out reposts or replies.",
      ],
    },
    {
      heading: "How the monitor checks X",
      paragraphs: [
        "Each monitor turns your fields into one X search, shown under **The X search it runs**, so there is no guessing. GrowX runs it on X's Latest search in the background: every hour on the free plan, every 15 minutes on Premium. It is not real time, so a new post shows up at the next check, not the moment it is posted.",
        "The first check doesn't alert you. From then on, each new match goes into the monitor's feed: an inbox with read and unread, a CSV export and a count of matches per day, with counter charts on Premium. Alerts are grouped into one notification at most every 10 minutes, and you can turn on quiet hours for alerts in Settings (off by default, 22:00 to 08:00 when on).",
      ],
    },
    {
      heading: "Reply yourself, at the right moment",
      paragraphs: [
        "The monitor finds posts. It never replies, likes or posts for you. When a match deserves an answer, open it on X and reply yourself. A quick, helpful reply to someone asking about your product or your topic often does more than another post of your own, and the [reply strategy guide](/blog/twitter-reply-strategy) shows how to do it well.",
        "On Premium, GrowX AI can draft the reply, on your computer by default: with the [AI reply buttons](/features/x-reply-buttons) beside X's own reply box, or in the [AI Reply Assistant](/features/twitter-reply-targets) for fresh posts in your niche. You read and approve every reply, and you can edit it first.",
      ],
    },
    {
      heading: "Ideas for your first monitors",
      paragraphs: ["Start with the two free monitors and add more once you see what is useful:"],
      bullets: [
        "**Your brand**: your product name and @username, with none of these words for common false matches.",
        "**Your topic**: an exact phrase or a hashtag your audience uses, with a minimum of likes so you only see posts people noticed. The [hashtags guide](/blog/twitter-hashtags-guide) helps you pick one.",
        "**Competitors**: a competitor's name or @username, to see what people ask them and where you can help.",
        "**A launch**: your campaign hashtag, to count matches per day while the launch runs.",
      ],
    },
  ],
  safety: {
    question: "Is a mention tracker safe for my X account?",
    points: [
      "The monitor only reads X's search results. It never posts, replies, likes or follows.",
      "Checks run as background jobs, through one queue at X's pace: at most 150 reads an hour, 2.5 to 6 seconds apart, never at the same time as a follow or a delete.",
      "Any warning from X pauses every background job.",
      "Jobs run only while Chrome is open and you are signed in to x.com, never with Chrome closed or the computer off.",
      "**Settings > Background jobs** shows when each job runs next, with Run now, a switch per job, one switch to pause everything and quiet hours for alerts.",
      "Matches stay in your browser and are deleted after the days you keep: 7 on Free, 90 on Premium.",
    ],
  },
  limits: [
    { label: "Monitors", free: "2", premium: "25" },
    { label: "Checks", free: "Every hour", premium: "Every 15 minutes" },
    { label: "Matches kept", free: "7 days", premium: "90 days" },
    { label: "Counter charts", free: "-", premium: "Included" },
  ],
  faq: [
    {
      q: "How do I track mentions on Twitter?",
      a: "Create a monitor in GrowX's Mention and keyword monitor with your @username, your name and the spellings people use. GrowX checks X's Latest search in the background and puts new matches in an inbox, with grouped alerts. The free plan includes 2 monitors, checked every hour.",
    },
    {
      q: "Is the mention tracker real time?",
      a: "No. It checks every hour on the free plan and every 15 minutes on Premium, and only while Chrome is open and you are signed in to x.com. A new post shows up at the next check.",
    },
    {
      q: "Can it find posts that don't tag me?",
      a: "Yes. Put your name or brand in the words or exact phrase fields, and the monitor finds posts that use those words, even when they don't tag your @username.",
    },
    {
      q: "Will GrowX reply to mentions for me?",
      a: "No. GrowX never replies by itself. Open the post on X and reply yourself, or on Premium let GrowX AI draft a reply that you read, edit and approve.",
    },
    {
      q: "How many monitors can I create for free?",
      a: "Two, each checked every hour, with 7 days of matches kept. Premium allows 25 monitors checked every 15 minutes, keeps 90 days and adds counter charts. Every new GrowX account gets a 14-day Premium trial with no card.",
    },
  ],
  tools: ["/tools/twitter-engagement-rate-calculator"],
  relatedPosts: ["twitter-hashtags-guide", "twitter-marketing-strategy", "twitter-reply-strategy"],
  related: ["twitter-following-tracker", "twitter-reply-targets", "twitter-analytics", "export-twitter-followers"],
};
