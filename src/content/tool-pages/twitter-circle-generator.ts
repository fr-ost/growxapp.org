import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * My X Circle (All Tools, 2.6.0). Facts: docs/PRODUCT_FACTS.md, "All Tools" (My X Circle), "Background jobs" and the data
 * line (profile photos load from X's image hosts). An image of your interactions, not X's old Circle feature.
 */
export const page: JobPage = {
  slug: "twitter-circle-generator",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "My X Circle",
  blurb: "A Twitter circle generator: a shareable image of the people you interact with most on X.",
  icon: "users",
  primaryKeyword: "Twitter circle generator",
  seoTitle: "Twitter Circle Generator: Your Top Interactions",
  description:
    "A Twitter circle generator in Chrome: GrowX turns your public interactions on X into a 1200 x 1200 image of your circle, ready to share. Free with limits.",
  keywords: [
    "Twitter circle generator",
    "X circle generator",
    "Twitter interaction circle",
    "Twitter circle image",
    "who I interact with most on Twitter",
    "GrowX",
  ],
  eyebrow: "My X Circle · New in 2.6.0",
  h1: "Twitter circle generator for the people you talk to most",
  lead:
    "My X Circle is GrowX's Twitter circle generator: a shareable 1200 x 1200 image of the people you interact with most on X (Twitter). It scores public replies, quotes, reposts, likes and mentions over 30, 60 or 90 days, places people in three rings and updates itself about once a day in the background while Chrome is open.",
  image: {
    src: "/screens/circle-260.webp",
    alt: "GrowX My X Circle page: Time window of 30, 60 or 90 days, Your circle status, Update now, Update automatically, People in each ring and the card preview",
  },
  xHeading: "Your circle on X, scored from public interactions",
  highlights: [
    { title: "A 1200 x 1200 image", text: "A square, shareable card of the people you interact with most on X." },
    { title: "Clear scoring", text: "Replies and quotes count 3, reposts 2 and likes 1. Your own replies and mentions count 2." },
    { title: "Three rings", text: "Rings of 8, 15 and 26 people, or up to 12, 24 and 40 if you want a fuller card." },
    { title: "Your window, your theme", text: "Look back 30, 60 or 90 days and pick one of 8 card themes." },
    { title: "Updates by itself", text: "After you first open it, it builds in the background and updates about once a day." },
    { title: "Hide the mark", text: "Free images carry a small growxapp.org mark. Premium can hide it.", premium: true },
  ],
  steps: [
    {
      title: "Open My X Circle once",
      text: "Open **All Tools**, then **My X Circle**, while you are signed in to x.com in Chrome. Your circle builds by itself in the background after that.",
    },
    {
      title: "Pick a window, rings and a theme",
      text: "Choose 30, 60 or 90 days, set the **People in each ring** and pick a card theme. Press **Update now** for a fresh one, or leave **Update automatically** on.",
    },
    {
      title: "Share it on X",
      text: "Share the image through X's own compose window and add a few words, for example a thank-you to the people in it.",
    },
  ],
  sections: [
    {
      heading: "What a Twitter circle generator shows",
      paragraphs: [
        "A Twitter circle generator turns your recent interactions into one picture: the people you talk to most, arranged in rings. It makes a fun post, and it is also a useful mirror. You may find that the people you think of as your community are not the ones who reply to you most, or that someone you rarely notice shows up on almost every post.",
        "My X Circle builds that picture inside GrowX, from public interactions only. The people with the most points fill three rings of 8, 15 and 26 people, and you can raise them to 12, 24 and 40 for a fuller card. It is an image of your interactions, not X's old Circle feature for private posts.",
      ],
    },
    {
      heading: "How the scoring works",
      paragraphs: [
        "GrowX counts each public interaction in the time window you pick, 30, 60 or 90 days, and adds up the points for each person. A short window shows who is around right now; a long one shows who has stayed with you.",
      ],
      bullets: [
        "**Replies and quotes count 3.** Writing something takes more effort than a tap.",
        "**Reposts count 2.** They put your post in front of someone else's followers.",
        "**Likes count 1.** A light signal, but many likes from one person add up.",
        "**Your own replies and mentions count 2.** A circle goes both ways, so the people you reply to and mention count too.",
      ],
    },
    {
      heading: "Built in the background, kept in your browser",
      paragraphs: [
        "You don't have to press a button and wait. After you first open My X Circle, it builds itself in the background and updates about once a day, as one of GrowX's background jobs. Those jobs run only while Chrome is open and you are signed in to x.com, through one queue at X's pace.",
        "Only public interactions count, and your circle stays in your browser: none of it is sent to GrowX, and profile photos load from X's own image hosts. Pick one of 8 card themes, then share the image through X's own compose window. Free images carry a small growxapp.org mark; on [Premium](/pricing) you can hide it.",
      ],
    },
    {
      heading: "My X Circle, top fans or analytics?",
      paragraphs: [
        "They look at the same people from different sides. [Top fans](/features/twitter-top-fans) is a list in Analytics of who likes and replies to your posts most. My X Circle also counts the people you reply to and mention, and turns the result into an image to share. For the numbers behind your posts and your growth, see [Twitter analytics](/features/twitter-analytics).",
        "Your circle also makes a natural thank-you post. Ask before you tag anyone you are unsure about, and keep such posts rare so they stay special. To give something back, the [giveaway picker](/features/twitter-giveaway-picker) draws random winners from a post's replies, reposts, quotes and likes, and the [personal branding guide](/blog/personal-branding-on-twitter) has more ideas for building a name on X.",
      ],
    },
  ],
  safety: {
    question: "Is My X Circle safe and private?",
    points: [
      "It only reads public interactions. It never posts, replies, likes or follows by itself.",
      "Your circle is worked out in your browser, and none of it is sent to GrowX. Profile photos load from X's own image hosts.",
      "It runs as a background job, through one queue at X's pace: at most 150 reads an hour, 2.5 to 6 seconds apart, never at the same time as a follow or a delete.",
      "Any warning from X pauses every background job, and jobs run only while Chrome is open and you are signed in to x.com.",
      "**Settings > Background jobs** shows when it runs next, with Run now, a switch to turn it off and one switch to pause everything.",
      "GrowX never asks for your X password and uses no X app connection.",
    ],
  },
  limits: [
    { label: "Circle image, 1200 x 1200", free: "Included", premium: "Included" },
    { label: "Time window", free: "30, 60 or 90 days", premium: "30, 60 or 90 days" },
    { label: "People in the rings", free: "8, 15 and 26 (up to 12, 24 and 40)", premium: "8, 15 and 26 (up to 12, 24 and 40)" },
    { label: "growxapp.org mark", free: "A small mark on the image", premium: "Can be hidden" },
  ],
  faq: [
    {
      q: "What is a Twitter circle generator?",
      a: "A tool that makes an image of the people you interact with most on X. GrowX's My X Circle scores public replies, quotes, reposts, likes and your own replies and mentions over 30, 60 or 90 days, then places the top people in three rings.",
    },
    {
      q: "Is this the same as Twitter Circle?",
      a: "No. My X Circle is an image of your interactions, not X's old Circle feature for private posts. It changes nothing about who can see your posts.",
    },
    {
      q: "Is My X Circle free?",
      a: "Yes, with limits: free images carry a small growxapp.org mark, and Premium can hide it. Every new GrowX account gets a 14-day Premium trial with no card.",
    },
    {
      q: "How often does my circle update?",
      a: "About once a day, in the background, while Chrome is open and you are signed in to x.com. Press Update now when you want a fresh one.",
    },
    {
      q: "Does GrowX upload my interactions?",
      a: "No. Your circle is worked out in your browser from public interactions on X, and none of it is sent to GrowX. Profile photos load from X's own image hosts, and you share the image yourself through X's own compose window.",
    },
  ],
  tools: ["/tools/twitter-engagement-rate-calculator"],
  relatedPosts: ["personal-branding-on-twitter", "how-to-increase-twitter-engagement", "build-in-public-on-twitter"],
  related: ["twitter-top-fans", "twitter-giveaway-picker", "twitter-analytics", "twitter-following-tracker"],
};
