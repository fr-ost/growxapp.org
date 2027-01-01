import { ANY_BROWSER, PRICES, TRIAL_DAYS, X_ALLOWS_AUTO_FOLLOW_ANSWER } from "@/config/site-facts";
import { CIRCLEBOOM } from "./circleboom-facts";
import { longDate, notListed } from "./compare-shared";
import type { Block, Post } from "./posts";

/**
 * Lists of tools. A list answers "what are my options?"; the comparison pages (alternatives.ts) answer "GrowX or this one
 * tool?", so both can exist. Two older Circleboom posts answered the second question and still redirect to
 * /alternatives/circleboom (redirects.ts). This list did the same from 27 Nov 2026 to 1 Jan 2027 and is a page again,
 * because it is the page Google and Bing found and quoted (docs/keyword-map.md).
 *
 * Rules on top of posts.ts: say that we make GrowX; GrowX's numbers come from the config; every fact about another tool is
 * read on its own site on LIST_CHECKED, or the cell says notListed(); no ratings, no reviews, no "best ever".
 */

/** The day every fact about another tool in the list was read on that tool's own site. Read them all again to move it. */
const LIST_CHECKED = "2027-01-01";
const CHECKED = longDate(LIST_CHECKED);

const p = (text: string): Block => ({ type: "p", text });
const ul = (...items: string[]): Block => ({ type: "ul", items });
const note = (text: string): Block => ({ type: "note", text });

