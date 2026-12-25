import { FEATURE_VERSIONS } from "@/config/site-facts";
import type { JobPage } from "../feature-types";

/**
 * Bookmarks manager (free with limits), All Tools, 2.6.0. Facts: docs/PRODUCT_FACTS.md (All Tools: Bookmarks manager;
 * the safety engine's unbookmark pace; GrowX AI; Data). Folders are GrowX's own (never say they sync with X's folders).
 * Screenshot uses demo data.
 */
export const page: JobPage = {
  slug: "twitter-bookmarks-manager",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "Bookmarks manager",
  blurb: "A Twitter bookmarks manager to search, export and clean up your X bookmarks and turn the good ones into post ideas.",
  icon: "bookmark",
  primaryKeyword: "Twitter bookmarks manager",
  seoTitle: "Twitter Bookmarks Manager: Search and Export",
  description:
    "A Twitter bookmarks manager for Chrome: read your X bookmarks, search and filter them, export them as CSV or JSON and turn the best ones into post ideas.",
  keywords: [
    "Twitter bookmarks manager",
    "export Twitter bookmarks",
    "search X bookmarks",
    "Twitter bookmark organizer",
    "remove Twitter bookmarks in bulk",
    "X bookmarks to CSV",
    "GrowX",
  ],
  eyebrow: "Bookmarks manager · New in 2.6.0",
  h1: "Twitter bookmarks manager: search, export and clean up",
  lead:
    "To search, export and clean up your X bookmarks, open the Twitter bookmarks manager in GrowX's All Tools. GrowX reads them at X's pace and keeps them on your computer. Search and filter them, export them as CSV or JSON, or send one to your drafts as a post idea. Free reads up to 200; Premium reads up to 20,000 and adds bulk remove and folders.",
  image: {
    src: "/screens/bookmarks-260.webp",
    alt: "GrowX Bookmarks manager: Search, export and clean up your bookmarks, the Read my bookmarks button and the Your bookmarks, searchable panel",
  },
  xHeading: "Search, export and clean up your X bookmarks",
  highlights: [
    { title: "Read from X, kept on your computer", text: "GrowX reads your bookmarks at X's pace. They stay in your browser, not on a GrowX server." },
    { title: "Search and filter", text: "Search and filter everything GrowX read, so the post you saved months ago is easy to find again." },
    { title: "CSV or JSON export", text: "Download your bookmarks as a CSV for a spreadsheet, or as JSON for your own tools and scripts." },
    { title: "Bookmark to post idea", text: "Send a bookmark to your GrowX drafts with the link and a short note, ready to become your own post." },
    { title: "Bulk remove, backup first", text: "Clear out bookmarks you no longer need. GrowX saves a backup first, then removes them at a safe pace.", premium: true },
    { title: "Folders and 20,000 bookmarks", text: "Sort bookmarks into folders inside GrowX, and read up to 20,000 of them instead of 200.", premium: true },
  ],
  steps: [
    { title: "Read your bookmarks", text: "Open **All Tools** > **Bookmarks manager** and press **Read my bookmarks**. GrowX reads up to 200 on Free and up to 20,000 on Premium." },
    { title: "Search, filter and export", text: "Search and filter the list, then export it as CSV or JSON. The file downloads to your computer." },
    { title: "Use the good ones, clear the rest", text: "Send the best bookmarks to your drafts as post ideas. On Premium, sort them into folders or remove the rest in bulk, with a backup first." },
  ],
  sections: [
    {
      heading: "Why your X (Twitter) bookmarks need a manager",
      paragraphs: [
        "Bookmarks are where good posts go to be forgotten. You save a thread, a tool or an idea on X (Twitter), and a few weeks later it is buried under hundreds of others.",
        "The Bookmarks manager reads them from X through the session you are signed in to in Chrome and turns them into one searchable list on your computer. From there you can search and filter, export a copy and send the best ones to your drafts. On Premium you can also sort them into folders and clear out the rest in bulk.",
      ],
    },
    {
      heading: "Turn bookmarks into post ideas",
      paragraphs: [
        "A bookmark is often the start of a post: something you agreed with, disagreed with or want to explain better. Send one to your drafts and GrowX saves it as a post idea, with the link and a short note.",
        "Then write your own take in AI Creator Studio. On Premium, the [AI tweet generator](/features/ai-tweet-writer) (GrowX AI, which runs on your computer by default) can turn your note into a first draft. On any plan, the [post scheduler](/features/twitter-post-scheduler) puts the finished post in your queue.",
        "A few ways to use a bookmark, with more in our list of [75 tweet ideas](/blog/tweet-ideas):",
      ],
      bullets: [
        "**Add your experience.** Say what happened when you tried the idea yourself.",
        "**Explain it simply.** Rewrite a dense thread for beginners in your niche, and credit the original.",
        "**Disagree politely.** A clear, friendly counterpoint often starts a better conversation than agreement.",
        "**Collect a list.** Five bookmarked tools or tips can become one useful list post.",
      ],
    },
    {
      heading: "Clean up in bulk, with a backup first (Premium)",
      paragraphs: [
        "On Premium, bulk remove clears the bookmarks you choose. GrowX saves a backup first, shows you the list, and removes nothing until you confirm.",
        "Removals go through GrowX's safety engine: 10 to 25 seconds apart, a 5-minute break every 50, at most 150 an hour and 1,000 a day. Removing a bookmark only takes it off your bookmarks; the post itself stays on X.",
        "Premium also adds folders, so you can sort the bookmarks you keep by topic or project inside GrowX.",
      ],
    },
    {
      heading: "Your bookmarks stay on your computer",
      paragraphs: [
        "GrowX works inside the x.com session you are signed in to in Chrome. It never asks for your X password and does not use an X app connection. The bookmarks it reads stay in your browser (chrome.storage and IndexedDB), and CSV and JSON exports are downloads on your computer.",
        "Cleaning up your profile as well? GrowX can also [delete old tweets](/features/delete-old-tweets): posts and replies, reposts and likes, after a backup step.",
      ],
    },
  ],
  safety: {
    question: "Is it safe to manage your bookmarks with GrowX?",
    points: [
      "Reading, searching and exporting change nothing on X. GrowX reads your bookmarks at X's pace and keeps them on your computer.",
      "Bulk remove (Premium) saves a backup first and starts only from a list you previewed and confirmed.",
      "Each removal is 10 to 25 seconds apart, with a 5-minute break every 50, at most 150 an hour and 1,000 a day.",
      "A rate limit, an automation warning, a challenge, a sign-out or an account switch stops the run, and nothing is retried around it. Resume waits for X: 15 minutes after a rate limit, 6 hours after an automation warning.",
      "Removals never run at the same time as the autopilot, List follow, an unfollow run or a read. It continues after a Chrome restart, and **Alt+Shift+S** stops it at any time.",
      "GrowX never asks for your X password and does not use an X app connection.",
    ],
  },
  limits: [
    { label: "Bookmarks read", free: "Up to 200", premium: "Up to 20,000" },
    { label: "Search, filter, CSV and JSON export", free: "Included", premium: "Included" },
    { label: "Send to drafts as a post idea", free: "Included", premium: "Included" },
    { label: "Bulk remove (backup first)", free: "-", premium: "Included" },
    { label: "Folders", free: "-", premium: "Included" },
  ],
  faq: [
    {
      q: "How do I export my Twitter bookmarks?",
      a: "Open **All Tools** > **Bookmarks manager** in GrowX, press **Read my bookmarks**, then export them as CSV or JSON. The file is a download on your computer. Free reads up to 200 bookmarks; Premium up to 20,000.",
    },
    {
      q: "Can I search my X bookmarks?",
      a: "Yes. Once GrowX has read them, you can search and filter them in the Bookmarks manager. They stay on your computer.",
    },
    {
      q: "Can I remove all my Twitter bookmarks at once?",
      a: "On Premium, bulk remove clears the bookmarks you choose, after saving a backup. They are removed one by one at a safe pace, up to 150 an hour and 1,000 a day, so a clean-up of more than 1,000 bookmarks takes more than a day.",
    },
    {
      q: "Can GrowX turn a bookmark into a post?",
      a: "It sends the bookmark to your drafts as a post idea: the link plus a short note. You write the post yourself, or with GrowX AI on Premium, and nothing goes out until you post or schedule it.",
    },
    {
      q: "Is the Bookmarks manager free?",
      a: "Its tile says **Free with limits**: Free reads up to 200 bookmarks, with search, filters, CSV and JSON export and post ideas. [Premium](/pricing) reads up to 20,000 and adds bulk remove and folders. Every new GrowX account gets a 14-day Premium trial with no card.",
    },
  ],
  tools: ["/tools/tweet-templates"],
  relatedPosts: ["tweet-ideas", "repurpose-content-for-twitter", "twitter-content-calendar"],
  related: ["twitter-list-manager", "ai-tweet-writer", "export-twitter-followers", "delete-old-tweets"],
};
