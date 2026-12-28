/**
 * Release notes for /whats-new, taken from the extension's own changelog (shared/whatsnew.js). Newest first.
 * Inline text supports [label](/path) links. Keep every line true to the shipped extension.
 */
export interface Release {
  version: string;
  /**
   * The day this version was set in the extension's manifest.json (from the extension's git history), YYYY-MM-DD.
   * Shown next to each version on /whats-new.
   */
  date: string;
  title: string;
  intro: string;
  groups: { title: string; items: string[] }[];
}

/** The version and the interface languages live in src/config/site-facts.ts (one source of truth). */
export { CURRENT_VERSION, LANGUAGES } from "@/config/site-facts";

export const releases: Release[] = [
  {
    version: "2.8.0",
    date: "2026-12-25",
    title: "Fast replies and rising posts",
    intro: "See who replied to your new post while they are still around, find the posts taking off in your niche, and see what your free trial brought you.",
    groups: [
      {
        title: "New",
        items: [
          "First 2 hours: who replied to your new post and still waits for your answer. Check it by hand for free. With Premium, GrowX watches every new post by itself and tells you when someone replies. [See First 2 hours](/features/twitter-reply-targets)",
          "GrowX AI (Premium) drafts those answers as the writer of the post, and leaves a blank where only you know the answer. You check and send every one",
          "Rising in your niche: posts from the accounts you watch and the topics you follow that do far better than usual for the person who wrote them. Free shows the top 3 and 1 topic, Premium all of them and 6 topics. [See Rising in your niche](/features/ai-tweet-writer)",
          "Trial results: Home shows the new followers, follow-backs and posts since your free trial began, what you haven't tried yet and, in the last days, what changes on Free",
        ],
      },
      {
        title: "Better",
        items: [
          "Backups now also hold your people and notes, templates, drafts, evergreen posts and every kind of source",
          "GrowX opens its own x.com tab less often: tools that are due at the same time share one",
          "Long lists of people and big X archives open fast",
          "Search with Ctrl+K finds pages and actions in your language",
          "About 430 older texts are now translated in all 20 other languages",
        ],
      },
      {
        title: "Fixes",
        items: [
          "Nothing is posted twice, and a thread that stopped half way goes on where it stopped",
          "Unfollow back runs to its end, and Alt+Shift+S stops it",
          "Two X accounts in one browser each keep their own numbers, lists and follow-backs",
          "A background tool that has to wait no longer holds up the others",
          "Many smaller fixes on phones, small screens and in Arabic",
        ],
      },
    ],
  },
  {
    version: "2.7.0",
    date: "2026-12-25",
    title: "Posts that go out with the computer off",
    intro: "X itself can now send your scheduled posts, Account Health shows what X held back, and Post check looks at a post before you send it.",
    groups: [
      {
        title: "New",
        items: [
          "Posts go out with the computer off (Premium): GrowX hands scheduled posts to X's own scheduler, and X sends them at their time. Threads, polls and long posts still need Chrome open. [See the post scheduler](/features/twitter-post-scheduler)",
          "Account Health: what X held back last month, in plain words, why, and what to do about it. With Premium, GrowX reads every new report by itself and tells you when X held something back. [See Account Health in the toolkit](/features/twitter-toolkit)",
          "Right now, on the same page: a warning on your profile, posts X limits and habits that look like spam to X",
          "Post check: what could hold a post back, before you send it, with one-click fixes for some of it. With Premium it also compares the draft with your own posts",
        ],
      },
      {
        title: "Better",
        items: [
          "Edit, move or delete a scheduled post in GrowX and X's copy changes too. What you change on X shows up in GrowX",
          "More human, under Improve: takes the AI sound out of a post",
          "On phones, the buttons under a post fit in every language",
        ],
      },
    ],
  },
  {
    version: "2.6.4",
    date: "2026-12-22",
    title: "GrowX AI writes in 54 languages",
    intro: "Posts and replies in the language you and your readers really use, closer to how you write yourself. Plus 52 templates in 22 languages and OpenAI's current models.",
    groups: [
      {
        title: "New",
        items: [
          "Posts and replies in the language of your topic or of the post you answer, written the way people really talk, or in one of 54 languages you pick. [See the AI tweet writer](/features/ai-tweet-writer)",
          "Write like me: GrowX AI picks up the rhythm and words of your own posts. With OpenAI, a few of them are sent along. It is on by default, and one switch in Settings, AI writer turns it off",
          "On-device AI reaches more languages: your browser translates on your computer, after one download per language",
          "The 52 post templates come in 22 languages, and reply starters in the language of the post",
        ],
      },
      {
        title: "Better",
        items: [
          "GrowX AI works out what a post is before it answers: a question gets an answer, a joke gets played along with and good news gets a kind word. [See the AI Reply Assistant](/features/twitter-reply-targets)",
          "It writes more drafts than it shows and puts the best first",
          "Ask again on Write and you get new ideas, not the same ones",
          "OpenAI's current models, before OpenAI switches the older ones off on January 14, 2027. If you had picked an older model, GrowX moves you to its successor",
        ],
      },
      {
        title: "Fixes",
        items: [
          "Replies in Japanese, Chinese and Thai are no longer dropped as too short",
          "The reply panel on x.com says who writes: OpenAI, or AI on your computer",
        ],
      },
    ],
  },
  {
    version: "2.6.3",
    date: "2026-12-17",
    title: "Follow back new followers automatically",
    intro: "Turn on Auto follow back in Settings and GrowX follows back people who follow you, one at a time, at a safe pace.",
    groups: [
      {
        title: "New",
        items: [
          "Auto follow back: GrowX follows back people who follow you, from your X account, turned on in Settings. [See auto follow back](/features/twitter-auto-follow-back)",
          "Safe by default: one at a time, 1 to 3 minutes apart, at most 15 an hour and your daily number (50 unless you change it), and every follow-back counts toward your daily follow limit",
          "Your never-follow list, accounts you already follow and accounts that look like bots are skipped, nobody is followed back twice, and any warning from X stops it until you resume",
          "With New follower DM on too, one check for new followers feeds both: the follow-back first, then your message",
        ],
      },
    ],
  },
  {
    version: "2.6.2",
    date: "2026-12-13",
    title: "A welcome message for new followers",
    intro: "Write your own welcome message and GrowX sends it to people who follow you, one at a time, a few minutes after each follow.",
    groups: [
      {
        title: "New",
        items: [
          "New follower DM: your own welcome message to people who follow you, from your X account, turned on in Settings. [See New follower DM](/features/twitter-auto-dm)",
          "Up to 3 versions take turns, with each person's name filled in, a preview and an example to start from",
          "Safe by default: one message at a time, at most 6 an hour and your daily number (20 unless you change it), never next to a follow, and nobody gets two",
          "People you already talk to, closed messages and accounts that look like bots are skipped, and any warning from X stops it until you resume",
        ],
      },
      {
        title: "Fixes",
        items: [
          "Switching to another X account on x.com is picked up right away",
          "Number fields no longer cover their unit in right-to-left languages",
        ],
      },
    ],
  },
  {
    version: "2.6.1",
    date: "2026-12-05",
    title: "OpenAI as an AI engine, and one x.com tab",
    intro: "GrowX AI can now write with OpenAI and your own API key, and x.com tabs no longer pile up while the autopilot runs.",
    groups: [
      {
        title: "New",
        items: [
          "AI engine: GrowX AI writes with the browser's on-device model or with OpenAI and your own API key, on Write, AI Reply Assistant and Settings. [See GrowX AI](/features/ai-tweet-writer)",
          "Your OpenAI key stays in this browser, is only sent to OpenAI, and is checked before it's saved",
          "Refer and earn: invite people to GrowX from the sidebar, the page footer or the popup. [See how to earn](/earn)",
        ],
      },
      {
        title: "Fixes",
        items: [
          "x.com tabs no longer pile up while the autopilot runs: GrowX keeps one tab of its own and wakes it up instead of opening more",
          "A banner offers to close extra pinned x.com tabs left from before",
          "The free Premium trial shows as 14 days everywhere, as on growxapp.org",
          "In some languages the popup's buttons and tiles no longer cut off their words",
        ],
      },
    ],
  },
  {
    version: "2.6.0",
    date: "2026-12-03",
    title: "Eleven tools in one place with All Tools",
    intro:
      "Watch accounts, monitor mentions, clean up followers, delete old posts, export lists and pick giveaway winners, in a fresh new look.",
    groups: [
      {
        title: "New: All Tools",
        items: [
          "One page for every tool, each with a plan badge (Free with limits, or Premium): List follow, Audience exporter, Giveaway picker, My X Circle, Export center, Followers cleanup, Delete and clean history, Account watcher, Mention and keyword monitor, X List manager and Bookmarks manager. [See All Tools](/features/twitter-toolkit)",
          "Every write (remove, block, mute, delete, unlike, add to a list) goes through the same safety engine: X's pace, breaks, hourly and daily caps, and a stop on any warning from X",
        ],
      },
      {
        title: "Watch and monitor",
        items: [
          "Account watcher: who any X account follows next, with alerts, and Smart follows for accounts several of them just followed. [See the account watcher](/features/twitter-following-tracker)",
          "Mention and keyword monitor: mentions, keywords, hashtags and $cashtags, with an inbox, grouped alerts and a daily counter. [See the mention tracker](/features/twitter-mention-tracker)",
          "Background jobs in Settings: what runs, when it runs next, one switch to pause everything, quiet hours for alerts, and the storage each tool uses",
        ],
      },
      {
        title: "Clean up",
        items: [
          "Followers cleanup: remove, block or mute bot and inactive followers; unblock or unmute anytime. [See followers cleanup](/features/remove-twitter-followers)",
          "Delete and clean history: posts, replies, reposts and likes, with a backup first. [See how to delete old posts](/features/delete-old-tweets)",
          "Delete with archive: GrowX reads your X archive on this computer and deletes the posts you choose; nothing is uploaded",
          "Auto-delete (Premium): deletes posts older than you choose, asking before each run unless you turn on fully automatic",
        ],
      },
      {
        title: "Analytics and AI Creator Studio",
        items: [
          "Analytics, Audience: countries, writing scripts, account age, follower sizes, quality and bio words, with segments you can save, export and act on",
          "Polls in posts, CSV bulk scheduling and hashtag ideas from your own best posts (GrowX AI adds more on Premium). [See bulk scheduling](/features/bulk-schedule-tweets)",
        ],
      },
      {
        title: "Lists, exports and more",
        items: [
          "X List manager and Bookmarks manager. [See the list manager](/features/twitter-list-manager)",
          "Export center: any people list as a CSV file. [See the exports](/features/export-twitter-followers)",
          "Giveaway picker with a draw receipt, and My X Circle images. [See the giveaway picker](/features/twitter-giveaway-picker)",
          "My X Circle builds itself in the background and updates about once a day",
          "When List follow finishes your list, the autopilot takes over (a switch on the List follow page)",
          "Backup and restore now include your tools' settings, and optionally their saved data",
        ],
      },
      {
        title: "New look",
        items: ["Richer colours, depth and motion across the dashboard and the popup, in light and dark and every colour theme"],
      },
    ],
  },
  {
    version: "2.5.3",
    date: "2026-12-01",
    title: "Smoother updates",
    intro: "A small fix so every update takes effect right away.",
    groups: [
      {
        title: "Fixes",
        items: ["If Chrome keeps running the previous version after an update, GrowX reloads itself"],
      },
    ],
  },
  {
    version: "2.5.2",
    date: "2026-12-01",
    title: "No stop at 5,000",
    intro:
      "GrowX no longer stops at 5,000 accounts followed: X decides. On a new account, Start links your X account so Premium works right away.",
    groups: [
      {
        title: "Following",
        items: [
          "No more stop at 5,000 accounts followed: GrowX keeps following as long as X accepts the follows. If X refuses a follow, GrowX rests and tries again a few hours later",
        ],
      },
      {
        title: "Premium trial",
        items: ["On a new account, Start links the X account you use on x.com, so Premium works right away. Links are permanent"],
      },
      {
        title: "AI Creator Studio",
        items: ["The AI Reply Assistant now comes right after Write"],
      },
      {
        title: "Fixes",
        items: ["Continue with Google shows Google's own button, and clearer messages if sign-in is cancelled or doesn't load"],
      },
      {
        title: "Removed",
        items: ["TwitterScore on Home"],
      },
    ],
  },
  {
    version: "2.5.1",
    date: "2026-11-27",
    title: "AI Creator Studio and Analytics",
    intro:
      "See who followed you back, your Growth Score and what to do next, and write your posts and replies in one place. Slow is the free pace now, free forever.",
    groups: [
      {
        title: "Fixed for X's update",
        items: [
          "Following the people who reposted, replied to or liked a post works again, and so does reading your posts",
          "GrowX now learns X's changes from X's own page and adapts by itself",
        ],
      },
      {
        title: "New: AI Creator Studio",
        items: [
          "Create and Engage are one place in the sidebar now: Write, Queue & calendar, Templates, Evergreen, AI Reply Assistant and People",
          "Old links to Create and Engage open it",
        ],
      },
      {
        title: "New: Analytics (was Insights)",
        items: [
          "Who followed back: everyone who followed you back after GrowX followed them, with when, how long it took and the source; 7, 30 or 90 days or all time, search and CSV export",
          "Growth Score 2.0: one score from 0 to 100 from six parts of your own numbers (follower growth, engagement, post reach, consistency, follow-backs and retention), each with how it's scored and how to raise it",
          "Growth dashboard: followers gained and follow-backs, views and engagement per week, and your score over time",
          "AI Growth Coach: the most useful next steps from your own numbers. Asking GrowX AI for this week's plan is Premium. [See the analytics](/features/twitter-analytics)",
        ],
      },
      {
        title: "Paces",
        items: [
          "Safe is now Slow: about 100 follows a day, 50 to 120 seconds apart with a 20-minute break every 10 follows. Free forever",
          "Balanced, Turbo and X Premium come with Premium and the 14-day trial. On Free a faster choice is kept, and used again once Premium is active. [How the paces work](/how-it-works)",
        ],
      },
      {
        title: "Fixes",
        items: [
          "Signing in on a third device no longer signs you straight back out",
          "More of GrowX in your language: a new install's empty pages, the popup's hints and every time label",
        ],
      },
    ],
  },
  {
    version: "2.5.0",
    date: "2026-11-23",
    title: "AI Reply Assistant",
    intro: "GrowX AI now writes your replies: one click beside X's reply box, or a draft under every fresh post in Engage. You approve each one.",
    groups: [
      {
        title: "New: AI reply buttons on X (Premium)",
        items: [
          "Tone buttons right beside X's reply box: AI Reply, Insightful, Friendly, Witty, Supportive, Curious and Professional",
          "One click and GrowX AI writes a reply to that post into the box; another click swaps in a new one",
          "More options shows three replies to pick from, with the tone, length and approach",
          "You can edit the reply, and you press X's Reply button yourself",
        ],
      },
      {
        title: "New: AI Reply Assistant (Premium)",
        items: [
          "Engage, AI Reply Assistant (the page was called Reply targets): GrowX AI drafts a reply under every fresh post, in your tone and voice",
          "Pick the tone, the length (short, medium or detailed), the approach and whether to use emojis; your choice is saved",
          "Edit and send one, or approve several and send them one at a time, 45 to 90 seconds apart (up to 10 at once, 80 a day)",
          "Every reply is checked first: no repeat of a reply from the last 14 days, no placeholders left in, nothing over 280 characters",
          "The list of fresh posts and replying or liking by hand stay free. [See the AI Reply Assistant](/features/twitter-reply-targets)",
        ],
      },
      {
        title: "Safe by design",
        items: [
          "You read and approve every reply; GrowX never replies by itself",
          "GrowX AI runs on your computer: private, no API key",
        ],
      },
    ],
  },
  {
    version: "2.4.9",
    date: "2026-11-22",
    title: "See and manage your devices",
    intro: "See every device your GrowX account is signed in on, and sign any of them out.",
    groups: [
      {
        title: "New: Your devices",
        items: [
          "Settings, Accounts & sync lists every device or Chrome profile your GrowX account is signed in on, by browser and system, with this device marked",
          "Sign any other device out from there; it stops at once",
          "Recently signed out shows which device went and why",
          "When every place is taken, signing in asks which device to sign out, or cancel and nobody is signed out",
        ],
      },
      {
        title: "Better",
        items: ["Spotted a clumsy translation? Settings, Appearance has a link to suggest a better one", "More of GrowX is translated, in every language"],
      },
      {
        title: "Fixes",
        items: ["The popup no longer needs scrolling while the autopilot runs", "\"See it in Accounts & sync\" now leads to your devices"],
      },
    ],
  },
  {
    version: "2.4.8",
    date: "2026-11-11",
    title: "Use GrowX on more devices",
    intro: "Your GrowX account can now stay signed in on one device per X account slot.",
    groups: [
      {
        title: "New: one device per X account slot",
        items: [
          "Your GrowX account stays signed in on as many devices or Chrome profiles as it has X account slots: 2 for everyone, one more for every extra slot",
          "Signing in on one device too many signs out only the device used least recently",
          "Accounts & sync shows how many devices your account can use",
        ],
      },
      {
        title: "Fixes",
        items: ["A few short words that stayed in English, such as Followers, Following and Replies, are translated now", "After a sign-out, the message says why, in your language"],
      },
    ],
  },
  {
    version: "2.4.7",
    date: "2026-11-06",
    title: "GrowX now speaks your language",
    intro: "GrowX is now available in 21 languages and picks your browser's language by itself. Plus a new, optional way to help shape GrowX.",
    groups: [
      {
        title: "New: GrowX in your language",
        items: [
          "21 languages: English, Español, Português (Brasil), Français, Deutsch, Italiano, Nederlands, Polski, Türkçe, Русский, Українська, العربية, हिन्दी, Bahasa Indonesia, Filipino, Tiếng Việt, ไทย, 日本語, 한국어, 简体中文 and 繁體中文",
          "GrowX uses your browser's language by itself; pick another one in Settings, Appearance or on the welcome page",
          "The popup, the dashboard, the welcome page and notifications are translated, and Arabic reads right to left",
          "Your posts, names and anything you type are never translated",
          "GrowX's name and description in Chrome are translated for 52 locales",
        ],
      },
      {
        title: "New: share feature usage (optional)",
        items: [
          "GrowX asks once whether you want to share which features you use, and nothing is sent until you say yes",
          "Only feature names, results and rounded numbers, never your X account, handles, posts, AI prompts, email or lists. [Privacy policy](/privacy)",
          "Change it any time in Settings, General; turning it off deletes anything not yet sent",
        ],
      },
      {
        title: "Fixes",
        items: ["Notifications now appear in your language too, and times inside them read correctly in right-to-left languages"],
      },
    ],
  },
  {
    version: "2.4.6",
    date: "2026-11-01",
    title: "List follow, and calmer around X's limits",
    intro: "Follow exactly the accounts on your own list, and your pace now stays yours when X limits follows for the day.",
    groups: [
      {
        title: "New: List follow",
        items: [
          "Follow exactly the accounts on your own list, with its own page in the sidebar and its own Start button. [Learn more](/features/twitter-list-follow)",
          "Add accounts by pasting names, @mentions or links, or with a CSV or TXT file (upload it or drop it in)",
          "See every account as waiting, followed, requested or skipped (with the reason); retry, export, and Stop keeps your progress",
          "Same pace and safety as the autopilot, and only one of them runs at a time. Free: 50 accounts at a time; Premium: up to 5,000",
        ],
      },
      {
        title: "Fixes",
        items: [
          "X's daily follow limit no longer replaces your pace's number, and Stop or Start no longer keep it",
          "GrowX waits just under what X allowed for the day, then goes back to your full pace by itself",
          "Try again now (popup, sidebar, Sources) and Start ask X again right away, with no reset needed and your stats kept",
          "Waits that end tomorrow say so, and the popup's messages fit on one line",
        ],
      },
    ],
  },
  {
    version: "2.4.5",
    date: "2026-10-29",
    title: "Simpler, and up front",
    intro: "The pace and the Start button moved next to your sources, and detailed settings fold away.",
    groups: [
      {
        title: "Simpler",
        items: [
          "Pace and the Start button sit on Grow, Sources, next to your sources",
          "Detailed settings fold away behind one-line summaries (Pace & safety, Targeting, Settings)",
          "Change the pace right from the popup, and open the dashboard with one big button",
          "A What's new window, once after each update",
        ],
      },
      {
        title: "Also",
        items: ["The AI writer is now called GrowX AI", "A small, one-time request for a Chrome Web Store review after a real win, easy to skip"],
      },
    ],
  },
  {
    version: "2.4.4",
    date: "2026-10-29",
    title: "The ultimate X growth tool",
    intro: "GrowX grew from an auto follow engine into a full X growth tool.",
    groups: [
      {
        title: "Create",
        items: [
          "Write posts and threads with images; post now, schedule or add to your queue slots. [Post scheduler](/features/twitter-post-scheduler)",
          "Best time to post from your own posts and followers",
          "Calendar, drafts, 52 templates, evergreen recycling and auto-plug (Premium)",
        ],
      },
      {
        title: "GrowX AI (Premium)",
        items: ["Write, improve, hooks, thread it, reply ideas and a weekly summary, on your own computer. [GrowX AI writer](/features/ai-tweet-writer)"],
      },
      {
        title: "Insights and Engage",
        items: [
          "Post analytics, the topics and formats that work, and which posts brought followers. [Analytics](/features/twitter-analytics)",
          "Who followed and who unfollowed you, follower quality, top fans and a weekly report. [Unfollower tracker](/features/twitter-unfollower-tracker)",
          "Reply targets ranked for replying early, plus a People list with tags, notes and VIPs. [Reply targets](/features/twitter-reply-targets)",
        ],
      },
      {
        title: "Grow",
        items: [
          "A smart score that learns from your follow-backs, and posts, searches, #hashtags and X Lists as sources (Premium). [Smart auto follow](/features/twitter-auto-follow)",
          "Retention and cost per source on the source leaderboard",
        ],
      },
      {
        title: "Everything else",
        items: ["Daily goals, streaks, milestones and a setup wizard", "A workspace per X account (Premium) and optional Chrome sync", "8 colour themes, dark mode and a Ctrl+K command palette"],
      },
    ],
  },
];
