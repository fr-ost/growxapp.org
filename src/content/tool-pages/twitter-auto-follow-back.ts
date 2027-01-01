import { FEATURE_VERSIONS, X_FOLLOW_RULE_LINKED } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * Auto follow back (2.6.3, Settings > Auto follow back). Facts: docs/PRODUCT_FACTS.md, "Auto follow back and New
 * follower DM", from the extension's shared/dm.js (FB) and background-followback.js. Free on every plan. Only people
 * who follow you after you turn it on; every follow-back counts toward the daily follow limit (the pace).
 */
export const page: JobPage = {
  slug: "twitter-auto-follow-back",
  since: FEATURE_VERSIONS.autoFollowBack.since,
  group: "follow",
  parent: "twitter-auto-follow",
  nav: "Auto follow back",
  blurb: "Twitter auto follow back for new followers: one at a time, inside your daily follow limit, free.",
  icon: "users",
  primaryKeyword: "Twitter auto follow back",
  seoTitle: "Twitter Auto Follow Back: Follow Back New Followers",
  description:
    "Twitter auto follow back in Chrome: GrowX follows back people who follow you, one at a time, skipping bots and inside your daily follow limit. Free.",
  keywords: [
    "Twitter auto follow back",
    "auto follow back on X",
    "follow back new followers automatically",
    "Twitter follow back tool",
    "auto follow back extension",
    "GrowX",
  ],
  eyebrow: "Auto follow back · New in 2.6.3",
  h1: "Twitter auto follow back for your new followers",
  lead:
    "GrowX's Auto follow back is a Twitter auto follow back feature in Chrome. Turn it on in Settings and GrowX follows back people who follow you from then on, from your own X account, one at a time and 1 to 3 minutes apart. It skips bots and your never-follow list, and every follow-back counts toward your daily follow limit. It is free.",
  image: {
    src: "/screens/followback-263.webp",
    alt: "GrowX Settings, Auto follow back card: the Follow back new followers switch, Most follow-backs a day set to 50, and Skip accounts that look like bots",
  },
  xHeading: "Follow back the people who follow you, without checking X all day",
  highlights: [
    { title: "One switch in Settings", text: "Turn on Follow back new followers and GrowX does the rest while Chrome is open." },
    { title: "Only new followers", text: "People who follow you after you turn it on are followed back. Nobody is followed twice." },
    { title: "One at a time", text: "1 to 3 minutes apart, a longer break after 10 in a row, at most 15 an hour." },
    { title: "Your number a day", text: "50 a day unless you change it, up to 200, and never more than your daily follow limit." },
    { title: "Skips who you'd skip", text: "Your never-follow list, accounts you already follow and accounts that look like bots." },
    { title: "Free on every plan", text: "Auto follow back is not a Premium feature. It works on the free plan." },
  ],
  steps: [
    {
      title: "Open Settings",
      text: "In the GrowX dashboard, open **Settings** and then the **Auto follow back** card.",
    },
    {
      title: "Set your number and turn it on",
      text: "Choose **Most follow-backs a day** (50 by default, up to 200), keep **Skip accounts that look like bots** on, switch on **Follow back new followers** and press **Save**.",
    },
    {
      title: "Keep Chrome open",
      text: "GrowX checks for new followers while Chrome is open and you are signed in to x.com. The **Recent** list on the card shows who was followed back and who was skipped, with the reason.",
    },
  ],
  sections: [
    {
      heading: "What Twitter auto follow back does",
      paragraphs: [
        "When someone follows you on X (Twitter), following them back is a small thank you, and it often starts a real connection. Doing it by hand means opening your followers list every day and checking who is new. Auto follow back does that check for you and follows back each new follower from your own X account.",
        "It only looks at people who follow you after you turn it on. The first check saves who follows you now, so nobody from before gets a sudden follow. From then on, each new follower waits a few minutes, then GrowX follows them back, one at a time.",
      ],
      bullets: [
        "**Who**: people who follow you after you turn it on. Nobody is followed back twice.",
        "**When**: 1 to 4 minutes after GrowX sees the follow, then 1 to 3 minutes between two follow-backs.",
        "**How many**: at most 15 an hour and your daily number, 50 unless you change it, 200 at most.",
        "**Skipped**: your never-follow list, accounts you already follow, follow requests already waiting, and anyone still waiting after 7 days.",
      ],
    },
    {
      heading: "Inside your daily follow limit, not on top of it",
      paragraphs: [
        "Every follow-back counts toward your daily follow limit, the same limit your pace sets for the [smart auto follow](/features/twitter-auto-follow) autopilot. If GrowX follows back 20 people today, the autopilot follows 20 fewer. The two never add up to more than your pace allows, which matters because X counts every follow the same way. The [follow limit guide](/blog/mass-follow-twitter-limits) explains why staying well under X's own limit is the careful choice.",
        "On the free plan the pace is Slow, about 100 follows a day, so a busy day of new followers leaves less room for the autopilot. That is on purpose: your account stays at a pace X is used to seeing from a person.",
        "Auto follow back also keeps its distance from everything else GrowX does. It never runs right next to another follow, a message or another action, so a follow-back, an autopilot follow, [List follow](/features/twitter-list-follow) and a tool's actions take turns at a careful pace.",
      ],
    },
    {
      heading: "Skip bots and accounts you never want to follow",
      paragraphs: [
        "Not every new follower deserves a follow back. Some are bots, some are spam and some are accounts you never want to follow. With **Skip accounts that look like bots** on (it is on by default), GrowX skips accounts with no profile photo, no posts or made this week, and accounts that follow thousands with almost no followers.",
        "Your **Never follow** list in Settings applies here too: anyone on it is never followed back, whatever else happens. To clean up bot followers you already have, use [Remove followers](/features/remove-twitter-followers), and to see who never followed you back, use the [follow back checker](/features/twitter-follow-back-checker).",
      ],
    },
    {
      heading: "Works with New follower DM",
      paragraphs: [
        "GrowX 2.6.2 added [New follower DM](/features/twitter-auto-dm), a welcome message you write for people who follow you. When both are on, one check for new followers feeds both: GrowX follows the person back first, then your message goes out a few minutes later. Each has its own switch, so you can use either one alone.",
      ],
    },
  ],
  safety: {
    question: "Is auto follow back safe for my X account?",
    rule: `${X_FOLLOW_RULE_LINKED} X has not approved GrowX, so following back with it carries some risk too. Following back by hand is the safest choice.`,
    points: [
      "One follow-back at a time, 1 to 3 minutes apart, with a longer break of 10 to 20 minutes after 10 in a row.",
      "At most 15 an hour and your daily number, only inside your active hours if you set them, and every follow-back counts toward your daily follow limit.",
      "Any warning from X stops it until you resume. If X says its daily follow limit is reached, it waits. **Alt+Shift+S** stops it too.",
      "It runs only while Chrome is open and you are signed in to x.com, never with Chrome closed or the computer off.",
      "Settings stay on this computer only. No tool can promise zero risk on X, so start with the default 50 a day.",
    ],
  },
  limits: [
    { label: "Auto follow back", free: "Included", premium: "Included" },
    { label: "Follow-backs a day", free: "50 by default, up to 200", premium: "50 by default, up to 200" },
    { label: "Per hour", free: "At most 15", premium: "At most 15" },
    { label: "Daily follow limit", free: "Slow pace, about 100", premium: "Your pace" },
  ],
  faq: [
    {
      q: "Can I auto follow back on Twitter?",
      a: "Yes. Turn on Auto follow back in GrowX's Settings and GrowX follows back people who follow you from then on, from your own X account, one at a time. It is free and works while Chrome is open and you are signed in to x.com.",
    },
    {
      q: "Will it follow back people who followed me before I turned it on?",
      a: "No. The first check saves who follows you now, and only people who follow you after that are followed back. To find older followers you don't follow, use the follow back checker in Cleanup.",
    },
    {
      q: "How many people does it follow back a day?",
      a: "50 unless you change it, up to 200, and never more than 15 an hour. Every follow-back also counts toward your daily follow limit, so it never goes past the pace you chose for the autopilot.",
    },
    {
      q: "Does it follow back bots?",
      a: "Not with Skip accounts that look like bots on, which is the default. It skips accounts with no profile photo, no posts or made this week, plus anyone on your never-follow list.",
    },
    {
      q: "Is auto follow back a Premium feature?",
      a: "No. Auto follow back and New follower DM both work on the free plan. Premium adds faster follow paces for the autopilot, and every new GrowX account gets a 14-day Premium trial with no card.",
    },
  ],
  tools: ["/tools/twitter-follower-ratio-calculator"],
  relatedPosts: ["auto-follow-back-twitter", "follow-for-follow-twitter", "mass-follow-twitter-limits"],
  related: ["twitter-auto-dm", "twitter-auto-follow", "twitter-follow-back-checker", "remove-twitter-followers"],
};
