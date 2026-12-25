import { FEATURE_VERSIONS, TOOL_LIMITS } from "@/config/site-facts";
import { TRIAL_DAYS } from "@/config/pricing";
import type { JobPage } from "../feature-types";

const FREE_ROWS = TOOL_LIMITS.exportRows.free;

/**
 * Export center (free with limits) and Audience exporter (Premium), All Tools, 2.6.0. Facts: docs/PRODUCT_FACTS.md
 * (All Tools: Export center and Audience exporter; Analytics: Audience; Data). Screenshot uses demo data.
 */
export const page: JobPage = {
  slug: "export-twitter-followers",
  since: FEATURE_VERSIONS.allTools.since,
  group: "tools",
  parent: "twitter-toolkit",
  nav: "Export followers",
  blurb: "Export Twitter followers, following, unfollowers and other people lists as a CSV for Excel, Google Sheets or Numbers.",
  icon: "download",
  primaryKeyword: "export Twitter followers",
  seoTitle: "Export Twitter Followers to CSV or Excel",
  description:
    `Export Twitter followers, following, unfollowers and other people lists to a CSV that opens in Excel or Google Sheets. Free exports the first ${FREE_ROWS} rows.`,
  keywords: [
    "export Twitter followers",
    "export Twitter followers to Excel",
    "export X followers to CSV",
    "download Twitter followers list",
    "export followers of any Twitter account",
    "Twitter follower export tool",
    "GrowX",
  ],
  eyebrow: "Export center · New in 2.6.0",
  h1: "Export Twitter followers, following and unfollowers to CSV",
  lead:
    `With GrowX you can export Twitter followers, following, unfollowers and other people lists from X as a CSV file, free for the first ${FREE_ROWS} rows of each list. Open the **Export center** in All Tools, press **Read from X** next to Followers, then **Export CSV**. The file opens in Excel, Google Sheets or Numbers. Premium exports every row, and another public account's followers too.`,
  image: {
    src: "/screens/exports-260.webp",
    alt: "GrowX Export center: Followers, Following, Unfollowers and Not following back with Read from X and Export CSV buttons, and Audience quality groups",
  },
  xHeading: "Export your X followers and every other people list",
  highlights: [
    { title: "Followers and following", text: "Read your followers and the accounts you follow from X, up to 50,000 each, and export either list as a CSV." },
    { title: "Unfollowers and non-followers", text: "Who unfollowed you in the last 7, 30 or 90 days or all time (7 days on Free), and who doesn't follow you back." },
    { title: "Audience quality groups", text: "Real followers, likely bots, inactive followers and private followers, each with its own Export CSV button." },
    { title: "Every list in one place", text: "Who followed back, follow history, your People list, blocked and muted accounts, giveaway winners, X List members and more." },
    { title: "All rows", text: `Premium exports every row of every list. Free exports include the first ${FREE_ROWS}.`, premium: true },
    { title: "Audience exporter", text: "Export the followers or following of any public account, up to 50,000 rows, or send them straight into List follow.", premium: true },
  ],
  steps: [
    { title: "Open the Export center", text: "In the GrowX dashboard, open **All Tools** and pick **Export center**. It works inside the x.com session you are already signed in to in Chrome." },
    { title: "Read the list from X", text: "Press **Read from X** next to Followers or Following. For Unfollowers, pick a period: 7 days on Free, up to all time on Premium." },
    { title: "Export the CSV", text: "Press **Export CSV**. The file downloads to your computer and opens in Excel, Google Sheets or Numbers." },
  ],
  sections: [
    {
      heading: "Every people list you can export from X (Twitter)",
      paragraphs: [
        "The Export center turns any people list in GrowX into a CSV file. Your own audience comes first: followers and following are read from X (Twitter) up to 50,000 accounts each, and unfollowers cover the last 7, 30 or 90 days or all time. On Free, unfollowers cover the last 7 days.",
        "Lists from the rest of GrowX sit on the same page, so every export starts from one place:",
      ],
      bullets: [
        "**Your audience:** followers, following, unfollowers and the accounts you follow that don't follow you back.",
        "**Audience quality:** real followers, likely bots, inactive followers and private followers, each as its own file.",
        "**Following and growth:** inactive accounts you follow, fans you don't follow back, who followed back, your follow history and your List follow list.",
        "**People and tools:** your People list, the accounts you blocked or muted, giveaway entrants and winners, [X List members](/features/twitter-list-manager) and post engagers.",
      ],
    },
    {
      heading: "Export the followers of any public account (Premium)",
      paragraphs: [
        "Sometimes the list you want belongs to someone else: a creator, a competitor or a community account in your niche. The **Audience exporter** exports the followers or following of any public X account. You can also paste up to 5,000 usernames and get their profiles as a CSV. It is the one tile in All Tools with a **Premium** badge.",
        "Choose a size of 1,000, 5,000, 10,000, 25,000 or 50,000 rows. Save the result as a CSV, or send it straight into [List follow](/features/twitter-list-follow), which follows the accounts at the same pace and with the same safety as the autopilot. Protected accounts are refused: the account you export from has to be public.",
        "Filters keep the file focused on the people you actually want:",
      ],
      bullets: [
        "Minimum and maximum followers",
        "Keywords in the bio or the name",
        "Active within the number of days you choose",
        "Skip protected accounts, accounts with a default avatar and accounts you already follow",
      ],
    },
    {
      heading: "What to do with your exported followers",
      paragraphs: ["A CSV is most useful when it answers a question. A few ideas to start with:"],
      bullets: [
        "**Keep a dated copy.** Save your follower list once a month as a record of your audience. For who left and when, the unfollowers list does the comparing for you.",
        "**Look at quality.** Export the likely bots and inactive followers, read through them, then decide whether to [remove followers on Twitter](/features/remove-twitter-followers) with Followers cleanup.",
        "**Build a follow list.** Filter another account's followers in the Audience exporter and send them to List follow. Our guide on how to [build a Twitter follow list](/blog/how-to-build-a-twitter-follow-list) covers the rest.",
        "**Share it with your team.** Hand giveaway winners or post engagers to whoever runs your campaign, in a file anyone can open.",
      ],
    },
    {
      heading: "Where your exported lists go",
      paragraphs: [
        "GrowX works inside the x.com session you are signed in to in Chrome. It never asks for your X password and does not use an X app connection. Lists stay in your browser (chrome.storage and IndexedDB), every CSV is a download on your computer, and GrowX does not upload your lists.",
        "Prefer a summary to a spreadsheet? The Audience page in [Twitter analytics](/features/twitter-analytics) sorts your followers by country (a guess from the profile location), account age, follower size and quality, worked out on your computer, and it can export any segment as a CSV too.",
      ],
    },
  ],
  safety: {
    question: "Is it safe to export your followers?",
    points: [
      "Exporting reads lists and saves a file. The Export center never follows, unfollows, blocks or messages anyone.",
      "The Audience exporter reads 100 accounts per page at X's pace. On a rate limit it waits as long as X asks, or 15 minutes if X gives no time.",
      "A sign-out, a locked account or an automation warning ends an Audience exporter run as a partial export.",
      "The Audience exporter runs one export at a time, and only while the autopilot and List follow are stopped or paused. A new export replaces the last one, so save each file first.",
      "GrowX never asks for your X password and does not use an X app connection. Your lists stay in the browser, and every file is a download on your computer.",
    ],
  },
  limits: [
    { label: "Rows per export", free: `The first ${FREE_ROWS}`, premium: "All rows" },
    { label: "Followers and following read", free: "Up to 50,000 each", premium: "Up to 50,000 each" },
    { label: "Unfollowers", free: "Last 7 days", premium: "7, 30 or 90 days or all time" },
    { label: "Audience exporter (any public account)", free: "-", premium: "Up to 50,000 rows, or straight into List follow" },
    { label: "Profiles from pasted usernames", free: "-", premium: "Up to 5,000 usernames" },
  ],
  faq: [
    {
      q: "How do I export my Twitter followers to Excel?",
      a: "Open **All Tools** > **Export center** in GrowX, press **Read from X** next to Followers, then **Export CSV**. Open the file in Excel, Google Sheets or Numbers. It works the same for following, unfollowers and the other lists.",
    },
    {
      q: "How many followers can I export?",
      a: `The Export center reads followers and following up to 50,000 accounts each. Free exports include the first ${FREE_ROWS} rows of a list, and Premium exports all rows. The Audience exporter (Premium) exports up to 50,000 rows from any public account.`,
    },
    {
      q: "Can I export the followers of another account?",
      a: "Yes, with the Audience exporter (Premium). It exports the followers or following of any public account, with filters such as follower counts, bio keywords and recent activity. Protected accounts are refused.",
    },
    {
      q: "Is exporting Twitter followers free?",
      a: `The Export center's tile says **Free with limits**: you can export every list, but free exports include the first ${FREE_ROWS} rows and unfollowers cover the last 7 days. [Premium](/pricing) exports all rows and adds the Audience exporter, and every new GrowX account gets a ${TRIAL_DAYS}-day Premium trial with no card.`,
    },
    {
      q: "Does GrowX upload my follower list anywhere?",
      a: "No. GrowX reads lists through your own x.com session in Chrome and keeps them in your browser. The CSV is a download on your computer, and GrowX never asks for your X password.",
    },
  ],
  tools: ["/tools/twitter-follower-ratio-calculator"],
  relatedPosts: ["how-to-build-a-twitter-follow-list", "twitter-analytics-guide", "twitter-marketing-strategy"],
  related: ["twitter-list-follow", "twitter-audience-quality", "twitter-list-manager", "remove-twitter-followers"],
};
