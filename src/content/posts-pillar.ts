import { SOFTWARE_REQUIREMENTS, X_FOLLOW_LIMITS, X_FOLLOW_RULE, X_FOLLOW_RULE_LINKED, X_LIMITS_URL } from "@/config/site-facts";
import type { Block, Post } from "./posts";

/**
 * The "how to grow on X" pillar guide (docs/keyword-map.md, row 24): one answer-first post that owns "how to grow on
 * X" and sends readers to the followers pillar (how-to-get-more-followers-on-twitter), the 30-day plan and the follow
 * limit guide instead of repeating them. It does not target "how to get more followers".
 * Rules as in posts.ts: GrowX claims match docs/PRODUCT_FACTS.md (read again on 1 January 2027) and src/config/features.ts. X's
 * own limits come from site-facts.ts (X's Help Center, read on 1 January 2027). No invented statistics, testimonials or
 * result promises; made-up examples are labelled as made up. Questions live in the post's `faq` field (rendered once
 * by the page, with FAQPage structured data).
 */
const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });
const ol = (...items: string[]): Block => ({ type: "ol", items });
const note = (text: string): Block => ({ type: "note", text });
const table = (caption: string, head: string[], ...rows: string[][]): Block => ({ type: "table", caption, head, rows });

const DATE = "2026-11-29";

