import type { JobGroup, JobPage } from "./feature-types";
import type { JobSlug, LandingSlug } from "./feature-slugs";
import { featureMenu } from "@/config/nav";
import { toolPages } from "./job-pages-tools";
import {
  SLOT_FACTS,
  X_ACCOUNT_SLOT_PRICE_LABEL as SLOT,
  MAX_PURCHASED_X_ACCOUNT_SLOTS as MAX_SLOTS,
  MAX_X_ACCOUNTS,
  X_FOLLOW_RULE_LINKED,
  X_PREMIUM_PACE_LIMIT,
  xFollowAnswer,
} from "@/config/site-facts";

/**
 * Job pages (/features/<slug>): one page per job a person searches for, on the feature page template (SEO gap fix,
 * 28 Nov 2026). Every product claim is from docs/PRODUCT_FACTS.md or copy already on the site; numbers are the
 * extension's own settings (paces, caps, limits), never results. Where a post already owns a how-to keyword, the job page
 * takes the tool intent and both link to each other (SEO_CHANGES.md lists the overlaps).
 */
const corePages: JobPage[] = [
  {
    slug: "follow-followers-of-any-account",
    group: "follow",
    parent: "twitter-auto-follow",
    nav: "Followers of any account",
    blurb: "Add a niche account as a source and follow the followers of any X account, newest first.",
    icon: "target",
    primaryKeyword: "followers of any X account",
    seoTitle: "Follow the Followers of Any X Account",
    description:
      "Follow the newest followers of any X account in your niche: add it to GrowX as a source, set your filters and it follows them at a human pace. Free to start.",
    keywords: [
      "follow followers of any account",
      "follow someone's followers on Twitter",
      "follow followers of another account on X",
      "Twitter follower targeting",
      "auto follow from a profile",
      "GrowX",
    ],
    eyebrow: "Auto follow from a profile",
    h1: "Follow the followers of any X account, newest first",
    lead:
      "To follow the followers of any X account, add that account to GrowX as a source. GrowX reads its newest followers every hour, follows the most recent ones first, ranks the rest with a follow-back score from 1 to 99 and works at a human pace. It is free on the Slow pace, about 100 follows a day.",
    image: {
      src: "/screens/grow-280.webp",
      alt: "GrowX Grow page: the Slow pace is chosen, about 100 follows a day and free forever, next to Balanced, Turbo, X Premium and Custom (demo data)",
    },
    xHeading: "Auto follow the audience of an account you choose",
    highlights: [
      { title: "Any account as a source", text: "Pick accounts your ideal audience already follows: a creator, a competitor or a community account in your niche." },
      { title: "Newest followers first", text: "The 50 newest followers of each source are followed first, because they are active on X right now." },
      { title: "A 1-99 follow-back score", text: "Everyone else is ranked by follow ratio, audience size, bio, recent activity and account age. The default minimum is 55." },
      { title: "Find sources for me", text: "Not sure where to start? GrowX suggests sources from the accounts you already follow." },
      { title: "Source leaderboard", text: "See the follow-back rate, retention and cost of each source, then keep the ones that work." },
      { title: "Auto-replace weak sources", text: "After a fair trial, a weak source is retired and replaced with the best one GrowX found for you.", premium: true },
    ],
    steps: [
      { title: "Add the account as a source", text: "Open **Grow** in GrowX and add the account as a source profile. Add a few, or press **Find sources for me**." },
      { title: "Check your filters", text: "Core filters start with defaults you can change: no private or photo-less accounts, at least 5 posts, active in the last 45 days, 15 to 8,000 followers." },
      { title: "Pick a pace and press Start", text: "Slow is free forever: 50 to 120 seconds between follows and a 20-minute break every 10. GrowX works in the background while Chrome runs." },
    ],
    sections: [
      {
        heading: "Why the newest followers of an account are worth following",
        paragraphs: [
          "Someone who followed a niche account a few minutes or hours ago is active on X right now and clearly interested in that topic. That makes them more likely to notice you, look at your profile and follow back than someone who followed the same account years ago and has since gone quiet.",
          "That is why GrowX does not try to follow an account's whole follower list. It re-reads the newest part of each source's list every hour, follows the most recent people first and drops candidates that wait longer than 72 hours, so the queue keeps about 250 people who are active now.",
        ],
      },
      {
        heading: "How to pick a good source account",
        paragraphs: ["A good source is an account your ideal audience already follows. Four things help:"],
        bullets: [
          "**Same topic, same language.** The followers of a big general account are a mixed crowd. The followers of a focused account in your niche are not.",
          "**An active, mid-sized audience.** Accounts whose followers are active and tend to follow back make better sources, which is how Find sources for me ranks its suggestions.",
          "**Several sources at once.** Three to five sources spread the work and show you quickly which audiences respond to your profile.",
          "**Judge by results.** After a few days, the source leaderboard shows each source's follow-back rate and retention. Keep the winners and replace the rest.",
        ],
      },
      {
        heading: "What GrowX checks before every follow",
        paragraphs: [
          "The newest followers skip the score, never the safety checks. GrowX skips private accounts, accounts without a profile photo or posts, very large accounts and anyone who matches your exclude keywords (adult terms are excluded from the start).",
          "Everyone else needs a follow-back score of at least 55 by default. The score looks at the follow ratio, audience size, how many accounts they follow, follow-back words in the bio, recent activity, account age, the photo and the bio. Accounts you already follow, or that already follow you, are skipped.",
          "On Premium, a **smart score** learns from your own follow-backs once there is enough data, and advanced filters add include keywords, location keywords and verified rules. Read the full [auto follow guide](/features/twitter-auto-follow) for every setting.",
        ],
      },
    ],
    safety: {
      question: "Is it safe to follow another account's followers?",
      rule: `${X_FOLLOW_RULE_LINKED} The autopilot is automated following, so it always carries some risk, at any pace.`,
      points: [
        "GrowX follows one account at a time, with random delays, breaks and rolling hourly and daily caps. Slow allows up to 14 follows an hour and about 100 a day.",
        "It slows down by itself after any warning from X and stops when your account needs attention, for example after a sign-out or a challenge.",
        "If X refuses follows for the day, GrowX holds just under the number X allowed for 24 hours, then returns to your pace by itself.",
        "There is no stop at 5,000 following: X decides. When X refuses a follow, GrowX rests and tries again a few hours later instead of hammering the button.",
        "**Alt+Shift+S** stops everything at once.",
      ],
    },
    limits: [
      { label: "Profile sources", free: "Included", premium: "Included" },
      { label: "Pace", free: "Slow, about 100 a day", premium: "Balanced (about 280), Turbo (about 390) or X Premium (about 800)" },
      { label: "Who to follow", free: "1-99 score and core filters", premium: "Smart score and advanced filters" },
      { label: "Weak sources", free: "Source leaderboard", premium: "Replaced by themselves after a fair trial" },
    ],
    faq: [
      {
        q: "Can I follow all the followers of an account?",
        a: "Not all at once, and not the whole list. GrowX reads the newest part of each source's follower list every hour and follows the most recent people first, at your pace. That keeps the queue full of active people instead of old, quiet accounts.",
      },
      {
        q: "Is it free to follow the followers of another account?",
        a: "Yes. Sources, the follow-back score, core filters and the Slow pace (about 100 follows a day) are free forever. Premium adds faster paces, the smart score, more source types and advanced filters, and every new GrowX account gets a 14-day Premium trial with no card.",
      },
      {
        q: "How many source accounts should I add?",
        a: "Three to five is a good start. More sources spread the work, and the source leaderboard then shows which ones bring followers who stay. On Premium, weak sources can be replaced by themselves after a fair trial.",
      },
      {
        q: "Does GrowX need my X password?",
        a: "No. GrowX works inside the x.com session you are already signed in to in Chrome. It never asks for your password and does not use an X app connection.",
      },
      {
        q: "Does it keep running when I close the popup?",
        a: "Yes, while Chrome is running. GrowX works in the background, keeps the computer awake while the autopilot runs and picks up again after Chrome restarts. It does not run while the computer is off.",
      },
    ],
    tools: ["/tools/twitter-growth-calculator", "/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["how-to-find-your-niche-on-twitter", "first-1000-followers-on-x"],
    related: ["follow-from-post-likes-and-replies", "follow-from-hashtags-and-search", "bulk-follow-twitter"],
  },
  {
    slug: "follow-from-post-likes-and-replies",
    group: "follow",
    parent: "twitter-auto-follow",
    nav: "Post likers and repliers",
    blurb: "Turn one post into a source: follow people who liked, replied or reposted it.",
    icon: "target",
    primaryKeyword: "follow people who liked",
    seoTitle: "Follow People Who Liked or Replied to a Post on X",
    description:
      "Follow people who liked, replied to or reposted a post on X: GrowX turns any post into a source and follows them at a human pace. Premium, with a free trial.",
    keywords: [
      "follow people who liked a tweet",
      "follow people who replied to a tweet",
      "follow retweeters on X",
      "follow likers of a post",
      "Twitter engagement targeting",
      "GrowX",
    ],
    eyebrow: "Post sources (Premium)",
    h1: "Follow people who liked, replied to or reposted a post on X",
    lead:
      "To follow people who liked or replied to a post on X, add the post to GrowX as a source. GrowX collects the people who reposted it, replied to it and liked it, checks each one against your filters and its follow-back score, then follows them one at a time at a human pace. Post sources are part of Premium.",
    // TODO: a screenshot of Grow, Sources with a post source (demo data); this one shows the Grow page.
    image: {
      src: "/screens/grow-280.webp",
      alt: "GrowX Grow page: the Slow pace is chosen, about 100 follows a day and free forever, next to Balanced, Turbo, X Premium and Custom (demo data)",
    },
    xHeading: "Turn one post into a list of people to follow",
    highlights: [
      { title: "Reposts, replies and likes", text: "One post gives you three groups of people who just engaged with your topic.", premium: true },
      { title: "Replies are a strong source", text: "People who replied to a popular post in your niche are engaged with exactly your topic at that moment." },
      { title: "Scored before every follow", text: "Everyone is ranked by the 1-99 follow-back score and must pass your filters first." },
      { title: "Next to your other sources", text: "Use post sources beside source profiles; the source leaderboard compares them all." },
      { title: "Fixed for X's update", text: "X changed its web app; version 2.5.1 made post sources work again, and GrowX now adapts to such changes by itself." },
    ],
    steps: [
      { title: "Find a post your audience cares about", text: "A popular post in your niche, a question many people answered, or a launch thread in your topic." },
      { title: "Add it as a source", text: "In **Grow**, add the post as a source (Premium). GrowX collects the people who reposted, replied to and liked it." },
      { title: "Let it work at your pace", text: "Start the autopilot. GrowX follows one account at a time with random delays and caps, and the leaderboard shows how the post did as a source." },
    ],
    sections: [
      {
        heading: "Why people who engaged with a post are good to follow",
        paragraphs: [
          "A like or a reply is a signal that someone is active and cares about a topic right now. If the post is about your niche, the people under it are close to the audience you want, and they have just shown that they read and react to posts like yours.",
          "The replies are often the best group, because writing a reply takes more effort than tapping like. Likes and reposts give a wider group. You do not have to guess which works better for you: the source leaderboard shows the follow-back rate and retention of every source, post sources included.",
        ],
      },
      {
        heading: "How to choose posts that make good sources",
        paragraphs: ["Not every popular post is a good source. Look for posts that match your audience:"],
        bullets: [
          "**In your niche and language.** A viral post from outside your topic brings a crowd that will not care about your profile.",
          "**Recent.** People who engaged in the last day or two are active now.",
          "**A real conversation.** A post with many genuine replies usually beats one with only likes.",
          "**From accounts like yours, or a step ahead.** Their audience is the one you are trying to reach.",
        ],
      },
      {
        heading: "What happens after you add a post",
        paragraphs: [
          "GrowX skips people you already follow or who already follow you, private accounts, accounts without a photo or posts, very large accounts and anyone who matches your exclude keywords. The rest are scored from 1 to 99 for follow-back and queued; the default minimum score is 55.",
          "The queue keeps about 250 candidates and drops anyone who has waited longer than 72 hours, so your follows go to people who were active recently. The same posts are good places to reply early, too: the [AI Reply Assistant](/features/twitter-reply-targets) shows fresh posts from your sources so you can join the conversation while it is still young.",
        ],
      },
    ],
    safety: {
      question: "Is it safe to follow people from a post's likes and replies?",
      rule: `${X_FOLLOW_RULE_LINKED} The autopilot is automated following, so it always carries some risk, at any pace.`,
      points: [
        "The same safety as every GrowX follow: one account at a time, random delays, breaks and rolling hourly and daily caps.",
        "Following is all the autopilot does. Replies and likes in GrowX only go out when you press the button, and the only direct message GrowX sends is your own welcome to new followers, if you turn on [New follower DM](/features/twitter-auto-dm).",
        "GrowX slows down by itself after any warning from X and stops when your account needs attention.",
        "If X refuses follows for the day, GrowX holds just under the number X allowed for 24 hours, then returns to your pace.",
      ],
    },
    limits: [
      { label: "Post sources (reposts, replies, likes)", free: "-", premium: "Included" },
      { label: "Searches, #hashtags and X Lists as sources", free: "-", premium: "Included" },
      { label: "Profile sources", free: "Included", premium: "Included" },
      { label: "Pace", free: "Slow, about 100 a day", premium: "Balanced, Turbo or X Premium" },
    ],
    faq: [
      {
        q: "Can I follow everyone who liked a tweet?",
        a: "You can add the post as a source (Premium), and GrowX will work through the people who liked, replied to or reposted it. Each person still has to pass your filters and the follow-back score, and GrowX follows at your pace with hourly and daily caps.",
      },
      {
        q: "Is this a free feature?",
        a: "Post sources are part of Premium. You can try them in the free 14-day Premium trial, which starts when you create a GrowX account, with no card. On the free plan you can follow the newest followers of any account you add as a source.",
      },
      {
        q: "Which works better, replies or likes?",
        a: "It depends on the post, and the source leaderboard will tell you. As a rule of thumb, people who replied are the most engaged, because a reply takes more effort than a like.",
      },
      {
        q: "Did this stop working when X changed?",
        a: "X changed its web app and for a while refused the requests behind post sources. GrowX 2.5.1 fixed it, and GrowX now learns X's changes from X's own page and adapts by itself.",
      },
      {
        q: "Does GrowX like or reply to the post for me?",
        a: "No. The autopilot only follows. Replies and likes in GrowX go out only when you press the button, and the only direct message GrowX sends is your own welcome to new followers, if you turn on New follower DM.",
      },
      {
        q: "How is this different from following an account's followers?",
        a: "An account's followers chose to follow it at some point, maybe years ago. A post's reposts, replies and likes are people who reacted to one post, usually recently. Post sources are narrower and fresher; profile sources are steadier. Many people use both and let the source leaderboard decide.",
      },
    ],
    tools: ["/tools/twitter-engagement-rate-calculator"],
    relatedPosts: ["twitter-reply-strategy", "how-to-get-more-followers-on-twitter"],
    related: ["follow-followers-of-any-account", "follow-from-hashtags-and-search", "twitter-reply-targets"],
  },
  {
    slug: "follow-from-hashtags-and-search",
    group: "follow",
    parent: "twitter-auto-follow",
    nav: "Hashtag and search",
    blurb: "Follow Twitter users by hashtag or search, active in your topic and paced like a person.",
    icon: "target",
    primaryKeyword: "follow Twitter users by hashtag",
    seoTitle: "Follow Twitter Users by Hashtag or Keyword",
    description:
      "Follow Twitter users by hashtag or keyword: GrowX turns a #hashtag or a search into a source and follows active people at a human pace. Premium, with a trial.",
    keywords: [
      "follow Twitter users by hashtag",
      "follow by keyword on Twitter",
      "auto follow by hashtag",
      "follow people who tweet about a topic",
      "X search follow tool",
      "GrowX",
    ],
    eyebrow: "Search and hashtag sources (Premium)",
    h1: "Follow Twitter users by hashtag or keyword search",
    lead:
      "To follow Twitter users by hashtag or keyword, add the #hashtag or the search to GrowX as a source. Someone who posts under a niche tag today is active and interested in that topic. GrowX checks each person against your filters and its follow-back score from 1 to 99, then follows them one at a time with breaks and caps. It is part of Premium.",
    // TODO: a screenshot of Grow, Sources with a search source (demo data); this one shows the Grow page.
    image: {
      src: "/screens/grow-280.webp",
      alt: "GrowX Grow page: the Slow pace is chosen, about 100 follows a day and free forever, next to Balanced, Turbo, X Premium and Custom (demo data)",
    },
    xHeading: "Follow the people talking about your topic",
    highlights: [
      { title: "#Hashtags as sources", text: "Event tags, community tags and niche tags all point to people active in that topic now.", premium: true },
      { title: "Searches as sources", text: "A keyword or phrase your audience uses works too, not only hashtags.", premium: true },
      { title: "Filters still apply", text: "Candidates pass your filters and safety checks: no private, photo-less or zero-post accounts." },
      { title: "Include and location keywords", text: "Advanced filters narrow the crowd by words in the bio or the location field.", premium: true },
      { title: "Scored 1-99 for follow-back", text: "Everyone is ranked, and only people above your minimum score (55 by default) are followed." },
      { title: "Compared with your other sources", text: "The source leaderboard shows whether a hashtag or a profile source brings followers who stay." },
    ],
    steps: [
      { title: "Choose a tag or a search", text: "Pick a #hashtag or a phrase your audience uses in your niche and language." },
      { title: "Add it as a source", text: "In **Grow**, add the hashtag or search as a source (Premium). Set include or exclude keywords if the topic is broad." },
      { title: "Start and review", text: "Start the autopilot at your pace. After a few days, check the leaderboard and keep the sources that bring followers who stay." },
    ],
    sections: [
      {
        heading: "Why hashtags and searches find good people to follow",
        paragraphs: [
          "Profile sources reach people who follow a particular account. Hashtags and searches reach people by what they post about, which helps when your niche has no obvious central account, when you want to reach a community around an event, or when your audience uses a phrase more than a tag.",
          "Someone who posts under a niche tag today is active and interested in that topic, which makes them a good candidate to follow. They still go through the same filters, follow-back score and pacing as every other GrowX follow.",
        ],
      },
      {
        heading: "How to pick hashtags and searches that work",
        paragraphs: ["A few habits keep the crowd close to your audience:"],
        bullets: [
          "**Specific beats popular.** A huge general tag mixes every kind of account. A focused tag or a precise phrase brings people who care about your topic.",
          "**Use your audience's words.** Search for the terms people in your niche write in their posts, in your language.",
          "**Narrow broad topics.** On Premium, include keywords and location keywords filter the candidates; exclude keywords work on every plan.",
          "**Retire weak sources.** The source leaderboard shows the follow-back rate and retention of each one. On Premium, weak sources can be replaced by themselves after a fair trial.",
        ],
      },
      {
        heading: "Hashtags, searches, profiles or posts?",
        paragraphs: [
          "Each source type finds people a different way. **Profile sources** (free) follow the newest followers of an account in your niche. **Post sources** (Premium) follow the people who liked, replied to or reposted a post. **Searches and hashtags** (Premium) follow the people posting about a topic. **X Lists** (Premium) use a list's members.",
          "Most accounts do well with a mix: two or three profile sources, plus a hashtag or a search for the topic you want to be known for. For how to use hashtags in your own posts, read our [Twitter hashtags guide](/blog/twitter-hashtags-guide).",
        ],
      },
      {
        heading: "Examples of hashtag and search sources",
        paragraphs: [
          "Good sources are specific to your audience. A few kinds that tend to fit:",
        ],
        bullets: [
          "**An event or conference tag** while the event is on, when everyone posting under it is active and in the same room, so to speak.",
          "**A community tag your niche uses regularly,** such as a weekly chat or a build-in-public tag.",
          "**A phrase your customers write,** like the name of a problem your product solves, in your language.",
          "**A tool or topic name** people in your field post about, rather than a broad word like marketing or crypto.",
        ],
      },
    ],
    safety: {
      question: "Is following people from a hashtag safe?",
      rule: `${X_FOLLOW_RULE_LINKED} The autopilot is automated following, so it always carries some risk, at any pace.`,
      points: [
        "GrowX follows one account at a time with random delays, breaks and rolling hourly and daily caps, whatever the source.",
        "Exclude keywords skip anyone whose profile matches them; adult terms are excluded from the start.",
        "GrowX slows down by itself after any warning from X and stops when your account needs attention.",
        "GrowX keeps following as long as X accepts the follows; when X refuses one, it rests and tries again a few hours later.",
      ],
    },
    limits: [
      { label: "Searches and #hashtags as sources", free: "-", premium: "Included" },
      { label: "Include and location keywords", free: "-", premium: "Included" },
      { label: "Exclude keywords", free: "Included", premium: "Included" },
      { label: "Pace", free: "Slow, about 100 a day", premium: "Balanced, Turbo or X Premium" },
    ],
    faq: [
      {
        q: "Can I follow people who use a certain hashtag on Twitter?",
        a: "Yes, on Premium. Add the hashtag as a source, and GrowX follows the people posting under it who pass your filters and the follow-back score, at your pace.",
      },
      {
        q: "Can I follow people by keyword instead of hashtag?",
        a: "Yes. Searches work as sources too (Premium), so you can use a word or phrase your audience writes in their posts.",
      },
      {
        q: "Is there a free way to find people by topic?",
        a: "On the free plan, use profile sources: accounts in your topic whose newest followers GrowX follows. Find sources for me suggests some from the accounts you already follow.",
      },
      {
        q: "Will it follow spam accounts that use popular hashtags?",
        a: "GrowX skips private accounts, accounts without a photo or posts, very large accounts and anything matching your exclude keywords, and everyone else needs a follow-back score above your minimum. Specific hashtags also attract less spam than huge general ones.",
      },
      {
        q: "Does GrowX post with the hashtag for me?",
        a: "No. A hashtag source only finds people to follow. GrowX posts only what you write and schedule, and the only direct message it sends is your own welcome to new followers, if you turn on New follower DM.",
      },
      {
        q: "How many hashtag or search sources should I use?",
        a: "Start with one or two next to your profile sources. After a few days, the source leaderboard shows which ones bring followers who stay; keep those and replace the rest.",
      },
    ],
    tools: ["/tools/twitter-shadowban-checker"],
    relatedPosts: ["twitter-hashtags-guide", "how-to-find-your-niche-on-twitter"],
    related: ["follow-followers-of-any-account", "follow-from-post-likes-and-replies", "twitter-list-follow"],
  },
  {
    slug: "bulk-follow-twitter",
    group: "follow",
    parent: "twitter-list-follow",
    nav: "Bulk follow",
    blurb: "Bulk follow on Twitter from your own list: paste names or upload a CSV, at a human pace.",
    icon: "list",
    primaryKeyword: "bulk follow on Twitter",
    seoTitle: "Bulk Follow on Twitter, Safely: A List Tool for X",
    description:
      "Bulk follow on Twitter (X) without bursts: paste names or upload a CSV, and GrowX follows the list at a human pace with caps. 50 free, 5,000 on Premium.",
    keywords: [
      "bulk follow on Twitter",
      "bulk follow tool for X",
      "follow many accounts at once on Twitter",
      "mass follow from a list",
      "follow accounts from CSV",
      "GrowX",
    ],
    eyebrow: "List follow",
    h1: "Bulk follow on Twitter from your own list, at a human pace",
    lead:
      "To bulk follow on Twitter from your own list, give it to GrowX: paste usernames, @mentions or profile links, or upload a CSV or TXT file. List follow works through it one account at a time, with random delays, breaks and hourly and daily caps, and shows what happened to every name. Lists of 50 are free; Premium takes up to 5,000.",
    image: {
      src: "/screens/listfollow-260.webp",
      alt: "GrowX List follow: Start List follow, the Slow pace of up to 14 an hour and 100 a day, and a box to paste usernames, links or a CSV or TXT file",
    },
    xHeading: "Bulk following, the patient way",
    highlights: [
      { title: "Paste or upload", text: "Usernames, @mentions, x.com or twitter.com links, or a CSV or TXT file you drop in." },
      { title: "Cleaned for you", text: "Duplicates and reserved pages are removed, all-digit tokens are ignored, and prose lines give only their @mentions and links." },
      { title: "A status for every name", text: "Waiting, followed, requested, skipped with the reason, or failed. Retry and export at any time." },
      { title: "Same pace and safety", text: "List follow uses the autopilot's paces, caps and safety checks." },
      { title: "50 at a time, free", text: "The free plan follows lists of 50 at a time." },
      { title: "Big lists", text: "Lists of up to 5,000 accounts.", premium: true },
    ],
    steps: [
      { title: "Bring your list", text: "Open **List follow** and paste names or links, or drop a CSV or TXT file. GrowX shows what it understood." },
      { title: "Pick a pace", text: "Slow is free (about 100 a day). Balanced, Turbo and X Premium come with Premium." },
      { title: "Press Start, check back", text: "GrowX works through the list and marks each name. Stop keeps your progress; Retry picks up the failed ones." },
    ],
    sections: [
      {
        heading: "What bulk following means with GrowX",
        paragraphs: [
          "Bulk following does not mean following thousands of accounts in an afternoon. Bursts like that are what X restricts. With GrowX, bulk following means handing over a long list once and letting it be worked through at a human pace, a little every hour, for as long as it takes.",
          "The paces make the timing easy to plan. At **Slow**, about 100 follows a day, a list of 1,000 takes about ten days. At **Balanced** (Premium), about 280 a day, it takes about four. X also limits how many accounts you can follow in total, so very long lists may need some [cleanup](/features/twitter-unfollow-tool) along the way.",
        ],
      },
      {
        heading: "Two ways to bulk follow",
        paragraphs: [
          "**List follow** is for an exact list you already have: attendees of an event, members of a community, people you met, or a list you built yourself. GrowX follows exactly those accounts, nothing else.",
          "**Auto follow** is for an audience you can describe but not list: the newest followers of accounts in your niche, scored for follow-back. Only one of the two runs at a time, so finish or stop one before you start the other. Read [how to build a follow list](/blog/how-to-build-a-twitter-follow-list) for where good lists come from.",
        ],
      },
      {
        heading: "What happens to each name on your list",
        paragraphs: ["Every name ends in one of a few states, so you always know where the list stands:"],
        bullets: [
          "**Waiting:** still in the queue.",
          "**Followed:** done.",
          "**Requested:** a protected account; X sent a follow request.",
          "**Skipped, with the reason:** not found, suspended, blocked, or followed before.",
          "**Failed:** something went wrong; press Retry to try again.",
          "A **never-follow list** keeps chosen accounts out of every list and run.",
        ],
      },
      {
        heading: "Before you bulk follow: a quick checklist",
        paragraphs: [
          "A long list deserves a little preparation, because the people you follow will look at your profile:",
        ],
        bullets: [
          "**Your profile is ready:** a clear photo, a bio that says who you are and a pinned post worth reading. The free [bio generator](/tools/twitter-bio-generator) helps.",
          "**You have room to follow:** check your ratio and your following cap with the free [follower ratio calculator](/tools/twitter-follower-ratio-calculator).",
          "**The list is clean:** remove anyone you do not want to follow, and put accounts you never want followed on the never-follow list.",
          "**The pace fits the account:** Slow is gentle on new accounts, Turbo is meant for aged accounts, and the X Premium pace is only for accounts with X Premium.",
        ],
      },
    ],
    safety: {
      question: "Is bulk following safe on X?",
      rule: `${X_FOLLOW_RULE_LINKED} List follow is automated following, so it always carries some risk, at any pace.`,
      points: [
        "List follow follows one account at a time with random delays, breaks and rolling hourly and daily caps. Slow allows up to 14 an hour and about 100 a day.",
        "If X refuses follows for the day, GrowX holds just under the number X allowed for 24 hours, then returns to your pace by itself.",
        "GrowX keeps following as long as X accepts the follows; when X refuses one, it rests and tries again a few hours later.",
        "GrowX slows down after any warning from X, stops when your account needs attention, and **Alt+Shift+S** stops everything at once.",
      ],
    },
    limits: [
      { label: "List size", free: "50 at a time", premium: "Up to 5,000" },
      { label: "Pace", free: "Slow, about 100 a day", premium: "Balanced, Turbo or X Premium" },
      { label: "Paste, CSV and TXT import", free: "Included", premium: "Included" },
      { label: "Retry, export, never-follow list", free: "Included", premium: "Included" },
    ],
    faq: [
      {
        q: "How do I bulk follow on Twitter?",
        a: "Paste the usernames or profile links into GrowX's List follow, or upload a CSV or TXT file, pick a pace and press Start. GrowX follows the accounts one at a time at that pace and marks each name as followed, requested, skipped or failed.",
      },
      {
        q: "How many accounts can I bulk follow per day?",
        a: `It depends on the pace: about 100 a day on Slow (free), about 280 on Balanced, about 390 on Turbo and about 800 on X Premium (the last three with Premium; X Premium only for accounts with X Premium). ${X_PREMIUM_PACE_LIMIT} It can also refuse them sooner, on any pace.`,
      },
      {
        q: "Can I follow a list of Twitter accounts from a CSV?",
        a: "Yes. Upload or drop a CSV or TXT file, or paste the names. Free lists hold 50 accounts at a time; Premium lists hold up to 5,000.",
      },
      {
        q: "What if I stop in the middle?",
        a: "Stop keeps your progress. Start again later and GrowX continues with the accounts still waiting.",
      },
      {
        q: "Is bulk following against X's rules?",
        a: xFollowAnswer("Yes, when a tool does it."),
      },
    ],
    tools: ["/tools/x-profile-checker", "/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["mass-follow-twitter-limits", "how-to-build-a-twitter-follow-list"],
    related: ["twitter-auto-follow", "follow-followers-of-any-account", "auto-unfollow-non-followers"],
  },
  {
    slug: "auto-unfollow-non-followers",
    group: "cleanup",
    parent: "twitter-unfollow-tool",
    nav: "Auto unfollow",
    blurb: "Twitter auto unfollow for non-followers: GrowX's own follows after 2, 5 or 7 days.",
    icon: "userX",
    primaryKeyword: "Twitter auto unfollow non-followers",
    seoTitle: "Twitter Auto Unfollow Non-Followers: Safe Cleanup",
    description:
      "Twitter auto unfollow for non-followers: GrowX unfollows its own follows that didn't follow back after 2, 5 or 7 days, at a careful pace. Premium, 14-day trial.",
    keywords: [
      "Twitter auto unfollow non-followers",
      "auto unfollow Twitter",
      "auto unfollow non-followers",
      "unfollow people who don't follow back",
      "automatic unfollow X",
      "Twitter unfollow non followers automatically",
      "GrowX",
    ],
    eyebrow: "Automatic cleanup (Premium)",
    h1: "Twitter auto unfollow for non-followers who never follow back",
    lead:
      "GrowX's Twitter auto unfollow for non-followers removes the people it followed for you who did not follow back after 2, 5 or 7 days. Automatic cleanup runs only during the autopilot's breaks, 40 to 90 seconds apart, within 30 unfollows an hour and 200 a day, and never touches accounts you followed yourself or imported. It is part of Premium.",
    image: {
      src: "/screens/cleanup-280.webp",
      alt: "GrowX Cleanup page: 656 accounts that do not follow back, each with its follower count and last activity (demo data)",
    },
    xHeading: "Auto unfollow on Twitter without lifting a finger",
    highlights: [
      { title: "Only GrowX's own follows", text: "Automatic cleanup never touches accounts you followed yourself or imported.", premium: true },
      { title: "You set the wait", text: "Unfollow after 2, 5 or 7 days, so people have time to follow back.", premium: true },
      { title: "Runs in the breaks", text: "Unfollows happen only during the autopilot's breaks, 40 to 90 seconds apart." },
      { title: "Hourly and daily caps", text: "Up to 30 unfollows an hour and 200 a day, the same caps as the free Safe unfollow pace." },
      { title: "A free way, too", text: "The Cleanup scan lists everyone who doesn't follow you back; review and unfollow up to 200 per run." },
      { title: "Bulk unfollow", text: "Select all and unfollow up to 5,000 in one run, at a careful pace.", premium: true },
    ],
    steps: [
      { title: "Run the autopilot", text: "Automatic cleanup works on the people GrowX followed for you, so it runs next to auto follow." },
      { title: "Turn on automatic cleanup", text: "Choose how long to wait for a follow-back: 2, 5 or 7 days (Premium)." },
      { title: "Let it tidy up", text: "In the autopilot's breaks, GrowX unfollows the ones who didn't follow back, within the hourly and daily caps." },
    ],
    sections: [
      {
        heading: "How automatic cleanup decides who to unfollow",
        paragraphs: [
          "Automatic cleanup looks only at the accounts GrowX followed for you. When one of them has not followed back after the wait you chose (2, 5 or 7 days), GrowX unfollows it during the next autopilot break, 40 to 90 seconds after the last unfollow, and never more than 30 an hour or 200 a day.",
          "Accounts you followed yourself, and accounts you imported, are never touched. Friends, brands and people you chose to follow stay followed, whatever they do.",
        ],
      },
      {
        heading: "For everyone else: the Cleanup scan",
        paragraphs: [
          "To clean up accounts you followed by hand, use **Cleanup** (free). It scans the accounts you follow and your followers, and lists everyone who is **not following back** and everyone who is **inactive**. You review, filter and select, then GrowX unfollows at a careful pace and re-checks each account right before it unfollows.",
          "The free plan unfollows up to 200 per run at the Safe pace (30 an hour, 200 a day). Premium adds **bulk unfollow** of up to 5,000 in one run and the **Balanced unfollow** pace (45 an hour, 320 a day). For the manual method and what to keep, read [how to unfollow non-followers on X](/features/twitter-unfollow-tool).",
        ],
      },
      {
        heading: "How long to wait before unfollowing",
        paragraphs: [
          "Some people follow back within hours; others only see your follow after a day or two. A wait that is too short throws away follow-backs you would have had, and a wait that is too long fills your following list with people who will never follow back.",
          "Let your own numbers decide. The **Who followed back** page in Analytics (free) shows the typical wait between your follow and their follow-back, the follow-back rate and the best source. If most follow-backs come within two days, a 5-day wait is generous; if many come later, choose 7.",
        ],
      },
      {
        heading: "Why unfollowing non-followers matters",
        paragraphs: [
          "X limits how many accounts you can follow in total: after 5,000, your own ratio of followers to following decides (a common estimate is about 10% above your follower count). Every non-follower you keep uses room you need for new people. A tidy following list also keeps your follower ratio healthy and your timeline relevant.",
          "Keep it slow, though. X restricts aggressive follow and unfollow churn, which is why automatic cleanup waits days before unfollowing and stays inside hourly and daily caps.",
        ],
      },
    ],
    safety: {
      question: "Is auto unfollow safe on X?",
      rule: `${X_FOLLOW_RULE_LINKED} Automatic cleanup is automated un-following, so it always carries some risk. Unfollowing by hand is the safest choice.`,
      points: [
        "Automatic cleanup runs only in the autopilot's breaks, 40 to 90 seconds apart, within 30 unfollows an hour and 200 a day.",
        "It only unfollows GrowX's own follows after the wait you chose, never accounts you followed yourself or imported.",
        "Manual cleanup re-checks each account right before it unfollows, and accounts with unknown activity are never called inactive.",
        "Stopping the autopilot stops automatic cleanup too; **Alt+Shift+S** stops everything at once.",
      ],
    },
    limits: [
      { label: "Automatic cleanup", free: "-", premium: "After 2, 5 or 7 days" },
      { label: "Cleanup scan (manual)", free: "Up to 200 unfollows per run", premium: "Bulk: up to 5,000 in one run" },
      { label: "Unfollow pace", free: "Safe: 30 an hour, 200 a day", premium: "Balanced: 45 an hour, 320 a day" },
      { label: "Who followed back", free: "Included", premium: "Included" },
    ],
    faq: [
      {
        q: "Can GrowX automatically unfollow people who don't follow me back?",
        a: "Yes, for the people GrowX followed for you. With automatic cleanup (Premium), GrowX unfollows its own follows that didn't follow back after 2, 5 or 7 days, during the autopilot's breaks and within 30 an hour and 200 a day.",
      },
      {
        q: "Will it unfollow accounts I followed myself?",
        a: "No. Automatic cleanup never touches accounts you followed yourself or imported. To clean those up, use the Cleanup scan, where you review and select every account first.",
      },
      {
        q: "Is there a free way to unfollow non-followers?",
        a: "Yes. The free Cleanup scan lists everyone who doesn't follow you back, and GrowX unfollows the ones you select at a careful pace, up to 200 per run.",
      },
      {
        q: "How many accounts can it unfollow per day?",
        a: "At most 200 a day at the Safe pace and 30 an hour. With Premium, the Balanced unfollow pace allows 45 an hour and 320 a day for manual cleanup.",
      },
      {
        q: "Does auto unfollow work while my computer is off?",
        a: "No. GrowX runs in your Chrome, so it works while Chrome is running. It keeps the computer awake while the autopilot runs and picks up again after Chrome restarts.",
      },
      {
        q: "What is the difference between auto unfollow and unfollow back?",
        a: "Auto unfollow removes GrowX's own follows that never followed you back, after the wait you chose. Unfollow back (Premium) is a button in the follower tracker for people who followed you and then left; it only acts when you press it.",
      },
    ],
    tools: ["/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["unfollow-inactive-accounts-twitter", "follow-for-follow-twitter"],
    related: ["unfollow-inactive-twitter-accounts", "twitter-follower-tracker", "twitter-auto-follow"],
  },
  {
    slug: "unfollow-inactive-twitter-accounts",
    group: "cleanup",
    parent: "twitter-unfollow-tool",
    nav: "Unfollow inactive accounts",
    blurb: "Unfollow inactive Twitter accounts with no post in 30 to 365 days, after you review the list.",
    icon: "userX",
    primaryKeyword: "unfollow inactive Twitter accounts",
    seoTitle: "Unfollow Inactive Twitter Accounts: Cleanup Tool",
    description:
      "Unfollow inactive Twitter accounts with GrowX Cleanup: find accounts on X with no post in 30 to 365 days, review them and unfollow at a careful pace. Free.",
    keywords: [
      "unfollow inactive Twitter accounts",
      "Twitter unfollow inactive accounts",
      "inactive Twitter followers",
      "inactive Twitter accounts tool",
      "find inactive accounts on X",
      "Twitter cleanup tool",
      "unfollow inactive X accounts",
      "GrowX",
    ],
    eyebrow: "Cleanup",
    h1: "Unfollow inactive Twitter accounts with a cleanup tool",
    lead:
      "To unfollow inactive Twitter accounts, run a Cleanup scan in GrowX. It lists the accounts you follow whose latest post is older than 30, 90, 180 or 365 days, lets you review and select them, then unfollows at a careful pace and re-checks each account first. The free plan unfollows up to 200 per run.",
    image: {
      src: "/screens/cleanup-280.webp",
      alt: "GrowX Cleanup page with two lists, 448 inactive accounts and 656 not following back, sorted by the most inactive first (demo data)",
    },
    xHeading: "Clear out the accounts that went quiet",
    highlights: [
      { title: "Pick your cut-off", text: "Inactive means no post for 30, 90, 180 or 365 days; you choose which." },
      { title: "Unknown is never inactive", text: "If GrowX could not see an account's activity, it does not call it inactive." },
      { title: "Unverified scans are marked", text: "A partial scan is labelled unverified, and bulk select stays off until a full one." },
      { title: "Re-checked before unfollow", text: "Each account is checked again right before GrowX unfollows it." },
      { title: "Safe pace", text: "Up to 30 unfollows an hour and 200 a day; 200 per run on the free plan." },
      { title: "Bulk unfollow", text: "Select all and unfollow up to 5,000 in one run.", premium: true },
    ],
    steps: [
      { title: "Scan", text: "Open **Cleanup** and scan the accounts you follow and your followers." },
      { title: "Choose the cut-off and review", text: "Pick 30, 90, 180 or 365 days, then filter and select the accounts you want to unfollow." },
      { title: "Unfollow at a careful pace", text: "GrowX unfollows the selected accounts one by one, re-checking each first, within the hourly and daily caps." },
    ],
    sections: [
      {
        heading: "What counts as an inactive account",
        paragraphs: [
          "GrowX calls an account inactive when its latest post is older than the cut-off you choose: 30, 90, 180 or 365 days. A short cut-off catches people who took a break; a long one finds accounts that are truly abandoned.",
          "It never guesses. An account whose activity GrowX could not see is not called inactive, and a scan that did not finish is marked **unverified**, with bulk select turned off, so you never unfollow a whole list on incomplete data.",
        ],
      },
      {
        heading: "Why unfollow inactive accounts",
        paragraphs: [
          "Inactive accounts take up room under X's following limit (after 5,000 accounts, your own ratio of followers to following decides how many more you can follow) without adding anything to your timeline or your conversations. Clearing them out leaves room to follow active people in your niche and keeps your follower ratio healthy.",
          "For the full manual method, and what to keep even when it looks quiet, read our guide on [how to unfollow inactive accounts](/blog/unfollow-inactive-accounts-twitter).",
        ],
      },
      {
        heading: "Review before you unfollow",
        paragraphs: ["Inactive does not always mean useless. Before you select everything, check for:"],
        bullets: [
          "**Friends and people you know** who simply post rarely.",
          "**Brands, tools and news accounts** you follow for occasional updates.",
          "**Accounts you may want to work with later**, even if they are quiet now.",
          "Then unfollow the rest, and let GrowX re-check each account right before it unfollows.",
        ],
      },
      {
        heading: "Inactive accounts vs. non-followers",
        paragraphs: [
          "Cleanup shows two lists: **Inactive** and **Not following back**. Many people clear the inactive accounts first and the non-followers second. On Premium, [auto unfollow](/features/auto-unfollow-non-followers) can also unfollow GrowX's own follows that didn't follow back after 2, 5 or 7 days.",
          "Inactive followers are a different question: [Follower quality](/features/twitter-audience-quality) (Premium) shows how many of your newest followers are inactive, likely bots or private.",
        ],
      },
      {
        heading: "On Twitter, unfollow inactive accounts before they pile up",
        paragraphs: [
          "There is no fixed rule, but a few moments are good times to run a scan:",
          "If the list is long, spread it out. The free plan unfollows up to 200 per run at 30 an hour, so a big cleanup simply takes a few days, which is also the more careful way to do it.",
        ],
        bullets: [
          "**Once a month,** as a habit, so the list never gets long.",
          "**When you get close to your following cap,** to make room for new people.",
          "**After a big follow push,** once people have had time to follow back.",
        ],
      },
    ],
    safety: {
      question: "Is it safe to unfollow many inactive accounts?",
      rule: `${X_FOLLOW_RULE_LINKED} A run that GrowX works through for you is automated un-following, so it always carries some risk.`,
      points: [
        "GrowX unfollows one account at a time, up to 30 an hour and 200 a day at the Safe pace (45 an hour and 320 a day on Balanced, Premium).",
        "Each account is re-checked right before it is unfollowed.",
        "Accounts with unknown activity are never called inactive, and partial scans keep bulk select off.",
        "X restricts aggressive unfollowing, so cleanup is built to be slow and capped. No tool can promise zero risk.",
      ],
    },
    limits: [
      { label: "Cleanup scan (inactive and not following back)", free: "Included", premium: "Included" },
      { label: "Unfollows per run", free: "Up to 200", premium: "Bulk: up to 5,000" },
      { label: "Unfollow pace", free: "Safe: 30 an hour, 200 a day", premium: "Balanced: 45 an hour, 320 a day" },
      { label: "Inactive followers (Follower quality)", free: "-", premium: "Included" },
    ],
    faq: [
      {
        q: "How do I find inactive accounts I follow on Twitter?",
        a: "Run a Cleanup scan in GrowX. It lists the accounts you follow whose latest post is older than 30, 90, 180 or 365 days, your choice.",
      },
      {
        q: "What counts as an inactive Twitter account?",
        a: "In GrowX, an account whose latest post is older than the cut-off you pick. Accounts whose activity GrowX could not see are never called inactive.",
      },
      {
        q: "Can I unfollow inactive accounts for free?",
        a: "Yes. The scan is free, and the free plan unfollows up to 200 per run at the Safe pace of up to 30 an hour and 200 a day. Premium adds bulk unfollow of up to 5,000 in one run and a Balanced pace of 45 an hour and 320 a day.",
      },
      {
        q: "What about inactive Twitter followers?",
        a: "Cleanup works on the accounts you follow. To see how many of your followers have gone quiet, Follower quality (Premium) sorts your newest followers into real and active, inactive (90+ days), likely bots and private, on request. To remove followers you don't want, use [Followers cleanup](/features/remove-twitter-followers) in All Tools (new in 2.6.0).",
      },
      {
        q: "Will GrowX unfollow anyone I did not select?",
        a: "No. In Cleanup, GrowX only unfollows the accounts you select, and re-checks each one first. The only automatic unfollowing is automatic cleanup (Premium), which touches only GrowX's own follows.",
      },
      {
        q: "Should I use 30, 90, 180 or 365 days?",
        a: "Start with 365 days to find accounts that are truly gone, then try 180 or 90 if you need more room. Thirty days also catches people on a short break, so review those carefully before you unfollow.",
      },
    ],
    tools: ["/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["unfollow-inactive-accounts-twitter", "twitter-follower-ratio"],
    related: ["auto-unfollow-non-followers", "twitter-audience-quality", "twitter-follower-tracker"],
  },
  {
    slug: "mass-unfollow-twitter",
    group: "cleanup",
    parent: "twitter-unfollow-tool",
    nav: "Mass unfollow",
    blurb: "Mass unfollow on Twitter in paced batches: 200 per run free, up to 5,000 on Premium.",
    icon: "userX",
    primaryKeyword: "mass unfollow on Twitter",
    seoTitle: "Mass Unfollow on Twitter (X): Bulk and Safe",
    description:
      "Mass unfollow on Twitter in paced batches: GrowX unfollows one account at a time with pauses, up to 200 per run free or up to 5,000 per run on Premium.",
    keywords: [
      "mass unfollow Twitter",
      "mass unfollow on X",
      "unfollow Twitter mass",
      "unfollow everyone on Twitter at once",
      "Twitter unfollow all",
      "unfollow all Twitter following at once",
      "bulk unfollow Twitter",
      "GrowX",
    ],
    eyebrow: "Cleanup",
    h1: "Mass unfollow on Twitter, in paced batches",
    lead:
      "To mass unfollow on Twitter without a burst, run a Cleanup scan in GrowX, select the accounts you want gone and start a run. GrowX unfollows one account at a time with pauses, checks each account first and stops at the first warning from X. The free plan handles up to 200 accounts per run; Premium selects all, up to 5,000 per run.",
    image: {
      src: "/screens/cleanup-280.webp",
      alt: "GrowX Cleanup page: four accounts are selected, with the buttons Select all 656 and Review and unfollow below the list (demo data)",
    },
    xHeading: "Mass unfollow on X without the burst",
    highlights: [
      { title: "200 per run, free", text: "The free plan unfollows up to 200 selected accounts per run at the Safe pace." },
      { title: "Select all", text: "Bulk unfollow selects every account in the list and unfollows up to 5,000 in one run.", premium: true },
      { title: "One at a time", text: "Unfollows go out one by one with pauses, never as a single instant burst." },
      { title: "Checked first", text: "Each account is checked with X right before it is unfollowed, so the decision uses its current state." },
      { title: "Stops on a warning", text: "A rate limit, a warning, a sign-out or a lock stops the run instead of being worked around." },
      { title: "Two paces", text: "Safe: up to 30 an hour and 200 a day. Balanced, with Premium: up to 45 an hour and 320 a day." },
    ],
    steps: [
      { title: "Scan", text: "Open **Cleanup** and scan the accounts you follow and your followers. Let the scan finish: a partial one keeps select all off." },
      { title: "Filter and select", text: "Filter by not following back or inactive, deselect anyone you want to keep, then select the rest (select all with Premium)." },
      { title: "Start the run", text: "GrowX unfollows the selected accounts one at a time within the hourly and daily caps. You can stop it at any time." },
    ],
    sections: [
      {
        heading: "How a mass unfollow run works",
        paragraphs: [
          "A mass unfollow in GrowX is a queue, not a button that empties your following list in one second. The Cleanup scan reads who you follow and who follows you and sorts the result into two lists: accounts that **do not follow you back** and accounts that are **inactive**, with no post for 30, 90, 180 or 365 days. You review those lists, select the accounts you want gone and start a run.",
          "From there GrowX works through the selection one account at a time, with a pause between unfollows and rolling hourly and daily caps. Right before each unfollow it checks the account with X again, so someone who followed you back since the scan is not removed by mistake. If X answers with a rate limit or a warning, or you are signed out or locked, the run stops instead of pushing through. That is the part that matters most: pushing through warnings is how a cleanup turns into a restricted account.",
          "A big selection never runs faster than its pace allows. It simply takes more days, which is the more careful way to do it anyway. See the [Twitter unfollow tool](/features/twitter-unfollow-tool) for the whole Cleanup area.",
        ],
      },
      {
        heading: "Free vs Premium: how many accounts per run",
        paragraphs: [
          "On the **free plan**, a run handles up to **200** selected accounts at the **Safe** pace, which stops at 30 unfollows an hour and 200 a day. With **Premium**, **bulk unfollow** adds select all, up to **5,000** accounts in one run, and the **Balanced** pace of up to 45 an hour and 320 a day. Premium is included in the free 14-day trial.",
          "The caps make the timing easy to work out. A list of 1,000 accounts takes at least five days at the Safe pace and a little over three at Balanced. On the free plan that is five runs of 200; on Premium it can be one run that spreads itself over those days.",
        ],
      },
      {
        heading: "Can you unfollow everyone on Twitter at once?",
        paragraphs: [
          "Not safely, and not with any tool in one instant action. People search for a Twitter unfollow all button, or a way to unfollow all Twitter following at once, but X restricts aggressive unfollowing, and hundreds of unfollows in a few minutes look nothing like a person. The honest version is unfollowing in paced batches, by running it more than once:",
          "One thing to know before you plan an \"unfollow everyone\" day: Cleanup lists accounts that do not follow you back and accounts that went quiet. People who follow you back and still post are not on either list, so they stay. For most people that is the point: they want to clear out the dead weight, not the friends.",
        ],
        bullets: [
          "Run a full scan and wait until it finishes.",
          "Select all (Premium) or up to 200 accounts (free), deselecting anyone you want to keep.",
          "Start the run and let it work within the day's cap.",
          "Scan again the next day and repeat until both lists are as short as you want.",
        ],
      },
      {
        heading: "Before you mass unfollow: what to keep",
        paragraphs: ["A list of non-followers is not a list of people to remove. Look for these before you select everything:"],
        bullets: [
          "**Friends, customers and partners**, who may notice an unfollow more than any stranger.",
          "**Creators and news accounts you learn from**, even if they will never follow you back.",
          "**People you followed this week**, who may not have seen your follow yet. Give them a week or two.",
          "**Brands and tools you follow for updates**, which post rarely by design.",
        ],
      },
      {
        heading: "Mass unfollow or automatic cleanup?",
        paragraphs: [
          "If most of your follows came from the GrowX autopilot, you may not need a big run at all. [Twitter auto unfollow for non-followers](/features/auto-unfollow-non-followers) (Premium) unfollows GrowX's own follows that did not follow back after 2, 5 or 7 days, only during autopilot breaks and within 30 an hour and 200 a day. It never touches accounts you followed yourself or imported.",
          "A mass unfollow run is for everything else: years of hand-picked follows, an old following spree, or accounts that went quiet. To see who is on the not following back list before you start, use the [Twitter follow back checker](/features/twitter-follow-back-checker).",
        ],
      },
    ],
    safety: {
      question: "Is it safe to mass unfollow on Twitter?",
      rule: `${X_FOLLOW_RULE_LINKED} A run that GrowX works through for you is automated un-following, so it always carries some risk.`,
      points: [
        "GrowX unfollows one account at a time with pauses: up to 30 an hour and 200 a day at the Safe pace, 45 an hour and 320 a day at Balanced (Premium).",
        "Each account is re-checked right before it is unfollowed, and nothing is unfollowed unless you selected it.",
        "A rate limit, a warning, a sign-out or a lock stops the run; GrowX never works around them.",
        "X restricts aggressive unfollowing, and we found no daily number for it in its Help Center. Spread big lists over days, avoid heavy following on the same day, and remember no tool can promise zero risk.",
      ],
    },
    limits: [
      { label: "Unfollows per run", free: "Up to 200", premium: "Select all: up to 5,000" },
      { label: "Unfollow pace", free: "Safe: up to 30 an hour, 200 a day", premium: "Also Balanced: 45 an hour, 320 a day" },
      { label: "Cleanup scan (not following back and inactive)", free: "Included", premium: "Included" },
      { label: "Automatic cleanup of GrowX follows", free: "-", premium: "After 2, 5 or 7 days" },
    ],
    faq: [
      {
        q: "Can I unfollow everyone on Twitter at once?",
        a: "Not in one instant action, and not safely with any tool. With GrowX you unfollow in paced batches: up to 200 per run on the free plan or up to 5,000 per run with Premium bulk unfollow, one account at a time within hourly and daily caps. Run it again until the lists are clear. Accounts that follow you back and still post are not on the Cleanup lists, so they stay.",
      },
      {
        q: "How many accounts can I mass unfollow per day on X?",
        a: "GrowX's Safe pace stops at 30 an hour and 200 a day, and Premium's Balanced pace at 45 an hour and 320 a day. We found no number for unfollowing in X's Help Center, so start with Safe.",
      },
      {
        q: "Can I mass unfollow on Twitter for free?",
        a: "Yes, up to 200 accounts per run at the Safe pace. Premium adds select all, up to 5,000 accounts per run, and the Balanced pace, all included in the free 14-day trial.",
      },
      {
        q: "Can mass unfollowing get my account restricted?",
        a: "It can when it looks like a burst, because X restricts aggressive unfollowing. GrowX unfollows one account at a time with pauses and stops at the first warning, which lowers the risk. No tool can promise zero risk on X.",
      },
      {
        q: "Will GrowX unfollow people I want to keep?",
        a: "Only accounts you select are unfollowed. Deselect anyone before you start the run, and each account is re-checked with X right before the unfollow.",
      },
    ],
    tools: ["/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["unfollow-inactive-accounts-twitter", "mass-follow-twitter-limits", "twitter-follower-ratio"],
    related: ["auto-unfollow-non-followers", "unfollow-inactive-twitter-accounts", "twitter-follow-back-checker"],
  },
  {
    slug: "twitter-follow-back-checker",
    group: "cleanup",
    parent: "twitter-unfollow-tool",
    nav: "Follow back checker",
    blurb: "A Twitter follow back checker: who doesn't follow you back, and who did.",
    icon: "users",
    primaryKeyword: "Twitter follow back checker",
    seoTitle: "Twitter Follow Back Checker: Find Non-Followers",
    description:
      "A Twitter follow back checker in Chrome: GrowX lists everyone you follow who doesn't follow you back, and who followed back after GrowX followed them. Free.",
    keywords: [
      "Twitter follow back checker",
      "who doesn't follow me back on Twitter",
      "how to check who doesn't follow me back on X",
      "X follow back checker",
      "Twitter non-followers list",
      "who followed back on Twitter",
      "GrowX",
    ],
    eyebrow: "Cleanup",
    h1: "A Twitter follow back checker that shows who doesn't follow you back",
    lead:
      "GrowX works as a Twitter follow back checker in Chrome. Its free Cleanup scan compares who you follow with who follows you and lists every account that does not follow you back, and the Who followed back page in Analytics shows who did follow back after GrowX followed them, with how long it took.",
    image: {
      src: "/screens/cleanup-280.webp",
      alt: "GrowX follow back checker: the Cleanup scan lists 656 accounts that do not follow back, with their followers and last activity (demo data)",
    },
    xHeading: "Who doesn't follow me back on Twitter? Two clear lists",
    highlights: [
      { title: "Not following back", text: "Every account you follow that does not follow you, with search, filters and sorting." },
      { title: "Who followed back", text: "Everyone who followed you back after GrowX followed them: when, how fast and from which source." },
      { title: "Marked, not guessed", text: "If your followers list could not be read to the end, those rows are marked unverified and bulk select stays off." },
      { title: "Unfollow from the list", text: "Select accounts and unfollow them at the Safe pace, up to 200 per run on the free plan." },
      { title: "CSV export", text: "Export the Who followed back list as a CSV file, free." },
      { title: "Bulk unfollow", text: "Select all and unfollow up to 5,000 in one run.", premium: true },
    ],
    steps: [
      { title: "Scan", text: "Open **Cleanup** and scan the accounts you follow and your followers, through the x.com tab you are signed in to." },
      { title: "Read the two lists", text: "Not following back is in Cleanup. Who followed back, with the wait and the source, opens first in **Analytics**." },
      { title: "Decide", text: "Keep the accounts you value and unfollow the rest at a careful pace, or let [auto unfollow](/features/auto-unfollow-non-followers) handle GrowX's own follows." },
    ],
    sections: [
      {
        heading: "How to check who doesn't follow you back on X",
        paragraphs: [
          "By hand, you open your Following list and check each profile for the small **Follows you** label next to the name. It works for a few dozen accounts. Past that it turns into an evening of tapping, and X loads the list a page at a time, so it is easy to lose your place.",
          "GrowX does the comparison for you. The Cleanup scan reads the accounts you follow and your followers from your own signed-in x.com session, then lists everyone you follow who is not in your followers. You can search the list, filter it, sort it and combine it with the inactive filter (no post for 30, 90, 180 or 365 days). If the followers list could not be read to the end, the result is marked **unverified** and select all is switched off, so you never bulk unfollow on incomplete data.",
        ],
      },
      {
        heading: "Not following back vs. who followed back",
        paragraphs: [
          "The two lists answer different questions. **Not following back** (Cleanup) covers everyone you follow, however you followed them. **Who followed back** (Analytics, free, the first Analytics page) covers the follows GrowX made for you: everyone who followed back afterwards, newest first, with when you followed, when they followed back, how long it took and the source they came from.",
          "On top of that list, GrowX shows how many followed back, the rate among follows old enough to judge, the typical wait and the best source. Pick the last 7, 30 or 90 days or all time, filter by source, search, or export it as CSV. It is the quickest way to see whether your [Twitter auto follow extension](/features/twitter-auto-follow) settings are working.",
          "The checker works the other way round too: it shows people who follow you that you don't follow yet. To stop that list from growing, GrowX can [auto follow back new followers](/features/twitter-auto-follow-back) from the day you turn it on, one at a time and inside your daily follow limit. It skips accounts that look like bots and anyone on your never-follow list.",
        ],
      },
      {
        heading: "Who doesn't follow me back on Twitter, and should I care?",
        paragraphs: [
          "Some non-followers are worth keeping. Large creators, news accounts, customers and friends may never follow you back, and that is fine: you follow them for what they post. The accounts worth a second look are small accounts that ignored your follow for weeks and accounts that went silent.",
          "Give new follows a week or two before you judge them. Then work through the list on the [Twitter unfollow tool](/features/twitter-unfollow-tool): deselect the keepers and unfollow the rest at the Safe pace, up to 200 per run on the free plan. For a very long list, [mass unfollow on Twitter](/features/mass-unfollow-twitter) explains how batches spread over several days.",
        ],
      },
      {
        heading: "What the checker cannot tell you",
        paragraphs: [
          "The scan is a snapshot. Someone who followed you back and later unfollowed you simply shows up as not following back now; to see who left and when, day by day, use the [unfollower tracker](/features/twitter-unfollower-tracker). Accounts that were suspended or deactivated also drop out of your followers, so open a profile before you draw conclusions.",
          "Who followed back only covers follows GrowX made. People you followed by hand still appear in the not following back list when they do not follow you, but they have no follow-back time or source.",
        ],
      },
    ],
    safety: {
      question: "Is a Twitter follow back checker safe to use?",
      points: [
        "The scan only reads your following and followers; nothing is unfollowed until you select accounts and start a run.",
        "Unfollows go out one at a time, up to 30 an hour and 200 a day at the Safe pace, and each account is re-checked first.",
        "GrowX works in your signed-in x.com session, never asks for your X password and keeps the results in your browser.",
        "No tool can promise zero risk on X, so unfollow in small batches and stop if X shows a warning.",
      ],
    },
    limits: [
      { label: "Not following back list (Cleanup scan)", free: "Included", premium: "Included" },
      { label: "Who followed back, with CSV export", free: "Included", premium: "Included" },
      { label: "Unfollows per run", free: "Up to 200", premium: "Select all: up to 5,000" },
      { label: "Automatic cleanup of GrowX follows", free: "-", premium: "After 2, 5 or 7 days" },
    ],
    faq: [
      {
        q: "How do I check who doesn't follow me back on X?",
        a: "Run the free Cleanup scan in GrowX. It compares who you follow with who follows you and lists every account that does not follow you back, with search, filters and sorting.",
      },
      {
        q: "Is there a free Twitter follow back checker?",
        a: "Yes. The Cleanup scan, the not following back list and the Who followed back page are all on GrowX's free plan, and you can unfollow up to 200 accounts per run at the Safe pace.",
      },
      {
        q: "Should I unfollow everyone who doesn't follow me back?",
        a: "No. Keep creators, news accounts, customers and friends you follow for a reason. Give new follows a week or two, then unfollow small accounts that ignored you or went quiet.",
      },
      {
        q: "Does the checker show people who unfollowed me?",
        a: "If you still follow them, yes: they appear as not following back. To see who unfollowed you day by day, use the unfollower tracker, which keeps 7 days of history on the free plan.",
      },
      {
        q: "Does the follow back checker need my X password?",
        a: "No. GrowX reads your lists through the x.com session you are already signed in to in Chrome. It never asks for your X password and does not use X OAuth.",
      },
    ],
    tools: ["/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["who-unfollowed-me-on-twitter", "follow-for-follow-twitter", "twitter-follower-ratio"],
    related: ["auto-unfollow-non-followers", "mass-unfollow-twitter", "twitter-unfollower-tracker"],
  },
  {
    slug: "twitter-follower-tracker",
    group: "cleanup",
    parent: "twitter-unfollower-tracker",
    nav: "Follower tracker",
    blurb: "A Twitter follower tracker: who followed you, who left and who followed back, every day.",
    icon: "users",
    primaryKeyword: "Twitter follower tracker",
    seoTitle: "Twitter Follower Tracker: Daily Growth Over Time",
    description:
      "A Twitter follower tracker that checks once a day: GrowX shows who followed you, who unfollowed you and who followed back, plus your growth over time. Free.",
    keywords: [
      "Twitter follower tracker",
      "Twitter follower tracker over time",
      "Twitter growth tracker",
      "Twitter follower growth tracker free",
      "track new followers on Twitter",
      "see new followers on X",
      "who followed me on Twitter",
      "follower history Twitter",
      "GrowX",
    ],
    eyebrow: "Follower tracker",
    h1: "A Twitter follower tracker that checks every day",
    lead:
      "GrowX is a Twitter follower tracker that checks your follower list once a day. It shows who followed you and who unfollowed you since the last check, and its Who followed back page lists everyone who followed back after GrowX followed them, with how long it took. The free plan keeps 7 days of history.",
    image: {
      src: "/screens/followers-280.webp",
      alt: "GrowX Twitter follower tracker: 26 new followers and 6 unfollowers in 7 days, and a list of who unfollowed you and when (demo data)",
    },
    xHeading: "Know who joined, who left and who followed back",
    highlights: [
      { title: "A daily check", text: "Once a day, GrowX compares your follower list with the last check." },
      { title: "New followers and unfollowers", text: "Two simple lists: who followed you and who left since the last check." },
      { title: "Who followed back", text: "Everyone who followed back after GrowX followed them: when, how long it took and the source. CSV export included." },
      { title: "Top fans", text: "The people who like and reply to your posts most." },
      { title: "Full history", text: "Keep your whole follower history instead of the last 7 days.", premium: true },
      { title: "Follower quality", text: "On request, sorts your newest followers into real and active, inactive, likely bots and private.", premium: true },
    ],
    steps: [
      { title: "Install and open x.com", text: "Add GrowX to your browser and keep x.com open while signed in. There is no X app to connect." },
      { title: "Let the first check run", text: "The first check saves your follower list. From the next one on, GrowX shows who followed and who left." },
      { title: "Open Analytics", text: "See new followers and unfollowers under **Followers**, and follow-backs under **Who followed back**." },
    ],
    sections: [
      {
        heading: "How the daily follower check works",
        paragraphs: [
          "X does not tell you who followed or unfollowed you in one place, and your follower count only shows the net change. GrowX keeps the record for you: once a day it reads your follower list through an x.com tab you already have open, one small step per minute at most, and compares it with the previous check.",
          "The result is two lists, new followers and unfollowers, kept for 7 days on the free plan, with the full history on Premium. Because the comparison happens in your own browser, nothing needs to be connected and your data stays in Chrome.",
        ],
      },
      {
        heading: "New followers vs. who followed back",
        paragraphs: [
          "**New followers** is everyone who followed you since the last check, for any reason: a good post, a reply, a mention. **Who followed back** (free, in Analytics) is narrower: the people who followed you after GrowX followed them, newest first, with when you followed, when they followed back, how long it took and which source they came from.",
          "Pick the last 7, 30 or 90 days or all time, filter by source, search, or export the list as CSV. On top, GrowX shows how many followed back, the rate among follows old enough to judge, the typical wait and the best source. It is the quickest way to see whether your auto follow is working.",
        ],
      },
      {
        heading: "Twitter follower tracker over time: your growth chart",
        paragraphs: [
          "The daily lists answer who. The **Growth** page in Analytics (free) answers how fast: followers gained and follow-backs per week, views and engagement per week, your Growth Score over time, and five tiles for followers, engagement, views, posts and follow-backs, each against the month before. Together they make GrowX a Twitter growth tracker, not only a list of names.",
          "Add daily goals for posts, replies and new followers, and streaks and milestones keep the habit going. When a week stands out, open that week's posts in [Twitter analytics](/features/twitter-analytics) to see what brought the new followers.",
        ],
      },
      {
        heading: "What to do with your new followers",
        paragraphs: ["A new follower is the start of a relationship, not the end of one. A few habits pay off:"],
        bullets: [
          "**Look at who they are.** If a new follower is in your niche, follow back and reply to one of their posts.",
          "**Use People.** Tag them, add a note, mark VIPs, and see the fans you don't follow back yet.",
          "**Watch the pattern.** A spike of new followers after a certain post tells you what to write more of; [analytics](/features/twitter-analytics) shows the post's numbers.",
          "**Reply where they are.** A thoughtful reply under a new follower's post is often the start of a real conversation, and the [top fans](/features/twitter-top-fans) list shows who keeps coming back.",
        ],
      },
      {
        heading: "What a daily check cannot tell you",
        paragraphs: [
          "Because the check runs once a day, someone who follows and unfollows between two checks does not appear, and the time of a change is only known to the day. No check happens on a day your computer stays off. Accounts that were suspended or deleted also leave your follower list, so they can show up among unfollowers. For more on unfollows, see the [unfollower tracker](/features/twitter-unfollower-tracker).",
        ],
      },
    ],
    safety: {
      question: "Is a follower tracker safe to use?",
      points: [
        "The tracker only reads: it never follows, unfollows or messages anyone by itself.",
        "It reads through an x.com tab you already have open, one small step per minute at most.",
        "Your follower history stays in your browser, not on a GrowX server.",
        "GrowX never asks for your X password and does not use an X app connection.",
      ],
    },
    limits: [
      { label: "New followers and unfollowers", free: "Last 7 days", premium: "Full history" },
      { label: "Who followed back (with CSV export)", free: "Included", premium: "Included" },
      { label: "Unfollow back in one click", free: "-", premium: "Included" },
      { label: "Follower quality", free: "-", premium: "Included" },
    ],
    faq: [
      {
        q: "How can I see my new followers on Twitter?",
        a: "GrowX checks your follower list once a day and lists who followed you and who unfollowed you since the last check, in Analytics, Followers. The free plan keeps 7 days of history.",
      },
      {
        q: "Does it show who followed me back?",
        a: "Yes. Who followed back lists everyone who followed you back after GrowX followed them, with when, how long it took and the source, plus a CSV export. It is free.",
      },
      {
        q: "Is the follower tracker real time?",
        a: "No. It checks once a day, so the time of a change is known to the day. That keeps the tracker light on your account and your browser.",
      },
      {
        q: "How long is my follower history kept?",
        a: "Seven days on the free plan. Premium keeps your full follower history and adds one-click unfollow back.",
      },
      {
        q: "Can I use the Twitter follower growth tracker free?",
        a: "Yes. The daily follower check, Who followed back, the growth chart and the weekly growth tiles are free. The lists of new followers and unfollowers keep 7 days of history on the free plan; Premium keeps the full history.",
      },
      {
        q: "Can I see who followed me before I installed GrowX?",
        a: "No. GrowX starts tracking with its first check, so it cannot show changes from before then. From that check on, the free plan keeps 7 days of history and Premium keeps the full history.",
      },
    ],
    tools: ["/tools/twitter-growth-calculator", "/tools/twitter-follower-ratio-calculator"],
    relatedPosts: ["who-unfollowed-me-on-twitter", "twitter-analytics-guide"],
    related: ["twitter-audience-quality", "twitter-top-fans", "auto-unfollow-non-followers"],
  },
  {
    slug: "twitter-thread-scheduler",
    group: "write",
    parent: "twitter-post-scheduler",
    nav: "Thread scheduler",
    blurb: "A Twitter thread scheduler for threads of up to 25 posts with images.",
    icon: "calendar",
    primaryKeyword: "Twitter thread scheduler",
    seoTitle: "Twitter Thread Scheduler: Schedule Threads on X",
    description:
      "A Twitter thread scheduler for threads of up to 25 posts with images: pick a time or add to your queue, and GrowX posts from Chrome. Free for 10 queued posts.",
    keywords: [
      "Twitter thread scheduler",
      "schedule Twitter threads",
      "Twitter thread planner",
      "schedule a thread on X",
      "X thread scheduler",
      "thread scheduling tool",
      "GrowX",
    ],
    eyebrow: "Thread scheduler",
    h1: "A Twitter thread scheduler for threads of up to 25 posts",
    lead:
      "GrowX is a Twitter thread scheduler: write the thread in its composer, up to 25 posts with up to 4 images each, then pick a time or add it to your queue. GrowX posts the thread from your own Chrome at that time, counting characters the way X does. Up to 10 posts or threads can wait in the free queue.",
    image: {
      src: "/screens/studio-280.webp",
      alt: "GrowX composer with the Thread it and Add post buttons, a date and time to schedule, Add to queue and Post now, and a preview of the post on X (demo data)",
    },
    xHeading: "Threads, written once and posted on time",
    highlights: [
      { title: "Up to 25 posts per thread", text: "Long enough for a full tutorial, story or breakdown." },
      { title: "4 images per post", text: "Add screenshots or charts to any part of the thread." },
      { title: "X's own character counting", text: "Links count as 23 characters and most emoji as 2, just like on X." },
      { title: "Thread it", text: "Paste long text and split it into a numbered thread; the plain splitter is free." },
      { title: "Queue slots and best time", text: "Add a thread to your next free slot, or pick a time from your best-time heat map." },
      { title: "Unlimited scheduling", text: "Keep as many posts and threads waiting as you like, plus evergreen recycling.", premium: true },
    ],
    steps: [
      { title: "Write or paste the thread", text: "Open **AI Creator Studio**, write the parts, or paste long text and press **Thread it**." },
      { title: "Check each part", text: "Add images, fix the counts, and make sure the first post works on its own." },
      { title: "Schedule or queue it", text: "Pick a date and time, or **Add to queue** to take your next free slot (09:00, 13:00 and 18:30 by default)." },
    ],
    sections: [
      {
        heading: "How to schedule Twitter threads in GrowX",
        paragraphs: [
          "Threads are written in the same composer as single posts. Add parts one by one, or paste a long text and let **Thread it** split it into numbered parts that fit X's character rules. Each part can carry up to 4 images, and the counter shows what X will count, so you never find out after posting that a part was too long.",
          "When the thread is ready, post it now, pick an exact date and time, or add it to your queue. Drafts and a calendar keep track of what is coming, and 52 templates help with formats such as hooks, lists and stories. On X Premium accounts, long posts of up to 25,000 characters are supported too.",
        ],
      },
      {
        heading: "Use it as a Twitter thread planner: a quick checklist",
        paragraphs: ["A scheduled thread goes out while you are doing something else, so check it first:"],
        bullets: [
          "**The first post is the hook.** It has to make sense, and earn the click, on its own.",
          "**One idea per part.** Each post should read well if someone sees only that one.",
          "**Images where they help,** not on every part.",
          "**An ending that points somewhere:** a summary, a question or your profile.",
          "More on structure in [how to write a Twitter thread](/blog/how-to-write-a-twitter-thread).",
        ],
      },
      {
        heading: "When the thread goes out",
        paragraphs: [
          "GrowX sends threads from your own browser, so the computer must be on with the browser open at the scheduled time. Posting has its own safety rules: a daily cap (20 by default), a minimum gap between posts (5 minutes) and a pause after any warning from X.",
          "If the computer was off and a thread is more than 6 hours late, GrowX never posts it by itself; it waits as **missed** so you can decide. Every thread goes out only as the X account it was written for.",
        ],
      },
      {
        heading: "Writing threads with GrowX AI",
        paragraphs: [
          "With Premium, **GrowX AI** can turn notes into a thread, suggest hooks and improve a draft in the voice and niche you set. By default it runs on your computer with the AI model built into Chrome, so there is no API key and drafts are not sent anywhere; OpenAI with your own key is an option. See the [AI tweet writer](/features/ai-tweet-writer) for what it can and cannot do.",
        ],
      },
      {
        heading: "Threads or one long post?",
        paragraphs: [
          "Accounts with X Premium can publish long posts of up to 25,000 characters, and GrowX's composer supports them. A thread still has its place: each part can carry its own images, each can be read and shared on its own, and a strong first post works as a headline for the rest.",
          "A simple rule: use a thread when the idea has steps, a list or a story with beats, and a long post when it reads best as one piece. Either way, the scheduler and your queue slots work the same.",
        ],
      },
    ],
    safety: {
      question: "Is scheduling threads with GrowX safe?",
      points: [
        "Posting has a daily cap (20 by default), a 5-minute minimum gap and a pause after any warning from X.",
        "A thread more than 6 hours late is never posted by itself; it waits as missed.",
        "Each thread is posted only as the X account it was written for.",
        "GrowX works in your signed-in x.com session and never asks for your X password.",
      ],
    },
    limits: [
      { label: "Posts or threads waiting in the queue", free: "Up to 10", premium: "Unlimited" },
      { label: "Thread length and images", free: "25 posts, 4 images each", premium: "25 posts, 4 images each" },
      { label: "Thread it splitter", free: "Plain splitter", premium: "Plus GrowX AI" },
      { label: "Evergreen recycling and auto-plug", free: "-", premium: "Included" },
    ],
    faq: [
      {
        q: "Can you schedule a thread on Twitter with GrowX?",
        a: "Yes. Write the thread in GrowX's composer, up to 25 posts with up to 4 images each, then pick a time or add it to your queue. GrowX posts it from your Chrome at that time.",
      },
      {
        q: "How many posts can a scheduled thread have?",
        a: "Up to 25 posts per thread, each with up to 4 images, counted the way X counts characters.",
      },
      {
        q: "Does my computer need to be on?",
        a: "Yes. GrowX sends threads from your own browser, so it must be open at the scheduled time. A thread more than 6 hours late waits as missed instead of going out late.",
      },
      {
        q: "Is the thread scheduler free?",
        a: "Yes, with up to 10 posts or threads waiting at once. Premium makes scheduling unlimited and adds evergreen recycling and auto-plug.",
      },
      {
        q: "Can GrowX write the thread for me?",
        a: "The plain Thread it splitter is free and splits your text into parts. With Premium, GrowX AI can draft and improve threads in your voice, on your computer by default.",
      },
    ],
    tools: ["/tools/twitter-thread-maker"],
    relatedPosts: ["how-to-write-a-twitter-thread", "how-to-schedule-tweets"],
    related: ["best-time-to-post-on-twitter", "ai-tweet-writer", "manage-multiple-x-accounts"],
  },
  {
    slug: "best-time-to-post-on-twitter",
    group: "write",
    parent: "twitter-post-scheduler",
    nav: "Best time to post",
    blurb: "A best time to post on X tool: a week-by-hour heat map from your own posts.",
    icon: "calendar",
    primaryKeyword: "best time to post on X tool",
    seoTitle: "Best Time to Post on X Tool: Your Own Heat Map",
    description:
      "A best time to post on X tool built on your own numbers: GrowX draws a week-by-hour heat map from your posts and your followers' active hours. Free in Chrome.",
    keywords: [
      "best time to post on X tool",
      "best time to tweet tool",
      "Twitter posting heat map",
      "when to post on Twitter",
      "GrowX",
    ],
    eyebrow: "Best time to post",
    h1: "A best time to post on X tool that reads your own numbers",
    lead:
      "GrowX is a best time to post on X tool: it builds a week-by-hour heat map from your own posts' engagement and the hours your followers are active. It suggests your next best time when you schedule, and your queue slots post at the times you choose. It is free and runs in Chrome, with no app to connect.",
    image: {
      src: "/screens/analytics-280.webp",
      alt: "GrowX Analytics: a heat map of the best time to post for every day and hour, and the formats that work best (demo data)",
    },
    xHeading: "Your audience's clock, not a generic chart",
    highlights: [
      { title: "Week by hour", text: "A heat map of all 7 days and 24 hours, so patterns are easy to see." },
      { title: "From your own posts", text: "Built from the engagement of your own posts, not an average of other accounts." },
      { title: "Your followers' active hours", text: "It also weighs when your followers are active on X." },
      { title: "Straight into your queue", text: "Queue slots default to 09:00, 13:00 and 18:30; move them to your best hours." },
      { title: "What works", text: "Compare questions, images, text, threads and links by engagement." },
      { title: "AI Growth Coach", text: "Next steps from your own numbers, including your next best time to post." },
    ],
    steps: [
      { title: "Post as usual for a while", text: "The heat map needs your own posts to learn from; the more you post, the clearer it gets." },
      { title: "Open the heat map", text: "In **Analytics, Posts**, see which days and hours earn the most engagement." },
      { title: "Schedule into your best hours", text: "Move your queue slots, or pick times from the map when you schedule." },
    ],
    sections: [
      {
        heading: "Why your best time is yours alone",
        paragraphs: [
          "Every audience keeps its own hours. Followers in another time zone, a niche that reads at night, or a workday crowd all change when a post gets seen. A generic best-time chart is a starting point at most; your own numbers are the answer.",
          "That is why GrowX builds the heat map only from your account: the engagement of your own recent posts and the hours your followers are active. For general starting points and how to test them, read our guide to the [best time to post on Twitter](/blog/best-time-to-post-on-twitter).",
        ],
      },
      {
        heading: "How GrowX builds your heat map",
        paragraphs: [
          "GrowX reads your recent posts' numbers through an x.com tab you already have open and refreshes them every 3 hours while x.com is open. It maps your posts' engagement and your followers' active hours onto a week of 24-hour days, so your strongest times stand out.",
          "Free post analytics cover your latest 30 posts. With few posts, the map has little to go on, so post consistently for a few weeks and check again. Nothing leaves your browser: the analysis happens in Chrome.",
        ],
      },
      {
        heading: "From heat map to schedule",
        paragraphs: [
          "Knowing your best time only helps if your posts go out then. GrowX's queue slots post at fixed times every day (09:00, 13:00 and 18:30 by default); move them to your best hours and every post you add to the queue lands there. You can also pick an exact time for any post or [thread](/features/twitter-thread-scheduler).",
        ],
        bullets: [
          "**Test, don't assume.** Try a new slot for two weeks before you judge it.",
          "**Compare formats too.** What works shows whether questions, images or threads do better at the same hours.",
          "**Keep a rhythm.** A steady schedule beats a perfect time once a week; see [how often to post](/blog/how-often-to-post-on-twitter).",
        ],
      },
      {
        heading: "How to read your heat map",
        paragraphs: [
          "A few patterns are worth looking for once the map fills in:",
        ],
        bullets: [
          "**Blocks, not single cells.** A run of strong hours is more reliable than one bright cell.",
          "**Weekdays vs weekends.** Many audiences behave differently on Saturday and Sunday; schedule them separately.",
          "**Outliers.** One post that took off can light up a cell on its own. If a bright spot rests on a single post, test it again before you trust it.",
          "**Your followers' time zones.** If your audience lives elsewhere, their evening may be your night; the map already reflects their active hours.",
        ],
      },
    ],
    safety: {
      question: "Does GrowX need access to my X account for this?",
      points: [
        "No app connection and no password: GrowX reads your numbers through the x.com tab you are signed in to.",
        "It reads one small step per minute at most and refreshes post numbers every 3 hours while x.com is open.",
        "Your analytics stay in your browser.",
        "Scheduled posts follow a daily cap and a minimum gap, and pause after any warning from X.",
      ],
    },
    limits: [
      { label: "Best time heat map", free: "Included", premium: "Included" },
      { label: "Post analytics", free: "Latest 30 posts", premium: "Full analytics, which posts brought followers, weekly report" },
      { label: "Posts waiting in the queue", free: "Up to 10", premium: "Unlimited" },
      { label: "Ask GrowX AI for this week's plan", free: "-", premium: "Included" },
    ],
    faq: [
      {
        q: "What is the best time to post on X?",
        a: "It depends on your audience. GrowX shows yours with a heat map built from your own posts' engagement and your followers' active hours. For general starting points, read our best time to post guide.",
      },
      {
        q: "Is the best time to post tool free?",
        a: "Yes. The heat map is part of the free plan, along with analytics for your latest 30 posts and up to 10 posts waiting in your queue.",
      },
      {
        q: "Does it work for a new account?",
        a: "It needs your own posts to learn from. With only a few posts the map is rough; post consistently for a few weeks and it fills in.",
      },
      {
        q: "Can GrowX post at my best time automatically?",
        a: "Yes. Move your queue slots to your best hours, and every post you add to the queue goes out in the next free slot. On the free plan Chrome must be running at that time; with Premium, X's own scheduler sends single posts, even when your computer is off.",
      },
      {
        q: "Is it real-time analytics?",
        a: "No. GrowX refreshes your post numbers every 3 hours while x.com is open, which is plenty for spotting patterns by day and hour.",
      },
      {
        q: "Should I post at the same time every day?",
        a: "A steady rhythm helps people know when to expect you, and queue slots make it easy. Keep two or three daily slots in your best hours, then move one at a time to test new hours.",
      },
    ],
    tools: ["/tools/twitter-engagement-rate-calculator"],
    relatedPosts: ["best-time-to-post-on-twitter", "how-often-to-post-on-twitter"],
    related: ["twitter-thread-scheduler", "twitter-analytics", "twitter-top-fans"],
  },
  {
    slug: "x-reply-buttons",
    newer: ["openAi", "aiLanguages", "writeLikeMe"],
    group: "write",
    parent: "twitter-reply-targets",
    nav: "AI reply buttons",
    blurb: "A reply guy extension done right: tone buttons in X's reply box, you edit and press Reply.",
    icon: "message",
    primaryKeyword: "reply guy extension",
    seoTitle: "Reply Guy Extension for X: One-Click AI Replies",
    description:
      "A reply guy extension for X, done right: one-click AI reply buttons in X's reply box, with drafts that fit the post and its language. You edit and press Reply.",
    keywords: [
      "reply guy extension",
      "reply guy Twitter",
      "one click reply X",
      "one-click AI replies on X",
      "AI reply generator for Twitter",
      "Twitter AI reply extension",
      "AI reply buttons X",
      "reply with AI on Twitter",
      "GrowX",
    ],
    eyebrow: "AI reply buttons (Premium)",
    h1: "A reply guy extension for X: one-click AI replies in the reply box",
    lead:
      "GrowX works as a reply guy extension for X, minus the spam: one-click AI reply buttons sit beside X's own reply box, under a post and in X's reply dialog. Pick AI Reply or a tone such as Insightful, Friendly or Witty, and GrowX AI writes a draft into the box, on your computer by default. You edit it and press Reply yourself. It is part of Premium.",
    // TODO: a screenshot of the reply buttons beside X's reply box (demo data); this one shows the options they use, on the AI Reply Assistant page.
    image: {
      src: "/screens/ai-reply-264.webp",
      alt: "The options GrowX's AI replies on X follow: On-device AI or OpenAI, tone, length, approach, language and emojis",
    },
    xHeading: "Reply faster, still in your own words",
    highlights: [
      { title: "Seven buttons", text: "AI Reply in your usual tone, plus Insightful, Friendly, Witty, Supportive, Curious and Professional.", premium: true },
      { title: "More options", text: "Three replies to pick from, with tone, length, approach and language.", premium: true },
      { title: "You press Reply", text: "GrowX writes into X's box and stops. You edit and send; GrowX never presses Reply." },
      { title: "Written on your computer", text: "By default GrowX AI uses the model built into Chrome: no API key, nothing sent to GrowX. The panel says who writes." },
      { title: "Fits X's look", text: "Follows X's light, Dim and Lights out themes, and never appears in the new-post box." },
      { title: "Easy to turn off", text: "Switch the buttons off on the AI Reply Assistant page whenever you like." },
    ],
    steps: [
      { title: "Open a post on X", text: "Reply under a post or open X's reply dialog. The GrowX buttons sit beside X's reply box." },
      { title: "Pick a tone", text: "Press **AI Reply** or a tone, swap for another draft, or open **More options** for three to choose from." },
      { title: "Edit and press Reply", text: "Change anything you like, then press X's own Reply button yourself." },
    ],
    sections: [
      {
        heading: "One-click reply on X: how the buttons work",
        paragraphs: [
          "The buttons appear beside X's own reply box: under a post and in X's reply dialog, never in the box for a new post. Press **AI Reply** for your usual tone, or Insightful, Friendly, Witty, Supportive, Curious or Professional, and GrowX AI writes a reply into the box. A swap button gives another version, and **More options** offers three replies to pick from, with tone, length, approach and language. The reply comes in the language of the post unless you pick another one.",
          "Then it stops. You read the draft, change what you want and press X's Reply yourself. GrowX never presses it for you. On the free plan, a click on a button shows the Premium offer instead of a draft.",
        ],
      },
      {
        heading: "Replies that sound like you",
        paragraphs: [
          "GrowX AI reads the post first: a question gets an answer, a joke gets played along with and good news gets a kind word. It writes in the niche and voice you set in Settings, AI writer, and with **Write like me** on it also picks up the rhythm and words of posts you wrote yourself. It is told not to make up facts, but no AI is right every time. The best replies still add something of yours, so treat a draft as a first version:",
        ],
        bullets: [
          "**Add your own point:** an example, a number you know or a short story.",
          "**Keep it short** when the post is short.",
          "**Ask a real question** when you want a conversation, not just a like.",
          "More ideas in our [Twitter reply strategy](/blog/twitter-reply-strategy) guide.",
        ],
      },
      {
        heading: "Reply buttons or the AI Reply Assistant?",
        paragraphs: [
          "The buttons are for when you are already on X and want to answer a post in front of you. The [AI Reply Assistant](/features/twitter-reply-targets) works the other way round: it finds fresh posts from your sources and VIPs (younger than 120 minutes by default), ranks them so you can reply early, and on Premium drafts a reply under each one for you to approve.",
          "Approved replies go out one at a time, 45 to 90 seconds apart, up to 10 at once and within 80 a day. Either way, nothing is sent until you say so.",
        ],
      },
      {
        heading: "What you need",
        paragraphs: [
          "The reply buttons are part of Premium, and every new GrowX account gets a free 14-day Premium trial with no card. GrowX AI needs a recent desktop Chrome with enough memory and disk space, and Chrome downloads its AI model once. Read the [AI tweet writer](/features/ai-tweet-writer) page for what GrowX AI can do elsewhere.",
        ],
      },
      {
        heading: "Reply guy on Twitter, the good kind: when a button helps",
        paragraphs: [
          "The buttons are best for fast, in-the-moment replies: when you are stuck for a first line, when you want to try a different tone, or when you reply to several posts in a row.",
          "Type it yourself when the reply needs something only you know: a fact from your own work, a personal story or a precise answer to a question. A draft can still help you start; just make the last version yours.",
        ],
      },
    ],
    safety: {
      question: "Is it safe to use AI reply buttons on X?",
      points: [
        "Nothing is sent until you press X's Reply button yourself; GrowX never presses it.",
        "Drafts are written on your computer by the AI built into Chrome, or by OpenAI with your own API key if you pick it, and are never sent to GrowX.",
        "GrowX never replies by itself, and the only direct message it sends is your own welcome to new followers, if you turn on New follower DM.",
        "You can turn the buttons off at any time on the AI Reply Assistant page.",
      ],
    },
    limits: [
      { label: "AI reply buttons on X", free: "Shows the Premium offer", premium: "Included" },
      { label: "AI Reply Assistant (fresh posts to reply to)", free: "Included, reply by hand", premium: "Plus AI drafts and Send approved" },
      { label: "GrowX AI writer", free: "-", premium: "Included" },
      { label: "Tones, length, approach and language", free: "-", premium: "Included" },
    ],
    faq: [
      {
        q: "Does GrowX post replies for me?",
        a: "No. GrowX writes a draft into X's reply box, and you press X's Reply yourself. GrowX never presses it and never replies by itself.",
      },
      {
        q: "Where do the AI reply buttons appear?",
        a: "Beside X's own reply box: under a post and in X's reply dialog. They never appear in the box for a new post.",
      },
      {
        q: "Which tones are there?",
        a: "AI Reply in your usual tone, plus Insightful, Friendly, Witty, Supportive, Curious and Professional. More options gives three replies to pick from, with tone, length, approach and language.",
      },
      {
        q: "Is my text sent to a server?",
        a: "Not by default. GrowX AI runs on your computer with the AI model built into Chrome, so nothing is sent and there is no API key. If you pick OpenAI in Settings, the post (with what it quotes or answers and links to its pictures), your niche and voice, your recent replies and, while Write like me is on, a few of your own posts go to OpenAI with your own key. Nothing is sent to GrowX.",
      },
      {
        q: "Are the reply buttons free?",
        a: "They are part of Premium. On the free plan, a click shows the Premium offer. Every new account gets a free 14-day Premium trial with no card.",
      },
      {
        q: "Can I set the tone, length and language?",
        a: "Yes. AI Reply uses your usual tone and answers in the language of the post. More options lets you choose a tone, a length (Short, Medium or Detailed), an approach, such as adding a point, asking a question or sharing an experience, and one of 54 languages.",
      },
    ],
    tools: ["/tools/tweet-character-counter"],
    relatedPosts: ["twitter-reply-strategy", "how-to-increase-twitter-engagement"],
    related: ["ai-tweet-writer", "twitter-top-fans", "follow-from-post-likes-and-replies"],
  },
  {
    slug: "twitter-audience-quality",
    group: "analytics",
    parent: "twitter-analytics",
    nav: "Audience quality",
    blurb: "A fake follower check for Twitter: real, inactive, likely bots and private followers.",
    icon: "chart",
    primaryKeyword: "fake follower check for Twitter",
    seoTitle: "Fake Follower Check for Twitter: Audience Quality",
    description:
      "A fake follower check for Twitter: GrowX sorts your followers into real, likely bot, inactive and private accounts, free in Analytics > Audience, in Chrome.",
    keywords: [
      "fake follower check Twitter",
      "fake follower checker Twitter",
      "Twitter audience quality",
      "bot followers on X",
      "inactive followers Twitter",
      "follower quality",
      "GrowX",
    ],
    eyebrow: "Audience · New in 2.6.0",
    h1: "Fake follower check for Twitter: how real is your audience?",
    lead:
      "For a fake follower check for Twitter, open Analytics > Audience in GrowX, free since version 2.6.0. It reads your followers' public profiles on your computer and sorts them into real, likely bot, inactive and private accounts: up to 10,000 followers on Free and 50,000 on Premium. On Premium, Follower quality also checks your newest followers on request.",
    image: {
      src: "/screens/audience-260.webp",
      alt: "GrowX Analytics, Audience page: who follows you, where they are, how old their accounts are and how real they look, with Read my followers",
    },
    xHeading: "Twitter audience quality: real people, or just a bigger number?",
    highlights: [
      { title: "Four clear groups", text: "Real, likely bot, inactive and private, worked out from public profiles on your computer." },
      { title: "Up to 10,000 followers free", text: "Audience reads up to 10,000 of your followers on Free and 50,000 on Premium, or the accounts you follow." },
      { title: "More than quality", text: "Countries (a guess from the profile location), writing scripts, account age, follower sizes and bio words." },
      { title: "Nothing sensitive", text: "GrowX never guesses gender, age, religion, ethnicity or any other sensitive trait." },
      { title: "Newest followers, on request", text: "Follower quality checks the people who followed you most recently, when you ask.", premium: true },
      { title: "Segments with bulk actions", text: "Save any number of segments and add them to an X List, tag them, send them to Followers cleanup or unfollow.", premium: true },
    ],
    steps: [
      { title: "Open Analytics, Audience", text: "In the GrowX dashboard, open **Analytics** > **Audience** and pick Followers (or Following)." },
      { title: "Read your followers", text: "Press **Read my followers**. GrowX reads public profiles at X's pace and sorts them into the four groups." },
      { title: "Act on the result", text: "Adjust your sources if too many newcomers are likely bots, or remove the ones you pick with Followers cleanup." },
    ],
    sections: [
      {
        heading: "What this fake follower checker for Twitter tells you",
        paragraphs: [
          "Raw follower counts hide a lot. The **Audience** page in Analytics (free, new in 2.6.0) reads your followers' public profiles and sorts them into four groups: real accounts, likely bots, inactive accounts and private accounts. It reads up to 10,000 followers on Free and 50,000 on Premium, and works everything out on your computer.",
          "Audience also shows where your followers are (a guess from the free-text profile location; anything it can't place is Unknown), the scripts they write in, how old their accounts are, how many followers they have and the words in their bios. It never guesses gender, age, religion, ethnicity or any other sensitive trait. On Premium, **Follower quality** adds a quick check of your newest followers, on request.",
          "It helps you judge whether a growth spurt brought real people, and whether a source or a popular post attracted the audience you actually want. A jump in followers that is mostly likely bots is a reason to look at where it came from, not a reason to celebrate.",
          "Pair it with **Who followed back** in Analytics, which shows the source of every follow-back. If one source keeps bringing likely bots or inactive accounts, retire it; if another brings real, active people, add more like it. Over a few weeks, that loop does more for your audience than any single cleanup.",
        ],
      },
      {
        heading: "What it cannot tell you",
        paragraphs: [
          "Both checks are estimates from what an account shows publicly. That is why the label says **likely** bot: a real person who never set up a profile can look like one, and a careful bot can look real. Use the groups to spot patterns, not to judge one account.",
          "Follower quality looks only at your **newest** followers, which is where recent growth shows up; Audience covers up to 10,000 followers on Free and 50,000 on Premium. Neither changes anything on its own: they never remove, block or unfollow anyone. To act on a group, [Followers cleanup](/features/remove-twitter-followers) in All Tools (new in 2.6.0) can remove, block or mute the followers you pick, after a preview.",
        ],
      },
      {
        heading: "How to grow a more real audience",
        paragraphs: ["Quality starts with who you follow and who your posts reach:"],
        bullets: [
          "**Better sources.** The source leaderboard shows each source's follow-back rate and retention; keep the sources that bring people who stay.",
          "**Tighter filters.** GrowX's filters skip private accounts, accounts without a photo or posts and very large accounts; raise the minimum score if needed.",
          "**No follow-for-follow tricks.** They bring numbers, not readers. Our [follow for follow guide](/blog/follow-for-follow-twitter) explains why.",
          "**Clean up your own following.** Clear out [inactive accounts you follow](/features/unfollow-inactive-twitter-accounts) to keep room for active people.",
          "**Write for the people you want.** Posts aimed at your niche attract followers from it; broad giveaways and follow trains attract everyone, bots included.",
        ],
      },
      {
        heading: "How to read the four groups",
        paragraphs: [
          "Each group answers a different question about your followers:",
        ],
        bullets: [
          "**Real and active:** people who use X. This is the group you want most of your growth to land in.",
          "**Inactive (90+ days):** accounts that have not been active for three months or more. They count as followers but are unlikely to see or answer your posts.",
          "**Likely bots:** accounts that look automated. A sudden rise here usually points to one source, one post or one tactic worth looking at.",
          "**Private:** protected accounts. Many are real people who keep their posts to approved followers, so their activity is hidden from the check.",
        ],
      },
    ],
    safety: {
      question: "Is checking follower quality safe?",
      points: [
        "It only reads: it never follows, unfollows, blocks or messages anyone.",
        "It reads at X's pace through an x.com tab you already have open, and only when you ask.",
        "The result is worked out and kept in your browser; nothing goes to a GrowX server.",
        "GrowX never asks for your X password and does not use an X app connection.",
      ],
    },
    limits: [
      { label: "Audience quality groups", free: "Up to 10,000 followers", premium: "Up to 50,000 followers" },
      { label: "Follower quality (newest followers, on request)", free: "-", premium: "Included" },
      { label: "Saved segments", free: "1, with CSV export", premium: "Any number, with bulk actions" },
      { label: "New followers and unfollowers", free: "Last 7 days", premium: "Full history" },
      { label: "Who followed back", free: "Included", premium: "Included" },
    ],
    faq: [
      {
        q: "How do I check for fake followers on Twitter?",
        a: "Open **Analytics** > **Audience** in GrowX and press **Read my followers**. It sorts your followers into real, likely bot, inactive and private accounts, free for up to 10,000 followers. On Premium, Follower quality also checks your newest followers on request.",
      },
      {
        q: "Does it check all my followers?",
        a: "Audience reads up to 10,000 followers on Free and 50,000 on Premium. Follower quality (Premium) checks only your newest followers, which is where recent growth shows up. Both run only when you ask.",
      },
      {
        q: "What counts as an inactive follower?",
        a: "An account with no activity for 90 days or more.",
      },
      {
        q: "Can GrowX remove bot followers?",
        a: "Yes, since version 2.6.0, with Followers cleanup in All Tools. Audience and Follower quality only show the groups. Followers cleanup removes the likely bots you pick, after a preview, with X's own Remove follower: they stop following you and are not blocked. The free plan handles 50 per run, Premium 1,000.",
      },
      {
        q: "Is the fake follower check free?",
        a: "Yes. Audience's quality groups are free for up to 10,000 followers. Follower quality on your newest followers is part of Premium, and every new GrowX account gets a free 14-day Premium trial with no card.",
      },
      {
        q: "How often should I check follower quality?",
        a: "After a growth spurt, after you add new sources, or once a month. It runs only when you ask, so check it when you have a question to answer, such as whether a new source brought real people.",
      },
    ],
    tools: ["/tools/twitter-engagement-rate-calculator"],
    relatedPosts: ["twitter-analytics-tools", "twitter-engagement-groups"],
    related: ["twitter-follower-tracker", "unfollow-inactive-twitter-accounts", "twitter-top-fans"],
  },
  {
    slug: "twitter-top-fans",
    group: "analytics",
    parent: "twitter-analytics",
    nav: "Top fans",
    blurb: "See your top fans on X: who likes and replies to your posts most, and keep them close.",
    icon: "users",
    primaryKeyword: "top fans on X",
    seoTitle: "See Your Top Fans on X (Twitter)",
    description:
      "See your top fans on X (Twitter): GrowX lists who likes and replies to your posts most, so you can thank them, follow back and reply first. Free in Chrome.",
    keywords: ["top fans on X", "Twitter top fans", "who interacts with me most on Twitter", "most engaged followers X", "Twitter superfans", "GrowX"],
    eyebrow: "Top fans",
    h1: "See your top fans on X and keep them close",
    lead:
      "GrowX shows your top fans on X: the people who like and reply to your posts most. Next to them, the People list keeps your tags, notes and VIP flags, and shows the fans you don't follow back yet. It is free, and on Premium you can get a notification when a VIP posts.",
    image: {
      src: "/screens/followers-280.webp",
      alt: "GrowX follower page: 26 new followers and 6 unfollowers in 7 days, follower quality 84 of 100 and the list of follower changes (demo data)",
    },
    xHeading: "The people who already show up for you",
    highlights: [
      { title: "Top fans", text: "Who likes and replies to your posts most, in one list." },
      { title: "Fans you don't follow back", text: "People shows fans you haven't followed back yet." },
      { title: "Tags and notes", text: "Remember who someone is and how you know them." },
      { title: "VIP and watch flags", text: "Mark the people you never want to miss." },
      { title: "Their fresh posts", text: "The AI Reply Assistant includes posts from your VIPs, so you can reply early." },
      { title: "VIP alerts", text: "A notification when a VIP posts.", premium: true },
    ],
    steps: [
      { title: "Keep x.com open while you post", text: "GrowX reads your own posts' numbers through an x.com tab you already have open." },
      { title: "Open your top fans", text: "See who likes and replies to your posts most, and who you don't follow back yet." },
      { title: "Tag, flag and reply", text: "Add notes and VIP flags in **People**, and reply to their fresh posts from the AI Reply Assistant." },
    ],
    sections: [
      {
        heading: "Why top fans matter more than follower count",
        paragraphs: [
          "A small group of engaged fans often matters more than a large number of silent followers. They are the people who reply first, share your posts and tell others about you.",
          "Top fans is the list of those people: who likes and replies to your posts most. It turns a vague sense of who your regulars are into names you can act on. A handful of people who reply to almost everything can do more for a new post than many silent followers.",
        ],
      },
      {
        heading: "What to do with your top fans",
        paragraphs: ["Treat the list as a short to-do list, not a scoreboard:"],
        bullets: [
          "**Follow back** the fans you don't follow yet; People shows them.",
          "**Reply to their posts,** and early. The [AI Reply Assistant](/features/twitter-reply-targets) shows fresh posts from your VIPs and sources, ranked so you can be among the first replies.",
          "**Say thanks** in public now and then, when it fits, without making it awkward.",
          "**Ask them** what they would like you to write about next.",
          "**Notice who is missing.** If a regular stops showing up, a friendly reply under one of their posts is a better response than worrying about it.",
        ],
      },
      {
        heading: "Keep track with People",
        paragraphs: [
          "**People** is GrowX's light address book for X. Add tags and notes, mark someone as a VIP or watch them, see who is a mutual and find the fans you don't follow back yet. On Premium, **VIP alerts** send you a notification when a VIP posts, so you never miss a chance to reply early.",
          "Your top fans and People stay in your browser, and GrowX never contacts them for you: replies and likes only go out when you press the button, and the only direct message GrowX sends is your own welcome to new followers, if you turn on [New follower DM](/features/twitter-auto-dm).",
        ],
      },
      {
        heading: "Top fans and the rest of your analytics",
        paragraphs: [
          "Top fans sits next to the follower tracker, which shows who followed and who unfollowed you each day, and next to post analytics, which show which posts earned the replies. Together they answer two questions: who is listening, and what they respond to. The [follower tracker](/features/twitter-follower-tracker) tells you when someone new arrives; top fans tells you who stayed and took part. See [Twitter analytics](/features/twitter-analytics) for the full picture.",
        ],
      },
      {
        heading: "Turn fans into a community",
        paragraphs: [
          "Fans become a community when they feel seen. Small, regular habits work better than big gestures:",
          "None of this needs automation, and GrowX does not try to automate it: it shows you who your fans are and leaves the conversation to you.",
        ],
        bullets: [
          "**Reply first.** Make a habit of answering your top fans' replies before anyone else's.",
          "**Use their questions.** A question a fan asked is often the best idea for your next post; say where it came from.",
          "**Keep a list on X.** An X List of your fans makes it easy to read their posts in one place.",
          "**Ask before you tag** someone in a post about them, and keep thank-you posts rare so they stay meaningful.",
        ],
      },
    ],
    safety: {
      question: "Does GrowX contact my fans for me?",
      points: [
        "No. Top fans never triggers a message. The only direct message GrowX sends is your own welcome to people who newly follow you, if you turn on New follower DM.",
        "Replies and likes from GrowX only go out when you press the button.",
        "Your top fans list, tags and notes stay in your browser.",
        "GrowX reads your numbers through an x.com tab you already have open, one small step per minute at most.",
      ],
    },
    limits: [
      { label: "Top fans and People", free: "Included", premium: "Included" },
      { label: "VIP alerts", free: "-", premium: "Included" },
      { label: "AI Reply Assistant (fresh posts)", free: "Included, reply by hand", premium: "Plus AI drafts" },
      { label: "Follower history", free: "Last 7 days", premium: "Full history" },
    ],
    faq: [
      {
        q: "How can I see who interacts with me most on Twitter?",
        a: "GrowX's top fans list shows the people who like and reply to your posts most. It is free and runs in Chrome.",
      },
      {
        q: "How does GrowX decide who my top fans are?",
        a: "From the likes and replies on your own posts: the people who like and reply to you most often are at the top.",
      },
      {
        q: "Can I follow back fans I missed?",
        a: "Yes. People shows the fans you don't follow back yet, so you can follow them back yourself.",
      },
      {
        q: "Does GrowX message my fans?",
        a: "No. Being a top fan never triggers a message. Replies and likes only go out when you press the button, and the only direct message GrowX sends is your own welcome to people who newly follow you, if you turn on New follower DM.",
      },
      {
        q: "What is a VIP in GrowX?",
        a: "A flag you set in People for someone you never want to miss. Their fresh posts show in the AI Reply Assistant, and on Premium you get a notification when they post.",
      },
      {
        q: "Are top fans the same as my most loyal followers?",
        a: "Not exactly. Top fans are the people who like and reply most. Some loyal followers read every post quietly and never like or reply, so they will not show up here.",
      },
    ],
    tools: ["/tools/twitter-engagement-rate-calculator"],
    relatedPosts: ["how-to-increase-twitter-engagement", "personal-branding-on-twitter"],
    related: ["twitter-follower-tracker", "x-reply-buttons", "twitter-audience-quality"],
  },
  {
    slug: "manage-multiple-x-accounts",
    group: "analytics",
    parent: "twitter-post-scheduler",
    nav: "Multiple X accounts",
    blurb: `Manage multiple X accounts: two free per GrowX account, up to ${MAX_X_ACCOUNTS} with extra slots at ${SLOT} each.`,
    icon: "users",
    primaryKeyword: "manage multiple X accounts",
    seoTitle: "Manage Multiple X Accounts in One Extension",
    description:
      `Manage multiple X accounts in GrowX: link 2 accounts free, add up to ${MAX_SLOTS} more for ${SLOT} each, once, with a workspace each on Premium. Try it free.`,
    keywords: [
      "manage multiple X accounts",
      "manage multiple Twitter accounts",
      "multiple Twitter accounts tool",
      "X account manager Chrome extension",
      "switch Twitter accounts",
      "GrowX",
    ],
    eyebrow: "X accounts",
    h1: "Manage multiple X accounts in one extension",
    lead:
      `To manage multiple X accounts with GrowX, link them to your GrowX account: every account links 2 X usernames for free, and each extra slot costs ${SLOT}, once, up to ${MAX_SLOTS} extra slots (${MAX_X_ACCOUNTS} X accounts in total). On Premium, each X account gets its own workspace with its own sources, queue and posts, and GrowX posts only as the account a post was written for.`,
    // TODO: a screenshot of the X accounts section of the dashboard (demo data); this one shows the GrowX Home dashboard.
    image: {
      src: "/screens/overview-280.webp",
      alt: "GrowX Home dashboard for one X account: a Growth Score of 91, 42 of 100 follows done today, daily goals and the posts that go out next (demo data)",
    },
    xHeading: "Several X accounts, kept cleanly apart",
    highlights: [
      { title: "2 X accounts, free", text: "Every GrowX account links 2 X usernames on any plan." },
      { title: `${SLOT} per extra slot`, text: `One time, never renews. Add one when you need it, up to ${MAX_SLOTS} extra slots (${MAX_X_ACCOUNTS} X accounts in total).` },
      { title: "A workspace per account", text: "Each X account gets its own sources, queue and posts.", premium: true },
      { title: "Posts never cross over", text: "Every post goes out only as the X account it was written for." },
      { title: "Replies stay with their account", text: "Approved replies only go out from the account they were approved on." },
      { title: "One device per slot", text: "Stay signed in on as many devices or Chrome profiles as you have X account slots." },
    ],
    steps: [
      { title: "Link your X usernames", text: "In your GrowX dashboard, link up to 2 X usernames for free; buy a slot for each extra one." },
      { title: "Sign in on x.com", text: "GrowX works inside the x.com session you are signed in to in Chrome, as that account." },
      { title: "Work account by account", text: "On Premium, each account keeps its own workspace: sources, queue and posts." },
    ],
    sections: [
      {
        heading: "How X accounts work in GrowX",
        paragraphs: [
          `GrowX never asks for an X password. It works inside the x.com session you are signed in to in Chrome, so it acts as whichever X account is signed in there. Your GrowX account keeps a list of the X usernames you use it with: 2 for free, plus one more for every extra slot (${SLOT}, one time, up to ${MAX_SLOTS} extra slots, so ${MAX_X_ACCOUNTS} X accounts in total). ${SLOT_FACTS.swap}`,
          "Linking is deliberate: you confirm each username, and a linked username is permanent, so it cannot be changed without contacting support. A username can be linked to only one GrowX account. The free 14-day Premium trial is once per GrowX account and once per X account.",
        ],
      },
      {
        heading: "A workspace for every account on Premium",
        paragraphs: [
          "With Premium, every X account you use gets its own workspace: its own sources, its own queue and its own posts. A client's queue never mixes with your personal one, and the sources you picked for one niche do not leak into another.",
          "On any plan, GrowX keeps accounts apart where it matters most. Every post from the [post scheduler](/features/twitter-post-scheduler) goes out only as the X account it was written for. Approved replies only go out from the account they were approved on, and GrowX stops sending them when another X account is signed in.",
        ],
      },
      {
        heading: "Devices and slots",
        paragraphs: [
          "Your GrowX account stays signed in on as many devices or Chrome profiles as it has X account slots: 2 for everyone, and one more for every extra slot. Signing in on one device too many signs out only the device you used least recently.",
          "**Your devices**, in Settings, Accounts & sync, lists every device by browser and system, marks the one you are on, shows when each was last used, and lets you sign any other one out.",
        ],
      },
      {
        heading: "Who this is for",
        paragraphs: ["Several accounts make sense when each has its own purpose:"],
        bullets: [
          "**A personal account and a company or project account.**",
          "**A creator account and a newsletter or product account.**",
          "**A few client accounts,** each with its own queue and sources on Premium.",
          "Use each account for its own audience. Running several accounts to fake reach is against X's rules and is not what GrowX is for.",
        ],
      },
      {
        heading: "Getting started with a second account",
        paragraphs: [
          "Adding an account takes a few minutes:",
        ],
        bullets: [
          "**Link the username** in your GrowX dashboard and confirm it. Remember that linking is permanent.",
          "**Sign in to that account on x.com** in Chrome whenever you want GrowX to work as it.",
          "**Set it up on its own:** its sources, its queue and its posts live in its own workspace on Premium.",
          "**Give it a clear profile.** The free [bio generator](/tools/twitter-bio-generator) helps each account say what it is for.",
        ],
      },
    ],
    safety: {
      question: "Is it safe to run several X accounts with GrowX?",
      points: [
        "Every post goes out only as the X account it was written for.",
        "Approved replies only go out from the account they were approved on, and stop when another X account is signed in.",
        "GrowX never asks for the password of any X account; it works in your signed-in x.com session.",
        "Each account still follows X's rules. No tool can promise zero risk on X.",
      ],
    },
    limits: [
      { label: "X accounts per GrowX account", free: SLOT_FACTS.cell, premium: SLOT_FACTS.cell },
      { label: "A workspace per X account", free: "-", premium: "Included" },
      { label: "Devices or Chrome profiles", free: "One per X account slot", premium: "One per X account slot" },
      { label: "Posts and replies only as their own account", free: "Included", premium: "Included" },
    ],
    faq: [
      {
        q: "Can I use GrowX with more than one X account?",
        a: `Yes. ${SLOT_FACTS.short} On Premium, each X account gets its own workspace with its own sources, queue and posts.`,
      },
      {
        q: "How much does an extra X account cost?",
        a: `${SLOT} per extra slot, paid once. It never renews. Each GrowX account can buy up to ${MAX_SLOTS} extra slots, so it can link up to ${MAX_X_ACCOUNTS} X accounts in total. ${SLOT_FACTS.swap}`,
      },
      {
        q: "Can I change a linked X username later?",
        a: `Not by yourself. A linked username is permanent, so it can only be changed by contacting support. ${SLOT_FACTS.swap}`,
      },
      {
        q: "Will a post ever go out from the wrong account?",
        a: "No. Each post is published only as the X account it was written for, and approved replies only from the account they were approved on.",
      },
      {
        q: "Does each X account get its own free trial?",
        a: "The free 14-day Premium trial is once per GrowX account and once per X account. It ends early if the X account already used a trial with another GrowX account.",
      },
      {
        q: "Can two GrowX accounts share one X account?",
        a: "No. An X username can be linked to only one GrowX account. To move a username to another GrowX account, contact support.",
      },
    ],
    tools: ["/tools/twitter-username-generator", "/tools/twitter-bio-generator"],
    relatedPosts: ["twitter-marketing-strategy", "build-in-public-on-twitter"],
    related: ["twitter-auto-follow", "twitter-analytics", "twitter-thread-scheduler"],
  },
];

/** Every job page, in JOB_SLUGS order: the core jobs, then the All Tools pages (2.6.0, job-pages-tools.ts). */
export const jobPages: JobPage[] = [...corePages, ...toolPages];

/** The jobs, in menu order, with the landing pages in each (feature pages first). From src/config/nav.ts. */
export const JOB_GROUPS: readonly { id: JobGroup; label: string; summary: string; pages: readonly LandingSlug[] }[] = featureMenu.map((g) => ({
  id: g.id,
  label: g.label,
  summary: g.summary,
  pages: g.items.map((i) => i.slug),
}));

export const getJobPage = (slug: string) => jobPages.find((j) => j.slug === slug);
export const isJobSlug = (slug: string): slug is JobSlug => jobPages.some((j) => j.slug === slug);
