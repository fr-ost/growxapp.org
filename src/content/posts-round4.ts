import { AI_LANGUAGE_COUNT, APP_LANGUAGE_COUNT, BROWSERS, PRICES, TEMPLATE_LANGUAGE_COUNT, TRIAL_DAYS, X_FOLLOW_RULE_LINKED, X_PREMIUM_PACE_LIMIT, edgePendingLine } from "@/config/site-facts";
import { TH } from "./tweet-hunter-facts";
import type { Block, Post } from "./posts";
import { byCard } from "@/config/payment-copy";

/**
 * Round 4 guides: a feature comparison with Typefully and Tweet Hunter (which closes on 31 January 2027), verification, engagement groups, finding a
 * niche, building a follow list and growing in your own language. The Hypefury guide (hypefury-alternatives) was merged
 * into /alternatives/hypefury (src/content/alternatives.ts) on 27 Nov 2026; its old URL redirects there.
 * Rules as in posts.ts: GrowX claims match docs/PRODUCT_FACTS.md (extension v2.4.7). Other products are described only by
 * what they are publicly known for, with no invented prices, limits or ratings. X's own rules and plans change, so claims
 * about X stick to what its Help Center says and send readers there to check.
 */
const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });
const ol = (...items: string[]): Block => ({ type: "ol", items });
const note = (text: string): Block => ({ type: "note", text });

const DATE = "2026-11-07";
const TRY =
  "GrowX is free to install from the Chrome Web Store, and you can [create a free account](/signup) to try every Premium feature free for 14 days, no credit card needed.";

