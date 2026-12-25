import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * New follower DM (2.6.2, Settings > New follower DM). Facts: docs/PRODUCT_FACTS.md, "Auto follow back and New
 * follower DM", from the extension's shared/dm.js (LIMITS) and background-newdm.js. Free on every plan. Only a welcome
 * message you write, only to people who follow you after you turn it on: never cold DMs, never a list of strangers.
 */
export const page: JobPage = {
  slug: "twitter-auto-dm",
  since: FEATURE_VERSIONS.newFollowerDm.since,
  group: "follow",
  parent: "twitter-auto-follow",
  nav: "New follower DM",
  blurb: "A Twitter auto DM for new followers: your own welcome message, sent one at a time, free.",
  icon: "message",
  primaryKeyword: "Twitter auto DM",
  seoTitle: "Twitter Auto DM for New Followers: Welcome Messages",
  description:
    "A Twitter auto DM for new followers: GrowX sends your own welcome message from your X account, one at a time, a few minutes after each follow. Free.",
  keywords: [
    "Twitter auto DM",
    "auto DM new followers on X",
    "Twitter welcome message for new followers",
    "X auto DM extension",
    "Twitter DM new followers automatically",
    "GrowX",
  ],
  eyebrow: "New follower DM · New in 2.6.2",
  h1: "Twitter auto DM for new followers, in your own words",
  lead:
    "GrowX's New follower DM is a Twitter auto DM for one job: welcoming people who follow you. Write your message, turn it on in Settings, and GrowX sends it from your own X account to people who follow you from then on, one at a time, a few minutes after each follow. Nobody gets two, and it is free.",
  image: {
    src: "/screens/newdm-263.webp",
    alt: "GrowX Settings, New follower DM card: Your message with the example text, the {first_name}, {name} and {username} buttons, a preview and Most messages a day set to 20 (example message)",
  },
  xHeading: "Say thanks to every new follower, without sending each message by hand",
  highlights: [
    { title: "Your own message", text: "Write up to 1,000 characters, or start from Use an example and make it yours." },
    { title: "Up to 3 versions", text: "Versions take turns, so new followers don't all get the same words." },
    { title: "Names filled in", text: "Add {first_name}, {name} or {username}, and check the preview before you save." },
    { title: "Only new followers", text: "People who follow you after you turn it on. Nobody gets two messages." },
    { title: "A slow, steady pace", text: "One at a time, at most 6 an hour and 20 a day unless you change it, up to 50." },
    { title: "Free on every plan", text: "New follower DM is not a Premium feature. It works on the free plan." },
  ],
  steps: [
    {
      title: "Write your message",
      text: "In the GrowX dashboard, open **Settings** and then **New follower DM**. Write your message or press **Use an example**, add a name with **{first_name}**, and **Add another version** if you like.",
    },
    {
      title: "Set your number and turn it on",
      text: "Choose **Most messages a day** (20 by default, up to 50), keep **Skip accounts that look like bots** on, switch on **Send a DM to new followers** and press **Save**.",
    },
    {
      title: "Reply yourself when they answer",
      text: "GrowX sends the welcome message only. When someone replies, the conversation is yours on X. The **Recent** list on the card shows who got a message and who was skipped, with the reason.",
    },
  ],
  sections: [
    {
      heading: "What a Twitter auto DM for new followers does",
      paragraphs: [
        "A short thank you to each new follower is one of the easiest ways to start a real conversation on X (Twitter). Doing it by hand means checking your followers list every day and typing the same kind of message again and again. New follower DM sends your welcome message for you, from your own X account, through x.com in your browser.",
        "It is narrow on purpose. It only messages people who follow you after you turn it on: the first check saves who follows you now, so nobody from before gets a message out of the blue. It never sends cold messages to strangers, never messages a list of accounts and never replies to conversations for you.",
      ],
      bullets: [
        "**Who**: people who follow you after you turn it on. Nobody gets two.",
        "**When**: 2 to 8 minutes after GrowX sees the follow, then 4 to 9 minutes between two messages.",
        "**How many**: at most 6 an hour and your daily number, 20 unless you change it, 50 at most.",
        "**Skipped**: people you already talk to, people whose messages are closed, and anyone still waiting after 2 days.",
      ],
    },
    {
      heading: "Write a welcome message people want to answer",
      paragraphs: [
        "The best welcome messages are short, personal and easy to reply to. Say thanks, say in one line what you post about, and ask one simple question. Use **{first_name}** so it reads like a note to one person, and write up to 3 versions so new followers don't all get the same words. The preview shows exactly what a person will see.",
        "Leave the link out of the first message. GrowX shows a hint when your message has one, because a link in a first message is what X's spam checks look at hardest. Share it later in the conversation, once the person answers. The [reply strategy guide](/blog/twitter-reply-strategy) has more on starting conversations that turn into followers who stay.",
      ],
      bullets: [
        "\"Hi {first_name}, thanks for the follow! I post about indie hacking every day. What are you building right now?\"",
        "\"Thanks for following, {first_name}. I share one design tip a day here. Anything you'd like me to cover?\"",
      ],
    },
    {
      heading: "Skip bots, closed messages and people you know",
      paragraphs: [
        "With **Skip accounts that look like bots** on (it is on by default), GrowX skips accounts with no profile photo, no posts or made this week, and accounts that follow thousands with almost no followers. A message to a bot wastes one of your daily messages and does nothing for you.",
        "People who already talk to you in DMs are skipped, so a friend who follows you doesn't get a welcome message. People whose messages are closed are skipped too, and so is anyone still waiting after 2 days, so nobody gets a welcome long after they followed.",
      ],
    },
    {
      heading: "Use it with auto follow back",
      paragraphs: [
        "GrowX 2.6.3 added [Auto follow back](/features/twitter-auto-follow-back). When both are on, one check for new followers feeds both: GrowX follows the person back first, then your message goes out a few minutes later. A message and a follow are never sent right next to each other. Pair them with the [smart auto follow](/features/twitter-auto-follow) autopilot and each new follower it brings in gets a thank you.",
      ],
    },
  ],
  safety: {
    question: "Is an auto DM safe for my X account?",
    points: [
      "One message at a time, 4 to 9 minutes apart, with a longer break of 15 to 30 minutes after 5 in a row.",
      "At most 6 an hour and your daily number, only inside your active hours if you set them, and never next to a follow or another action.",
      "Any warning from X stops it until you resume. If X flags a message as automated, Resume waits 6 hours. **Alt+Shift+S** stops it too.",
      "It runs only while Chrome is open and you are signed in to x.com, never with Chrome closed or the computer off.",
      "Your message and settings stay on this computer only. No tool can promise zero risk on X, so start low and keep the first message free of links.",
    ],
  },
  limits: [
    { label: "New follower DM", free: "Included", premium: "Included" },
    { label: "Messages a day", free: "20 by default, up to 50", premium: "20 by default, up to 50" },
    { label: "Per hour", free: "At most 6", premium: "At most 6" },
    { label: "Message versions", free: "Up to 3", premium: "Up to 3" },
  ],
  faq: [
    {
      q: "Can I send an auto DM to new followers on Twitter?",
      a: "Yes. Write your welcome message in GrowX's Settings, under New follower DM, and turn it on. GrowX sends it from your own X account to people who follow you from then on, one at a time, while Chrome is open and you are signed in to x.com. It is free.",
    },
    {
      q: "Does GrowX send DMs to people who don't follow me?",
      a: "No. New follower DM only messages people who follow you after you turn it on, and nobody gets two. GrowX never sends cold messages, never messages a list of accounts and never replies to DMs for you.",
    },
    {
      q: "How many DMs does it send a day?",
      a: "20 unless you change it, up to 50, and never more than 6 an hour. Each message waits 2 to 8 minutes after the follow, and messages go out 4 to 9 minutes apart.",
    },
    {
      q: "Can I put a link in the welcome message?",
      a: "You can, but GrowX shows a hint when you do: a link in a first message is what X's spam checks look at hardest. A short thank you with one question works better, and you can share the link once the person answers.",
    },
    {
      q: "Is New follower DM a Premium feature?",
      a: "No. New follower DM and Auto follow back both work on the free plan. Every new GrowX account also gets a 14-day Premium trial with no card, for faster follow paces and GrowX AI.",
    },
  ],
  tools: ["/tools/tweet-templates"],
  relatedPosts: ["auto-dm-new-followers-twitter", "twitter-reply-strategy", "how-to-increase-twitter-engagement"],
  related: ["twitter-auto-follow-back", "twitter-auto-follow", "twitter-top-fans", "twitter-reply-targets"],
};
