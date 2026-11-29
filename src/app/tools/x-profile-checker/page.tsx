import Link from "next/link";
import { ToolPage } from "@/components/tools/tool-page";
import { XProfileChecker } from "@/components/tools/x-profile-checker";
import { WEIGHTS } from "@/lib/profile-check";
import { pageMetadata } from "@/lib/seo";

const PATH = "/tools/x-profile-checker";

export const metadata = pageMetadata({
  title: "X Profile Checker: Free Twitter Profile Audit",
  description: "Free X profile checker: answer six questions about your photo, header, bio, pinned post, link and posting, and get a score with fixes. By GrowX, no sign-up.",
  path: PATH,
  defaultImage: false,
  keywords: ["X profile checker", "Twitter profile checker", "Twitter profile audit", "optimize Twitter profile", "X profile tips", "Twitter profile score"],
});

const faqs = [
  { q: "Does the checker look at my real profile?", a: "No. It is a self-check: you answer six questions and paste your bio. Nothing is fetched or scraped from X, and nothing you type is sent anywhere." },
  { q: "Is the score from X?", a: "No. X does not publish a profile score. This is GrowX's own checklist of the profile basics, with a weight for each part, shown on this page." },
  { q: "What matters most on an X profile?", a: "In this checklist, your bio and how often you post carry the most weight, followed by your photo and pinned post, then your header and link." },
  { q: "How long can an X bio be?", a: "Up to 160 characters. The checker counts your bio as you paste it and flags anything longer." },
  { q: "How often should I recheck?", a: "Whenever you change your focus, your offer or your pinned post, and before a push for new followers, such as starting auto follow." },
];

const parts = [
  ["Bio", WEIGHTS.bio, "Says what you do, who you help and what you post about, within 160 characters and with one or two hashtags at most."],
  ["Posting", WEIGHTS.frequency, "A steady rhythm tells visitors the account is alive."],
  ["Photo", WEIGHTS.photo, "A clear face for a personal account; a logo is fine for a brand."],
  ["Pinned post", WEIGHTS.pinned, "A recent post that shows your best work or what you offer."],
  ["Header", WEIGHTS.banner, "Says what you do or what people get by following."],
  ["Link", WEIGHTS.link, "Somewhere for interested visitors to go next."],
] as const;

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="X profile checker"
      title={
        <>
          X profile <span className="text-gradient">checker</span>
        </>
      }
      lead="This free X profile checker scores your Twitter profile from six answers: your photo, header, bio, pinned post, link and how often you post. You get a score out of 100 and a list of fixes, biggest first. It is a self-check in your browser: nothing is fetched from X."
      tool={<XProfileChecker />}
      faqs={faqs}
      cta={{
        title: "Profile ready? Bring the right people to it.",
        body: "GrowX follows people likely to follow you back, at a human pace, and helps you post steadily with a scheduler and your best time to post. Free to start, with a 14-day Premium trial and no card.",
      }}
    >
      <h2 className="h-rule">How the score works</h2>
      <p>Each part of your profile is worth a share of 100 points. These are GrowX&apos;s own weights, not a rule from X:</p>
      <ul>
        {parts.map(([name, points, why]) => (
          <li key={name}>
            <strong>
              {name}, {points} points.
            </strong>{" "}
            {why}
          </li>
        ))}
      </ul>
      <h2 className="h-rule">Fix the biggest gap first</h2>
      <p>
        The list of fixes is sorted by points, so start at the top. Most profiles gain the most from a clearer bio and a steadier posting rhythm. For the bio, try the
        free <Link href="/tools/twitter-bio-generator">bio generator</Link> and our <Link href="/blog/twitter-bio-ideas">Twitter bio ideas</Link>; for the pinned post,
        see <Link href="/blog/pinned-tweet-ideas">pinned tweet ideas</Link>; for rhythm, read <Link href="/blog/how-often-to-post-on-twitter">how often to post</Link>{" "}
        and find your <Link href="/features/best-time-to-post-on-twitter">best time to post on X</Link>.
      </p>
      <h2 className="h-rule">Then bring the right people to it</h2>
      <p>
        A good profile turns visits into follows, but people still have to find it. GrowX&apos;s <Link href="/features/twitter-auto-follow">auto follow</Link> follows people
        likely to follow you back, at a human pace, and <Link href="/features/bulk-follow-twitter">bulk follow</Link> works through a list you already have. Before a big
        push, check your profile here once more.
      </p>
    </ToolPage>
  );
}
