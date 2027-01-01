import { FEATURE_VERSIONS, OFFLINE_POSTS_ANSWER } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * CSV bulk scheduling (AI Creator Studio > Queue & calendar > Bulk import (CSV), 2.6.0), with polls and hashtag ideas.
 * Every claim is from docs/PRODUCT_FACTS.md (AI Creator Studio: polls, CSV bulk scheduling, hashtag ideas, posting
 * safety). On Premium, X's own scheduler can send the single posts; everything else goes out while the browser is open.
 */
export const page: JobPage = {
  slug: "bulk-schedule-tweets",
  since: FEATURE_VERSIONS.allTools.since,
  group: "write",
  parent: "twitter-post-scheduler",
  nav: "Bulk schedule (CSV)",
  blurb: "Bulk schedule tweets from a CSV file: posts, threads, images and polls, with every row checked first.",
  icon: "calendar",
  primaryKeyword: "bulk schedule tweets",
  seoTitle: "Bulk Schedule Tweets From a CSV File",
  description:
    "Bulk schedule tweets from a CSV: fill in the GrowX template in Excel, Google Sheets or Numbers, with threads, images and polls. Free: 10 rows per import.",
  keywords: [
    "bulk schedule tweets",
    "schedule tweets from CSV",
    "bulk tweet scheduler",
    "CSV tweet scheduler",
    "schedule Twitter polls",
    "bulk schedule X posts",
    "GrowX",
  ],
  eyebrow: "CSV bulk scheduling · New in 2.6.0",
  h1: "Bulk schedule tweets from a CSV, with images and polls",
  lead:
    "To bulk schedule tweets on X (Twitter), download the CSV template in GrowX's Queue & calendar, fill in one post per row in Excel, Google Sheets or Numbers, then choose the file and its images. Every row is checked before anything is added, and rows without a date go into your next free queue slots. Free takes 10 rows per import; Premium up to 1,000.",
  image: {
    src: "/screens/bulk-csv-260.webp",
    alt: "GrowX Bulk import (CSV) panel: Get the template, Fill it in and Choose it here, with Download the template, Choose the CSV, Choose its images and Add posts",
  },
  xHeading: "Plan posts in a spreadsheet, schedule them in one import",
  highlights: [
    {
      title: "A ready-made template",
      text: "Nine columns: text, date, time, timezone, thread_id, thread_order, image_files, poll_options and poll_duration.",
    },
    {
      title: "Excel, Google Sheets or Numbers",
      text: "Fill in the template in any of the three, save it as a CSV file and choose it in GrowX.",
    },
    {
      title: "Every row checked first",
      text: "Every row is checked before anything is added. Past dates and duplicates are refused.",
    },
    {
      title: "Your queue slots",
      text: "Rows without a date take your next free queue slots. A date without a time means 09:00.",
    },
    {
      title: "Threads, images and polls",
      text: "Threads of up to 25 posts, up to 4 images per post, and polls with 2 to 4 choices.",
    },
    {
      title: "1,000 rows per import",
      text: "Free imports 10 rows at a time. Premium imports up to 1,000 and schedules without the 10-post waiting limit.",
      premium: true,
    },
  ],
  steps: [
    {
      title: "Download the template",
      text: "In **AI Creator Studio**, open **Queue & calendar**, then **Bulk import (CSV)**, and press **Download the template**.",
    },
    {
      title: "Fill it in",
      text: "Write one post per row in Excel, Google Sheets or Numbers. Leave the date empty to use your queue slots, or give it a date, time and timezone. Save the sheet as a CSV file.",
    },
    {
      title: "Choose it here",
      text: "Press **Choose the CSV**, then **Choose its images** if your rows name image files, and press **Add posts**. Every row is checked before anything is added.",
    },
  ],
  sections: [
    {
      heading: "How to bulk schedule tweets with the CSV template",
      paragraphs: [
        "The template has a column for each part of a post, and each row is one post. You don't have to pick a date for every row: rows without one go into the next free slots of your queue, the same slots **Add to queue** uses (09:00, 13:00 and 18:30 every day by default). Move those slots to your [best time to post](/features/best-time-to-post-on-twitter) and a whole batch lands in your best hours.",
        "Here is what goes in each column:",
      ],
      bullets: [
        "**text:** the post itself, up to 280 characters. Long posts can't be scheduled by CSV; accounts with X Premium can write them in the composer instead. The free [tweet character counter](/tools/tweet-character-counter) helps with rows near the limit.",
        "**date, time and timezone:** when the post goes out. A row without a date takes your next free queue slot, a date without a time means 09:00, and past dates are refused.",
        "**thread_id and thread_order:** give every part of a thread the same thread_id and number the parts in order, up to 25 posts per thread. Each part is its own row.",
        "**image_files:** up to 4 image file names per post, separated by `|`. Choose those images with **Choose its images** when you import.",
        "**poll_options and poll_duration:** the choices of a poll and how long it stays open (more below).",
      ],
    },
    {
      heading: "Polls by CSV, new in 2.6.0",
      paragraphs: [
        "Polls arrived in GrowX 2.6.0, and the CSV takes them too. Fill poll_options with 2 to 4 choices of up to 25 characters each, and poll_duration with how long the poll stays open, from 5 minutes to 7 days. A poll can't carry images, so leave image_files empty on that row.",
        "GrowX creates the poll card through X's own service (caps.x.com), inside the x.com session you are signed in to. On Free, a scheduled poll counts toward your 10 waiting posts; on Premium it doesn't.",
      ],
    },
    {
      heading: "Hashtag ideas from your own best posts",
      paragraphs: [
        "GrowX also suggests hashtag ideas (new in 2.6.0): up to 3 hashtags taken from your own 50 best posts by engagement, free. On Premium, with the AI setting on, [GrowX AI](/features/ai-tweet-writer) adds more ideas, on your computer by default, and falls back to the plain suggestions when Chrome's AI model isn't available.",
        "Add the ones that fit to a row's text, and keep it light: one or two relevant hashtags are plenty. The [Twitter hashtags guide](/blog/twitter-hashtags-guide) explains when they help.",
      ],
    },
    {
      heading: "When your imported posts go out",
      paragraphs: [
        "On the free plan GrowX posts from Chrome on your computer, inside the x.com session you are signed in to, so posts go out only while Chrome is open. With Premium, you can send imported single posts to X's own scheduler with one click, and X posts them at their time, even when your computer is off. Threads and polls still need Chrome open. If the computer was off and a post is more than 6 hours late, GrowX never posts it by itself: it waits as \"missed\" so you can decide whether it still makes sense.",
        "Imported posts follow the same posting safety as the rest of the [post scheduler](/features/twitter-post-scheduler): a daily cap (20 by default), at least 5 minutes between posts and a pause after any warning from X. Each post goes out only as the X account it was written for.",
        "On Free, two limits apply: 10 rows per import and up to 10 posts or threads waiting at once. Premium imports up to 1,000 rows and schedules without the waiting limit. A [Twitter content calendar](/blog/twitter-content-calendar) makes those rows easier to fill.",
      ],
    },
  ],
  safety: {
    question: "Is it safe to bulk schedule tweets with GrowX?",
    points: [
      "However many rows you import, posting keeps a daily cap (20 by default), at least 5 minutes between posts and a pause after any warning from X.",
      "Posts go out while Chrome is open on your computer; with Premium, X's own scheduler can send the single posts. A post more than 6 hours late is never posted by itself; it waits as missed.",
      "Each post goes out only as the X account it was written for, from your signed-in x.com session. GrowX never asks for your X password.",
      "Every row is checked before anything is added, and past dates and duplicates are refused.",
      "Keep the defaults and spread a big batch over several days: a steady rhythm looks less automated than a burst.",
    ],
  },
  limits: [
    { label: "Rows per CSV import", free: "10", premium: "Up to 1,000" },
    { label: "Posts or threads waiting", free: "Up to 10, scheduled polls included", premium: "Unlimited" },
    { label: "Each post by CSV", free: "280 characters, up to 4 images", premium: "280 characters, up to 4 images" },
    { label: "Polls", free: "2-4 choices, open 5 minutes to 7 days", premium: "2-4 choices, open 5 minutes to 7 days" },
    { label: "Hashtag ideas", free: "Up to 3 from your 50 best posts", premium: "Plus GrowX AI ideas" },
  ],
  faq: [
    {
      q: "How do I bulk schedule tweets from a spreadsheet?",
      a: "In GrowX, open Queue & calendar, choose Bulk import (CSV) and download the template. Fill in one post per row in Excel, Google Sheets or Numbers, save it as a CSV, then choose the file and its images and press Add posts.",
    },
    {
      q: "What columns does the CSV template have?",
      a: "Nine: text, date, time, timezone, thread_id, thread_order, image_files, poll_options and poll_duration. Rows without a date go into your next free queue slots, and a date without a time means 09:00.",
    },
    {
      q: "Can I schedule polls on X with GrowX?",
      a: "Yes, by CSV too. A poll has 2 to 4 choices of up to 25 characters and stays open from 5 minutes to 7 days (24 hours by default), with no images. On Free, a scheduled poll counts toward your 10 waiting posts; on Premium it doesn't.",
    },
    {
      q: "How many tweets can I bulk schedule at once?",
      a: "Free takes 10 rows per import and keeps up to 10 posts or threads waiting. Premium takes up to 1,000 rows per import and schedules without that limit. Every new GrowX account gets a 14-day Premium trial with no card.",
    },
    {
      q: "Do scheduled posts go out if my computer is off?",
      a: `${OFFLINE_POSTS_ANSWER} Single posts that you import from a CSV need one click more: it sends them to X's scheduler.`,
    },
  ],
  tools: ["/tools/tweet-character-counter", "/tools/twitter-thread-maker"],
  relatedPosts: ["how-to-schedule-tweets", "twitter-content-calendar", "repurpose-content-for-twitter"],
  related: ["twitter-thread-scheduler", "best-time-to-post-on-twitter", "ai-tweet-writer"],
};
