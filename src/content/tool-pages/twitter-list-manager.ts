import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * X List manager (free with limits), All Tools, 2.6.0. Facts: docs/PRODUCT_FACTS.md (All Tools: X List manager; the
 * safety engine's list add or remove pace; Analytics: Audience segments; List follow; backup). Screenshot uses demo data.
 */
export const page: JobPage = {
  slug: "twitter-list-manager",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "X List manager",
  blurb: "A Twitter list manager that creates X Lists and adds or removes members in bulk, within X's own limits.",
  icon: "list",
  primaryKeyword: "Twitter list manager",
  seoTitle: "Twitter List Manager: Bulk Add to X Lists",
  description:
    "A Twitter list manager for Chrome: create X Lists and add or remove members in bulk from any list, file or segment, within X's own limits, at a safe pace.",
  keywords: [
    "Twitter list manager",
    "X List manager",
    "bulk add to Twitter list",
    "add members to X Lists in bulk",
    "create Twitter lists",
    "manage Twitter lists",
    "GrowX",
  ],
  eyebrow: "X List manager · New in 2.6.0",
  h1: "Twitter list manager: build and fill X Lists in bulk",
  lead:
    "To build and fill X Lists in bulk, use the Twitter list manager in GrowX's All Tools. It creates Lists on X under your account and adds or removes members from any list, file or segment, within X's own limits. Every change goes through GrowX's safety engine. Free manages 2 Lists and adds 100 members per run; Premium manages any number and adds 1,000.",
  image: {
    src: "/screens/xlists-260.webp",
    alt: "GrowX X List manager with Refresh lists and New list buttons, and the New list form: Name, Description, Private (only you see it) and Save list",
  },
  xHeading: "Build and fill X Lists in bulk, within X's own limits",
  highlights: [
    { title: "New Lists, made on X", text: "Give a List a name of up to 25 characters, a description of up to 100 and, if you like, make it private. It is created on X, under your account." },
    { title: "Bulk add and remove", text: "Add or remove members from any list, file or segment, instead of one profile menu at a time." },
    { title: "Within X's own limits", text: "X allows 1,000 Lists per account and 5,000 members per List. GrowX works inside those numbers." },
    { title: "Type the name to delete", text: "Deleting a List asks you to type its name first, so one stray click can't remove it." },
    { title: "Any number of Lists", text: "Premium manages any number of Lists, up to X's 1,000, and adds 1,000 members per run. Free manages 2 and adds 100.", premium: true },
    { title: "Segments to Lists", text: "Add a segment you saved in Analytics > Audience to an X List in one bulk action.", premium: true },
  ],
  steps: [
    { title: "Create a List", text: "Open **All Tools** > **X List manager**. Press **New list**, add a name (up to 25 characters), a description and, if you like, **Private (only you see it)**, then **Save list**." },
    { title: "Choose who goes in or out", text: "Add or remove members from any list, file or segment. GrowX shows you the list before anything changes on X." },
    { title: "Confirm and let it run", text: "Members are added or removed 20 to 45 seconds apart, with a 10-minute break every 30. **Alt+Shift+S** stops the run at any time." },
  ],
  sections: [
    {
      heading: "X List manager or List follow: which one you need",
      paragraphs: [
        "On X (Twitter), a List is a group of accounts with its own timeline. The X List manager builds and fills those Lists for you: it creates them and adds or removes members in bulk. It doesn't follow anyone.",
        "[List follow](/features/twitter-list-follow) is a different tool. It follows the accounts on your own pasted list or CSV or TXT file, and it does not read X Lists. If you want to follow the members of an X List, add the List as a source in [smart auto follow](/features/twitter-auto-follow) (Premium).",
        "New to Lists? Our [X Lists guide](/blog/twitter-lists-guide) explains private and public Lists and the List ideas worth setting up.",
      ],
    },
    {
      heading: "Fill a List from a file, a list or a segment",
      paragraphs: [
        "Adding people one at a time from their profile menus gets slow after the first dozen. The X List manager adds or removes members in bulk, from any list, file or segment, and shows you who is in the run before anything changes on X.",
        "On Premium, a segment you saved in Analytics > Audience can go into an X List in one bulk action. Audience groups the people who follow you by country (a guess from the profile location), writing script, account age, follower size, quality and bio words, worked out on your computer.",
        "A few Lists worth building:",
      ],
      bullets: [
        "**Niche peers:** people at your stage who post about your topic.",
        "**Reply targets (private):** slightly bigger accounts whose posts get real replies. The [reply strategy guide](/blog/twitter-reply-strategy) explains how to pick them.",
        "**Customers or prospects (private):** what they talk about, complain about and ask for.",
        "**Events and communities:** the speakers from one conference or the members of one group, in a single feed.",
      ],
    },
    {
      heading: "X's List limits and GrowX's pace",
      paragraphs: [
        "X sets the outer limits: 1,000 Lists per account, 5,000 members per List and names of up to 25 characters. GrowX works within them. On top of that, Free manages 2 Lists and adds 100 members per run, while Premium manages any number of Lists and adds 1,000 per run.",
        "Every add or remove goes through GrowX's safety engine: 20 to 45 seconds apart, a 10-minute break every 30, at most 80 an hour and 500 a day. At 500 a day, filling a List to 5,000 members with GrowX takes at least ten days. Slow and steady is the point.",
        "Deleting a List asks you to type its name first, as a last check before it is gone.",
      ],
    },
    {
      heading: "Export and back up your Lists",
      paragraphs: [
        "X List members are one of the people lists in the [Export center](/features/export-twitter-followers), so you can save a List's members as a CSV file that opens in Excel, Google Sheets or Numbers. Free exports include the first 500 rows; Premium exports all rows.",
        "Since 2.6.0, GrowX's backup file also holds your tools' settings, including the X Lists you manage. The backup is a file you save on your computer, so keep a fresh copy after you set up new Lists.",
      ],
    },
  ],
  safety: {
    question: "Is it safe to add people to X Lists in bulk?",
    points: [
      "Every add or remove is 20 to 45 seconds apart, with a 10-minute break every 30, at most 80 an hour and 500 a day.",
      "A rate limit, an automation warning, a challenge, a sign-out, a locked or suspended account, an account switch or a refused request stops the run. Nothing is retried around it.",
      "Resume waits for X: 15 minutes after a rate limit, 6 hours after an automation warning.",
      "A run starts only from a list you previewed and confirmed, and it never runs at the same time as the autopilot, List follow, an unfollow run or a read. It continues after a Chrome restart, and **Alt+Shift+S** stops it.",
      "GrowX works inside your signed-in x.com session. It never asks for your X password and does not use an X app connection.",
    ],
  },
  limits: [
    { label: "X Lists you manage", free: "2", premium: "Any number (X allows 1,000 per account)" },
    { label: "Members added per run", free: "100", premium: "1,000" },
    { label: "Members per List", free: "Up to 5,000 (X's limit)", premium: "Up to 5,000 (X's limit)" },
    { label: "Add an Audience segment to a List", free: "-", premium: "Included" },
    { label: "Pace for adds and removes", free: "20-45 s apart, 80 an hour, 500 a day", premium: "20-45 s apart, 80 an hour, 500 a day" },
  ],
  faq: [
    {
      q: "How do I add many people to a Twitter List at once?",
      a: "Open **All Tools** > **X List manager** in GrowX, create a List or pick one you manage, choose members from any list, file or segment, check the preview and confirm. GrowX adds them 20 to 45 seconds apart: up to 100 per run on Free and 1,000 on Premium.",
    },
    {
      q: "How many members can an X List have?",
      a: "X allows up to 5,000 members per List and 1,000 Lists per account, and List names can be up to 25 characters. GrowX works within those limits.",
    },
    {
      q: "Can List follow follow everyone on an X List?",
      a: "No. List follow follows the accounts on your own pasted list or file and does not read X Lists. To follow a List's members, add the List as a source in smart auto follow (Premium).",
    },
    {
      q: "Can I make a private Twitter List?",
      a: "Yes. Turn on **Private (only you see it)** when you create the List in GrowX. The List is created on X, under your account.",
    },
    {
      q: "Is the X List manager free?",
      a: "Its tile says **Free with limits**: Free manages 2 Lists and adds 100 members per run. [Premium](/pricing) manages any number of Lists, adds 1,000 per run and can add an Audience segment to a List in bulk. Every new GrowX account gets a 14-day Premium trial with no card.",
    },
  ],
  tools: ["/tools/twitter-engagement-rate-calculator"],
  relatedPosts: ["twitter-lists-guide", "x-communities-guide", "twitter-reply-strategy"],
  related: ["twitter-list-follow", "twitter-bookmarks-manager", "export-twitter-followers", "twitter-reply-targets"],
};
