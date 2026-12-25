import Link from "next/link";
import { EngagementCalculator } from "@/components/tools/engagement-calculator";
import { ToolPage } from "@/components/tools/tool-page";
import { pageMetadata } from "@/lib/seo";

const PATH = "/tools/twitter-engagement-rate-calculator";

export const metadata = pageMetadata({
  title: "Twitter Engagement Rate Calculator (Free)",
  description: "Free Twitter engagement rate calculator: enter a post's views, likes, reposts and replies to get its rate by views and by followers, with the formula and an example.",
  path: PATH, defaultImage: false,
  keywords: ["Twitter engagement rate calculator", "X engagement rate", "engagement rate calculator", "tweet engagement rate", "how to calculate engagement rate on Twitter"],
});

const faqs = [
  { q: "How is engagement rate calculated on Twitter?", a: "Add up a post's interactions (likes, reposts, replies, bookmarks and, if you like, quotes) and divide by its views, then multiply by 100. A post with 50 interactions and 2,000 views has an engagement rate of 2.5%." },
  { q: "Should I divide by views or by followers?", a: "By views when you have them: it measures how the people who actually saw the post reacted. Dividing by followers is a fallback when views are unknown, but it mixes reach and reaction, because many viewers are not followers." },
  { q: "What is a good engagement rate on X?", a: "It depends on your niche, account size and the type of post, so a single benchmark is misleading. Compare your own posts with each other: the formats and topics with a higher rate than your usual are the ones to repeat." },
  { q: "Where do I find a post's views and interactions?", a: "Open the post on x.com and look at the numbers under it, or its analytics view. The GrowX Chrome extension also collects views, likes, reposts, replies and bookmarks for your recent posts and works out the rate for you." },
  { q: "Is my data saved?", a: "No. The calculator runs in your browser and nothing you enter is stored or sent anywhere." },
];

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Twitter engagement rate calculator"
      title={<>Twitter engagement rate <span className="text-gradient">calculator</span></>}
      lead="This free Twitter engagement rate calculator shows how well a post landed with the people who saw it. Enter the views, likes, reposts, replies and bookmarks from X, and you get the engagement rate per view and per follower. Nothing is stored or sent anywhere."
      tool={<EngagementCalculator />}
      faqs={faqs}
    >
      <h2 className="h-rule">The Twitter engagement rate formula</h2>
      <p>Add up everything people did with the post, divide by the views and multiply by 100:</p>
      <p>
        <strong>Engagement rate = (likes + reposts + replies + bookmarks + quotes) / views x 100</strong>
      </p>
      <h3>A worked example</h3>
      <p>Say a post has these numbers (made up for the example), on an account with 1,250 followers:</p>
      <ul>
        <li>4,000 views, 60 likes, 12 reposts, 18 replies, 8 bookmarks and 2 quotes.</li>
        <li>Interactions: 60 + 12 + 18 + 8 + 2 = <strong>100</strong>.</li>
        <li>Rate by views: 100 / 4,000 x 100 = <strong>2.5%</strong>.</li>
        <li>Rate by followers: 100 / 1,250 x 100 = <strong>8%</strong>.</li>
      </ul>
      <p>Type the same numbers into the calculator above and you get the same two rates.</p>
      <h2 className="h-rule">Engagement rate by views or by followers?</h2>
      <p>
        The two rates answer different questions, so never compare one with the other.
      </p>
      <ul>
        <li>
          <strong>By views</strong> tells you how the people who saw the post reacted. Use it to compare your own posts, because it stays fair when
          one post was shown to far more people than another.
        </li>
        <li>
          <strong>By followers</strong> tells you how much reaction a post got for the size of the account. Use it when you can&apos;t see the views,
          for example on an old post. It can look high after a post travels far, because many of the people who react don&apos;t follow you.
        </li>
      </ul>
      <p>
        Many tools show only one of the two and don&apos;t say which. Before you compare your number with one from somewhere else, check what it was
        divided by.
      </p>
      <h2 className="h-rule">How to raise your engagement rate</h2>
      <p>
        Lead with a clear hook, write for replies (ask a real question, take a position), use images and threads where they fit, and post when
        your followers are online. Then measure: repeat what beats your usual rate and drop what does not. Our guides on{" "}
        <Link href="/blog/how-to-increase-twitter-engagement">how to increase Twitter engagement</Link>,{" "}
        <Link href="/blog/how-to-get-more-likes-on-twitter">how to get more likes on Twitter</Link> and{" "}
        <Link href="/blog/twitter-analytics-guide">reading Twitter analytics</Link> go deeper.
      </p>
      <h2 className="h-rule">Let GrowX track it for every post</h2>
      <p>
        Typing numbers in by hand is fine for one post. For all of them, the GrowX extension&apos;s free{" "}
        <Link href="/features/twitter-analytics">Twitter analytics</Link> read your recent posts&apos; views, likes, reposts, replies and bookmarks,
        show the engagement rate of each, rank your topics and formats and build a best-time-to-post heat map from your own numbers.
      </p>
    </ToolPage>
  );
}
