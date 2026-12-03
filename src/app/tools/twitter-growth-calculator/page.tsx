import Link from "next/link";
import { GrowthCalculator } from "@/components/tools/growth-calculator";
import { ToolPage } from "@/components/tools/tool-page";
import { pageMetadata } from "@/lib/seo";

const PATH = "/tools/twitter-growth-calculator";

export const metadata = pageMetadata({
  title: "Twitter Growth Calculator: Days to a Follower Goal",
  description: "Free Twitter growth calculator: enter your followers, goal, daily follows and follow-back rate to estimate the days and follows needed. By GrowX, no sign-up.",
  path: PATH,
  defaultImage: false,
  keywords: ["Twitter growth calculator", "follower goal calculator", "how long to get 1000 followers on Twitter", "X growth calculator", "follow-back rate", "Twitter follower calculator"],
});

const faqs = [
  { q: "How is the estimate calculated?", a: "Followers needed is your goal minus your followers now. Follows needed is that number divided by your follow-back rate. Days to goal is follows needed divided by your follows per day. The formula is printed on this page." },
  { q: "What follow-back rate should I enter?", a: "Your own. It differs a lot between accounts, niches and sources, so a number from someone else can be far off. If you use GrowX, the Who followed back page in Analytics shows your rate among follows old enough to judge." },
  { q: "Is the result a promise?", a: "No. It is an estimate that ignores unfollows, followers you gain without following anyone, and any limit X sets on a given day. Use it to plan, then compare it with what really happens." },
  { q: "How many accounts can I follow per day?", a: "X does not publish one safe number, and it can limit follows on any day. GrowX's paces give a sense of scale: about 100 a day on the free Slow pace, about 280 on Balanced (Premium)." },
  { q: "Is my data saved?", a: "No. The calculator runs in your browser and nothing you enter is stored or sent anywhere." },
];

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Twitter growth calculator"
      title={
        <>
          Twitter growth <span className="text-gradient">calculator</span>
        </>
      }
      lead="This free Twitter growth calculator estimates how long it takes to reach a follower goal. Enter your followers now, your goal, how many accounts you follow a day and your own follow-back rate, and it shows the follows needed and the days to get there. It is an estimate, and it runs in your browser."
      tool={<GrowthCalculator />}
      faqs={faqs}
      cta={{
        title: "See your real follow-back rate with GrowX.",
        body: "GrowX's Who followed back page shows everyone who followed you back, how long it took and which source worked best, so your next estimate starts from real numbers. Free to start, with a 14-day Premium trial and no card.",
      }}
    >
      <h2 className="h-rule">The formula</h2>
      <p>The calculator uses three steps, with your numbers:</p>
      <ul>
        <li>
          <strong>Followers to gain</strong> = follower goal - followers now
        </li>
        <li>
          <strong>Follows needed</strong> = followers to gain / follow-back rate
        </li>
        <li>
          <strong>Days to goal</strong> = follows needed / follows per day
        </li>
      </ul>
      <p>
        Example: from 500 to 1,500 followers is 1,000 to gain. At a 10% follow-back rate that takes 10,000 follows, and at 100 follows a day, about 100 days. These
        are example numbers, not a typical result.
      </p>
      <h2 className="h-rule">What the estimate leaves out</h2>
      <ul>
        <li>
          <strong>Unfollows.</strong> Some people unfollow later; a <Link href="/features/twitter-follower-tracker">follower tracker</Link> shows how many.
        </li>
        <li>
          <strong>Growth without following.</strong> Good posts and replies bring followers on their own, which makes the real number better than the estimate.
        </li>
        <li>
          <strong>X&apos;s limits.</strong> X limits how many accounts you can follow and does not publish an exact number (a common estimate is 5,000, then about 10% above your followers), and it can limit
          follows on any day. Check yours with the <Link href="/tools/twitter-follower-ratio-calculator">follower ratio calculator</Link>.
        </li>
        <li>
          <strong>Your rate changes.</strong> A better profile and better sources raise it; a weak source lowers it.
        </li>
      </ul>
      <h2 className="h-rule">How to raise your follow-back rate</h2>
      <p>
        The rate is the lever that matters most. Follow people who are likely to care: the newest followers of accounts in your niche, or the people replying to posts on
        your topic. GrowX&apos;s <Link href="/features/follow-followers-of-any-account">follow the followers of any X account</Link> and{" "}
        <Link href="/features/twitter-auto-follow">auto follow</Link> pages explain how it picks them, with a follow-back score from 1 to 99. Make sure your profile is
        ready first with the free <Link href="/tools/x-profile-checker">X profile checker</Link>, and read our guide to your{" "}
        <Link href="/blog/first-1000-followers-on-x">first 1,000 followers</Link>.
      </p>
    </ToolPage>
  );
}
