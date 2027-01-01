import { ANY_BROWSER, BASE_X_ACCOUNT_SLOTS, FEATURE_VERSIONS, PRICES } from "@/config/site-facts";
import { CIRCLEBOOM } from "./circleboom-facts";
import { longDate } from "./compare-shared";
import type { Block, Post } from "./posts";

/**
 * Round 6 guides (20 Dec 2026, the first three rewritten on 25 Dec 2026 so they don't repeat the feature pages): the welcome DM and auto follow back guides for the 2.6.2 and 2.6.3 features, why X API
 * changes broke follow tools, and Circleboom's prices.
 * Rules as in posts.ts: GrowX claims match docs/PRODUCT_FACTS.md (extension v2.6.3). Claims about X and other products
 * come from their own pages, with the date we checked them; nothing is invented.
 */
const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });
const ol = (...items: string[]): Block => ({ type: "ol", items });

const DATE = "2026-12-20";

/** Circleboom's X (Twitter) plans: every price and the date come from circleboom-facts.ts. */
const CB = CIRCLEBOOM;
const CB_CHECKED = longDate(CB.checked);

export const round6Posts: Post[] = [
  {
    slug: "auto-dm-new-followers-twitter",
    since: FEATURE_VERSIONS.newFollowerDm.since,
    seoTitle: "How to Auto DM New Followers on Twitter (X)",
    title: "How to Auto DM New Followers on Twitter (X) Without Looking Like Spam",
    description:
      "How to auto DM new followers on Twitter (X) without looking like spam: 8 welcome messages to copy, what X's rules say, and how to do it by hand in 5 minutes.",
    excerpt:
      "Eight welcome messages you can copy, an honest look at what X's rules say about automatic ones, and a five-minute routine for saying hello by hand.",
    category: "Engage",
    keywords: [
      "auto dm new followers twitter",
      "twitter auto dm",
      "auto dm new followers on x",
      "twitter welcome message for new followers",
      "welcome dm twitter",
      "twitter dm automation",
      "welcome message for new followers",
      "GrowX",
    ],
    datePublished: DATE,
    dateModified: "2026-12-25",
    readMinutes: 7,
    related: ["twitter-reply-strategy", "how-to-increase-twitter-engagement", "auto-follow-back-twitter"],
    takeaways: [
      "Send a welcome only to people who just followed you: thank them, say what you post about, ask one easy question. No link.",
      "X's guidelines for apps don't allow automatic welcome DMs, so writing by hand is the safest way, and no tool can promise zero risk.",
      "Up to about ten real new followers a day, you can do it by hand in five minutes.",
      "Answer replies yourself. The welcome only starts the conversation.",
    ],
    sections: [
      {
        id: "answer",
        heading: "How do you auto DM new followers without looking like spam?",
        blocks: [
          p("To **auto DM new followers on Twitter** (X) without looking like spam, send one short, personal welcome to people who just followed you, slowly, with one question and no link. You can do it by hand, or with a tool such as GrowX's free [New follower DM](/features/twitter-auto-dm). Know the risk first: X's guidelines for apps don't allow automatic welcome messages."),
          p("This guide gives you eight messages to copy, a five-minute routine for doing it by hand, and an honest look at the rules. One idea runs through all of it: a welcome DM is a thank you, not an ad. If you wouldn't say it to someone who just walked up and said hello, don't send it."),
        ],
      },
      {
        id: "rules",
        heading: "Does X allow automatic welcome DMs?",
        blocks: [
          p("Not for apps built on its API. X's [developer guidelines](https://docs.x.com/developer-guidelines) list welcome messages to new followers as \"Not allowed\" when they are automated, because X counts them \"as unsolicited contact, even though they followed you\". We read the page on 25 December 2026. It names three alternatives:"),
          ul(
            "**A pinned post** that welcomes new followers and says what they will get.",
            "**A bio** with a short introduction and one link.",
            "**An automatic reply** only after someone has sent you a DM first.",
          ),
          p("Browser extensions such as GrowX don't use that API, but X decides what it treats as automation on its site, whatever the tool. So writing by hand is the safest way to send a welcome. A small number, a slow pace and a personal message make trouble less likely. They don't remove the risk, and no tool can promise that."),
        ],
      },
      {
        id: "messages",
        heading: "8 welcome messages for new followers, ready to copy",
        blocks: [
          p("Swap the topic for your own and keep the question. {first_name} is the person's first name: type it yourself, or let your tool fill it in."),
          ol(
            "**The simple hello:** \"Hi {first_name}, thanks for the follow! I post about home cooking most days. What do you cook most often?\"",
            "**For a freelancer:** \"Thanks for following, {first_name}. I share what I learn from client work, good and bad. Do you freelance too?\"",
            "**For someone building a product:** \"Hey {first_name}, glad you're here. I'm building a small app in public and post every step. Are you working on something?\"",
            "**For a writer or creator:** \"Hi {first_name}, thank you for the follow. I write short threads about history. Is there a time or place you'd like to read about?\"",
            "**For a small shop:** \"Thanks for the follow, {first_name}! We make candles by hand and post from the workshop. What scent should we try next?\"",
            "**For a local account:** \"Hi {first_name}, thanks for following. We post about what's on in town each week. Do you live nearby?\"",
            "**When you want to learn what people need:** \"Welcome, {first_name}! Quick question so I can post better things: what made you follow?\"",
            "**For a very short welcome:** \"Thanks for the follow, {first_name}. If you ever have a question about running, just ask me here.\"",
          ),
          p("Notice what is missing: no link, no discount code, no \"check out my newsletter\". Each message says thanks, says what you post about and gives the person an easy way to answer. Write two or three versions and take turns, so new followers don't all get the same words."),
        ],
      },
      {
        id: "by-hand",
        heading: "How do you welcome new followers by hand?",
        blocks: [
          p("If you get up to about ten real new followers a day, you don't need a tool. This takes five minutes:"),
          ol(
            "Open your notifications once a day and look at who followed you.",
            "Open the profile. Skip accounts with no photo, no posts or a feed full of links.",
            "Read their last post. If you can, use one detail from it in your message. That is the one thing no tool does as well as you.",
            "Paste your welcome, add the detail and send it. If their messages are closed, reply to one of their posts instead.",
            "Stop at ten. The point is a few real conversations, not a finished list.",
          ),
          p("Can't get to everyone? A good pinned post welcomes all of them at once. Here are [pinned tweet ideas](/blog/pinned-tweet-ideas) to start from."),
        ],
      },
      {
        id: "with-a-tool",
        heading: "When does a tool make sense, and what should it do?",
        blocks: [
          p("A tool helps when real people follow you every day and you keep forgetting to say hello. Whichever one you choose, check five things:"),
          ul(
            "It messages only people who followed you after you turned it on, never a list of strangers.",
            "It waits a few minutes after the follow and leaves minutes, not seconds, between messages.",
            "It has a low daily number that you can make lower.",
            "It stops when X shows a warning.",
            "It never asks for your X password.",
          ),
          p("GrowX's [New follower DM](/features/twitter-auto-dm) is built that way, and it is free. The feature page lists its pace, its limits and the setup. Start with fewer messages a day than the default, and turn it off if X shows any warning."),
        ],
      },
      {
        id: "how-many",
        heading: "How many welcome DMs can you send a day?",
        blocks: [
          p("X does not publish a safe number for welcome messages, and it can change its limits without notice. Many similar messages in a short time are what spam looks like, so think small: about ten a day on a new or small account, spread over the day. More messages don't make a better account. More answers do."),
          p("Send the welcome on the same day, or not at all. A thank you that arrives a week late reads like a campaign."),
        ],
      },
      {
        id: "why-spam",
        heading: "Why do most auto DMs feel like spam?",
        blocks: [
          p("You have probably had this one: \"Thanks for the follow! Check out my free course\", with a link, seconds after you pressed Follow. It fails for four reasons, and you can avoid all of them:"),
          ul(
            "**It asks before it gives.** A link, a pitch or a request to repost makes the message about you.",
            "**It arrives at once.** Nobody types that fast, so the reader knows that no person was involved.",
            "**Everyone gets the same words.** It reads like a form letter, and identical messages are easy for spam filters to spot.",
            "**It goes to strangers.** Cold DMs to people who never followed you are plain spam. Never send them.",
          ),
        ],
      },
      {
        id: "answers",
        heading: "What should you do when someone answers?",
        blocks: [
          p("Answer yourself, the same day, in your own words. This is the part that turns a follower into a reader."),
          ul(
            "**Ask one more question** about what they told you, then stop. It's a chat, not an interview.",
            "**Follow the conversation into public.** Reply to one of their next posts. Our [reply guy strategy](/blog/twitter-reply-strategy) shows how to keep that going.",
            "**Share a link only if they ask** for something it answers.",
            "**Write down the questions you hear twice.** They are your next posts.",
            "**No answer? Leave it.** Never send a second message.",
          ),
          p("Then look back after two weeks. If fewer than a handful of people answered, change the question or drop the DM. A better pinned post may do more for you, and our guide on [how to increase Twitter engagement](/blog/how-to-increase-twitter-engagement) has other ways to start conversations."),
        ],
      },
    ],
    faq: [
      {
        q: "Is it OK to send an automatic DM to new followers on X?",
        a: "X's [developer guidelines](https://docs.x.com/developer-guidelines) say no for apps built on its API: they count automatic welcome messages as unsolicited contact. Writing by hand is the safest way. If you use a tool, keep it slow, personal and free of links, and stop at any warning. No tool can promise zero risk.",
      },
      {
        q: "What should I write in a welcome DM on Twitter?",
        a: "Two or three short sentences: thank the person, say what you post about and ask one easy question. Leave out links, offers and requests.",
      },
      {
        q: "How many auto DMs can I send per day on Twitter?",
        a: "X does not publish a safe number for welcome messages. Start with about ten a day, spread out, and go lower on a new account.",
      },
      {
        q: "Should I put a link in a welcome DM?",
        a: "Not in the first message. A link makes the welcome feel like an ad and is a common sign of spam. Ask a question instead, and share the link later if someone asks.",
      },
      {
        q: "What can I use instead of a welcome DM?",
        a: "A pinned post that welcomes new followers, or a bio that says what you post and links to one place. X suggests both in its guidelines, and they reach every visitor without sending anything.",
      },
    ],
  },
  {
    slug: "auto-follow-back-twitter",
    since: FEATURE_VERSIONS.autoFollowBack.since,
    seoTitle: "How to Auto Follow Back on Twitter (X)",
    title: "How to Auto Follow Back on Twitter (X), and When You Should Not",
    description:
      "How to auto follow back on Twitter (X) safely: a simple table of who to follow back and who to skip, how to do it by hand, and when a tool is worth it.",
    excerpt:
      "Following back is a friendly habit, but not every follower deserves it. Here is a simple table of who to follow back and who to skip, by hand or with a tool.",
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
    dateModified: "2026-12-25",
    readMinutes: 7,
    related: ["follow-for-follow-twitter", "mass-follow-twitter-limits", "twitter-follower-ratio"],
    takeaways: [
      "Follow back real people in your niche, not everyone: skip bots, spam and accounts you would never read.",
      "Follow-backs are follows. They count toward the same daily limit as the rest of your follows.",
      "With fewer than about 20 new followers a day, five minutes by hand is enough and is the safest way.",
      "Never follow back and then unfollow later. X treats follow churn as aggressive following.",
    ],
    sections: [
      {
        id: "answer",
        heading: "How do you auto follow back on Twitter (X)?",
        blocks: [
          p("To **auto follow back on Twitter** (X), use a tool that follows back people who follow you, one at a time, slowly and inside the same daily limit as your other follows. X has no built-in option for it. Don't follow back everyone: pick real people in your niche, and skip bots, spam and accounts you would never read."),
          p("This guide helps you decide who deserves a follow back, shows how to do it by hand in a few minutes, and explains when a tool is worth it and when it isn't."),
        ],
      },
      {
        id: "who",
        heading: "Who should you follow back, and who should you skip?",
        blocks: [
          p("Open the profile and look at the photo, the bio and the last three posts. Then use this table:"),
          {
            type: "table",
            caption: "Who to follow back on X, and who to skip",
            head: ["Who followed you", "Follow back?", "Why"],
            rows: [
              ["Someone who posts about your topic", "Yes", "You will want to read them, and they will understand your posts."],
              ["Someone who replies to you", "Yes", "They already talk to you. A follow says you noticed."],
              ["A customer, reader or person you have met", "Yes", "It keeps a real relationship going."],
              ["A new account with a photo and a few real posts", "Yes, if the topic fits", "Everyone starts small. A few real posts tell you more than the follower count."],
              ["A real person with no link to your topic", "Your choice", "Friendly, but it changes what you see in your feed. A private X List is a good middle way."],
              ["A brand or news account", "Only if you want its posts", "It will not notice, and it posts a lot."],
              ["An account with no photo and no posts", "Skip", "Often a bot or an account nobody uses."],
              ["An account that follows thousands and has almost no followers", "Skip", "It is collecting follow-backs, not reading."],
              ["An account whose posts are only links or giveaways", "Skip", "Following it back invites more spam."],
              ["Someone who followed, left and followed again", "Skip", "That is follow churn. They want your number, not your posts."],
            ],
          },
          p("Not sure? Wait. You can follow back next week, but unfollowing people later is worse than never following them."),
        ],
      },
      {
        id: "everyone",
        heading: "Should you follow back everyone who follows you?",
        blocks: [
          p("No. It feels polite, but it has a price:"),
          ul(
            "**Your feed gets worse.** The people you want to read are buried under accounts you don't know.",
            "**Your profile says less.** If your followers and your following are always about equal, some visitors take it for a follow-for-follow account. Our [follower ratio guide](/blog/twitter-follower-ratio) explains when that matters and when it doesn't.",
            "**You spend follows you could use better.** Every follow-back is a follow, and X limits how many you can make in a day.",
          ),
          p("Following back because you want to read someone is different from trading follows. Our guide to [follow for follow on Twitter](/blog/follow-for-follow-twitter) explains why the trade rarely pays."),
        ],
      },
      {
        id: "by-hand",
        heading: "How do you follow back by hand in five minutes a day?",
        blocks: [
          p("With fewer than about 20 new followers a day, this is all you need:"),
          ol(
            "Open your notifications and tap the newest follows.",
            "Check each profile against the table above. Three seconds is enough for most.",
            "Follow the ones that fit. Reply to one post from anyone who looks really interesting: that starts more than a follow does.",
            "Put the \"maybe\" people in a private X List and look again in a week. Our [Twitter Lists guide](/blog/twitter-lists-guide) shows how.",
            "Remove the obvious bots instead of ignoring them. See how to [remove followers on Twitter](/features/remove-twitter-followers) without blocking them.",
          ),
          p("Behind by months? Don't catch up in one evening. A burst of follows is the pattern X looks for. Do 10 to 20 a day, newest first. A free [follow back checker](/features/twitter-follow-back-checker) can show you who follows you that you don't follow yet."),
        ],
      },
      {
        id: "when-not",
        heading: "When should you not automate it?",
        blocks: [
          ul(
            "**You run a brand or a large account.** With thousands of new followers a week, following them all back turns your feed into noise.",
            "**You use X to read.** If your feed matters to you, choose every account yourself.",
            "**Spam accounts follow you in waves.** Filters catch the obvious ones, not all of them.",
            "**X has already told you that you can't follow more people.** Turn everything off until that clears.",
            "**You plan to unfollow later.** Following back now and dropping people next week is follow churn. If you follow back, mean it.",
          ),
          p("Automation makes most sense for a small or growing account in a clear niche, where most new followers are real people who like the same things as you."),
        ],
      },
      {
        id: "limits",
        heading: "Do follow-backs count toward X's follow limit?",
        blocks: [
          p("Yes. To X, a follow-back is a follow. X limits how many accounts you can follow in a day and in total, and it can stop short bursts too. Our guide to [Twitter follow limits](/blog/mass-follow-twitter-limits) has the numbers X publishes."),
          p("Do the sum before you run two tools. If one follows 100 people a day and another follows back 50, you follow 150 a day, whatever each tool says. In GrowX every follow-back is taken from the same daily limit as the rest of your follows, so the two can't add up to more."),
        ],
      },
      {
        id: "tool",
        heading: "How do you choose an auto follow back tool?",
        blocks: [
          p("Look for five things: it follows back only people who follow you after you turn it on, it skips likely bots, it has a low daily number, it shares one limit with your other follows, and it stops when X shows a warning. Walk away from any tool that asks for your X password or promises a number of followers."),
          p("GrowX's free [auto follow back](/features/twitter-auto-follow-back) does all five. The feature page has the exact pace, the bot rules and the setup. If you also want to say hello, read [how to auto DM new followers](/blog/auto-dm-new-followers-twitter) first, because X's rules are stricter for messages."),
        ],
      },
      {
        id: "safe",
        heading: "Is auto follow back safe for your account?",
        blocks: [
          p("No tool can promise zero risk, and X makes its own decisions. X's rules prohibit aggressive following and follow churn. Its [developer guidelines](https://docs.x.com/developer-guidelines) for apps built on its API go further: \"No bulk, aggressive, or automated following.\" GrowX does not use the X API, but X decides what it treats as automation, whatever the tool. Following back by hand is the safest way."),
          p("If you do use a tool, keep the daily number low on a new account, never pair follow-backs with mass unfollowing, and stop if X shows a warning. GrowX runs in your own signed-in x.com tab, never asks for your X password and is not affiliated with X Corp."),
        ],
      },
    ],
    faq: [
      {
        q: "Can you auto follow back on Twitter (X)?",
        a: "Yes, with a tool. X has no built-in auto follow back. A browser extension such as GrowX can follow back new followers one at a time from your own account, but X's rules on aggressive following still apply, so keep the number low.",
      },
      {
        q: "Should I follow back everyone on Twitter?",
        a: "No. Follow back real people who fit what you post about. Following back bots, spam and unrelated accounts fills your feed with noise and uses up your daily follow limit.",
      },
      {
        q: "Is it rude not to follow back on Twitter?",
        a: "No. People follow accounts they want to read, and nobody owes a follow in return. A reply to one of their posts is a warmer thank you than a follow-back you don't mean.",
      },
      {
        q: "Do follow-backs count toward the Twitter follow limit?",
        a: "Yes. A follow-back is a follow, so it counts toward X's daily and total limits, together with every other account you follow.",
      },
      {
        q: "How do I know if a new follower is a bot?",
        a: "Look for no photo, no posts, a name full of random numbers, or thousands of accounts followed with almost no followers. One sign alone proves nothing. Two or three together are a good reason to skip.",
      },
    ],
  },
  {
    slug: "why-twitter-auto-follow-tools-broke",
    seoTitle: "Why Twitter Auto Follow Tools Stopped Working",
    title: "Why Most Twitter Auto Follow Tools Stopped Working in 2026",
    description:
      "Why most Twitter auto follow tools stopped working: a dated timeline of X's API changes from 2021 to 2026 with links to X's own pages, and what to check now.",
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
    dateModified: "2026-12-25",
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
          p("This guide sets out what changed and when, with links to X's own announcements, why browser extensions that work in your own x.com tab were not affected, and what to check before you trust any follow tool today. We checked every source below on 25 December 2026."),
        ],
      },
      {
        id: "timeline",
        heading: "What changed in the X API, and when?",
        blocks: [
          p("The X API is the official way for outside apps to read and write on X. This is how following through it changed, in X's own announcements:"),
          {
            type: "table",
            caption: "Timeline: following through the X API, 2021 to 2026 (sources checked 25 December 2026)",
            head: ["Date", "What changed", "Source"],
            rows: [
              ["10 Feb 2021", "Twitter launches the manage follows endpoints in its v2 API, so an app can \"follow or unfollow accounts on behalf of a user\".", "[X API changelog](https://docs.x.com/changelog)"],
              ["26 Jun 2023", "The Follows and List Follows endpoints are removed from the paid Basic and Pro tiers.", "[X API changelog](https://docs.x.com/changelog)"],
              ["22 Aug 2025", "The follow and like endpoints are removed from the Free tier. X said the aim was \"to limit opportunities for automated or inauthentic behaviors\".", "[X Developer Community](https://devcommunity.x.com/t/update-to-x-api-free-tier-removal-of-like-and-follow-endpoints/247646)"],
              ["20 Oct 2025", "A pay-per-use pilot starts. The subscriptions at the time: Free $0, Basic $200 a month, Pro $5,000 a month.", "[X Developer Community](https://devcommunity.x.com/t/announcing-the-x-api-pay-per-use-pricing-pilot/250253)"],
              ["6 Feb 2026", "Pay-per-use launches for everyone. Basic and Pro remain available.", "[X Developer Community](https://devcommunity.x.com/t/announcing-the-launch-of-x-api-pay-per-use-pricing/256476)"],
              ["23 Feb 2026", "To fight \"LLM-generated spam\", replies through the self-serve API are limited to cases where the author mentioned or quoted the replying account.", "[X Developer Community](https://devcommunity.x.com/t/x-api-v2-update-addressing-llm-generated-spam/257909)"],
              ["16 Apr 2026", "X announces that \"Following, Likes, and Quote-Posts via API Writes will be removed for all self-serve tiers\" from 20 April, unfollowing included. Writing a post goes from $0.01 to $0.015.", "[X Developer Community](https://devcommunity.x.com/t/x-api-pricing-update-owned-reads-now-0-001-other-changes-effective-april-20-2026/263025)"],
            ],
          },
          p("The April change did not land on the day. On 21 April a developer on the Pro tier reported that follow calls still worked, and X staff replied that a \"slight delay\" had come up but that the changes were \"still planned to take place\". X has not published the exact day, but its [changelog](https://docs.x.com/changelog) now says that following, likes and quote posts \"have been removed from all self-serve tiers\"."),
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
          p("What an extension does not do is put you outside X's rules. X's rules on spam and platform manipulation apply to your account, whatever tool you use. Its [2017 policy on aggressive following](https://devcommunity.x.com/t/policy-clarification-aggressive-following-and-inorganic-following-behavior/92769) gives an example of what not to do: \"following 100 users, waiting 24 hours, then unfollowing the users who haven't followed you back\"."),
          p("X's [developer guidelines](https://docs.x.com/developer-guidelines) are stricter still. They say \"No bulk, aggressive, or automated following\", and they tell developers to use the official API and not browser scripting. They are written for apps that use the API, but they show what X thinks of automation. So an extension that follows for you still works, and it still carries a risk that you choose to take. Following by hand carries the least."),
        ],
      },
      {
        id: "check",
        heading: "What should you check before you use a follow tool in 2026?",
        blocks: [
          ol(
            "**How does it connect?** If it asks you to authorize an X app, it uses the API: check that its plan includes following today, not just in an old blog post. If it runs in your browser, check that it has been updated recently.",
            "**Does it ask for your X password?** Never give it. Neither API tools nor extensions need it.",
            "**What pace does it use by default?** Look for a slow default, hourly and daily caps, random delays and breaks.",
            "**Does it stop when X warns you?** A good tool backs off after a warning and stops completely if you are locked or signed out, instead of clicking through.",
            "**Does it churn?** Avoid tools built around following people and unfollowing everyone who doesn't follow back within a day or two. That is the aggressive following X's policy describes.",
            "**Does it promise numbers?** \"1,000 followers a week\" is a red flag. No tool can promise results or zero risk.",
            "**When were its facts checked?** X changed its API several times in one year. A review or comparison without a date may be out of date.",
          ),
          p("Our [Twitter follow limits guide](/blog/mass-follow-twitter-limits) explains how X's daily and total follow limits work, and our list of the [best Twitter growth tools](/blog/best-twitter-growth-tools) compares the main options with the date we checked them."),
        ],
      },
      {
        id: "without",
        heading: "What can you do without a follow tool?",
        blocks: [
          p("Quite a lot, and most of it works better than bulk following ever did:"),
          ol(
            "**Follow 10 to 20 people a day by hand.** Open an account in your niche, look at its newest followers and pick the ones you would like to read.",
            "**Reply before you follow.** People notice a good reply more than one more follow. Our [reply guy strategy](/blog/twitter-reply-strategy) shows the routine.",
            "**Build a list first.** Collect names for a week, then choose. See [how to build a Twitter follow list](/blog/how-to-build-a-twitter-follow-list).",
            "**Tidy up slowly.** Look every few weeks at who never followed back, and unfollow a few at a time.",
          ),
          p("If you still want help with the clicking, GrowX's [smart auto follow](/features/twitter-auto-follow) works in your own signed-in x.com tab, without the X API. Its page explains the pace, the limits and the risks. GrowX is independent and not affiliated with X Corp."),
        ],
      },
    ],
    faq: [
      {
        q: "Did X remove the follow endpoint from its API?",
        a: "Yes. X removed the follow and like endpoints from the Free tier on 22 August 2025, and on 16 April 2026 announced that following, likes and quote posts would be removed from all self-serve tiers from 20 April 2026, unfollowing included. X's changelog now lists them as removed.",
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
    seoTitle: "Circleboom Pricing in 2027: Every Plan Explained",
    title: "Circleboom Pricing in 2027: Every Plan Explained",
    description:
      "Circleboom pricing in 2027: every X (Twitter) plan from Free to Elite, what each includes, what costs extra, and cheaper options. Checked on circleboom.com.",
    excerpt: `Circleboom's X plans run from a free preview to Elite at ${CB.elite.yearly} a month. Here is every plan and price as shown on circleboom.com on ${CB_CHECKED}, what costs extra, and which plan fits which account.`,
    category: "Insights",
    keywords: ["circleboom pricing", "circleboom price", "circleboom plans", "circleboom free plan", "circleboom cost", "circleboom alternative", "GrowX"],
    datePublished: DATE,
    dateModified: "2027-01-01",
    readMinutes: 8,
    related: ["circleboom-alternatives", "best-twitter-growth-tools", "who-unfollowed-me-on-twitter"],
    takeaways: [
      `Circleboom's X plans start at ${CB.limited.yearly} a month billed yearly (Limited) and ${CB.pro.yearly} a month billed yearly (Pro), as shown on ${CB_CHECKED}.`,
      "Every paid plan covers one X account, and the plan you need depends on your follower count.",
      "Scheduling, deletion and exports are add-ons on Pro and higher, and Circleboom Publish is a separate product.",
      "For Pro, yearly billing costs about a third less than 12 monthly payments.",
    ],
    sections: [
      {
        id: "answer",
        heading: "How much does Circleboom cost in 2027?",
        blocks: [
          p(`**Circleboom pricing** for X (Twitter) starts at ${CB.limited.yearly} a month billed yearly for the Limited plan, which is mainly for deleting tweets, and at ${CB.pro.yearly} a month billed yearly for Pro, the first plan with unfollower tracking and follow tools. Every paid plan covers one X account. We checked these prices on circleboom.com on ${CB_CHECKED}.`),
          p(`Below is every plan, what each includes, what costs extra and which plan fits which account, followed by a fair look at cheaper options. Prices are in US dollars as shown on [Circleboom's pricing page](${CB.pricingUrl}). Circleboom changes its offers often, so check that page before you buy.`),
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
              ["Limited", "Any number of followers", `${CB.limited.monthly} a month`, `${CB.limited.yearly} a month (${CB.limited.year} a year)`],
              ["Pro", "Up to 25,000 followers", `${CB.pro.monthly} a month`, `${CB.pro.yearly} a month (${CB.pro.year} a year)`],
              ["Plus", "Up to 100,000 followers", `${CB.plus.monthly} a month`, `${CB.plus.yearly} a month (${CB.plus.year} a year)`],
              ["Premium", "Up to 300,000 followers", `${CB.premium.monthly} a month`, `${CB.premium.yearly} a month (${CB.premium.year} a year)`],
              ["Elite", "Up to 3,000,000 followers", "Not offered", `${CB.elite.yearly} a month (${CB.elite.year} a year)`],
            ],
          },
          p(`When we checked, the page showed a higher price struck through next to four of the plans: Limited at ${CB.limited.struck[0]} monthly or ${CB.limited.struck[1]} a month yearly, Pro at ${CB.pro.struck[0]} or ${CB.pro.struck[1]}, Plus at ${CB.plus.struck[0]} or ${CB.plus.struck[1]}, and Premium at ${CB.premium.struck[0]} or ${CB.premium.struck[1]}. Elite had none. The page headline read "Use Circleboom Twitter up to 6 months free with the Annual Plan". Offers like these change, so the price you see may differ.`),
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
          p(`Circleboom Publish, its scheduler for 10 social networks, is a separate product with its own prices: Pro at ${CB.publish.pro.yearly} a month billed yearly or ${CB.publish.pro.monthly} monthly for ${CB.publish.pro.accounts} accounts, Premium at ${CB.publish.premium.yearly} or ${CB.publish.premium.monthly} for ${CB.publish.premium.accounts}, Business at ${CB.publish.business.yearly} or ${CB.publish.business.monthly} for ${CB.publish.business.accounts} and Enterprise at ${CB.publish.enterprise.yearly} or ${CB.publish.enterprise.monthly} for ${CB.publish.enterprise.accounts}. When we checked, its page offered the first 90 days free.`),
        ],
      },
      {
        id: "billing",
        heading: "Is monthly or yearly billing cheaper?",
        blocks: [
          p(`Yearly is much cheaper if you will use Circleboom all year. At the prices we saw, 12 monthly payments for Pro come to ${CB.pro.twelveMonths}, against ${CB.pro.year} billed yearly, about a third less. For Limited, 12 monthly payments come to ${CB.limited.twelveMonths}, against ${CB.limited.year} billed yearly. Elite is sold yearly only.`),
          p("Monthly billing makes sense if you need Circleboom for one job, such as a one-off cleanup of non-followers or old tweets, and plan to cancel after a month or two. Plans renew by themselves, and Circleboom's terms say subscriptions are non-refundable, so cancel before the next payment. Our comparison lists [how renewals, canceling and refunds work](/alternatives/circleboom#billing)."),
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
          p(`The trade-offs are real too. GrowX needs ${ANY_BROWSER} open on your computer, because it works in your own signed-in x.com tab. While your computer is off, only single scheduled posts on Premium go out, sent by X's own scheduler, and there is no phone app. Every GrowX account links ${BASE_X_ACCOUNT_SLOTS} X accounts for free. Our [GrowX vs Circleboom comparison](/alternatives/circleboom) sets out the differences side by side, with the date each fact was checked. For other tools, see our list of [Circleboom alternatives by job](/blog/circleboom-alternatives).`),
        ],
      },
    ],
    faq: [
      {
        q: "How much is Circleboom per month?",
        a: `On ${CB_CHECKED}, Circleboom's X plans cost ${CB.limited.monthly} monthly or ${CB.limited.yearly} a month billed yearly for Limited, and ${CB.pro.monthly} monthly or ${CB.pro.yearly} a month billed yearly for Pro, with Plus, Premium and Elite above that. Check circleboom.com for current prices.`,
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
        a: `For X alone, yes. GrowX has a free plan forever and Premium from ${PRICES.monthly} for 30 days, but it needs ${ANY_BROWSER} open on a computer, and while it is off only single scheduled posts on Premium go out. Our GrowX vs Circleboom page compares the two side by side.`,
      },
      {
        q: "Does Circleboom auto follow back new followers?",
        a: `Not automatically, as of ${CB_CHECKED}. Its blog describes following back new followers as something you do yourself, by choosing accounts from a list. Its Pro and higher plans do include auto follow of accounts from matching tweets.`,
      },
    ],
  },
];
