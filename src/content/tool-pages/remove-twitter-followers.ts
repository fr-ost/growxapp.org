import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * Followers cleanup (All Tools, new in 2.6.0). Every claim is from docs/PRODUCT_FACTS.md: All Tools (Followers cleanup,
 * Export center), the safety engine and Analytics > Audience segments. No follower read cap is stated on purpose.
 */
export const page: JobPage = {
  slug: "remove-twitter-followers",
  since: FEATURE_VERSIONS.allTools.since,
  group: "cleanup",
  parent: "twitter-toolkit",
  nav: "Remove followers",
  blurb: "Remove followers on Twitter without blocking them: likely bots, inactive, private and empty accounts.",
  icon: "broom",
  primaryKeyword: "remove followers on Twitter",
  seoTitle: "Remove Followers on Twitter Without Blocking",
  description:
    "Remove followers on Twitter without blocking them. GrowX finds likely bots and inactive or empty accounts, then removes them one at a time at a careful pace.",
  keywords: [
    "remove followers on Twitter",
    "remove followers without blocking",
    "remove bot followers on X",
    "bulk remove Twitter followers",
    "block bot followers on Twitter",
    "Twitter follower cleanup",
    "GrowX",
  ],
  eyebrow: "Followers cleanup · New in 2.6.0",
  h1: "Remove followers on Twitter: bots, inactive and empty accounts",
  lead:
    "To remove followers on Twitter in bulk, open Followers cleanup in GrowX's All Tools. Read your followers, pick a group such as likely bots, inactive, private, no photo or no bio, then preview and confirm. GrowX uses X's own Remove follower: they stop following you and are not blocked. The free plan handles 50 accounts per run, Premium 1,000.",
  image: {
    src: "/screens/fcleanup-260.webp",
    alt: "GrowX Followers cleanup page: Action step with Remove follower, Block, Mute, Unblock and Unmute, and Who step with Audience quality, Filter and Pasted list",
  },
  xHeading: "Clean up your followers on X (Twitter)",
  highlights: [
    { title: "Remove without blocking", text: "GrowX uses X's own Remove follower: the person stops following you and is not blocked." },
    { title: "Groups ready to pick", text: "Likely bots, inactive accounts (no post in 90+ days, or none), private accounts, and profiles with no photo or no bio." },
    { title: "Or bring your own list", text: "When the groups don't fit, narrow your followers with a filter or paste your own list." },
    { title: "Protected people stay", text: "VIPs, people you tagged or wrote a note about, mutuals and your never-touch list are left out of every action." },
    { title: "Undo blocks and mutes", text: "Unblock or unmute anytime from the same page. A removal is the one action GrowX can't undo." },
    { title: "1,000 accounts per run", text: "Premium raises a run from 50 accounts to 1,000, for a big cleanup in fewer runs.", premium: true },
  ],
  steps: [
    { title: "Pick the action", text: "Open **All Tools**, then **Followers cleanup**, and choose Remove follower, Block, Mute, Unblock or Unmute." },
    { title: "Pick who", text: "Press **Read my followers**, then choose a group from Audience quality, set a filter or paste a list. Protected people are left out." },
    { title: "Preview, then confirm", text: "Check the list and try a dry run if you like: it sends nothing. When you confirm, GrowX works through the list one account at a time." },
  ],
  sections: [
    {
      heading: "Remove, block or mute: which one to pick",
      paragraphs: [
        "Followers cleanup has three actions for followers you don't want, plus two that undo. Pick the lightest one that solves your problem:",
      ],
      bullets: [
        "**Remove follower** uses X's own Remove follower. The person stops following you and is not blocked. It is the lightest option, and it can't be undone from GrowX.",
        "**Block** goes further: a blocked account can't follow you. **Unblock** reverses it whenever you like.",
        "**Mute** keeps the person as a follower and hides their posts from your timeline. **Unmute** reverses it.",
        "**Not sure?** Removing is usually enough for likely bots and abandoned accounts. Block is for accounts you want kept away, and mute for people who can keep following you but whose posts you'd rather not see.",
      ],
    },
    {
      heading: "How GrowX finds bots, inactive and empty accounts",
      paragraphs: [
        "Press **Read my followers** and GrowX reads your followers from X, with their profiles. The Audience quality tab sorts them into groups you can act on, and the Filter and Pasted list tabs cover everything else. On Premium, a segment you saved in Analytics > Audience can also be sent to Followers cleanup in bulk.",
        "**Likely** is the honest word here. A real person who never set up a profile can look like a bot, so look through the list before you confirm. If you first want a picture of how real your audience is, run a [fake follower check](/features/twitter-audience-quality).",
      ],
      bullets: [
        "**Likely bots:** a points rule from the profile. It adds points for no photo, almost no posts, a brand-new account, an empty bio, following far more accounts than follow them back, and a handle ending in many digits.",
        "**Inactive:** no post in 90 days or more, or no post at all.",
        "**Private, no photo, no bio:** protected accounts, accounts without a profile photo and accounts that left the bio empty.",
      ],
    },
    {
      heading: "Who is never touched",
      paragraphs: [
        "You decide who is touched. A run starts only from a list you previewed and confirmed, and a dry run sends nothing to X, so you can try it first.",
        "Some followers are protected on top of that. GrowX leaves them out of every action, even when they match a group:",
      ],
      bullets: [
        "**VIPs**, and people you tagged or wrote a note about in **People**.",
        "**Mutuals**: people who follow you and whom you follow back.",
        "**Your never-touch list**, for anyone else you want kept out of a cleanup.",
      ],
    },
    {
      heading: "Removing followers is not unfollowing",
      paragraphs: [
        "The two are easy to mix up. Followers cleanup works on people who follow **you**. To clear out people **you** follow, such as accounts that don't follow back or went quiet, use [the unfollow tool](/features/twitter-unfollow-tool) instead.",
        "Removing followers also makes your follower count smaller, so do it for a cleaner audience, not for nicer numbers. Our [follower ratio guide](/blog/twitter-follower-ratio) explains how your followers and following compare.",
        "Want a record first? The [Export center](/features/export-twitter-followers) saves your followers, or just the likely bots, as a CSV file (the first 500 rows on Free). It can also export your blocked and muted lists later.",
      ],
    },
  ],
  safety: {
    question: "Is it safe to remove followers on Twitter in bulk?",
    points: [
      "Every action has its own pace in GrowX's safety engine. Removals wait 45 to 100 seconds, take a 12-minute break every 12 and stop at 25 an hour and 150 a day.",
      "Blocks are slower: 50 to 110 seconds apart, 15 minutes off every 10, at most 20 an hour and 120 a day. Mutes and unblocks wait 35 to 80 seconds (10 minutes every 15, 30 an hour, 200 a day), unmutes 30 to 70 seconds (8 minutes every 20, 40 an hour, 300 a day).",
      "A rate limit, an automation warning, a challenge, a sign-out, a locked or suspended account, an account switch or a refused request stops the run. Nothing is retried around it, and Resume waits for X: 15 minutes after a rate limit, 6 hours after an automation warning.",
      "A run never overlaps the autopilot, List follow, an unfollow run or a read. It continues after a Chrome restart, and **Alt+Shift+S** stops it.",
      "GrowX works inside your own x.com session in Chrome. It never asks for your X password and doesn't use an X app connection.",
    ],
  },
  limits: [
    { label: "Accounts per run", free: "50", premium: "1,000" },
    { label: "Remove, block, mute, unblock, unmute", free: "Included", premium: "Included" },
    { label: "Removal pace", free: "45 to 100 s apart, 25 an hour, 150 a day", premium: "Same" },
    { label: "Bulk actions on an Audience segment", free: "-", premium: "Included" },
  ],
  faq: [
    {
      q: "Does removing a follower block them?",
      a: "No. GrowX uses X's own Remove follower: the person stops following you and is not blocked. If you want them blocked, pick Block instead. A block can be undone later with Unblock; a removal can't be undone from GrowX.",
    },
    {
      q: "Can GrowX remove bot followers?",
      a: "Yes. Read your followers, pick the likely bots group and confirm. That group comes from a points rule on the profile, so a real person with an empty profile can land in it. Look through the list first, and try a dry run if you want: it sends nothing.",
    },
    {
      q: "How many followers can I remove at once?",
      a: "Followers cleanup is free with limits: 50 accounts per run. [Premium](/pricing) raises that to 1,000. Removals stay within 25 an hour and 150 a day, so a run of 1,000 takes about a week. That is slow on purpose.",
    },
    {
      q: "Will GrowX remove my mutuals or VIPs?",
      a: "No. VIPs, people you tagged or wrote a note about, mutuals and your never-touch list are protected from every action, even when they match a group such as likely bots or inactive.",
    },
    {
      q: "What is the difference between removing followers and unfollowing?",
      a: "Removing a follower stops someone from following you. Unfollowing stops you from following them. Followers cleanup does the first; GrowX's Cleanup scan, which finds accounts that don't follow back or went inactive, does the second.",
    },
  ],
  tools: ["/tools/twitter-follower-ratio-calculator", "/tools/x-profile-checker"],
  relatedPosts: ["twitter-follower-ratio", "follow-for-follow-twitter", "unfollow-inactive-accounts-twitter"],
  related: ["twitter-audience-quality", "twitter-unfollow-tool", "export-twitter-followers", "delete-old-tweets"],
};