export const pillarPosts: Post[] = [
  {
    slug: "how-to-grow-on-x",
    newer: ["xSchedule"],
    seoTitle: "How to Grow on X in 2027: A Simple, Safe Plan",
    title: "How to Grow on X in 2027: A Simple, Careful Plan for Your Profile, Posts, Replies and Follows",
    description:
      "Learn how to grow on X in 2027 with a simple plan for your profile, niche, posts, replies and follows, plus a weekly routine of about 30 minutes a day.",
    excerpt:
      "Growing on X is mostly a set of small, steady habits. This guide shows how to grow on X step by step, then turns the steps into a simple weekly plan of about 30 minutes a day.",
    category: "Guides",
    keywords: [
      "how to grow on X",
      "how to grow on X 2027",
      "how to grow on X fast",
      "how to grow X account",
      "X growth tips",
      "grow on Twitter in 2027",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 13,
    related: ["twitter-growth-plan", "how-to-get-more-followers-on-twitter", "mass-follow-twitter-limits"],
    sections: [
      {
        id: "short-answer",
        heading: "How do you grow on X in 2027?",
        blocks: [
          p("Here is how to grow on X in 2027: make your profile say what you post and who it is for, pick one niche, post at a pace you can keep, reply early to bigger accounts in your niche, follow relevant people slowly, and check your numbers once a week. It is simple, but it is not instant."),
          p("None of these steps is a trick. Growth on X, which many people still call Twitter, comes from being clear, consistent and useful to one group of people. No honest guide can promise you a number of followers, because results depend on your niche, your posts and the time you put in."),
          p("This guide takes each step in order, then turns them into a simple weekly plan. When the basics are in place, our [30 tactics to get more followers on Twitter](/blog/how-to-get-more-followers-on-twitter) give you more ideas to test."),
        ],
      },
      {
        id: "profile",
        heading: "Does your profile turn visits into follows?",
        blocks: [
          p("Fix your profile first, because every other step sends people to it. A stranger should see who you are, what you post and why it matters to them in one glance."),
          ul(
            "**Photo:** a clear face or a simple logo on a plain background. It sits next to every reply you write, often very small, so it has to be easy to recognise.",
            "**Name:** your name plus your topic, if it fits. \"Ana | Home baking\" (a made-up example) tells people what you do before they open your profile.",
            "**Bio:** who you help, what you post and one line of proof. \"Baker for 12 years. Simple sourdough fixes for busy home bakers.\" (also made up) says far more than a list of hobbies. Our [Twitter bio ideas](/blog/twitter-bio-ideas) help you fit yours into 160 characters.",
            "**Pinned post:** a short \"start here\" post or your best thread, so visitors see what they get by following you.",
            "**Header and link:** use the header to repeat your promise or show your work, and link to the one place you want new readers to go next.",
            "**Blue check:** optional. It comes with a paid X subscription and does not fix an unclear profile. Read [how to get verified on Twitter](/blog/how-to-get-verified-on-twitter) before you pay for it.",
          ),
          p("Then test it: show your profile to a friend for five seconds and ask what you post about. If they can't say, rewrite your bio. The free [X profile checker](/tools/x-profile-checker) also scores your profile from six quick answers and lists fixes, biggest first."),
        ],
      },
      {
        id: "niche",
        heading: "How do you choose a niche on X?",
        blocks: [
          p("A niche is simply the topic people can expect from you. When a visitor sees ten posts on ten different subjects, they can't tell what following you would mean, so they scroll on."),
          ol(
            "**Pick one topic you could post about for a year.** Choose something you know, enjoy and keep learning about. You will run out of ideas on anything else.",
            "**Choose two or three content pillars inside it.** A designer might post about UI fixes, client work and tools. Pillars give you variety without leaving your niche.",
            "**Check that people care.** Find 10 to 20 active accounts that already post about your topic. If there are none, the niche may be too narrow; if it is crowded, aim at one audience, such as beginners.",
            "**Write 20 post ideas before you commit.** If the list comes easily, you have found your niche. If you are stuck at five, try a different angle.",
          ),
          p("Your niche can change later, but start narrow. It is easier to widen a clear account than to fix a confusing one. Our guide on [how to find your niche on Twitter](/blog/how-to-find-your-niche-on-twitter) goes through it step by step. You don't have to post in English either: see how to [grow on X in your own language](/blog/grow-on-twitter-in-your-language)."),
        ],
      },
      {
        id: "posting-rhythm",
        heading: "What posting rhythm can you keep up?",
        blocks: [
          p("Pick a rhythm you can keep for months, not one you can manage for a week. A good start is one to three posts a day, or a few good posts a week when time is short. Consistency matters more than volume, because a steady account gives new followers a reason to stay."),
          ul(
            "**Spend most of your time on the first line.** In a busy feed, the opening line decides whether anyone reads the rest. Lead with the point, a result from your own work or a clear question.",
            "**Mix a few formats.** Short tips, lessons from your own work, simple how-tos, questions for your audience and one thread a week on something you know well.",
            "**Make some posts worth saving.** Checklists, templates and step-by-step guides tend to get bookmarked, and the people who save your posts are often the ones who come back.",
            "**Post when your followers are online.** Generic best-time charts average other people's audiences. Try different hours for two weeks and compare your own results.",
            "**Write in batches.** Write several posts in one sitting and schedule them, so a busy day doesn't break your rhythm.",
          ),
          p("Don't chase every trend, and don't build your plan on [going viral on Twitter](/blog/how-to-go-viral-on-twitter). A post that takes off outside your niche can bring followers who leave as soon as you go back to your topic. Steady posts on one subject build an audience that stays."),
        ],
      },
      {
        id: "replies",
        heading: "Why do replies matter so much on X?",
        blocks: [
          p("For a small account, replies are often the quickest way in front of new people. Your own posts reach only a few people at first, but a good reply on a popular post sits in front of that account's audience."),
          ul(
            "**Choose 10 to 20 accounts in your niche** that are a bit bigger than you and post often. Keep them in a private X List so you see their posts first.",
            "**Reply early.** A reply written soon after a post goes up tends to be seen by more people than one written hours later.",
            "**Add something every time.** An example from your own work, a number you measured, a useful counterpoint or a good follow-up question. \"Great post\" gets ignored; a specific reply makes people tap your name. If you are short on time, [AI reply buttons on X](/features/x-reply-buttons) draft one that you edit and send.",
            "**Answer the replies on your own posts.** It shows visitors that you are worth talking to, and it keeps the conversation going.",
            "**Never paste the same reply twice.** Copied or generic replies get ignored, muted or reported.",
          ),
          p("Ten to twenty minutes of replies a day is enough. Over a few weeks, the same names start to recognise yours, and that is when replies turn into follows. Our [reply guy strategy](/blog/twitter-reply-strategy) guide shows how to pick the posts worth answering."),
        ],
      },
      {
        id: "follows",
        heading: "Who should you follow, and how fast?",
        blocks: [
          p("Following relevant people still works if you do it slowly. When you follow someone, they may look at your profile, and some will follow back if it matches their interests. That only pays off when your profile and recent posts reward the visit. A follow in both directions also counts for more than it used to: since July 2026 X gives posts between two people who follow each other more weight in the For you feed. Our guide to [the Twitter algorithm](/blog/twitter-algorithm-explained) has the source."),
          ul(
            "**Follow people who are active in your niche.** Good picks are people who reply to the accounts you admire, and people who recently followed accounts in your niche, because they care about your topic right now.",
            "**Keep a slow, human pace.** Spread follows across the day instead of doing them in bursts, and go even slower on a new account.",
            "**Stop when X tells you to.** If X says you can't follow more accounts right now, pause for the day and come back at a slower pace.",
            "**Tidy up now and then.** Unfollow accounts that never followed back after a week or two, a few at a time, and [unfollow inactive Twitter accounts](/features/unfollow-inactive-twitter-accounts) now and then. Following and unfollowing hundreds of people within a day is the kind of churn X's rules warn about.",
          ),
          p(`How many follows a day is too many? [X's Help Center](${X_LIMITS_URL}) gives a technical limit of 400 a day. That is a ceiling, not a target, and X can refuse follows sooner. Our guide to the [Twitter follow limit per day](/blog/mass-follow-twitter-limits) explains how X's limits work and how to stay well inside them.`),
          p("If following by hand takes too long, a [Twitter auto follow extension](/features/twitter-auto-follow) can do the repetitive part. GrowX follows the newest followers of accounts you choose in your niche. On the free Slow pace it makes about 100 follows a day, 50 to 120 seconds apart, with a 20-minute rest every 10 follows. It slows down after any warning from X, and Alt+Shift+S stops it at once."),
          note(`No tool can promise zero risk on X. ${X_FOLLOW_RULE_LINKED} So auto follow puts your account at some risk with any tool, and following by hand is the safest choice. Here is [what X allows and how GrowX lowers the risk](/features/twitter-auto-follow#does-x-allow-auto-follow). If you use it, turn on the warm-up on a new account (it starts the daily cap at 60 and adds 20 a day) and watch how your account responds before you go faster.`),
        ],
      },
      {
        id: "analytics",
        heading: "Which numbers should you check each week?",
        blocks: [
          p("Check your numbers once a week, not every hour. Daily numbers jump around, while a weekly look shows the trend and tells you what to change."),
          ul(
            "**Followers gained and lost.** Look at the net number, and at who left after which posts.",
            "**Engagement rate per post, not just likes.** A post with fewer views but more replies and bookmarks per view often tells you more about what your audience wants.",
            "**Topics and formats.** Group your posts by pillar and by type, such as questions, threads, images and plain text, and see which do best.",
            "**Which posts brought followers.** Note your follower count before a post and a day later. Some posts collect likes from people who already follow you and bring in nobody new.",
            "**Follow-backs.** If you follow people, check how many followed back and where you found them, so you can find more of the right ones.",
          ),
          p("Then change one thing for the next week. If you change topic, format and timing at once, you can't tell which change helped. If few people see your posts at all, start with our guide on [how to get more views on Twitter](/blog/how-to-get-more-views-on-twitter)."),
          p("GrowX gives you [X analytics free](/features/twitter-analytics) for your latest 30 posts: views, likes, reposts, replies, bookmarks and engagement rate, refreshed every three hours while x.com is open. The free plan also shows who followed you back, a Growth Score from 0 to 100 with next steps from the AI Growth Coach, and a daily [Twitter follower tracker](/features/twitter-follower-tracker) with 7 days of history."),
        ],
      },
      {
        id: "grow-fast",
        heading: "How to grow on X fast without shortcuts",
        blocks: [
          p("Everyone wants to know how to grow on X fast. The honest answer is that the fastest route that lasts is the basics, done every day: a profile that turns visits into follows, and most of your time spent on good replies. Shortcuts tend to cost more than they give; our verdict on 20 [Twitter growth hacks](/blog/twitter-growth-hacks) says which ones are worth a test."),
          ul(
            "**Buying followers.** Bought accounts don't read or engage, X can remove them, and they make your real engagement look weak to the people who visit your profile.",
            "**Follow-for-follow trades and like groups.** They fill your numbers with people who don't care about your topic, and coordinated activity can break X's rules.",
            "**Following at full speed on a new account.** Sudden bursts stand out. Start slowly and raise the pace only after a few clean weeks.",
            "**Hashtag stuffing and mass tagging.** A wall of hashtags, or tagging big accounts that aren't part of the conversation, looks like spam. One or two relevant tags are plenty.",
            "**Automated replies and DMs to strangers.** Messages sent by a bot tend to get muted, reported or limited, and they hurt your name in your niche.",
            "**Copying viral posts word for word.** Readers notice, and it teaches you nothing about your own audience.",
          ),
          note("If your reach drops suddenly after a burst of activity, slow down for a few days and go back to the basics. Pushing harder rarely fixes it."),
        ],
      },
      {
        id: "weekly-plan",
        heading: "A simple weekly plan to grow your X account",
        blocks: [
          p("Put the steps together and a normal week takes about 30 minutes a day, with a longer session on Monday. Here is a simple plan for a new or small account:"),
          table(
            "A simple weekly plan to grow on X, about 30 minutes a day",
            ["When", "What to do", "Time"],
            ["Every day", "Post once or twice (or let your queue do it), reply to 5 to 10 fresh posts in your niche, answer every reply on your own posts and follow a few relevant people at a slow pace.", "About 20 minutes"],
            ["Monday", "Write the week's posts in one sitting and schedule them for your best hours.", "40 minutes"],
            ["Wednesday", "Write one thread or longer post on the topic you know best.", "20 minutes"],
            ["Friday", "Review the week: followers gained and lost, your best and weakest posts and your follow-backs. Choose one change for next week.", "20 minutes"],
            ["Sunday", "Unfollow a few accounts that never followed back, add new ideas to your list and check that your bio and pinned post still fit.", "10 minutes"],
          ),
          p("Run the same plan for four weeks before you judge it. Set goals you control, such as \"two posts and ten replies a day\", rather than a follower number, which depends on other people. If you want every day mapped out, our [30-day Twitter growth plan](/blog/twitter-growth-plan) turns these steps into a full month of tasks. The [use cases](/use-cases) show the same steps for a new account, for crypto and for creators and founders."),
        ],
      },
      {
        id: "growx",
        heading: "Where does GrowX help?",
        blocks: [
          p(`GrowX is a browser extension for X that needs ${SOFTWARE_REQUIREMENTS}. It works in your own signed-in x.com session and never asks for your X password. It takes over the repetitive parts of this plan, while the writing, the replies and the judgment stay with you. To see how it compares by job, read about the [best Chrome extensions for Twitter](/blog/best-chrome-extensions-for-twitter).`),
          ul(
            "**Posts:** the [Twitter scheduler extension](/features/twitter-post-scheduler) queues posts and threads for your best hours, with up to 10 posts waiting on the free plan. On the free plan posts go out from your own browser, so keep the computer on and the browser open when they are due. With Premium, X itself sends single posts, even when the computer is off.",
            "**Replies:** the [AI Twitter reply generator](/features/twitter-reply-targets) lists fresh posts from your sources, your VIPs and anyone you add, ranked so you can reply early. Replying and liking by hand are free. AI reply drafts are Premium, and GrowX never replies by itself: you read and approve every reply.",
            "**Cleanup:** the [Twitter unfollow tool](/features/twitter-unfollow-tool) finds accounts that never followed you back or have gone quiet. On the free plan you can unfollow up to 200 per run at a careful pace.",
          ),
          p("AI writing and automatic cleanup are Premium too, and you can try every Premium feature free for 14 days, with no credit card needed."),
        ],
      },
    ],
    faq: [
      { q: "How do I grow my X account from zero?", a: "Start before you follow anyone. Add a clear photo, write a bio that says what you post and pin a short post that shows it. Post on one topic for a week or two, reply to people in your niche every day, then start following relevant accounts at a slow pace. Early on, replies and follows usually bring in more people than your own posts." },
      { q: "How long does it take to grow on X?", a: "There is no fixed timeline, and anyone who promises one is guessing. It depends on your niche, how often you post and reply, and how well your profile turns visits into follows. Give a plan at least four weeks, compare your numbers with where you started, and judge the trend rather than a single day." },
      { q: "How fast can I follow people on X?", a: `${X_FOLLOW_LIMITS} Newer accounts tend to be treated more strictly. Spread follows across the day, stay slow on a new account, and stop for the day if X says you can't follow more. GrowX's free Slow pace aims for about 100 follows a day.` },
      { q: "Can I grow on X without posting every day?", a: "Yes. Consistency matters more than volume, so three good posts a week that you keep up for months are worth more than a daily streak that stops after ten days. Write a few posts when you have time, schedule them for the hours your followers are online, and keep replying on the days you don't post." },
      { q: "Is it safe to use a growth tool on X?", a: `Not without risk, if it follows or unfollows for you. ${X_FOLLOW_RULE} Following by hand is the safest choice. If you use a tool, pick one that works in your own browser session, never asks for your X password, keeps a slow, human pace and stops when X shows a warning. No tool can promise zero risk on X, and you stay responsible for how you use it.` },
      { q: "What does GrowX do for free?", a: "The free plan includes auto follow at the Slow pace (about 100 a day), up to 10 scheduled posts waiting, analytics for your latest 30 posts, who followed you back, the Growth Score and AI Growth Coach, 7 days of follower history, fresh posts to reply to by hand, the cleanup scan with up to 200 unfollows per run and List follow for 50 accounts at a time. AI writing, AI reply drafts and automatic cleanup are Premium, with a free 14-day trial and no credit card needed." },
    ],
  },
];
