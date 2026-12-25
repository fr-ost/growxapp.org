import { BASE_X_ACCOUNT_SLOTS, FEATURE_VERSIONS, PRICES } from "@/config/site-facts";
import type { Block, Post } from "./posts";

/**
 * Round 6 guides (20 Dec 2026): the welcome DM and auto follow back guides for the 2.6.2 and 2.6.3 features, why X API
 * changes broke follow tools, and Circleboom's prices.
 * Rules as in posts.ts: GrowX claims match docs/PRODUCT_FACTS.md (extension v2.6.3). Claims about X and other products
 * come from their own pages, with the date we checked them; nothing is invented.
 */
const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });
const ol = (...items: string[]): Block => ({ type: "ol", items });
const note = (text: string): Block => ({ type: "note", text });

const DATE = "2026-12-20";

/** Circleboom's X (Twitter) plans, read from circleboom.com on this date (the pricing page and the plan data it loads). */
const CB_CHECKED = "20 December 2026";
const CB_PRICING = "https://circleboom.com/twitter-management-tool/plans-and-pricing";

export const round6Posts: Post[] = [
  {
    slug: "auto-dm-new-followers-twitter",
    since: FEATURE_VERSIONS.newFollowerDm.since,
    seoTitle: "How to Auto DM New Followers on Twitter (X)",
    title: "How to Auto DM New Followers on Twitter (X) Without Looking Like Spam",
    description:
      "How to auto DM new followers on Twitter (X) without looking like spam: what to write, how many to send a day, what to avoid and how to set it up for free.",
    excerpt:
      "A welcome DM works when it goes only to people who just followed you, arrives slowly, says something short and asks for nothing. Here is what to write, how many to send and how to set it up.",
    category: "Engage",
    keywords: [
      "auto dm new followers twitter",
      "twitter auto dm",
      "auto dm new followers on x",
      "twitter welcome message for new followers",
      "welcome dm twitter",
      "twitter dm automation",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: DATE,
    readMinutes: 8,
    related: ["twitter-reply-strategy", "how-to-increase-twitter-engagement", "auto-follow-back-twitter"],
    takeaways: [
      "Send a welcome DM only to people who just followed you, never to strangers.",
      "Keep it to two or three sentences with one easy question, and leave links out of the first message.",
      "Go slow: GrowX's free [New follower DM](/features/twitter-auto-dm) sends 20 a day by default, up to 50, and at most 6 an hour.",
      "Answer replies yourself. The welcome only starts the conversation.",
    ],
    sections: [
      {
        id: "answer",
        heading: "How do you auto DM new followers without looking like spam?",
        blocks: [
          p("To **auto DM new followers on Twitter** (X) without looking like spam, send one short, personal welcome to people who just followed you, at a slow pace, with no link and no sales pitch in the first message. GrowX's free [New follower DM](/features/twitter-auto-dm) does this from your own x.com tab: 20 a day by default, up to 50, and never more than 6 an hour."),
          p("The rest of this guide covers why most auto DMs feel like spam, what a good welcome says, how many to send and how to set it up. One rule runs through all of it: a welcome DM is a thank you, not an ad. If it would feel odd to say it to someone who just walked up and said hello, don't send it."),
        ],
      },
      {
        id: "why-spam",
        heading: "Why do most auto DMs feel like spam?",
        blocks: [
          p("Anyone who has been on X for a while has received the same message many times: \"Thanks for the follow! Check out my free course\", followed by a link. It arrives seconds after the follow, it is obviously automatic, and it asks for something before it says anything useful. People learn to ignore these messages, and some report them."),
          ul(
            "**It asks before it gives.** A link, a pitch or a request to repost in the first message makes the DM about you, not about the reader.",
            "**It arrives instantly.** A message a few seconds after a follow tells the reader that no person was involved.",
            "**It goes to strangers.** Cold DMs to people who never followed you are the clearest kind of spam, and X's spam rules are aimed squarely at them.",
            "**Everyone gets the same words.** A message copied to hundreds of people reads like a form letter, and many identical messages are a pattern spam filters look for.",
          ),
          p("A good welcome DM avoids all four. It goes only to people who chose to follow you, it arrives minutes later rather than seconds, it says something short and specific, and it asks for nothing bigger than a reply. That is also what makes it worth sending: a new follower who answers is far more likely to read your posts, reply to them and stay."),
        ],
      },
      {
        id: "what-to-say",
        heading: "What should a welcome DM to new followers say?",
        blocks: [
          p("Keep it to two or three short sentences. Thank them, say in one line what you post about, and ask one easy question they can answer in a few words. Use their first name if you can. A question invites a reply, and a real conversation is worth more than any link."),
          p("Here are three examples you can adapt. In GrowX, {first_name} is filled in with the person's first name:"),
          ul(
            "\"Hi {first_name}, thanks for the follow! I post about design systems for small teams, usually once a day. What are you working on right now?\"",
            "\"Thanks for following, {first_name}. I share what I learn building a SaaS in public, the good weeks and the bad ones. Are you building something too?\"",
            "\"Hey {first_name}, glad you're here. I write short threads on money for freelancers. Is there a topic you'd like me to cover?\"",
          ),
          p("Notice what is missing: no link, no discount code and no \"check out my newsletter\". If someone replies, answer them yourself, in your own words. That is where a welcome DM pays off: you start a conversation with a person who already chose to hear from you. Our [reply strategy guide](/blog/twitter-reply-strategy) covers how to keep conversations like that going in public too."),
          note("Write two or three versions and let them take turns. GrowX saves up to 3 versions of your welcome, so new followers don't all get the same words."),
        ],
      },
      {
        id: "how-many",
        heading: "How many welcome DMs can you send a day?",
        blocks: [
          p("X does not publish a fixed safe number for welcome messages, and it can change its limits without notice. What is clear is that sending many similar messages quickly looks like spam. So the safe approach is slow and capped: a small daily number, a few an hour at most, and gaps of several minutes between messages."),
          p("GrowX's New follower DM uses these defaults, and you can lower them:"),
          {
            type: "table",
            caption: "New follower DM pacing in GrowX (defaults)",
            head: ["Setting", "Default", "Notes"],
            rows: [
              ["Messages a day", "20", "You can raise it to 50 at most"],
              ["Messages an hour", "6 at most", "A fixed cap"],
              ["Delay after the follow", "2 to 8 minutes", "So the welcome never arrives instantly"],
              ["Gap between messages", "4 to 9 minutes", "Random, one message at a time"],
              ["Break", "15 to 30 minutes", "After 5 messages in a row"],
            ],
          },
          p("If X shows an automation warning, GrowX stops sending and Resume waits 6 hours. Any other warning from X pauses it until you resume. If you get more new followers than your daily number, the rest wait their turn, and anyone still waiting after 2 days is skipped, so nobody gets a welcome a week late."),
          p("Start low. On a new or small account, 10 a day is plenty while you see how people respond. Raise the number only if replies are friendly and X has shown no warnings."),
        ],
      },
      {
        id: "set-up",
        heading: "How do you set up New follower DM in GrowX?",
        blocks: [
          p("New follower DM has been in GrowX since version 2.6.2. It is free, and it is off until you turn it on."),
          ol(
            "Install GrowX from the Chrome Web Store and sign in to x.com in the same Chrome profile.",
            "Open **Settings** > **New follower DM** in the GrowX dashboard.",
            "Write your message, up to 1,000 characters. Use {first_name}, {name} or {username} to make it personal, or press **Use an example** to start from a template.",
            "Add up to 2 more versions if you want variety, and check the preview.",
            "Set your daily number (20 by default, 50 at most) and turn it on.",
          ),
          p("From then on, GrowX sends your message to people who follow you after you turned it on. The first check saves who follows you now, so nobody from before gets a message. GrowX looks for new followers every 9 to 12 minutes while Chrome is open and you are signed in to x.com, and it respects your active hours if you set them."),
          p("It skips people you already have a conversation with, people whose messages are closed and, by default, accounts that look like bots. Nobody ever gets two welcome messages. If you also turn on [auto follow back](/features/twitter-auto-follow-back), one check feeds both: GrowX follows the person back first, then your message goes out a few minutes later. Our guide on [how to auto follow back on Twitter](/blog/auto-follow-back-twitter) explains that side."),
        ],
      },
      {
        id: "never",
        heading: "What should you never do with automated DMs?",
        blocks: [
          ul(
            "**Never DM people who didn't follow you.** Cold messages to strangers are spam. GrowX's New follower DM can't do this: it only messages new followers, never a list of accounts.",
            "**Don't put a link in the first message.** GrowX's settings card warns that a link in a first message is what X's spam checks look at hardest. Share links later, if someone asks.",
            "**Don't pitch.** A discount, a course or a \"book a call\" in a welcome reads as an ad, however friendly the rest of the message is.",
            "**Don't ask for reposts or follows.** Asking a new follower for a favour before you have said anything useful is the fastest way to be ignored.",
            "**Don't reply automatically.** Answer replies yourself. GrowX never replies to conversations for you, and replies and likes are only sent when you press the button.",
          ),
          p("Also ask whether a welcome DM fits your account at all. If hundreds of people follow you every day, a capped welcome reaches only some of them, and a clear bio and a good pinned post may do more. If many of your followers look like bots or brands, deal with that first. Our guide on [how to increase Twitter engagement](/blog/how-to-increase-twitter-engagement) covers what builds an audience that actually answers."),
        ],
      },
      {
        id: "risk",
        heading: "Can automated DMs get your account limited?",
        blocks: [
          p("Yes, they can. X makes its own decisions, and no tool can promise zero risk. Sending many similar messages, especially with links, is the pattern most likely to get your messages limited or your account restricted. A low number, a slow pace, a personal message and an audience limited to people who chose to follow you keep that risk small."),
          p("GrowX runs in your own signed-in x.com tab. It never asks for your X password and does not use X OAuth or API keys. Your message and settings stay on your computer, and the emergency stop, Alt+Shift+S, stops everything at once. GrowX is independent and not affiliated with or endorsed by X Corp."),
        ],
      },
    ],
    faq: [
      {
        q: "Is it OK to send an automatic DM to new followers on X?",
        a: "It can be, if it is a short, personal welcome sent only to people who just followed you, at a slow pace and without a link or a pitch. Cold DMs to people who didn't follow you are spam. X makes its own decisions, so no tool can promise zero risk.",
      },
      {
        q: "How many auto DMs can I send per day on Twitter?",
        a: "X does not publish a fixed safe number for welcome messages. GrowX's New follower DM sends 20 a day by default, up to 50, and never more than 6 an hour, with 4 to 9 minutes between messages. Start lower on a new account.",
      },
      {
        q: "Should I put a link in a welcome DM?",
        a: "Not in the first message. A link in a first message is what X's spam checks look at hardest, and it makes the welcome feel like an ad. Ask a question instead, and share links later if someone asks.",
      },
      {
        q: "Is GrowX's New follower DM free?",
        a: "Yes. It has been free since version 2.6.2. It is off until you turn it on in Settings > New follower DM, and it only messages people who follow you after you turn it on.",
      },
      {
        q: "Will GrowX reply to DMs for me?",
        a: "No. GrowX only sends your own welcome to new followers. It never replies to conversations, never sends cold DMs and never messages a list of accounts. You answer replies yourself.",
      },
    ],
  },
  {
    slug: "auto-follow-back-twitter",
    since: FEATURE_VERSIONS.autoFollowBack.since,
    seoTitle: "How to Auto Follow Back on Twitter (X)",
    title: "How to Auto Follow Back on Twitter (X), and When You Should Not",
    description:
      "How to auto follow back on Twitter (X) safely: who to follow back, why to skip bots, how follow-backs count toward your daily follow limit, and setup steps.",
    excerpt:
      "Following back new followers is a friendly habit, but not for everyone and not for every follower. Here is when it helps, when it hurts, and how to do it inside X's follow limits.",
    category: "Guides",
    keywords: [
      "auto follow back twitter",
      "auto follow back on x",
      "follow back new followers automatically",
      "should i follow back everyone on twitter",
      "twitter follow back",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: DATE,
    readMinutes: 8,
    related: ["follow-for-follow-twitter", "mass-follow-twitter-limits", "twitter-follower-ratio"],
    takeaways: [
      "Follow back real people in your niche, not everyone: skip bots, spam and accounts you would never read.",
      "Follow-backs are follows. They count toward the same daily limit as the rest of your follows.",
      "GrowX's free [Auto follow back](/features/twitter-auto-follow-back) follows back new followers one at a time, at most 15 an hour and 50 a day by default, and skips likely bots.",
      "Never follow back and then unfollow later. X treats follow churn as aggressive following.",
    ],
    sections: [
      {
        id: "answer",
        heading: "How do you auto follow back on Twitter (X)?",
        blocks: [
          p("To **auto follow back on Twitter** (X), turn on a tool that follows back people who follow you, one at a time and at a human pace, inside the same daily follow limit as the rest of your follows. Don't follow back everyone: skip bots and spam accounts, and keep the daily number low."),
          p("X has no built-in auto follow back. GrowX added a free [auto follow back](/features/twitter-auto-follow-back) in version 2.6.3. This guide explains when following back helps, when it hurts, how it fits with X's follow limits and how to set it up."),
        ],
      },
      {
        id: "everyone",
        heading: "Should you follow back everyone who follows you?",
        blocks: [
          p("No. Following back is a friendly habit, and on a small account it often starts real conversations. But following back everyone, automatically and forever, has costs:"),
          ul(
            "**Your home feed fills with noise.** Every account you follow can show up in your Following tab. Follow back hundreds of unrelated accounts and the people you actually want to read get buried.",
            "**Bots and spam accounts get a foothold.** Following a spam account back can mean more spam in your replies and messages, and it makes your following list look less chosen to visitors.",
            "**Your follower ratio stops meaning much.** If you follow back everyone, your followers and following stay close to equal, which some visitors read as a follow-for-follow account. Our [follower ratio guide](/blog/twitter-follower-ratio) explains why that matters less than people think.",
            "**It uses up your daily follows.** Every follow-back is a follow, and X limits how many accounts you can follow in a day.",
          ),
          p("So the honest answer is to follow back real people who fit what you post about, and skip the rest. A good auto follow back tool makes that the default instead of something you have to police by hand."),
        ],
      },
      {
        id: "when-not",
        heading: "When should you not use auto follow back?",
        blocks: [
          ul(
            "**You run a brand or a large account.** If thousands of people follow you every week, following them all back turns your feed into noise. Follow back by hand, or not at all.",
            "**You want a curated feed.** If you use your following list to read, follow back only the accounts you would choose anyway.",
            "**Your account attracts a lot of spam.** Adult, crypto and giveaway spam accounts often follow in waves. Bot filters catch the obvious ones, not all of them.",
            "**You are already near X's limits.** If X has told you that you can't follow more accounts, turn follow-backs off until that clears.",
            "**You plan to unfollow later.** Following back now and unfollowing people who don't engage next week is follow churn, which X's rules treat as aggressive following. If you follow back, mean it.",
          ),
          p("For a small or new account in a clear niche, auto follow back usually makes sense. Most new followers are real people interested in the same topic, and following them back is a way to say hello. Our guide to [follow for follow on Twitter](/blog/follow-for-follow-twitter) explains the difference between that and a follow-for-follow trade."),
        ],
      },
      {
        id: "bots",
        heading: "Why skip bots when you follow back?",
        blocks: [
          p("A bot or spam account that follows you usually wants exactly one thing: a follow back, so it looks more real and can reach you later. Following it back adds nothing to your feed and can bring more spam. That is why a follow-back tool should check every new follower before it acts."),
          p("GrowX skips accounts that look like bots by default. It treats an account as a likely bot when it has any of these:"),
          ul("No profile photo.", "No posts.", "An account made this week.", "1,000 or more accounts followed, with 10 or fewer followers."),
          p("It also skips anyone on your never-follow list, accounts you already follow and pending follow requests. These rules catch the obvious cases, not every one, so glance at your new follows now and then. The free [follow back checker](/features/twitter-follow-back-checker) shows who follows you back and who you haven't followed back yet."),
        ],
      },
      {
        id: "limits",
        heading: "How does the daily follow limit work with follow-backs?",
        blocks: [
          p("X limits how many accounts you can follow in a day, and how many you can follow in total, which depends on how many people follow you. Short bursts can be limited too, and X can change these limits without notice. Its help pages also say that separate rules prohibit aggressive following. Our guide to [Twitter follow limits](/blog/mass-follow-twitter-limits) goes into detail."),
          p("The important point is that follow-backs count toward the same limits as every other follow. If your auto follow tool follows 100 people a day and a follow-back tool adds another 50 on top, you are following 150 a day, whatever each tool says on its own."),
          p("That is why in GrowX **every follow-back counts toward your daily follow limit**, the same number the autopilot's pace uses, so the two never add up to more. Auto follow back also has its own caps:"),
          {
            type: "table",
            caption: "Auto follow back pacing in GrowX (defaults)",
            head: ["Setting", "Default"],
            rows: [
              ["Follow-backs a day", "50 (you can set up to 200)"],
              ["Follow-backs an hour", "15 at most"],
              ["Delay after the follow", "1 to 4 minutes"],
              ["Gap between follow-backs", "1 to 3 minutes"],
              ["Break", "10 to 20 minutes after 10 in a row"],
            ],
          },
          p("If X says its daily follow limit is reached, GrowX waits instead of trying again. Each person gets at most 3 tries and is never followed back twice, and anyone still waiting after 7 days is skipped."),
        ],
      },
      {
        id: "set-up",
        heading: "How do you turn on Auto follow back in GrowX?",
        blocks: [
          ol(
            "Install GrowX from the Chrome Web Store and sign in to x.com in the same Chrome profile.",
            "Open **Settings** > **Auto follow back** in the GrowX dashboard.",
            "Leave the bot filter on, and set your daily number (50 by default).",
            "Turn on **Follow back new followers**.",
          ),
          p("Auto follow back is free and off until you turn it on. It only follows back people who follow you after that: the first check saves who follows you now, so nobody from before is followed back. To catch up on older followers, find them with the follow back checker and choose them yourself, for example with [List follow](/features/twitter-list-follow)."),
          p("GrowX looks for new followers every 9 to 12 minutes while Chrome is open and you are signed in to x.com. It respects active hours if you set them, stops on any warning from X until you resume, and stops at once with Alt+Shift+S. If you also want to say hello, [New follower DM](/features/twitter-auto-dm) can send your own welcome a few minutes after the follow-back. See [how to auto DM new followers](/blog/auto-dm-new-followers-twitter) for what to write."),
        ],
      },
      {
        id: "safe",
        heading: "Is auto follow back safe for your account?",
        blocks: [
          p("No tool can promise zero risk, and X makes its own decisions. X's rules prohibit aggressive following and follow churn, such as following people and then unfollowing those who don't follow back. Its [developer guidelines](https://docs.x.com/developer-guidelines) for apps built on its API go further: \"No bulk, aggressive, or automated following.\" GrowX does not use the X API, but X decides what it treats as automation, whatever the tool."),
          p("Following back a modest number of real people who chose to follow you, slowly and within one shared daily limit, is far from bulk following. Keep the daily number low on a new account, never pair follow-backs with mass unfollowing, and stop if X shows a warning. GrowX runs in your own signed-in x.com tab, never asks for your X password and is not affiliated with X Corp."),
        ],
      },
    ],
    faq: [
      {
        q: "Can you auto follow back on Twitter (X)?",
        a: "Yes. X has no built-in auto follow back, but GrowX's free Auto follow back follows back people who follow you after you turn it on, one at a time, 1 to 3 minutes apart, at most 15 an hour and 50 a day by default. Likely bots and your never-follow list are skipped.",
      },
      {
        q: "Should I follow back everyone on Twitter?",
        a: "No. Follow back real people who fit what you post about. Following back bots, spam and unrelated accounts fills your feed with noise and uses up your daily follow limit.",
      },
      {
        q: "Do follow-backs count toward the Twitter follow limit?",
        a: "Yes. A follow-back is a follow, so it counts toward X's limits. In GrowX every follow-back also counts toward your daily follow limit, so auto follow and auto follow back together never go over the number you set.",
      },
      {
        q: "Will GrowX follow back my old followers?",
        a: "No. Auto follow back only follows back people who follow you after you turn it on. To follow back older followers, find them with the follow back checker and choose them yourself, for example with List follow.",
      },
      {
        q: "Is GrowX's auto follow back free?",
        a: "Yes, since version 2.6.3. It is off until you turn it on in Settings > Auto follow back.",
      },
    ],
  },
  {
    slug: "why-twitter-auto-follow-tools-broke",
    seoTitle: "Why Twitter Auto Follow Tools Stopped Working",
    title: "Why Most Twitter Auto Follow Tools Stopped Working in 2026",
    description:
      "Why most Twitter auto follow tools stopped working: X removed follow endpoints from its self-serve API in 2025 and 2026. What changed, when, and what to check.",
    excerpt:
      "X took following out of its free API in August 2025 and out of every self-serve plan in April 2026. Here is the timeline with sources, why browser extensions were not affected, and what to check in any follow tool.",
    category: "Insights",
    keywords: [
      "twitter auto follow tools stopped working",
      "x api follow endpoint removed",
      "x api pricing 2026",
      "twitter api changes 2026",
      "why auto follow stopped working",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: DATE,
    readMinutes: 8,
    related: ["mass-follow-twitter-limits", "best-twitter-growth-tools", "auto-follow-back-twitter"],
    takeaways: [
      "X removed the follow and like endpoints from its free API tier on 22 August 2025.",
      "On 16 April 2026 it announced their removal from every self-serve tier, unfollowing included, from 20 April.",
      "Browser extensions that work in your own x.com tab don't use the API, so those changes don't apply, but X's rules on aggressive following still do.",
      "Before you trust a follow tool, check how it connects, its default pace and that it never asks for your password.",
    ],
    sections: [
      {
        id: "answer",
        heading: "Why did Twitter auto follow tools stop working?",
        blocks: [
          p("Most **Twitter auto follow tools stopped working** because X took following out of its developer API. In August 2025 X removed the follow and like endpoints from its free API tier, and in April 2026 it announced their removal from every self-serve tier, so tools that followed people through those plans lost that ability."),
          p("This guide sets out what changed and when, with links to X's own announcements, why browser extensions that work in your own x.com tab were not affected, and what to check before you trust any follow tool today. We checked every source below on 20 December 2026."),
        ],
      },
      {
        id: "timeline",
        heading: "What changed in the X API, and when?",
        blocks: [
          p("The X API is the official way for outside apps to read and write on X. X has changed its plans and prices several times since 2023. These are the changes that matter for follow tools:"),
          {
            type: "table",
            caption: "X API changes that affected follow tools (sources checked 20 December 2026)",
            head: ["Date", "What changed", "Source"],
            rows: [
              ["22 Aug 2025", "The follow and like endpoints are removed from the Free tier. X said the aim was \"to limit opportunities for automated or inauthentic behaviors\".", "[X Developer Community](https://devcommunity.x.com/t/update-to-x-api-free-tier-removal-of-like-and-follow-endpoints/247646)"],
              ["20 Oct 2025", "A pay-per-use pilot starts. The subscriptions at the time: Free $0, Basic $200 a month, Pro $5,000 a month.", "[X Developer Community](https://devcommunity.x.com/t/announcing-the-x-api-pay-per-use-pricing-pilot/250253)"],
              ["6 Feb 2026", "Pay-per-use launches for everyone. Basic and Pro remain available.", "[X Developer Community](https://devcommunity.x.com/t/announcing-the-launch-of-x-api-pay-per-use-pricing/256476)"],
              ["16 Apr 2026", "X announces that \"Following, Likes, and Quote-Posts via API Writes will be removed for all self-serve tiers\" from 20 April, unfollowing included. Writing a post goes from $0.01 to $0.015.", "[X Developer Community](https://devcommunity.x.com/t/x-api-pricing-update-owned-reads-now-0-001-other-changes-effective-april-20-2026/263025)"],
            ],
          },
          p("The April change did not land on the day. On 21 April a developer on the Pro tier reported that follow calls still worked, and X staff replied that a \"slight delay\" had come up but that the changes were \"still planned to take place\". X has not published the exact day the removal took effect. The direction is clear, though: following through the self-serve API is gone."),
          p("Today X's [API pricing page](https://docs.x.com/x-api/getting-started/pricing) describes pay-per-use plans capped at 3 million post reads a month, and sends larger users to Enterprise, which is priced by custom contract."),
        ],
      },
      {
        id: "why-broke",
        heading: "Why did that break so many follow tools?",
        blocks: [
          p("Most web-based follow tools worked the same way. You signed in with X and pressed Authorize app, which let the tool act for you through the API. The tool's servers then followed and unfollowed accounts on your behalf. When X removed the follow endpoint from a plan, every tool on that plan lost the ability to follow, whatever its own website still said."),
          p("Price mattered too. Under pay-per-use every request costs money; X's October 2025 pilot priced creating a user interaction at $0.015 per request. Some tools dropped X entirely. The automation platform Make [discontinued its X integration](https://help.make.com/x-formerly-twitter-app-integration-discontinued) in 2025 \"due to X's API policy requirements and pricing\", and the scheduler HeyOrca [removed X on 6 April 2026](https://help.heyorca.com/en/articles/13863296-x-formerly-twitter-integration-discontinuation) after it \"saw a steep price increase\". Neither was a follow tool, but both show how API costs pushed tools away from X."),
          p("The April announcement covers self-serve tiers only and does not mention Enterprise. Circleboom, for example, calls itself an Official X Enterprise Developer and still listed auto follow on its paid plans when we checked on 20 December 2026. Our [Circleboom pricing guide](/blog/circleboom-pricing) has the details."),
          p("We found no announcement from a named follow tool saying it removed auto follow because of these changes, so we don't name any here. If a tool you used stopped following people in 2025 or 2026, the API changes above are the likely reason. Ask the tool to be sure."),
        ],
      },
      {
        id: "extensions",
        heading: "Why do browser extensions still work?",
        blocks: [
          p("Browser extensions such as GrowX don't use the X API at all. They work inside the x.com page you are already signed in to, and press the same Follow button you would press yourself, in your own browser. There is no API plan to lose and no price per request, so the API changes above don't apply to them."),
          p("That comes with trade-offs:"),
          ul(
            "**Your browser has to be open.** An extension only runs while the browser is open and you are signed in to x.com. Web tools with API access can work while your computer is off.",
            "**It runs at a person's pace.** Pressing buttons in a real page is slower than calling an API. That is good for safety, but it means fewer actions an hour.",
            "**It depends on X's web page.** When X changes its page, an extension may need an update. GrowX 2.5.1, for example, was an update for a change on x.com.",
            "**No password and no app permission.** Because it uses your existing session, a good extension never asks for your X password and doesn't need you to authorize an app.",
          ),
          p("What an extension does not do is put you outside X's rules. X's rules on spam and platform manipulation apply to your account, whatever tool you use. Its [developer guidelines](https://docs.x.com/developer-guidelines) say \"No bulk, aggressive, or automated following\" for apps built on the API, and X's [2017 policy on aggressive following](https://devcommunity.x.com/t/policy-clarification-aggressive-following-and-inorganic-following-behavior/92769) gives an example of what not to do: \"following 100 users, waiting 24 hours, then unfollowing the users who haven't followed you back\". An extension that follows hundreds of accounts an hour is as risky as any API tool that did the same."),
        ],
      },
      {
        id: "check",
        heading: "What should you check before you use a follow tool in 2026?",
        blocks: [
          ol(
            "**How does it connect?** If it asks you to authorize an X app, it uses the API: check that its plan includes following today, not just in an old blog post. If it runs in your browser, check that it has been updated recently.",
            "**Does it ask for your X password?** Never give it. Neither API tools nor extensions need it.",
            "**What pace does it use by default?** Look for a slow default, hourly and daily caps, random delays and breaks. GrowX's free Slow pace aims for about 100 follows a day.",
            "**Does it stop when X warns you?** A good tool backs off after a warning and stops completely if you are locked or signed out, instead of clicking through.",
            "**Does it churn?** Avoid tools built around following people and unfollowing everyone who doesn't follow back within a day or two. That is the aggressive following X's policy describes.",
            "**Does it promise numbers?** \"1,000 followers a week\" is a red flag. No tool can promise results or zero risk.",
            "**When were its facts checked?** X changed its API several times in one year. A review or comparison without a date may be out of date.",
          ),
          p("Our [Twitter follow limits guide](/blog/mass-follow-twitter-limits) explains how X's daily and total follow limits work, and our list of the [best Twitter growth tools](/blog/best-twitter-growth-tools) compares the main options with the date we checked them."),
        ],
      },
      {
        id: "growx",
        heading: "How does GrowX follow people without the X API?",
        blocks: [
          p("GrowX's [smart auto follow](/features/twitter-auto-follow) runs in your own signed-in x.com tab in Chrome. It follows the newest followers of accounts in your niche, one at a time, with random delays, breaks, hourly and daily caps, a slow-down after any X warning and an emergency stop (Alt+Shift+S). It never asks for your X password and does not use X OAuth or API keys."),
          p("The free plan includes auto follow at the Slow pace, about 100 a day. Since version 2.6.3 a free [auto follow back](/features/twitter-auto-follow-back) can also follow back new followers, inside the same daily limit. GrowX is independent and not affiliated with X Corp, and like every tool, it cannot promise zero risk."),
        ],
      },
    ],
    faq: [
      {
        q: "Did X remove the follow endpoint from its API?",
        a: "Yes. X removed the follow and like endpoints from the Free tier on 22 August 2025, and on 16 April 2026 announced that following, likes and quote posts would be removed from all self-serve tiers from 20 April 2026, unfollowing included. X later said the rollout had a slight delay.",
      },
      {
        q: "How much does the X API cost in 2026?",
        a: "X's pricing page describes pay-per-use plans, capped at 3 million post reads a month, with Enterprise priced by custom contract. Before pay-per-use, Basic cost $200 a month and Pro $5,000 a month, according to X's October 2025 announcement.",
      },
      {
        q: "Do auto follow Chrome extensions still work?",
        a: "Extensions that work in your own signed-in x.com tab don't use the X API, so the API changes don't affect them. X's rules still apply: aggressive or bulk following can get any account limited, whatever the tool.",
      },
      {
        q: "Is automated following against X's rules?",
        a: "X's rules prohibit aggressive following and follow churn, and its developer guidelines for API apps say \"No bulk, aggressive, or automated following.\" A slow, capped pace is far from bulk following, but X makes its own decisions and no tool can promise zero risk.",
      },
    ],
  },
  {
    slug: "circleboom-pricing",
    seoTitle: "Circleboom Pricing in 2026: Every Plan Explained",
    title: "Circleboom Pricing in 2026: Every Plan Explained",
    description:
      "Circleboom pricing in 2026: every X (Twitter) plan from Free to Elite, what each includes, what costs extra, and cheaper options. Checked on circleboom.com.",
    excerpt:
      "Circleboom's X plans run from a free preview to Elite at $99.99 a month. Here is every plan and price as shown on circleboom.com on 20 December 2026, what costs extra, and which plan fits which account.",
    category: "Insights",
    keywords: ["circleboom pricing", "circleboom price", "circleboom plans", "circleboom free plan", "circleboom cost", "circleboom alternative", "GrowX"],
    datePublished: DATE,
    dateModified: DATE,
    readMinutes: 8,
    related: ["best-twitter-growth-tools", "who-unfollowed-me-on-twitter", "unfollow-inactive-accounts-twitter"],
    takeaways: [
      `Circleboom's X plans start at $12.99 a month billed yearly (Limited) and $23.99 a month billed yearly (Pro), as shown on ${CB_CHECKED}.`,
      "Every paid plan covers one X account, and the plan you need depends on your follower count.",
      "Scheduling, deletion and exports are add-ons on Pro and higher, and Circleboom Publish is a separate product.",
      "For Pro, yearly billing costs about a third less than 12 monthly payments.",
    ],
    sections: [
      {
        id: "answer",
        heading: "How much does Circleboom cost in 2026?",
        blocks: [
          p(`**Circleboom pricing** for X (Twitter) starts at $12.99 a month billed yearly for the Limited plan, which is mainly for deleting tweets, and at $23.99 a month billed yearly for Pro, the first plan with unfollower tracking and follow tools. Every paid plan covers one X account. We checked these prices on circleboom.com on ${CB_CHECKED}.`),
          p(`Below is every plan, what each includes, what costs extra and which plan fits which account, followed by a fair look at cheaper options. Prices are in US dollars as shown on [Circleboom's pricing page](${CB_PRICING}). Circleboom changes its offers often, so check that page before you buy.`),
        ],
      },
      {
        id: "plans",
        heading: "What does each Circleboom plan cost?",
        blocks: [
          {
            type: "table",
            caption: `Circleboom X (Twitter) plans, as shown on circleboom.com on ${CB_CHECKED}`,
            head: ["Plan", "For accounts with", "Billed monthly", "Billed yearly"],
            rows: [
              ["Free", "One profile (a preview)", "$0", "$0"],
              ["Limited", "Any number of followers", "$29.99 a month", "$12.99 a month ($155.88 a year)"],
              ["Pro", "Up to 25,000 followers", "$35.99 a month", "$23.99 a month ($287.91 a year)"],
              ["Plus", "Up to 100,000 followers", "$44.24 a month", "$29.99 a month ($359.91 a year)"],
              ["Premium", "Up to 300,000 followers", "$52.49 a month", "$35.24 a month ($422.91 a year)"],
              ["Elite", "Up to 3,000,000 followers", "Not offered", "$99.99 a month ($1,199.88 a year)"],
            ],
          },
          p("When we checked, the page took 25% off Pro, Plus and Premium and showed the full price struck through: Pro at $47.99 monthly or $31.99 a month yearly, Plus at $58.99 or $39.99, and Premium at $69.99 or $46.99. Limited and Elite had no discount. The page headline read \"Use Circleboom Twitter up to 6 months free with the Annual Plan\". Offers like these change, so the price you see may differ."),
        ],
      },
      {
        id: "included",
        heading: "What does each Circleboom plan include?",
        blocks: [
          ul(
            "**Free:** there is no Free card on the pricing page, only Try Demo/Free buttons. Circleboom's help pages say the free plan lets you preview its features for one X profile: everything except Analytics, Whitelist and Blacklist, with Circle and Search lists limited to 20 results.",
            "**Limited:** made for deleting tweets, likes, bookmarks and DMs, plus Circleboom's X Post Planner and AI Writer. The card says the AI Writer group is included free during the first invoice period.",
            "**Pro:** the plan Circleboom marks Most Popular. It adds who unfollowed and followed you, not following back, an unfollower alert, fake, bot and inactive account detection, follow and unfollow, audience demographics with a location map, account search (10 searches a month), auto follow of accounts from matching tweets and 5,000 giveaway tokens.",
            "**Plus:** the Pro list for accounts with up to 100,000 followers and 30 searches a month, but without Who Unfollowed / Followed Me.",
            "**Premium:** the same for accounts with up to 300,000 followers, with 150 searches a month.",
            "**Elite:** for accounts with up to 3,000,000 followers, yearly only. It has no Not Following Back and no Who Unfollowed.",
          ),
          p("The follower limits matter. Circleboom's footnotes say Who Followed / Unfollowed Me works only up to 25,000 followers, and Not Following Back only up to 300,000. So the plan you need depends as much on your follower count as on the features you want."),
          p("Two things no plan listed when we checked: a welcome DM for new followers and an automatic follow back. Circleboom's blog describes following back new followers as something you do yourself, by ticking accounts in a list and pressing Follow."),
        ],
      },
      {
        id: "extras",
        heading: "What costs extra on Circleboom?",
        blocks: [
          p("Several things are add-ons on top of a plan:"),
          ul(
            "**The X AI Writer for Creators group** (AI Writer, queue, bulk scheduling, auto retweet, cross-posting, and post and video engagement analytics) is marked Available with Add-ons on Pro and higher. The Pro, Plus and Premium cards also mention a bundle offer with X Post Planner.",
            "**Tweet, like and DM deletion, exports and the competitor report** are add-ons on Pro and higher.",
            "**Unfollower Alert:** $1.99 a month.",
            "**Export tokens:** from $89 for 20,000 to $1,395 for 500,000.",
            "**Search tokens:** from $3.99 for 10 to $24.99 for 250.",
            "**More X accounts:** each paid plan covers one X account by default; more are sold as add-ons, with no price shown on the pricing page.",
          ),
          p("Circleboom Publish, its scheduler for 10 social networks, is a separate product with its own prices: Pro at $24.99 a month billed yearly or $29.99 monthly for 5 accounts, Premium at $34.99 or $44.99 for 10, Business at $79.99 or $89.99 for 30 and Enterprise at $209.99 or $249.99 for 100. It also has a free plan."),
        ],
      },
      {
        id: "billing",
        heading: "Is monthly or yearly billing cheaper?",
        blocks: [
          p("Yearly is much cheaper if you will use Circleboom all year. At the prices we saw, 12 monthly payments for Pro come to $431.88, against $287.91 billed yearly, about a third less. For Limited, 12 monthly payments come to $359.88, against $155.88 billed yearly. Elite is sold yearly only."),
          p("Monthly billing makes sense if you need Circleboom for one job, such as a one-off cleanup of non-followers or old tweets, and plan to cancel after a month or two. Check how cancellation works on your account page before you rely on that."),
        ],
      },
      {
        id: "which",
        heading: "Which Circleboom plan should you choose?",
        blocks: [
          ul(
            "**You only want to delete old tweets or likes:** Limited.",
            "**You have fewer than 25,000 followers and want unfollower tracking and cleanup:** Pro.",
            "**You have 25,000 to 300,000 followers:** Plus or Premium, by follower count. Remember that Who Unfollowed stops working above 25,000.",
            "**You manage several social networks:** Circleboom Publish, priced separately.",
            "**You manage several X accounts:** budget for one plan per account, or ask Circleboom for the account add-on price.",
          ),
        ],
      },
      {
        id: "worth-it",
        heading: "Is Circleboom worth the price?",
        blocks: [
          p("It depends on your account and on which job you need done. Circleboom is a long-running web tool with a wide set of features, and for some accounts the price is easy to justify. For others, much of what they pay for goes unused."),
          ul(
            "**Worth it if** you manage X from a phone or a work computer where you can't install extensions, if you need posts to go out while your computer is off, or if you also schedule for Instagram, LinkedIn and other networks through Publish.",
            "**Worth it if** you want a long audit of an account with a large following and are happy to pay for search and export tokens as you go.",
            "**Less worth it if** you have fewer than a few thousand followers and mainly want to see who unfollowed you and clean up non-followers. Free tools and cheaper extensions cover that.",
            "**Less worth it if** you need several X accounts, because each paid plan covers one, and extra accounts cost more on top.",
          ),
          p("Whatever you choose, start with the free preview or the shortest billing period, and check that the feature you need is in your plan and not an add-on before you pay for a year."),
        ],
      },
      {
        id: "cheaper",
        heading: "Are there cheaper alternatives to Circleboom?",
        blocks: [
          p("Yes, depending on what you need. Circleboom has real strengths: it is a web app that also works on a phone, it can post while your computer is off, it calls itself an Official X Enterprise Developer, and Publish covers 10 networks. If you need those, the price may be worth it."),
          p(`If you mainly want unfollower tracking, cleanup of non-followers, auto follow and scheduling for X, a browser extension can cost much less. GrowX, which we make, has a free plan forever that includes the [unfollow tool](/features/twitter-unfollow-tool) (up to 200 unfollows per run), who unfollowed you with 7 days of history, auto follow at the Slow pace and scheduling with up to 10 posts waiting. Premium costs ${PRICES.monthly} for 30 days, ${PRICES.yearly} a year or ${PRICES.lifetime} once for lifetime, with a ${PRICES.trialDays}-day free trial and no credit card.`),
          p(`The trade-offs are real too. GrowX needs desktop Chrome open on your computer, because it works in your own signed-in x.com tab. It can't post while your computer is off, and it has no phone app. Every GrowX account links ${BASE_X_ACCOUNT_SLOTS} X accounts for free. Our [GrowX vs Circleboom comparison](/alternatives/circleboom) sets out the differences side by side, with the date each fact was checked.`),
        ],
      },
    ],
    faq: [
      {
        q: "How much is Circleboom per month?",
        a: `On ${CB_CHECKED}, Circleboom's X plans cost $29.99 monthly or $12.99 a month billed yearly for Limited, and $35.99 monthly or $23.99 a month billed yearly for Pro, with Plus, Premium and Elite above that. Check circleboom.com for current prices.`,
      },
      {
        q: "Does Circleboom have a free plan?",
        a: "Yes, a free preview for one X profile. Circleboom's help pages say it includes everything except Analytics, Whitelist and Blacklist, with Circle and Search lists limited to 20 results. There is no Free card on the pricing page itself.",
      },
      {
        q: "How many X accounts does a Circleboom plan cover?",
        a: "One. Circleboom's help pages say each paid plan covers one X account by default, and more accounts can be added by buying add-ons. The pricing page shows no price for extra accounts.",
      },
      {
        q: "Is there a cheaper alternative to Circleboom?",
        a: `For X alone, yes. GrowX has a free plan forever and Premium from ${PRICES.monthly} for 30 days, but it needs desktop Chrome open and can't post while your computer is off. Our GrowX vs Circleboom page compares the two side by side.`,
      },
      {
        q: "Does Circleboom auto follow back new followers?",
        a: `Not automatically, as of ${CB_CHECKED}. Its blog describes following back new followers as something you do yourself, by choosing accounts from a list. Its Pro and higher plans do include auto follow of accounts from matching tweets.`,
      },
    ],
  },
];