export const round4Posts: Post[] = [
  {
    slug: "typefully-vs-tweet-hunter",
    seoTitle: "Typefully vs Tweet Hunter vs GrowX: X Tools Compared",
    title: "Typefully vs Tweet Hunter vs GrowX: Which X (Twitter) Tool Fits You in 2027?",
    description:
      "Typefully vs Tweet Hunter vs GrowX: Tweet Hunter closes on January 31, 2027. See how the other two compare on writing, scheduling, AI, growth and price.",
    excerpt:
      `Tweet Hunter closes on ${TH.closes}, so the real choice is now Typefully or GrowX. Here is how all three compare, and which one fits your work.`,
    category: "Guides",
    keywords: [
      "Typefully vs Tweet Hunter",
      "Typefully alternative",
      "Tweet Hunter alternative",
      "Tweet Hunter closing",
      "best Twitter tool 2027",
      "X scheduling tool comparison",
      "Twitter growth tool comparison",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 8,
    related: ["best-twitter-growth-tools", "how-to-write-a-twitter-thread", "how-to-schedule-tweets"],
    sections: [
      {
        id: "short",
        heading: "The short answer",
        blocks: [
          p(`**Tweet Hunter closes on ${TH.closes}** and has taken no new customers since ${TH.closedToNew}, so the choice is between the other two. Pick Typefully if writing is the job. Pick GrowX, which we make, if you want to grow your audience and handle daily X work in one inexpensive tool on your computer.`),
          p("If you use Tweet Hunter today, export your drafts and lists first. The steps and the dates are on our [Tweet Hunter alternative](/alternatives/tweet-hunter) page."),
          p("The three tools were built for different jobs:"),
          ul(
            "**Typefully** is a writing and scheduling app. Its strength is a calm editor for posts and threads, drafts and scheduling, with support for several networks besides X.",
            `**Tweet Hunter** is an X content suite with a library of popular posts, AI writing, scheduling and automation. It works until ${TH.closes}.`,
            `**GrowX** is a ${BROWSERS} extension for growing on X. It combines smart auto follow, a scheduler, an on-device AI writer, analytics, an unfollower tracker, an AI Reply Assistant and cleanup.`,
          ),
          p("For a side-by-side table, see GrowX as a [Typefully alternative](/alternatives/typefully)."),
        ],
      },
      {
        id: "writing",
        heading: "Writing and scheduling",
        blocks: [
          p("All three were made to write posts and threads and schedule them. Typefully is the most writing-focused, which suits people who draft long threads and care about the editor itself. Tweet Hunter paired its editor with a library of popular posts to borrow structures from."),
          p("GrowX's composer counts characters the way X does, splits threads up to 25 parts, adds up to 4 images, and posts now, at a time you pick, or into queue slots. It suggests your **best time to post** from your own numbers and includes 52 templates in 22 languages. Premium adds unlimited scheduling, evergreen recycling and auto-plug. See the [post scheduler](/features/twitter-post-scheduler)."),
          p(`GrowX has no library of viral posts. Its closest feature is **Rising in your niche** (since version 2.8.0): it shows posts from the last two days that do far better than usual for the account that wrote them. ${edgePendingLine(["rising"])}`.trim()),
        ],
      },
      {
        id: "ai",
        heading: "AI writing and privacy",
        blocks: [
          p("Typefully has AI writing help in its web app, on its paid plans."),
          p("**GrowX AI** (Premium) works differently: by default it runs on your own computer using the AI model built into Chrome, with no API key, and you can pick OpenAI with your own key instead. Your drafts are not sent to GrowX either way, and when no AI is available the buttons fall back to templates. It writes, improves, finds hooks, turns notes into threads and suggests replies, in the style of your own posts and in 54 languages. See the [GrowX AI writer](/features/ai-tweet-writer)."),
        ],
      },
      {
        id: "growth",
        heading: "Growth: the biggest difference",
        blocks: [
          p("Typefully and Tweet Hunter were made to publish better content. Neither was built to find and follow new people for you."),
          p("That is GrowX's core. [Smart auto follow](/features/twitter-auto-follow) follows the newest followers of accounts in your niche, ranks everyone else by a follow-back score from 1 to 99, and works at a human pace with random delays, breaks and caps. [List follow](/features/twitter-list-follow) follows exactly the accounts on your own list. The AI Reply Assistant surfaces fresh posts from big accounts so you can reply early, and Cleanup finds accounts that don't follow back."),
          note("X does not allow automated following, so no tool can promise zero risk. Read [what X says about auto follow](/features/twitter-auto-follow#does-x-allow-auto-follow) before you turn it on. GrowX slows down by itself after any warning from X and stops completely if your account needs attention."),
        ],
      },
      {
        id: "analytics",
        heading: "Analytics",
        blocks: [
          p("Typefully shows X analytics on its paid plans. GrowX focuses on what to do next: views, likes, reposts, replies, bookmarks and engagement rate for your recent posts, which topics and formats work, and on Premium which posts brought followers and a weekly report. Its [unfollower tracker](/features/twitter-unfollower-tracker) shows who followed and unfollowed you each day."),
        ],
      },
      {
        id: "pick",
        heading: "Which one should you pick?",
        blocks: [
          p("Answer these four questions honestly and the choice usually makes itself:"),
          ol(
            "**Is your main problem writing or reach?** If you struggle to write, a writing-first app such as Typefully helps. If you write fine but nobody sees it, you need growth tools: following the right people, replying early and posting at your best times.",
            "**Do you post to several networks?** Typefully supports networks besides X. GrowX is built only for X. The [Typefully vs GrowX table](/alternatives/typefully) shows the other differences.",
            "**Did you use Tweet Hunter for its library?** GrowX offers 52 templates, Rising in your niche and an AI writer that works from your own niche and voice, but no library of viral posts. If that was your main reason, look for a tool that has one.",
            `**How much do you want to spend?** Compare a full year, not one month. GrowX's free plan covers a lot, and yearly Premium is ${PRICES.yearly}. Typefully's free plan covers 10 posts a month, and its Creator plan cost $99 a year when we checked on ${TH.checked}.`,
          ),
        ],
      },
      {
        id: "how",
        heading: "How each one runs, and what it costs",
        blocks: [
          ul(
            "**Typefully** is a web app that connects to your X account and posts from its servers, so posts go out while your computer is off. You can add it to your phone too.",
            `**Tweet Hunter** works the same way, but it does not publish posts scheduled for after ${TH.closes}.`,
            "**GrowX** works inside the x.com tab you are already signed in to, never asks for your X password and keeps your data in your browser. With Premium, X's own scheduler sends single posts even when your computer is off; threads and the free plan need your browser open at the time.",
          ),
          p(`GrowX has a free plan forever, and Premium costs ${PRICES.monthly} for 30 days, ${PRICES.yearly} for 365 days or ${PRICES.lifetime} lifetime, ` + byCard("prepaid with no automatic renewal", "by card (renewing until you cancel) or prepaid in crypto") + ". For Typefully's plans, see [its pricing page](https://typefully.com/pricing). Tweet Hunter sells no new plans."),
          p("Coming from another tool? We also compare GrowX with [Hypefury](/alternatives/hypefury), which posts to X through your own X developer app, with [Circleboom](/alternatives/circleboom), an X account manager (see [what Circleboom costs](/blog/circleboom-pricing)), with [PhantomBuster](/alternatives/phantombuster), a cloud automation platform, and with [Fedica](/alternatives/fedica) and [SocialDog](/alternatives/socialdog), two social media management suites. Every side-by-side table is on the [comparisons page](/alternatives)."),
          p("Many creators combine tools: a writing app for drafting and GrowX for growth and daily X work. " + TRY),
        ],
      },
    ],
    faq: [
      { q: "When does Tweet Hunter close?", a: `On ${TH.closes}, according to its own notice. It has taken no new trials or subscriptions since ${TH.closedToNew}. Posts scheduled up to the closing date still go out, and later ones do not.` },
      { q: "Is Typefully or Tweet Hunter better?", a: `Typefully, because Tweet Hunter closes on ${TH.closes} and takes no new customers. Typefully is focused on writing and scheduling across several networks. If you also want to grow on X, compare it with GrowX, which we make.` },
      { q: "What is a good Typefully alternative for growth?", a: "If you want to grow your audience, not only publish, GrowX adds smart auto follow, List follow, an AI Reply Assistant, an unfollower tracker and cleanup on top of a scheduler and an on-device AI writer." },
      { q: "Is there a free alternative to Tweet Hunter?", a: `GrowX has a free plan forever with the scheduler (up to 10 posts waiting), 52 templates, analytics for your latest 30 posts and auto follow at the Slow pace. Every Premium feature can be tried free for ${TRIAL_DAYS} days. Typefully has a free plan for 10 posts a month.` },
      { q: "Can I use GrowX together with Typefully?", a: "Yes. Just let only one tool post a given post, so nothing goes out twice." },
    ],
  },
  {
    slug: "how-to-get-verified-on-twitter",
    seoTitle: "How to Get Verified on Twitter (X): The Blue Check",
    title: "How to Get Verified on Twitter (X): How the Blue Checkmark Works and Whether It's Worth It",
    description:
      "How to get verified on Twitter (X): what the blue checkmark requires, why it can disappear, what it does and doesn't mean, and whether it helps you grow.",
    excerpt:
      "Verification on X is now tied to a paid subscription and a review. Here is what X says you need, what makes the checkmark disappear and whether it is worth it for growth.",
    category: "Guides",
    keywords: [
      "how to get verified on Twitter",
      "blue checkmark X",
      "get verified on X",
      "Twitter verification",
      "X Premium checkmark",
      "verified badge Twitter",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 7,
    related: ["twitter-bio-ideas", "personal-branding-on-twitter", "how-to-get-more-followers-on-twitter"],
    sections: [
      {
        id: "how-it-works",
        heading: "How verification works on X today",
        blocks: [
          p("The old Twitter verified badge, given to notable accounts after an application, is gone. On X today, the **blue checkmark** is tied to a paid subscription. According to X's Help Center, only accounts actively subscribed to X Premium are eligible for it, and the checkmark appears after X reviews the account against its eligibility criteria."),
          p("X has more than one paid tier, and not every tier includes the checkmark. X also changes the names, prices and contents of its plans from time to time, so check the current details on X before you subscribe."),
          note("Gold checkmarks are for organisations in X's Verified Organizations programme, and grey checkmarks for government and multilateral accounts. This guide is about the blue checkmark for individuals."),
        ],
      },
      {
        id: "steps",
        heading: "How to get the blue checkmark, step by step",
        blocks: [
          ol(
            "**Complete your profile first**: a clear profile photo, a display name and a [bio](/blog/twitter-bio-ideas) that says who you are. A finished profile also helps the review.",
            "**Confirm a phone number** on your account. X's Premium page says subscribers need a verified phone number.",
            "**Subscribe to a tier that includes the checkmark**, from the Premium option in X's menu.",
            "**Wait for the review.** The checkmark appears once X confirms the account meets its criteria.",
            "**Avoid profile changes during and after the review.** Changing your profile photo, display name or username removes the checkmark until the account is reviewed again.",
          ),
          p("X can remove a checkmark at any time, including from accounts that break the X Rules."),
        ],
      },
      {
        id: "mistakes",
        heading: "Common verification mistakes",
        blocks: [
          ul(
            "**Changing your name right after subscribing.** A new display name, photo or handle sends the account back into review, and the checkmark disappears until it passes.",
            "**An impersonating or misleading profile.** Accounts that look like someone else, or a brand they don't represent, can be refused or lose the checkmark.",
            "**An empty profile.** No photo, no bio and no recent posts make the review harder and the badge less meaningful to visitors.",
            "**Expecting instant reach.** The checkmark doesn't make weak posts strong. Use it as a credibility signal while you keep improving your posts and replies.",
            "**Letting the subscription lapse.** The checkmark depends on an active subscription that includes it.",
          ),
          p("Before you subscribe, run through a quick checklist: final display name and handle, a clear photo, a bio with your niche, a pinned post that shows your best work and a confirmed phone number. Our guides to [Twitter bio ideas](/blog/twitter-bio-ideas) and [pinned tweet ideas](/blog/pinned-tweet-ideas) help with the profile."),
        ],
      },
      {
        id: "meaning",
        heading: "What the checkmark does and doesn't mean",
        blocks: [
          p("X's Help Center is clear that the blue checkmark **does not mean the account has been ID verified**. It means the account has an active subscription and passed X's review. Some people find it adds credibility; others pay it no attention. Treat it as one signal among many on your profile, not proof of authority."),
          p("Paid plans also add features beyond the checkmark, such as editing posts and writing long posts, and X gives subscribers' replies a higher place in conversations to varying degrees by tier. What each tier includes changes, so compare the list on X itself."),
        ],
      },
      {
        id: "worth-it",
        heading: "Is getting verified worth it for growth?",
        blocks: [
          p("It depends on how you use X. A subscription can help if you reply a lot, because replies are where many accounts are discovered, and if you write long posts. It will not fix a profile nobody understands or posts nobody wants to read."),
          ul(
            "**Worth trying** if you post daily, reply to bigger accounts often and want long posts.",
            "**Probably not yet** if you post a few times a month or haven't found your [niche](/blog/how-to-find-your-niche-on-twitter).",
          ),
          p("Measure it. Note your views, replies and new followers for two weeks before and after, ideally with the free [engagement rate calculator](/tools/twitter-engagement-rate-calculator), and decide on numbers, not on the badge."),
        ],
      },
      {
        id: "growx",
        heading: "Where GrowX fits for verified accounts",
        blocks: [
          p(`If your account has X Premium, GrowX offers an **X Premium pace** (about 800 follows a day, Premium in GrowX) for [smart auto follow](/features/twitter-auto-follow), meant only for accounts with X's own Premium subscription, and its composer supports long posts of up to 25,000 characters for X Premium accounts. Every pace keeps the same safety rules: random delays, breaks, hourly and daily caps and a slow-down after any X warning. ${X_PREMIUM_PACE_LIMIT}`),
          p(`${X_FOLLOW_RULE_LINKED} So auto follow carries some risk at any pace, and following by hand is the safest choice.`),
          p(TRY),
        ],
      },
    ],
    faq: [
      { q: "Can I get verified on Twitter for free?", a: "No. On X, the blue checkmark is tied to an active paid subscription that includes it, plus a review of the account." },
      { q: "Why did my blue checkmark disappear?", a: "Changing your profile photo, display name or username removes it until X reviews the account again. X can also remove it at any time, for example for breaking the X Rules, or when a subscription ends." },
      { q: "Does the blue check mean I'm ID verified?", a: "No. X's Help Center says the checkmark does not mean the account has been ID verified." },
      { q: "Does verification help me grow on X?", a: "It can help accounts that reply and post often, but it is not a substitute for a clear niche and good posts. Measure your numbers before and after to decide." },
    ],
  },
  {
    slug: "twitter-engagement-groups",
    seoTitle: "Twitter Engagement Groups (Pods): Do They Work on X?",
    title: "Twitter Engagement Groups and Pods: Do They Work on X, and What to Do Instead",
    description:
      "Twitter engagement groups and pods promise quick likes and replies. How they work, the risks under X's rules, and better ways to earn engagement.",
    excerpt:
      "Engagement groups trade likes and replies to game the algorithm. They can look like they work for a week. Here is why they backfire and what works better.",
    category: "Engage",
    keywords: [
      "Twitter engagement groups",
      "engagement pods Twitter",
      "X engagement group",
      "Telegram engagement group Twitter",
      "do engagement pods work",
      "real engagement on X",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 6,
    related: ["how-to-increase-twitter-engagement", "twitter-reply-strategy", "follow-for-follow-twitter"],
    sections: [
      {
        id: "what",
        heading: "What is an engagement group?",
        blocks: [
          p("An **engagement group** (or engagement pod) is a group of accounts, usually organised in a Telegram or Discord chat or a group DM, that agree to like, reply to and repost each other's posts. Members drop a link when they post, and everyone is expected to engage within minutes, so the post looks popular early and, the idea goes, gets pushed to more people."),
          p("It is the posting version of [follow for follow](/blog/follow-for-follow-twitter): attention traded between accounts, not earned from an audience."),
        ],
      },
      {
        id: "why-not",
        heading: "Why engagement groups backfire",
        blocks: [
          ul(
            "**X's rules.** X's platform manipulation and spam policy covers coordinated activity meant to artificially boost engagement. Groups built around trading likes and replies sit squarely in that territory and can lead to limits on the accounts involved.",
            "**Wrong audience.** The people engaging are other members, not people who care about your topic. Recommendations learn from who engages, so you can end up being shown to more accounts that never become followers or customers.",
            "**Empty replies.** \"Great post!\" from strangers in other niches is easy to spot and makes a post look less credible, not more.",
            "**A treadmill.** You owe likes on dozens of posts a day, which eats the time you could spend writing or replying where it matters.",
            "**Misleading numbers.** Your analytics stop telling you what your real audience likes, so you lose the feedback that helps you improve.",
          ),
        ],
      },
      {
        id: "spot",
        heading: "How to spot an engagement group, and how to leave one",
        blocks: [
          p("Groups don't always call themselves pods. Common signs: a chat where members drop links to their posts, rules about engaging with everyone within a set time, lists of \"rounds\" or \"trains\", or invites to reply with a set phrase. If engagement is owed rather than given, it is a pod."),
          p("If you are already in one, leave quietly and reset your habits:"),
          ol(
            "Stop dropping links and stop engaging out of obligation.",
            "Expect your numbers to dip for a while. That dip shows you your real audience, which is the baseline you can grow from.",
            "Spend the time you saved on replies to bigger accounts in your niche and on better posts.",
            "Look at your [top fans on X](/features/twitter-top-fans): the people who engaged with you before the pod are the ones worth looking after.",
          ),
          p("If X has shown you a warning or you suspect a limit, run the free [shadowban checker](/tools/twitter-shadowban-checker) from a second account and read [how to fix a shadowban](/blog/twitter-shadowban)."),
        ],
      },
      {
        id: "instead",
        heading: "What works better than an engagement group",
        blocks: [
          ol(
            "**Reply early to bigger accounts in your niche.** A thoughtful reply in the first minutes of a popular post reaches that account's audience. See our [reply strategy](/blog/twitter-reply-strategy).",
            "**Build real peer circles.** A handful of people in the same niche who genuinely read each other and comment when they have something to add. The difference from a pod is that nobody is obliged and nothing is coordinated. A [Twitter circle generator](/features/twitter-circle-generator) shows who is already in yours.",
            "**Post at your best times** so your real followers see you while they are online.",
            "**Write posts that invite replies**: questions, opinions and specific stories from your own experience.",
            "**Join a group chat where people talk** instead of trading likes. X closed Communities in May 2026, and our [X Communities guide](/blog/x-communities-guide) shows what replaced them.",
          ),
        ],
      },
      {
        id: "circle",
        heading: "Peer circle or pod? The difference",
        blocks: [
          p("Supporting people you like is normal and healthy. The line is crossed when engagement becomes an obligation or is coordinated to manipulate reach. A quick test:"),
          ul(
            "**Peer circle**: a few people in your niche who read each other because they want to, reply when they have something to add and say nothing when they don't.",
            "**Pod**: a group where you must like or reply to every link, often within minutes, whatever the post says and whoever wrote it.",
          ),
          p("A peer circle makes your feed better and your replies more honest. A pod turns engagement into a chore and your numbers into noise. If a group asks you to engage on a schedule, treat it as a pod. Pods are one of ten [Twitter growth hacks to stop using](/blog/twitter-growth-hacks)."),
        ],
      },
      {
        id: "growx",
        heading: "How GrowX helps you earn real engagement",
        blocks: [
          ul(
            "The **AI Reply Assistant** lists fresh posts (younger than 120 minutes by default) from your sources, VIPs and anyone you add, ranked by freshness and how fast they take off, so you can reply early. On Premium, [AI reply buttons](/features/x-reply-buttons) under posts on X can draft a reply too. Nothing is sent unless you press the button.",
            "**Best time to post** builds a heat map from your own posts and when your followers are active.",
            "**Analytics** show which topics and formats get real engagement, so you write more of what works.",
            "**Top fans** shows who likes and replies to you most: the real peer circle worth looking after.",
          ),
          p("See the [AI Reply Assistant](/features/twitter-reply-targets) and [analytics](/features/twitter-analytics). " + TRY),
        ],
      },
    ],
    faq: [
      { q: "Do Twitter engagement groups work?", a: "They can make a post look busier for a short time, but the engagement comes from the wrong people, X's rules on platform manipulation cover coordinated engagement, and your analytics stop reflecting your real audience." },
      { q: "Are engagement pods against X's rules?", a: "X's platform manipulation and spam policy covers coordinated activity meant to artificially inflate engagement. Groups built around trading likes and replies fall into that area, and accounts involved risk limits." },
      { q: "What is the fastest real way to get engagement on X?", a: "Reply early and thoughtfully to popular posts in your niche, post when your followers are online, and write posts that invite a response." },
      { q: "Does GrowX like or reply automatically?", a: "No. Replies and likes from GrowX's AI Creator Studio are only sent when you press the button, and the only direct message GrowX sends is your own welcome to new followers, if you turn on New follower DM." },
    ],
  },
  {
    slug: "how-to-find-your-niche-on-twitter",
    seoTitle: "How to Find Your Niche on Twitter (X): A Simple Method",
    title: "How to Find Your Niche on Twitter (X): A Simple Method to Choose What to Post About",
    description:
      "How to find your niche on Twitter (X): a simple four-step method, niche ideas, how narrow to go and how to test a niche for two weeks first.",
    excerpt:
      "Accounts with a clear niche grow faster because people know what they get when they follow. Here is a simple way to choose yours and test it before you commit.",
    category: "Guides",
    keywords: [
      "how to find your niche on Twitter",
      "Twitter niche ideas",
      "choose a niche on X",
      "niche account Twitter",
      "what to tweet about",
      "grow a niche on X",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2026-11-28",
    readMinutes: 7,
    related: ["how-to-get-more-followers-on-twitter", "tweet-ideas", "personal-branding-on-twitter"],
    sections: [
      {
        id: "why",
        heading: "Why a niche matters on X",
        blocks: [
          p("People follow an account for a reason: they expect more of something they liked. If your last ten posts are about ten different things, a visitor can't tell what they would get by following you. A **niche** answers that question in one glance."),
          p("A niche also makes everything else easier: you know which big accounts to reply to, which [bio](/blog/twitter-bio-ideas) to write, which hashtags matter and which accounts to use as sources for growth."),
          p("If you are torn between two topics, pick the one where you already have stories and results to share. Experience is easier to post about every day than research, and readers can tell the difference. You can always add the second topic later as a neighbouring theme."),
        ],
      },
      {
        id: "method",
        heading: "A four-step method to find your niche",
        blocks: [
          ol(
            "**List what you know.** Write down ten topics you could talk about for an hour: your job, a skill, a hobby, something you are learning.",
            "**Mark what you'd enjoy posting about weekly for a year.** Consistency beats brilliance on X, so boredom kills niches faster than competition.",
            "**Check the audience.** Search each topic on X. Are there active accounts and conversations? Do posts get replies? A topic with no conversation is hard to grow in.",
            "**Find your angle.** Combine a topic with who you are or who you help: \"design for indie founders\", \"personal finance for nurses\", \"learning Japanese after 40\". The combination is what makes you memorable.",
          ),
        ],
      },
      {
        id: "narrow",
        heading: "How narrow should a niche be?",
        blocks: [
          p("Narrow enough that a stranger understands it in one line, broad enough that you can post daily without repeating yourself. \"Marketing\" is too broad; \"Notion templates for therapists\" may be too narrow to post about every day. A useful middle is **one main topic plus one or two neighbouring ones** you mention now and then."),
          p("Your niche can evolve. Many accounts start narrow, grow an audience and widen slowly as followers come to trust them."),
        ],
      },
      {
        id: "ideas",
        heading: "Niche ideas that work well on X",
        blocks: [
          ul(
            "Building in public: products, side projects, revenue and lessons. See [build in public](/blog/build-in-public-on-twitter).",
            "Career and skills: design, writing, programming, sales, recruiting.",
            "Money: investing basics, budgeting, freelancing rates.",
            "Learning journeys: languages, fitness, a new craft, documented week by week.",
            "Local or language communities: your city, your country's tech scene, or creators in your language. See [growing on X in your own language](/blog/grow-on-twitter-in-your-language).",
          ),
        ],
      },
      {
        id: "test",
        heading: "Test a niche in two weeks",
        blocks: [
          ol(
            "Post at least once a day for two weeks about the niche, mixing how-tos, stories and questions.",
            "Reply to five posts a day from bigger accounts in the niche.",
            "Track views, engagement rate and new followers per post.",
            "Keep the niche if posts get more engagement and followers as the weeks go on. Adjust the angle if they don't.",
          ),
          p("The free [engagement rate calculator](/tools/twitter-engagement-rate-calculator) helps you compare posts fairly."),
        ],
      },
      {
        id: "working",
        heading: "Signs your niche is working",
        blocks: [
          ul(
            "Strangers reply with questions or their own experience, not just likes.",
            "New followers' bios match your niche: they are the people you wanted to reach.",
            "Bigger accounts in your niche start to recognise you, reply back or repost you.",
            "You have more post ideas than time, because every conversation gives you another.",
            "Your engagement rate holds steady or rises as your follower count grows.",
          ),
          p("If, after a month, your new followers are a random mix and posts get little response, the topic may be fine but the angle too vague. Make it more specific before you abandon it."),
        ],
      },
      {
        id: "mistakes",
        heading: "Common niche mistakes",
        blocks: [
          ul(
            "**Chasing whatever is trending.** Trends bring views, not followers who stay. Comment on trends only through your niche's lens.",
            "**Copying a big account's niche exactly.** Use your own experience and angle; that is what makes people follow you instead of them.",
            "**Switching every few weeks.** Give a niche at least a month of steady posting before you judge it.",
            "**Hiding the niche.** Put it in your bio, your pinned post and your display name if it fits, so visitors see it in one glance.",
            "**Only posting, never replying.** In a new niche, replies to established accounts are how people find you.",
          ),
        ],
      },
      {
        id: "growx",
        heading: "Grow your niche with GrowX",
        blocks: [
          p("Once you know your niche, GrowX turns it into a routine. Add a few accounts in your niche as **sources**, or press **Find sources for me**, and [smart auto follow](/features/twitter-auto-follow) follows their newest followers, people already interested in your topic. The **AI Reply Assistant** lists fresh posts from big niche accounts to reply early, and **analytics** show which topics within your niche work best. " + TRY),
          { type: "p", text: "Once you know your niche, its best accounts become your sources: [follow the followers of any X account](/features/follow-followers-of-any-account) shows how GrowX follows their newest followers." },
        ],
      },
    ],
    faq: [
      { q: "Do I need a niche to grow on Twitter?", a: "It is not required, but a clear niche makes it much easier for strangers to decide to follow you and for you to find the right people to reply to and follow." },
      { q: "Can I have more than one niche?", a: "Yes, but keep one main topic and one or two neighbouring ones. Too many unrelated topics make it hard for people to know what they get by following." },
      { q: "How long should I test a niche?", a: "Two weeks of daily posting and replying is usually enough to see whether engagement and new followers trend up." },
      { q: "How does GrowX use my niche?", a: "Source accounts in your niche decide who smart auto follow targets, the AI Reply Assistant shows posts from big accounts in your niche, and GrowX AI uses your niche and voice settings when writing." },
    ],
  },
  {
    slug: "how-to-build-a-twitter-follow-list",
    seoTitle: "How to Build a Twitter Follow List and Follow It Safely",
    title: "How to Build a Twitter Follow List (CSV or Pasted) and Follow It Carefully on X",
    description:
      "How to build a list of X (Twitter) accounts worth following, format it as a CSV or plain list, and follow every account at a human pace with GrowX List follow.",
    excerpt:
      "Sometimes you already know exactly who you want to follow: speakers, community members, customers. Here is how to build that list and follow it at a human pace.",
    category: "Guides",
    keywords: [
      "Twitter follow list",
      "follow a list of Twitter accounts",
      "bulk follow from CSV",
      "import usernames to follow",
      "follow list X",
      "list follow tool",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 7,
    related: ["follow-for-follow-twitter", "twitter-lists-guide", "mass-follow-twitter-limits"],
    sections: [
      {
        id: "when",
        heading: "When does a follow list beat auto follow?",
        blocks: [
          p("To build a Twitter follow list, collect handles from a real connection, such as an event, a community or your customers, and keep the list relevant. Save them one per line or in a CSV file, then follow them at a human pace with breaks and daily limits, and stop if X shows a warning."),
          p("Auto follow tools find people for you. A **follow list** is the opposite: you already know who you want to follow, and you want to follow exactly those accounts. Good reasons:"),
          ul(
            "Speakers, sponsors and attendees of an event you went to.",
            "Members of a community, course or mastermind you belong to.",
            "Customers, clients or newsletter readers who shared their handles with you.",
            "People a colleague recommended, or experts you collected while researching a topic.",
          ),
        ],
      },
      {
        id: "build",
        heading: "How to build a good follow list",
        blocks: [
          ol(
            "**Start from a real connection.** An event, a community, your customers. People are more likely to follow back someone they have something in common with.",
            "**Collect handles you are allowed to use**: from public speaker pages, a community's member directory, or handles people gave you themselves.",
            "**Keep it relevant.** Fifty accounts that share your niche beat five hundred random ones.",
            "**Check a few profiles.** Skip accounts that look inactive or unrelated before you follow. Later you can [unfollow accounts that went quiet](/features/unfollow-inactive-twitter-accounts).",
            "**Save the list** as a spreadsheet, a CSV file or a plain text file, one handle per line. If the people already follow you, you can [export your Twitter followers](/features/export-twitter-followers) instead of typing them.",
          ),
          note("X Lists are a different thing: a way to read a group of accounts without following them. See our [X Lists guide](/blog/twitter-lists-guide)."),
        ],
      },
      {
        id: "format",
        heading: "How to format the list",
        blocks: [
          p("GrowX's List follow is forgiving about format. All of these work:"),
          ul(
            "One username per line, with or without the @.",
            "Names separated by spaces, commas or semicolons.",
            "Profile and post links: `x.com/name` and `twitter.com/name/status/1` both become `name`.",
            "A **CSV file** with a column of usernames; GrowX finds the right column.",
            "A pasted post or bio: GrowX takes only its @mentions and profile links, not every word.",
          ),
          p("Duplicates are removed, all-number tokens are skipped because they are usually IDs, and links to pages that aren't accounts are ignored."),
        ],
      },
      {
        id: "follow",
        heading: "How to follow the list at a human pace",
        blocks: [
          p("Following hundreds of accounts in one sitting is exactly the kind of burst X watches for. Spread it out:"),
          ul(
            "Follow at a human pace with random delays and breaks, not as fast as possible.",
            "Respect daily limits. X's Help Center gives a technical limit of 400 follows a day, and after 5,000 follows in total your own ratio decides. A new account should stay far below that. See where you stand with the [follower ratio calculator](/tools/twitter-follower-ratio-calculator).",
            "Stop if X shows any warning, and give it a day.",
            "Engage with the people you follow: reply to a post or two, so the follow means something.",
          ),
          p("More on pacing in [the guide to X's follow limits](/blog/mass-follow-twitter-limits)."),
        ],
      },
      {
        id: "after",
        heading: "After you follow: turn follows into relationships",
        blocks: [
          p("A follow is a light introduction. What happens next decides whether it turns into a follow-back, a conversation or a customer:"),
          ol(
            "**Engage within a few days.** Reply to a recent post with something specific; a like alone is easy to miss.",
            "**Tag people in your notes.** In GrowX's **People** list you can add tags and notes, mark VIPs and see mutuals, so you remember where you met someone.",
            "**Reply early to their new posts.** Add your most important accounts as reply targets or VIPs so their fresh posts show up for you.",
            "**Post for them.** If your list is from an event, share your takeaways and mention the speakers; if it is a community, post about what that community cares about.",
          ),
        ],
      },
      {
        id: "healthy",
        heading: "Keep your following healthy",
        blocks: [
          p("Following a list adds to your following count, and X caps how many accounts you can follow relative to your followers. Every few weeks, check who never followed back or went inactive and tidy up at a careful pace. GrowX **Cleanup** scans for accounts that are not following back or have been inactive for 30 to 365 days, and unfollows the ones you select, up to 30 an hour and 200 a day, re-checking each account first. See the [unfollow tool](/features/twitter-unfollow-tool)."),
        ],
      },
      {
        id: "growx",
        heading: "Follow your list with GrowX List follow",
        blocks: [
          p("[List follow](/features/twitter-list-follow), the first tile in GrowX All Tools, follows exactly the accounts on your list. Open List follow in All Tools, paste the names or upload or drop a CSV or TXT file, and press Start."),
          ul(
            "Same pace presets and safety as the autopilot, and only one of the two runs at a time.",
            "Every account is marked followed, requested (protected accounts), skipped with the reason, or failed. Retry and export any time.",
            "Stop keeps your progress; Start carries on where you left off.",
            "Free: lists of 50 accounts at a time. Premium: lists of up to 5,000.",
          ),
          p(TRY),
          { type: "p", text: "When the list is ready, [bulk follow on Twitter](/features/bulk-follow-twitter) shows how GrowX follows it at a human pace, with a status for every name." },
        ],
      },
    ],
    faq: [
      { q: "Can I follow a list of Twitter accounts from a CSV?", a: "Yes. GrowX List follow accepts a CSV or TXT file (upload or drop it) or pasted names and links, and follows exactly those accounts at your pace." },
      { q: "How many accounts can I follow from a list?", a: "On GrowX's free plan, 50 at a time; on Premium, lists of up to 5,000. Daily caps still apply, so a long list is followed over several days." },
      { q: "Is following a list safe?", a: "By hand and at a normal pace, it is the safest way. With a tool there is always some risk, because X does not allow automated following. A human pace, breaks, daily caps and a stop after any warning lower that risk, but no tool can promise zero risk on X." },
      { q: "What is the difference between an X List and a follow list?", a: "An X List lets you read a group of accounts without following them. A follow list is a set of accounts you actually want to follow." },
    ],
  },
  {
    slug: "grow-on-twitter-in-your-language",
    newer: ["openAi", "aiLanguages", "writeLikeMe", "templateLanguages", "xSchedule"],
    seoTitle: "Growing on X (Twitter) in Your Own Language",
    title: "Growing on X (Twitter) in Your Own Language: A Guide for Non-English Creators",
    description:
      "Growing on X (Twitter) when you post in Spanish, Portuguese, Hindi, Arabic or another language: your audience, timing, hashtags, replies and tools.",
    excerpt:
      "Posting in your own language is an advantage, not a handicap. Here is how to grow on X in Spanish, Portuguese, Hindi, Japanese or any other language.",
    category: "Guides",
    keywords: [
      "grow on Twitter in Spanish",
      "Twitter growth non-English",
      "grow on X in your language",
      "multilingual Twitter account",
      "Twitter growth tool in Spanish",
      "post in two languages on X",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 8,
    related: ["how-to-get-more-followers-on-twitter", "best-time-to-post-on-twitter", "how-to-find-your-niche-on-twitter"],
    sections: [
      {
        id: "advantage",
        heading: "Your language is an advantage",
        blocks: [
          p("Most growth advice is written for English-speaking accounts, so it is easy to assume you have to post in English to grow. Often the opposite is true. In your own language there are fewer accounts competing for attention in your niche, readers feel more connected to someone who writes like them, and you sound like yourself."),
          p("The basics of [growing on X](/blog/how-to-get-more-followers-on-twitter) stay the same in any language. What changes is who you reply to, when you post and how you mix languages."),
        ],
      },
      {
        id: "one-or-two",
        heading: "One language or two?",
        blocks: [
          p("Pick a **main language** and stick to it for most posts, so new visitors know what to expect. Some ways to mix:"),
          ul(
            "**One account, one language**: simplest and usually best for growth.",
            "**Main language plus occasional English** for posts aimed at a global audience, such as a launch or a big milestone.",
            "**Two accounts** if you truly want two audiences, each with its own niche and language.",
          ),
          p("Avoid posting every post twice in two languages on the same account. It doubles your output without helping either audience."),
        ],
      },
      {
        id: "audience",
        heading: "Find the audience that speaks your language",
        blocks: [
          ol(
            "**Search your niche in your language** and note which accounts lead the conversation. These are your reply targets and growth sources.",
            "**Use the hashtags your audience uses**, which are often different from the English ones. Keep to one or two. See our [hashtags guide](/blog/twitter-hashtags-guide).",
            "**Find a group chat in your language** and take part. X closed Communities in May 2026; our [X Communities guide](/blog/x-communities-guide) shows what replaced them.",
            "**Reply early** to the biggest accounts in your language: replies are where new readers discover you.",
          ),
        ],
      },
      {
        id: "timing",
        heading: "Post when your audience is awake",
        blocks: [
          p("Your audience may live in different time zones from you, especially for languages spoken across continents, such as Spanish, Portuguese or Arabic. Generic best-time charts are based on mixed audiences, so build your own: post at different times for two weeks and compare. See [best time to post on Twitter](/blog/best-time-to-post-on-twitter)."),
          p("If your audience is split across regions, find the overlap: a morning post in one region can land in the evening of another. Queue slots make this easy: set them to your readers' best hours and new posts drop into the next free one. On GrowX's free plan, keep your computer on with Chrome open at those times, because it posts from your own browser. With Premium, X itself sends single posts, even when your computer is off."),
        ],
      },
      {
        id: "write",
        heading: "Write naturally, and let readers translate",
        blocks: [
          p("Write the way you speak to your audience, with your own expressions and examples. Readers who prefer another language can use X's own translation option on your posts, so you don't need to translate everything yourself."),
          p("Check character counts carefully: X counts most Chinese, Japanese and Korean characters, and most emoji, as two, so a post in those scripts holds roughly half as many characters as one in a Latin script. The free [tweet character counter](/tools/tweet-character-counter) counts exactly like X."),
        ],
      },
      {
        id: "profile",
        heading: "Make your profile clear in your language",
        blocks: [
          p("Your profile is where a visitor decides to follow, so write it for the audience you want:"),
          ul(
            "**Bio in your main language**, saying who you are and what you post about. Add a short English line only if you want an international audience too. See [Twitter bio ideas](/blog/twitter-bio-ideas).",
            "**A pinned post in your main language** that shows your best work or explains your account.",
            "**A display name people can type**, ideally in the script your audience uses, so they find you in search.",
            "**Location or language hints**, such as your city or country, help local readers recognise you.",
          ),
        ],
      },
      {
        id: "mistakes",
        heading: "Mistakes to avoid",
        blocks: [
          ul(
            "**Switching languages post by post.** Readers who followed for one language get confused and drift away.",
            "**Copying English trends word for word.** Adapt them to what your audience actually talks about, or skip them.",
            "**Following accounts that don't read your language.** Follow-backs and replies come from people who understand your posts, so use sources that post in your language.",
            "**Ignoring time zones.** A great post at 3 a.m. for your audience reaches almost nobody.",
            "**Machine-translating everything into English.** It rarely sounds natural and splits your attention between two audiences.",
          ),
        ],
      },
      {
        id: "growx",
        heading: "GrowX speaks your language too",
        blocks: [
          p(`The extension is available in ${APP_LANGUAGE_COUNT} languages, including Español, Português (Brasil), Français, Deutsch, Türkçe, Русский, العربية, हिन्दी, Bahasa Indonesia, Filipino, Tiếng Việt, ไทย, 日本語, 한국어 and Chinese. It picks your browser's language by itself, Arabic reads right to left, and your own posts are never translated. See the full list in [what's new](/whats-new).`),
          p("Add accounts that post in your language as **sources**, and [smart auto follow](/features/twitter-auto-follow) follows their newest followers: people who read your language and care about your topic. **Best time to post** learns from your own posts and followers, wherever they live."),
        ],
      },
      {
        id: "ai",
        heading: "AI that writes in your language",
        blocks: [
          p(`Since version 2.6.4, [GrowX AI](/features/ai-tweet-writer) (Premium) writes posts and replies in ${AI_LANGUAGE_COUNT} languages. It follows the language of your topic, and it answers a post in the language of that post. You can also pick one language for your posts and another for your replies, which helps when you run one account for two audiences.`),
          p("How it writes depends on the engine you choose:"),
          ul(
            "**On-device AI**, the default, writes English, Spanish, Japanese, German and French itself. For other languages Chrome's own translator helps, on your computer. Read those drafts with extra care, because a translated sentence can sound stiff.",
            "**OpenAI**, with your own API key, writes all of them directly and sounds more natural outside those five.",
          ),
          p("With **Write like me** switched on, GrowX AI also looks at posts you wrote yourself in that language and follows their rhythm and words. That matters more than grammar: slang, short forms and the way your readers joke are hard to guess from the outside."),
          p(`If you would rather write by hand, the 52 free post templates come in ${TEMPLATE_LANGUAGE_COUNT} languages. ` + TRY),
        ],
      },
    ],
    faq: [
      { q: "Can I grow on Twitter without posting in English?", a: "Yes. Posting in your own language often means less competition in your niche and a closer connection with readers. The growth basics, a clear niche, early replies and good timing, work in any language." },
      { q: "Should I post in two languages on one account?", a: "Usually it is better to pick one main language and add occasional posts in a second one, or to run two accounts for two audiences." },
      { q: "Does X count characters differently in some languages?", a: "Yes. Most Chinese, Japanese and Korean characters, and most emoji, count as two characters, so posts in those scripts fit about half as many characters." },
      { q: "Can AI write tweets in my language?", a: `GrowX AI (Premium) writes posts and replies in ${AI_LANGUAGE_COUNT} languages, from Spanish, Portuguese and Arabic to Hindi, Bengali, Indonesian and Swahili. The on-device engine writes five of them itself and uses Chrome's own translator for others; OpenAI with your own key writes them all. Read every draft before you post it.` },
      { q: "Which languages is GrowX available in?", a: "21: English, Spanish, Portuguese (Brazil), French, German, Italian, Dutch, Polish, Turkish, Russian, Ukrainian, Arabic, Hindi, Indonesian, Filipino, Vietnamese, Thai, Japanese, Korean and Chinese (Simplified and Traditional)." },
    ],
  },
];
