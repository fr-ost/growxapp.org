import type { FarHeight } from "@/components/ui/primitives";

/** The big rows of the home page: one job each, with a picture of GrowX doing it (demo data). */
export const featureRows: readonly {
  title: string;
  body: string;
  points: readonly string[];
  image: string;
  alt: string;
  links: readonly { href: string; label: string }[];
  far?: FarHeight;
}[] = [
  {
    title: "Pick a pace. Press Start.",
    body: "GrowX follows the newest followers of accounts in your niche, the people most likely to follow you back, one at a time with breaks and caps. It keeps going in the background until you press Stop.",
    points: [
      "The Slow pace, about 100 a day, is free forever",
      "A follow-back score from 1 to 99, and filters that skip bots and inactive accounts",
      "Find sources for me: GrowX suggests sources from the accounts you follow",
    ],
    image: "/screens/grow-280.webp",
    alt: "The GrowX Grow page: autopilot running at the Slow pace, the next follow in 48 seconds, and the Balanced, Turbo, X Premium and Custom paces to choose from (demo data)",
    links: [{ href: "/features/twitter-auto-follow", label: "Smart auto follow" }],
    far: [860, 855, 530],
  },
  {
    title: "Write once. Post at your best times.",
    body: "Posts and threads with images, queue slots and a calendar. GrowX learns your best time to post from your own posts and when your followers are active.",
    points: [
      "Post now, schedule, or add to your queue slots",
      "52 templates in 22 languages and a thread splitter that counts like X does",
      "GrowX AI writes ideas, hooks and threads in your voice and language (Premium)",
    ],
    image: "/screens/studio-280.webp",
    alt: "The GrowX post writer: a draft with its preview, the post check, and the buttons Schedule, Add to queue and Post now (demo data)",
    links: [
      { href: "/features/twitter-post-scheduler", label: "Post scheduler" },
      { href: "/features/ai-tweet-writer", label: "GrowX AI writer" },
    ],
    far: [860, 855, 530],
  },
  {
    title: "Know which posts bring followers",
    body: "Views, likes, replies, reposts and engagement for every post, a heat map of your best times and the topics and formats that work for your audience.",
    points: ["Refreshed every 3 hours while x.com is open", "Topics and formats ranked by engagement", "Who followed back, a Growth Score and an AI Growth Coach"],
    image: "/screens/analytics-280.webp",
    alt: "GrowX Analytics: a heat map of the best times to post, hour by hour through the week, and which kinds of posts work best (demo data)",
    links: [{ href: "/features/twitter-analytics", label: "Analytics" }],
    far: [860, 830, 520],
  },
  {
    title: "See who followed and who unfollowed you",
    body: "X doesn't tell you who unfollowed you. GrowX checks your follower list once a day and shows every change, plus how real your audience is and who your biggest fans are.",
    points: ["New followers and unfollowers, day by day", "Follower quality: real, inactive, likely bots (Premium)", "Follow back or unfollow back right from the list"],
    image: "/screens/followers-280.webp",
    alt: "The GrowX Followers page: 26 new followers, 6 people who unfollowed, a follower quality score of 84 and the list of changes by day (demo data)",
    links: [
      { href: "/features/twitter-unfollower-tracker", label: "Unfollower tracker" },
      { href: "/features/twitter-follower-tracker", label: "Follower tracker" },
    ],
    far: [880, 830, 520],
  },
  {
    title: "Clean up who you follow",
    body: "Find accounts that don't follow back or went quiet. Look through the list, select who can go, and GrowX unfollows them one at a time at a safe pace.",
    points: ["The scan is free, and so are 200 unfollows a day at the Safe pace", "Filter by last post: 30, 90, 180 or 365 days ago", "Bulk unfollow and automatic cleanup come with Premium"],
    image: "/screens/cleanup-280.webp",
    alt: "The GrowX Cleanup page: 656 accounts that don't follow back and 448 inactive ones, with four accounts selected to review and unfollow (demo data)",
    links: [
      { href: "/features/twitter-unfollow-tool", label: "Unfollow tool" },
      { href: "/features/mass-unfollow-twitter", label: "Mass unfollow" },
      { href: "/features/twitter-follow-back-checker", label: "Follow back checker" },
    ],
    far: [880, 855, 550],
  },
];

/** The rest, in short: what is newest first, then the reply page and all the small tools. */
export const alsoInGrowX: readonly { href: string; title: string; text: string; since?: string }[] = [
  {
    href: "/features/twitter-reply-targets",
    title: "First 2 hours",
    since: "New in 2.8.0, free",
    text: "See who replied to your new post and still waits for your answer, while they are still around. With Premium, GrowX watches every new post and tells you.",
  },
  {
    href: "/features/ai-tweet-writer",
    title: "Rising in your niche",
    since: "New in 2.8.0, free",
    text: "Find posts that do far better than usual for the person who wrote them, then write your own take. Free shows the top 3, Premium all of them.",
  },
  {
    href: "/features/twitter-post-scheduler",
    title: "Posts go out with the computer off",
    since: "New in 2.7.0, Premium",
    text: "GrowX hands your scheduled posts to X's own scheduler, and X sends them at their time. Threads, polls and long posts still need Chrome open.",
  },
  {
    href: "/features/twitter-toolkit",
    title: "Account Health",
    since: "New in 2.7.0, free",
    text: "See what X held back last month and why, in plain words, and what to do about it. GrowX reads X's own monthly report about your account.",
  },
  {
    href: "/features/twitter-auto-follow-back",
    title: "Auto follow back",
    since: "New in 2.6.3, free",
    text: "Follows back the people who follow you, one at a time, inside your daily follow limit. Bots and your never-follow list are skipped.",
  },
  {
    href: "/features/twitter-auto-dm",
    title: "New follower DM",
    since: "New in 2.6.2, free",
    text: "Sends your own welcome message to new followers, at most 6 an hour and 20 a day by default. Nobody gets two.",
  },
  {
    href: "/features/twitter-reply-targets",
    title: "AI Reply Assistant",
    text: "Fresh posts from big accounts in your niche, ranked so you can reply early. GrowX AI drafts a reply, you check it and send it.",
  },
  {
    href: "/features/twitter-toolkit",
    title: "All Tools: twelve more",
    text: "Watch accounts, track mentions, remove bot followers, delete old posts, export lists and pick giveaway winners. Eleven are free with limits.",
  },
];
