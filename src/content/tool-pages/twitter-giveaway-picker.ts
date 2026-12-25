import { FEATURE_VERSIONS, TOOL_LIMITS } from "@/config/site-facts";
import { TRIAL_DAYS } from "@/config/pricing";
import type { JobPage } from "../feature-types";

const { free: FREE_ENTRIES, premium: PREMIUM_ENTRIES } = TOOL_LIMITS.giveawayEntries;
const FREE_ROWS = TOOL_LIMITS.exportRows.free;

/**
 * Giveaway picker (All Tools, 2.6.0). Every claim is from docs/PRODUCT_FACTS.md (All Tools: Giveaway picker and Export
 * center; Data). The receipt records the draw and cannot replay it: the copy never claims more than that.
 */
export const page: JobPage = {
  slug: "twitter-giveaway-picker",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "Giveaway picker",
  blurb: "A Twitter giveaway picker for replies, reposts, quotes and likes, with your own rules and a draw receipt.",
  icon: "gift",
  primaryKeyword: "Twitter giveaway picker",
  seoTitle: "Twitter Giveaway Picker: Random Winners, Your Rules",
  description:
    `Pick random winners with the GrowX Twitter giveaway picker: replies, reposts, quotes and likes, your own rules and a draw receipt. Free up to ${FREE_ENTRIES} entries.`,
  keywords: [
    "Twitter giveaway picker",
    "X giveaway picker",
    "Twitter giveaway winner picker",
    "pick a random winner on Twitter",
    "retweet picker",
    "Twitter raffle picker",
    "Twitter comment picker",
    "GrowX",
  ],
  eyebrow: "Giveaway picker · New in 2.6.0",
  h1: "Twitter giveaway picker for replies, reposts, quotes and likes",
  lead:
    `The GrowX Twitter giveaway picker draws random winners from the replies, reposts, quote posts and, on your own posts, likes of a post on X, free for up to ${FREE_ENTRIES} entries. Paste the post link, add your own rules and pick 1 to 100 winners plus backups. Each person counts once, and you can download a draw receipt and a winners image.`,
  image: {
    src: "/screens/giveaway-260.webp",
    alt: "GrowX Giveaway picker: The post step with a post link box and Load post, then Entries and rules with Replies, Reposts, Quote posts and Likes",
  },
  xHeading: "Random winners from the people who took part",
  highlights: [
    {
      title: "Four ways to enter",
      text: "Count any mix of replies, reposts, quote posts and likes. Likes work only on your own posts, because X shows who liked a post only to its author.",
    },
    {
      title: "Your rules, all free",
      text: "Must follow the host, words in the reply, minimum followers or account age, no likely bots and more. Every rule is optional.",
    },
    {
      title: "One entry per person",
      text: "Someone who replied five times and reposted still gets one entry, so replying more never means more chances.",
    },
    {
      title: "A random draw",
      text: "Winners come from your browser's cryptographic random numbers, with no modulo bias. Pick 1 to 100 winners and up to 20 backups.",
    },
    {
      title: "Receipt and winners image",
      text: "Download a .txt draw receipt and a 1200 x 675 image of the winners for your announcement.",
    },
    { title: `Up to ${PREMIUM_ENTRIES} entries`, text: `Free reads up to ${FREE_ENTRIES} entries. Premium reads up to ${PREMIUM_ENTRIES}, for big giveaways.`, premium: true },
  ],
  steps: [
    {
      title: "Load the giveaway post",
      text: "Open **All Tools** in GrowX and choose **Giveaway picker**. Paste the link to your giveaway post and press **Load post**.",
    },
    {
      title: "Choose entries and rules",
      text: "Tick **Replies**, **Reposts**, **Quote posts** and, on your own post, **Likes**. Then add only the rules you announced; one entry per person is always on.",
    },
    {
      title: "Draw, then announce",
      text: "Set how many winners and backups you want and run the draw. Download the receipt and the winners image, then announce the winners yourself on X.",
    },
  ],
  sections: [
    {
      heading: "How the Twitter giveaway picker counts entries",
      paragraphs: [
        "Start with the post that ran the giveaway. GrowX reads who replied to it, reposted it, quoted it or liked it, and you choose which of those count. A \"reply and repost to enter\" giveaway counts replies and reposts. A \"quote this with your answer\" giveaway counts quote posts, and you can mix them.",
        "Likes are the exception. X shows who liked a post only to the post's author, so likes count only on your own posts. If a giveaway runs on a partner's post, draw from its replies, reposts and quotes instead.",
        `However someone entered, they get one entry. A person who replied three times, reposted and quoted the post is still one name in the draw. Free reads up to ${FREE_ENTRIES} entries and Premium up to ${PREMIUM_ENTRIES}. For giveaway posts people want to share, see [how to get more reposts on Twitter](/blog/how-to-get-more-reposts-on-twitter).`,
      ],
    },
    {
      heading: "Rules you can add, all free and optional",
      paragraphs: [
        "Add the rules you announced in your giveaway post and nothing more, so nobody is surprised when the winners are named. Every rule is free on every plan, and you can combine any of them:",
      ],
      bullets: [
        "**Following:** must follow the host account, and must also follow up to 3 more accounts, such as a partner or a sponsor.",
        "**The reply itself:** must contain the words you choose, and a minimum number of tags for \"tag a friend\" giveaways.",
        "**The account:** minimum followers, minimum account age and no protected accounts.",
        "**Fewer fake entries:** a profile photo, a bio and no likely bots.",
        "**People who can't win:** a blocklist, and an exclude-the-team rule so your own team stays out of the draw.",
      ],
    },
    {
      heading: "How the draw picks winners",
      paragraphs: [
        "Call it an X giveaway picker, a contest tool or a Twitter raffle picker: the draw works the same way. Choose 1 to 100 winners and 0 to 20 backups. GrowX draws them with your browser's cryptographic random numbers and avoids modulo bias, a common shortcut that makes some places in a list slightly more likely to win than others.",
        "Backups wait in line. If a winner never answers or turns out to break a rule, a re-roll takes the next backup, and the receipt lists every re-roll. So draw a few backups up front, even if you hope you won't need them.",
      ],
    },
    {
      heading: "Your draw receipt, winners image and CSV",
      paragraphs: [
        "When the draw is done, you can download two files. The **draw receipt** is a .txt file with the post link, the sources you counted, your rules, the entry counts, the draw time, the winners, the backups, any re-rolls and a fingerprint of the entry list. It is a record of what happened, to keep or to share if people ask how the winners were picked. It cannot replay the draw.",
        "The **winners image** is 1200 x 675 and always carries \"Picked with GrowX · growxapp.org\", on every plan. Post it with your announcement. GrowX never contacts winners: you announce them and reach out to them yourself.",
        `Need the full lists? Entrants and winners can be exported as CSV in the [Export center](/features/export-twitter-followers): the first ${FREE_ROWS} rows on Free, all rows on Premium. Both tools are tiles in [All Tools](/features/twitter-toolkit).`,
      ],
    },
  ],
  safety: {
    question: "Is the giveaway picker safe for my X account?",
    points: [
      "GrowX works inside the x.com session you are signed in to in Chrome. It never asks for your X password and doesn't use an X app connection.",
      "GrowX never contacts winners and never announces them for you. What gets posted, and when, is up to you.",
      "Entries, rules and results stay in your browser. The receipt, the winners image and any CSV are downloads on your computer; the image loads profile photos from X's own image hosts.",
      "No filter catches every fake account. Rules like no likely bots help, but look over your winners before you announce them.",
    ],
  },
  limits: [
    { label: "Entries read", free: `Up to ${FREE_ENTRIES}`, premium: `Up to ${PREMIUM_ENTRIES}` },
    { label: "Rules (all optional)", free: "Every rule", premium: "Every rule" },
    { label: "Winners and backups", free: "1-100 winners, 0-20 backups", premium: "1-100 winners, 0-20 backups" },
    { label: "Draw receipt and winners image", free: "Included (image carries the GrowX mark)", premium: "Included (image carries the GrowX mark)" },
    { label: "Entrants and winners CSV", free: `First ${FREE_ROWS} rows`, premium: "All rows" },
  ],
  faq: [
    {
      q: "How do I pick a random winner for a Twitter giveaway?",
      a: "Open the Giveaway picker in GrowX, paste the post link and press Load post. Choose where entries come from and any rules, set how many winners and backups you want, then run the draw. Winners are picked with your browser's cryptographic random numbers.",
    },
    {
      q: "Can I use it as a retweet picker?",
      a: `Yes. Paste the post link, tick only **Reposts** (the new name for retweets) and run the draw. It picks random winners from the people who reposted, free for up to ${FREE_ENTRIES} entries. One tip: X's [developer guidelines](https://docs.x.com/developer-guidelines) warn that requiring reposts or follows to enter can look like engagement manipulation, so a reply is the safer way to enter.`,
    },
    {
      q: "Can it count likes on someone else's post?",
      a: "No. X shows who liked a post only to its author, so likes count only on your own posts. Replies, reposts and quote posts are not limited to your own posts, so a partner's giveaway can still be drawn from those.",
    },
    {
      q: "What if a winner doesn't answer?",
      a: "Draw a few backups (up to 20) along with your winners. A re-roll takes the next backup in line, and the draw receipt lists every re-roll, so the record shows what changed.",
    },
    {
      q: "Does GrowX message the winners?",
      a: "No. GrowX never contacts winners. You announce them yourself, for example with the winners image in a reply to your giveaway post, and reach out to them however you normally would.",
    },
    {
      q: "Is the Twitter giveaway picker free?",
      a: `Yes, with limits. Free reads up to ${FREE_ENTRIES} entries and includes every rule, winners and backups, the draw receipt and the winners image. [Premium](/pricing) reads up to ${PREMIUM_ENTRIES} entries, and every new GrowX account gets a ${TRIAL_DAYS}-day Premium trial with no card.`,
    },
  ],
  tools: ["/tools/twitter-engagement-rate-calculator"],
  relatedPosts: ["how-to-increase-twitter-engagement", "how-to-get-more-reposts-on-twitter", "twitter-marketing-strategy"],
  related: ["twitter-circle-generator", "export-twitter-followers", "twitter-mention-tracker"],
};
