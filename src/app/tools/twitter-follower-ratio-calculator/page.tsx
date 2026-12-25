import Link from "next/link";
import { RatioCalculator } from "@/components/tools/ratio-calculator";
import { ToolPage } from "@/components/tools/tool-page";
import { pageMetadata } from "@/lib/seo";

const PATH = "/tools/twitter-follower-ratio-calculator";

export const metadata = pageMetadata({
  title: "Twitter Follower Ratio Calculator & Follow Limit",
  description: "Free Twitter follower ratio calculator: see your followers-to-following ratio and, by a common estimate, how much room is left under X's following limit.",
  path: PATH, defaultImage: false,
  keywords: ["Twitter follower ratio calculator", "following to followers ratio", "Twitter follow limit 5000", "X follow limit", "Twitter ratio", "follow ratio"],
});

const faqs = [
  { q: "What is the following limit on X (Twitter)?", a: "X limits how many accounts you can follow in total, and X does not publish an exact number. This calculator uses a common working estimate: 5,000 following, or about 10% above your follower count once that is higher." },
  { q: "What is a good follower ratio?", a: "There is no official number. A profile that follows far more people than follow it can look like a follow-for-follow account, while a ratio near or above one usually reads as more credible. What matters most is that the people you follow and who follow you are real and relevant." },
  { q: "How do I improve my ratio?", a: "Follow fewer, better-targeted accounts, post content that earns follows on its own, and regularly unfollow accounts that never followed back or have gone inactive, at a safe pace." },
  { q: "Why can't I follow more people?", a: "You may have hit the following limit for your follower count, or a daily follow limit after following many accounts quickly. Wait, grow your followers, and clean up your following list." },
  { q: "Is my data saved?", a: "No. The calculator runs in your browser and nothing you enter is stored or sent anywhere." },
];

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Twitter follower ratio calculator"
      title={<>Twitter follower ratio <span className="text-gradient">calculator</span></>}
      lead="This free Twitter follower ratio calculator shows your followers-to-following ratio and how close you are to X's following limit. Enter your followers and following to see your ratio, your estimated following cap and how many more accounts you can follow on X."
      tool={<RatioCalculator />}
      faqs={faqs}
    >
      <h2 className="h-rule">Why your follower ratio matters</h2>
      <p>
        Your ratio is one of the first things people notice on your profile. A healthy balance between followers and following makes an account look
        credible, and it keeps room under X&apos;s following limit so you can keep following new, relevant people. Read our full guide to the{" "}
        <Link href="/blog/twitter-follower-ratio">Twitter follower ratio</Link>.
      </p>
      <h2 className="h-rule">How the following cap works</h2>
      <ul>
        <li>X does not publish an exact number for its following limit, so this calculator uses a common working estimate.</li>
        <li>By that estimate: up to <strong>5,000</strong> following for everyone, and above that about <strong>10% above your follower count</strong>.</li>
        <li>Separately, X limits how many accounts you can follow per day, and following in bursts can trigger temporary limits.</li>
      </ul>
      <h2 className="h-rule">Improve your ratio with GrowX</h2>
      <p>
        GrowX&apos;s <Link href="/features/twitter-unfollow-tool">unfollow tool</Link> finds accounts that don&apos;t follow you back so you can
        review and unfollow them at a safe pace. It can also{" "}
        <Link href="/features/unfollow-inactive-twitter-accounts">unfollow inactive Twitter accounts</Link>, the ones that stopped posting. Its <Link href="/features/twitter-auto-follow">smart auto follow</Link> targets people
        likely to follow back, and rests whenever X refuses a follow instead of hammering the button.
      </p>
      <p>
        Bots in your follower count make the ratio look better than it is. You can{" "}
        <Link href="/features/remove-twitter-followers">remove bot followers</Link> without blocking them. To raise the followers side with
        real people, follow a <Link href="/blog/twitter-growth-plan">week-by-week Twitter growth plan</Link>.
      </p>
    </ToolPage>
  );
}