export const comparePosts: Post[] = [
  {
    slug: "circleboom-alternatives",
    newer: ["xSchedule"],
    seoTitle: "Best Circleboom Alternatives for X (Twitter) in 2027",
    title: "The Best Circleboom Alternatives for X (Twitter) in 2027, by Job",
    description:
      "Compare the best Circleboom alternatives for X (Twitter) by job: auto follow, unfollow, audience analysis and scheduling, with prices checked on each site.",
    excerpt: `Six Circleboom alternatives for X (Twitter), compared by the job you need done. Every price was read on the tool's own site on ${CHECKED}.`,
    category: "Guides",
    keywords: [
      "circleboom alternatives",
      "best circleboom alternatives",
      "circleboom alternative for twitter",
      "apps like circleboom",
      "free circleboom alternative",
      "GrowX",
    ],
    datePublished: "2026-10-31",
    dateModified: "2027-01-01",
    readMinutes: 8,
    related: ["circleboom-pricing", "best-twitter-growth-tools", "who-unfollowed-me-on-twitter"],
    sections: [
      {
        id: "best",
        heading: "What are the best Circleboom alternatives for X (Twitter)?",
        blocks: [
          p(
            `The best **Circleboom alternatives** for X (Twitter) depend on the job. GrowX, which we make, covers auto follow, cleanup, scheduling and analytics from ${PRICES.free}, or ${PRICES.yearly} a year for Premium. Fedica suits audience analysis, SocialDog suits people who work from a phone, and Typefully suits writers. Stay with Circleboom if you need phone access and follower search in one tool.`,
          ),
          {
            type: "table",
            caption: `Six Circleboom alternatives and Circleboom itself: what each tool is best for, its free plan, its cheapest paid plan, and whether it follows accounts for you, shows who unfollowed you and works on a phone. Read on each tool's own site on ${CHECKED}.`,
            head: ["Tool", "Best for", "Free plan", "Cheapest paid plan", "Follows accounts for you", "Shows who unfollowed you", "Works on a phone"],
            rows: [
              [
                "[GrowX](/)",
                "Growing and cleaning up an X account",
                "Yes, up to 10 scheduled posts",
                `${PRICES.yearly} a year, or ${PRICES.monthly} for 30 days`,
                "Yes, on every plan",
                "Yes, 7 days of history free",
                "No, only on a computer",
              ],
              [
                "[Fedica](/alternatives/fedica)",
                "Audience analysis",
                "Yes, up to 10 scheduled posts",
                "$10 a month billed yearly",
                notListed("fedica.com"),
                "Yes, on Grow and higher",
                "Yes, iPhone and Android apps",
              ],
              [
                "[SocialDog](/alternatives/socialdog)",
                "Managing followers from a phone",
                "Yes, 1 X account and 10 scheduled posts",
                "$9 a month billed yearly, plus tax",
                "No, you follow from its lists yourself",
                "Yes",
                "Yes, iPhone and Android apps",
              ],
              [
                "[Typefully](/alternatives/typefully)",
                "Writing posts and threads",
                "Yes, 10 posts a month",
                "$99 a year",
                notListed("typefully.com"),
                notListed("typefully.com"),
                "Yes, as a web app",
              ],
              [
                "[Hypefury](/alternatives/hypefury)",
                "Reposting your best posts",
                "No, a 7-day trial",
                "$6 a month per platform. X bills your posts separately",
                notListed("hypefury.com"),
                notListed("hypefury.com"),
                "Yes, in the phone's browser",
              ],
              [
                "[PhantomBuster](/alternatives/phantombuster)",
                "Automating tasks on many sites",
                "Yes, 30 minutes a month",
                "$56 a month billed yearly",
                "Yes, from profile links you give it",
                notListed("phantombuster.com"),
                "Only in a limited way",
              ],
              [
                "[Circleboom](/alternatives/circleboom)",
                "Cleanup and account search from any device",
                "Yes, a preview",
                `${CIRCLEBOOM.limited.yearly} a month billed yearly (Limited). Pro is ${CIRCLEBOOM.pro.yearly}`,
                "Yes, on Pro and higher, from matching posts",
                "Yes, on Pro, up to 25,000 followers",
                "Yes, iPhone app or phone browser",
              ],
            ],
          },
          p(
            `We read these facts on each tool's own site on ${CHECKED}. "Not listed" means that the site does not mention the feature. X does not allow automated following, so a "yes" in that column also means some risk for your account.`,
          ),
        ],
      },
      {
        id: "choose",
        heading: "Which Circleboom alternative should you choose?",
        blocks: [
          p("Choose the tool that does the job you do most. These are the short answers:"),
          ul(
            "**You want more followers on X:** GrowX. Its [auto follow](/features/twitter-auto-follow) finds people in your niche, follows them slowly and shows who followed back.",
            "**You want to clean up who you follow:** GrowX or Circleboom. Our [Twitter unfollow tool](/features/twitter-unfollow-tool) is free for up to 200 accounts in one run.",
            "**You want to study your audience:** Fedica.",
            "**You work from a phone:** SocialDog.",
            "**You want a better place to write:** Typefully.",
            "**You repost your best posts, or post to several networks:** Hypefury.",
            "**You automate tasks on more sites than X:** PhantomBuster.",
            "**You need phone access and account search in one tool:** stay with Circleboom.",
          ),
        ],
      },
      {
        id: "growx",
        heading: "1. GrowX: growth and cleanup for X",
        blocks: [
          p(
            "GrowX suits people who want to grow an X account from a computer. It is our own tool: a browser extension that puts auto follow, cleanup, a post scheduler, AI writing, replies and analytics in one dashboard.",
          ),
          ul(
            "**What it does best:** it finds people who are likely to follow you back. It follows the newest followers of accounts in your niche, one at a time, with breaks and daily caps. Later it shows you who did not follow back.",
            `**What it costs:** the free plan never ends. It follows about 100 accounts a day and keeps up to 10 scheduled posts. Premium costs ${PRICES.monthly} for 30 days, ${PRICES.yearly} a year or ${PRICES.lifetime} for life, and you can try it free for ${TRIAL_DAYS} days without a card. See [all GrowX prices](/pricing).`,
            `**Its limits:** it runs only in ${ANY_BROWSER} on a computer. There is no phone app, and it covers only X. X also [does not allow automated following](/features/twitter-auto-follow#does-x-allow-auto-follow), so auto follow always carries some risk. You can leave it off and use the rest.`,
          ),
        ],
      },
      {
        id: "fedica",
        heading: "2. Fedica: audience analysis",
        blocks: [
          p("Fedica suits people who want to understand their audience before they post. It is also a scheduler for many networks."),
          ul(
            "**What it does best:** it shows who your followers are, such as their languages and professions, groups them, and finds the best times to post.",
            "**What it costs:** the Free plan keeps up to 10 scheduled posts at a time. Publish costs $10 a month billed yearly. Follower tracking starts on Grow, at $19 a month billed yearly.",
            "**Its limit:** auto follow is not listed on fedica.com, so finding and following new people is still your job.",
          ),
          p("Read more: [GrowX compared with Fedica](/alternatives/fedica)."),
        ],
      },
      {
        id: "socialdog",
        heading: "3. SocialDog: managing X from a phone",
        blocks: [
          p("SocialDog suits people who look after an X account from a phone. It has iPhone and Android apps, and it also works in a browser."),
          ul(
            "**What it does best:** it checks every day who followed and who unfollowed you, and it lists accounts that don't follow back or look inactive.",
            "**What it costs:** the Free plan covers 1 X account and 10 scheduled posts. Personal costs $9 a month billed yearly, plus tax.",
            "**Its limit:** you follow and unfollow from its lists yourself, up to 25 follows and 100 unfollows a day on the Free plan. Some features are missing in the phone apps.",
          ),
          p("Read more: [GrowX compared with SocialDog](/alternatives/socialdog)."),
        ],
      },
      {
        id: "typefully",
        heading: "4. Typefully: writing posts and threads",
        blocks: [
          p("Typefully suits writers. It is an editor first and a scheduler second, and one draft can go to several networks."),
          ul(
            "**What it does best:** drafting posts and threads in a calm editor, then publishing them for you at the time you chose.",
            "**What it costs:** the Free plan covers 10 posts a month. Creator costs $99 a year.",
            "**Its limit:** auto follow and an unfollower tracker are not listed on typefully.com, so it does not replace Circleboom's follower tools.",
          ),
          p("Read more: [GrowX compared with Typefully](/alternatives/typefully)."),
        ],
      },
      {
        id: "hypefury",
        heading: "5. Hypefury: reposting and several networks",
        blocks: [
          p("Hypefury suits people who want their best posts to go out again without extra work, on X and on other networks."),
          ul(
            "**What it does best:** it reposts your evergreen posts when a slot is empty, at most one a day. It also has autoplugs and automatic DMs.",
            "**What it costs:** there is no free plan, but you can try it for 7 days without a card. Flexible costs $6 a month for each platform. Creator costs $19 a month for all 7.",
            "**Its limit:** X works through your own X developer app, and X bills you for posting on top of the plan.",
          ),
          p("Read more: [GrowX compared with Hypefury](/alternatives/hypefury)."),
        ],
      },
      {
        id: "phantombuster",
        heading: "6. PhantomBuster: automation on many sites",
        blocks: [
          p("PhantomBuster suits people who automate tasks on many sites and keep the results in a spreadsheet or a CRM."),
          ul(
            "**What it does best:** it runs in the cloud. On X, it can follow or unfollow the profiles on a list that you bring.",
            "**What it costs:** after a 14-day trial, the Free plan gives you 30 minutes of run time a month. Start costs $56 a month billed yearly.",
            "**Its limit:** it follows only the profile links you give it, so finding the right people is your job. It is made for a computer and has no phone app.",
          ),
          p("Read more: [GrowX compared with PhantomBuster](/alternatives/phantombuster)."),
        ],
      },
      {
        id: "cost",
        heading: "How much does Circleboom cost compared with GrowX?",
        blocks: [
          p(
            `Circleboom Pro costs ${CIRCLEBOOM.pro.monthly} when you pay monthly, so two months cost ${CIRCLEBOOM.pro.twoMonths}. GrowX Premium for life costs ${PRICES.lifetime} once. Paid by the year, Circleboom Pro costs ${CIRCLEBOOM.pro.year} and GrowX Premium costs ${PRICES.yearly}.`,
          ),
          p(
            "The two tools do not have the same features, so a lower price is not the whole answer. Circleboom has an iPhone app and a deep search for X accounts, and GrowX has neither. GrowX has a reply assistant and AI that writes on your own computer.",
          ),
          p("Circleboom also sells add-ons and a separate scheduler. Our [Circleboom pricing guide](/blog/circleboom-pricing) lists every plan."),
        ],
      },
      {
        id: "stay",
        heading: "When is Circleboom still the better choice?",
        blocks: [
          p("Stay with Circleboom if you need one of these, because GrowX does not offer them:"),
          ul(
            "**Phone access.** Circleboom has an iPhone app, and its web app works in any phone browser.",
            "**Every post sent from its servers.** Your computer can be off. On GrowX Premium, X's own scheduler sends single posts, but threads and polls need your browser to be open.",
            "**Several networks.** Circleboom Publish, a separate product with its own price, posts to networks such as Facebook, Instagram and LinkedIn.",
            "**Client teams.** In Circleboom Publish you can make a team for each client and choose what each person may do.",
            "**Deep account search.** It finds X accounts by what their bios and posts say, with a set number of searches each month.",
          ),
          p("For a closer look at only these two tools, read [GrowX compared with Circleboom](/alternatives/circleboom)."),
        ],
      },
      {
        id: "how",
        heading: "How did we choose these tools?",
        blocks: [
          p(
            `We make GrowX, so we are not neutral. We picked tools that do at least one job that people use Circleboom for on X, and we read every fact on the tool's own site on ${CHECKED}. No tool paid to be listed.`,
          ),
          p("We compared published plans, prices, limits and help pages. We did not test which tool brings more followers, and no tool can promise you followers. Prices change, so check the tool's own page before you pay:"),
          ul(
            `[Circleboom plans](${CIRCLEBOOM.pricingUrl})`,
            "[Fedica plans](https://fedica.com/signup/)",
            "[SocialDog plans](https://social-dog.net/en/pricing/)",
            "[Typefully plans](https://typefully.com/pricing)",
            "[Hypefury plans](https://hypefury.com/features-pricing/)",
            "[PhantomBuster plans](https://phantombuster.com/pricing)",
          ),
          note("The product names on this page are trademarks of their owners. GrowX is independent and is not affiliated with or endorsed by any of them, or by X Corp."),
        ],
      },
    ],
    faq: [
      {
        q: "Is there a free Circleboom alternative?",
        a: "Yes. GrowX has a free plan that never ends, with auto follow at a slow pace, up to 10 scheduled posts, analytics for your latest 30 posts, 7 days of unfollower history and cleanup runs of up to 200 accounts. Fedica, SocialDog, Typefully and PhantomBuster have limited free plans too.",
      },
      {
        q: "Can you use Circleboom for free?",
        a: `Yes, as a preview. Circleboom's help pages say that its free plan shows a demo instead of real analytics, and at most 20 results in its Circle and Search lists (read on ${CHECKED}). Its paid plans start at ${CIRCLEBOOM.limited.yearly} a month billed yearly.`,
      },
      {
        q: "Does Circleboom auto follow accounts?",
        a: "Yes, on Pro and higher plans. It can follow the accounts behind posts that match your keywords. X does not allow automated following, whichever tool does it, so start slowly or follow by hand.",
      },
      {
        q: "What is the cheapest Circleboom alternative for X?",
        a: `Of the paid plans in our table, GrowX Premium costs the least: ${PRICES.yearly} a year. A year of Hypefury Flexible costs $60 for one platform, plus what X bills you for posts. Typefully Creator costs $99, SocialDog Personal $108 plus tax, and Fedica Publish $120.`,
      },
      { q: "Does X allow auto follow tools?", a: X_ALLOWS_AUTO_FOLLOW_ANSWER },
    ],
  },
];
