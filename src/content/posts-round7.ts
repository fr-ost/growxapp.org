import { X_FOLLOW_RULE_LINKED, X_RULES_CHECKED } from "@/config/site-facts";
import { longDate } from "./compare-shared";
import type { Block, Post } from "./posts";

/**
 * Round 7 (25 Dec 2026): a short verdict on each Twitter growth hack. The full guides are how-to-grow-on-x and
 * how-to-get-more-followers-on-twitter; this post links to them instead of repeating them.
 * Rules as in posts.ts: GrowX claims match docs/PRODUCT_FACTS.md. Claims about X quote X's own pages (its changelog,
 * developer community and developer guidelines), read on the date below; nothing is invented.
 */
const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });
const ol = (...items: string[]): Block => ({ type: "ol", items });

const DATE = "2026-12-25";
/** X's developer pages were read again on this day; help.x.com refuses automatic readers, so its text comes from a search index. */
const CHECKED = longDate(X_RULES_CHECKED);
const GUIDELINES = "https://docs.x.com/developer-guidelines";

export const round7Posts: Post[] = [
  {
    slug: "twitter-growth-hacks",
    seoTitle: "Twitter Growth Hacks in 2027: What Works, What Backfires",
    title: "Twitter Growth Hacks in 2027: What Still Works and What Gets You Limited",
    description:
      "A short verdict on 20 Twitter growth hacks in 2027: ten that still work, ten to stop using, and the reason for each one, with links to X's own sources.",
    excerpt:
      "Ten Twitter growth hacks that still work on X, ten to stop using and one honest reason for each, checked against X's own pages.",
    category: "Guides",
    keywords: ["Twitter growth hacks", "Twitter growth hack", "growth hacking Twitter", "Twitter growth hacking", "X growth hacks", "GrowX"],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 8,
    related: ["how-to-grow-on-x", "how-to-get-more-followers-on-twitter", "why-twitter-auto-follow-tools-broke"],
    takeaways: [
      "The hacks that still work are small habits: early replies, better first lines, reused best posts, a fresh pinned post and slow, relevant follows.",
      "The hacks to stop fake attention: follow churn, API bots, automatic AI replies, engagement pods, bought followers and mass DMs.",
      "In 2026 X removed follows, likes and quote posts from its self-serve API plans, and limited automated replies there too.",
      "Test one hack at a time for two weeks, and stop at the first warning from X.",
    ],
    sections: [
      {
        id: "answer",
        heading: "Which Twitter growth hacks still work in 2027?",
        blocks: [
          p("The **Twitter growth hacks** that still work in 2027 are small habits done on purpose: early replies, strong first lines, reused best posts, a fresh pinned post and slow, relevant follows. The ones to stop are shortcuts that fake attention, such as follow churn, reply bots and bought followers, because X can limit your account for them."),
          p("This page gives a short verdict on each hack and the reason for it. It isn't a full plan. For the basics step by step, read [how to grow on X](/blog/how-to-grow-on-x). For more tactics to test, read [30 ways to get more followers on Twitter](/blog/how-to-get-more-followers-on-twitter)."),
          p("One question sorts most hacks: would it still feel fine if your readers and X could see exactly how you did it? If yes, it is probably worth a test. If no, leave it."),
        ],
      },
      {
        id: "still-work",
        heading: "10 growth hacks that still work",
        blocks: [
          ol(
            "**Reply early to posts in your niche.** Verdict: the best hack for a small account. You borrow readers who already care about your topic, and an early reply has more time to be seen. Add an example or a number, not \"great post\". Our [reply guy strategy](/blog/twitter-reply-strategy) shows the routine.",
            "**Write five first lines, then pick one.** Verdict: works, and it's free. The first line decides who stops scrolling. The fifth try is usually clearer than the first, because you have used up the obvious words. Borrow a shape from these [Twitter hooks](/blog/twitter-hooks).",
            "**Run your best post again as something new.** Verdict: works. In the [code X published](https://github.com/xai-org/x-algorithm) for its For you feed, posts older than 48 hours are no longer picked, so a good idea deserves a second life. Turn a post into a thread or a picture. Don't paste the same text again. See how to [repurpose content for Twitter](/blog/repurpose-content-for-twitter).",
            "**Change your pinned post every month.** Verdict: works. People who like your reply may open your profile, and the pinned post is the first thing they read. An old launch post wastes that visit. Here are some [pinned tweet ideas](/blog/pinned-tweet-ideas).",
            "**Stay for 30 minutes after you post.** Verdict: works. In the ranking weights X published in August 2026, a likely reply counts for much more than a likely like. Answering people keeps the talk going. Our guide to [the Twitter algorithm](/blog/twitter-algorithm-explained) explains what is known and what is a guess.",
            "**Follow the new followers of a similar account, slowly.** Verdict: works with care. Someone who followed an account like yours today is interested in your topic today. Pick a few people you would really like to read, and follow them at a calm pace. The risk starts when you do it in bulk or let a tool do it.",
            "**Join one group chat of your niche.** Verdict: works when you take part. X closed Communities in May 2026, and a group chat with a public join link is the closest thing now. You meet the regulars there, but strangers don't see it, so keep replying in public too. Our [X Communities guide](/blog/x-communities-guide) shows what replaced them.",
            "**Make one picture that explains something.** Verdict: works. A chart, a screenshot or a before and after can be understood in a second. One idea per picture is enough. See [how to get more likes on Twitter](/blog/how-to-get-more-likes-on-twitter) for sizes and text.",
            "**Run a small giveaway where a reply is the entry.** Verdict: works in small doses. People who answer a question start a conversation, and you learn what they want. Offer something only your readers would like, so prize hunters stay away. A [Twitter giveaway picker](/features/twitter-giveaway-picker) can draw the winner fairly.",
            "**Drop your weakest format every Friday.** Verdict: works slowly, but for everyone. Compare your posts with the free [engagement rate calculator](/tools/twitter-engagement-rate-calculator), stop the format that does worst and use the time for the one that does best.",
          ),
        ],
      },
      {
        id: "stop",
        heading: "10 growth hacks to stop using",
        blocks: [
          p(`These still appear in old lists. Each one either breaks X's rules, stopped working or brings people who never read you. We read X's pages below on ${CHECKED}.`),
          ol(
            "**Follow and unfollow churn.** X's own example of what not to do is [\"following 100 users, waiting 24 hours, then unfollowing the users who haven't followed you back\"](https://devcommunity.x.com/t/policy-clarification-aggressive-following-and-inorganic-following-behavior/92769). It can get your account limited, and the people you drop remember it.",
            "**API bots that follow, like or quote for you.** On 16 April 2026 X announced that [following, likes and quote posts would be removed from all self-serve API plans](https://devcommunity.x.com/t/x-api-pricing-update-owned-reads-now-0-001-other-changes-effective-april-20-2026/263025), and its [changelog](https://docs.x.com/changelog) now lists them as removed. A tool that still sells this on a normal API plan is out of date.",
            "**Automatic AI replies.** In February 2026 X [limited replies sent through its self-serve API](https://devcommunity.x.com/t/x-api-v2-update-addressing-llm-generated-spam/257909) to cases where the author mentioned or quoted the account that replies. X called the problem \"LLM-generated spam\". Use AI for a draft if you like, but read it, fix it and send it yourself.",
            "**Engagement pods.** A group that likes everything teaches you nothing, because you can't see which posts are good. Trading engagement also falls under X's [Authenticity policy](https://help.x.com/en/rules-and-policies/authenticity). We compare the options in our guide to [Twitter engagement groups](/blog/twitter-engagement-groups).",
            `**Buying followers or likes.** X's [developer guidelines](${GUIDELINES}) call services that sell likes, follows or reposts \"strictly prohibited\". The accounts never read you, so every rate you measure gets worse.`,
            "**Mass DMs with a link.** Bulk DMs are on the same list of banned activities. The guidelines even count an automatic welcome message to a new follower as unsolicited contact. If you still want to send one, read [how to do it without looking like spam](/blog/auto-dm-new-followers-twitter), and the risk, first.",
            "**\"Follow, repost and tag three friends\" giveaways.** The guidelines warn that asking for follows or reposts to enter can be seen as engagement manipulation. You also collect prize hunters, and many of them leave when the prize is gone.",
            "**Jumping on trends that aren't yours.** Posting to trending topics just to be seen is listed as trend manipulation. One or two tags that fit your post are fine. Our [Twitter hashtags guide](/blog/twitter-hashtags-guide) shows where the line is.",
            "**The same post from several accounts.** Identical content across accounts is on X's banned list as well. If you [manage multiple X accounts](/features/manage-multiple-x-accounts), give each one its own job and its own words.",
            "**Copying viral posts.** The likes belong to an idea that isn't yours. When someone asks a question, you have no answer, and people who know the original will say so in the replies. Copy the structure, never the text.",
          ),
        ],
      },
      {
        id: "why-changed",
        heading: "Why did so many Twitter growth hacks stop working?",
        blocks: [
          p("Because many of them were never about writing. They were software that pressed buttons through X's API, the official door for outside apps. X has been closing that door for growth bots, step by step:"),
          ul(
            "**August 2025:** following and liking [leave the free API plan](https://devcommunity.x.com/t/update-to-x-api-free-tier-removal-of-like-and-follow-endpoints/247646).",
            "**February 2026:** automated replies through the self-serve plans are limited to people who asked for them.",
            "**April 2026:** following, likes and quote posts are announced for removal from every self-serve plan, unfollowing included.",
          ),
          p("The larger Enterprise plans are a separate contract. If your old tool went quiet in 2026, [why most auto follow tools stopped working](/blog/why-twitter-auto-follow-tools-broke) has the full timeline and a list of things to check."),
          p("The ranking changed too. X now publishes much of the code behind the For you feed, and it scores how likely each reader is to reply, share, follow or press \"not interested\". A trick that brings the wrong readers can work against you."),
        ],
      },
      {
        id: "test",
        heading: "How do you test a growth hack without risking your account?",
        blocks: [
          p("Treat every hack as a small experiment, even the ones on the good list. What works in one niche can fall flat in another."),
          ol(
            "**Pick one hack.** If you change three things at once, you won't know which one helped.",
            "**Write down today's numbers:** followers, profile visits and your usual engagement rate.",
            "**Run it for two weeks** at a pace you could keep for a year.",
            "**Compare, then decide.** Keep it if the right people came: people who reply, read and stay. Followers who leave the same week don't count.",
            "**Stop at the first warning.** If X shows a limit or asks you to confirm you are human, stop the hack that day.",
          ),
          p("If your reach drops for more than a few days, don't guess. Our [Twitter shadowban](/blog/twitter-shadowban) guide shows what to check and what helps. And if you want a plan instead of experiments, use the [30-day Twitter growth plan](/blog/twitter-growth-plan)."),
        ],
      },
      {
        id: "growx",
        heading: "Where does GrowX fit in?",
        blocks: [
          p("GrowX is a browser extension that makes some of the good hacks quicker. It finds fresh posts worth a reply, shows which of your posts did well, picks giveaway winners and, on Premium, brings your best posts back in new words. You write or approve every reply yourself, and it never sells followers or likes."),
          p(`It also has a [smart auto follow](/features/twitter-auto-follow) that follows people from your niche slowly, with daily caps, random breaks and a slow-down after any warning from X. Be aware of the trade-off. ${X_FOLLOW_RULE_LINKED} That covers every tool, GrowX included, so auto follow puts your account at some risk. Following by hand is the safest choice, and no tool can promise zero risk.`),
          p("GrowX is independent and not affiliated with X Corp. It is free to install, and you can [create a free account](/signup) to try the rest."),
        ],
      },
    ],
    faq: [
      {
        q: "What is the best Twitter growth hack for a small account?",
        a: "Early, useful replies to fresh posts in your niche. A small account has few readers of its own, so it helps to speak where the right readers already are. Reply to five posts a day for two weeks and watch your profile visits.",
      },
      {
        q: "Is growth hacking on Twitter allowed?",
        a: "Yes, as long as the attention is real. Better posts, replies and careful follows are fine. Buying followers, trading likes, bulk or automated following and posting the same text from several accounts break X's rules and can get your account limited.",
      },
      {
        q: "Do follow and unfollow tricks still work in 2027?",
        a: "They are a bad idea. X names following people and dropping those who don't follow back as an example of aggressive behaviour. You also end up with a count that says nothing about who reads you.",
      },
      {
        q: "Can I use AI for growth hacking on X?",
        a: "Use it to draft ideas, first lines and replies, then edit them in your own words and send them yourself. Automatic AI replies are what X calls LLM-generated spam, and it limited them in its self-serve API in February 2026.",
      },
      {
        q: "How fast do Twitter growth hacks work?",
        a: "Nobody can promise a number. Give each hack two weeks, compare profile visits, replies and followers with the two weeks before, and keep what brought people who stay.",
      },
    ],
  },
];
