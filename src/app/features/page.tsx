import Link from "next/link";
import { FeaturesHubView, type HubGroup } from "@/components/features/features-hub-view";
import { IconChrome } from "@/components/icons";
import { JsonLd, abs, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { PageHero } from "@/components/ui/primitives";
import { featureMenu } from "@/config/nav";
import { landingCard } from "@/content/landing";
import { CURRENT_VERSION } from "@/content/releases";
import { BROWSER_SUPPORT_ANSWER } from "@/config/site-facts";
import { TRIAL_DAYS } from "@/config/pricing";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "GrowX Features: Auto Follow, Scheduler, AI & Analytics",
  description:
    "Every GrowX feature: smart auto follow, X post scheduler, AI writer, AI Reply Assistant, analytics, unfollower tracker and cleanup. See what's free.",
  path: "/features", defaultImage: false,
  keywords: ["X growth tool features", "Twitter auto follow", "Twitter scheduler", "AI tweet writer", "Twitter analytics", "Twitter unfollower tracker", "Twitter unfollow tool"],
});

const faqs = [
  { q: "How do the GrowX features work together?", a: "They cover three jobs: choosing who to follow, tracking what works and cleaning up afterwards. Smart auto follow and List follow bring people to your profile, and AI Creator Studio keeps it active with scheduled posts, GrowX AI and fresh posts to reply to. Analytics shows who followed you back and which sources work, and Cleanup unfollows the accounts that never followed back, at a safe pace. In the extension they sit in Home, Grow, List follow, AI Creator Studio, Analytics, Cleanup and Settings. For a routine that uses them in order, follow the [30-day Twitter growth plan](/blog/twitter-growth-plan)." },
  { q: "Which GrowX features are free?", a: "The free plan includes auto follow at the Slow pace (about 100 a day, free forever), sources and core filters, scheduling with up to 10 posts waiting, best time to post, 52 templates, fresh posts to reply to, analytics for your latest 30 posts, who followed back, your Growth Score and the AI Growth Coach, 7 days of follower history, goals, List follow (50 at a time) and the cleanup scan with up to 200 unfollows per run." },
  { q: "What does Premium add?", a: "The Balanced, Turbo and X Premium paces, GrowX AI, unlimited scheduling, evergreen recycling and auto-plug, the smart score, more source types, advanced filters and list import, lists of up to 5,000 for List follow, full analytics with the weekly report, full follower history and quality, VIP alerts, bulk unfollow, automatic cleanup and a workspace per X account." },
  { q: `Can I try Premium before paying?`, a: `Yes. Every new GrowX account gets a free ${TRIAL_DAYS}-day trial of all Premium features as soon as it is created. No credit card is needed and nothing renews.` },
  { q: "Which browsers does GrowX work on?", a: BROWSER_SUPPORT_ANSWER },
  { q: "Does GrowX post or reply by itself?", a: "Only what you schedule. Scheduled posts go out at the time you chose. Replies and likes from AI Creator Studio are only sent when you press the button, and the only direct message GrowX sends is your own welcome to new followers, if you turn on New follower DM." },
];

export default function FeaturesPage() {
  // The hub's card data (every landing page by job), resolved here so the client view gets plain data.
  const groups: HubGroup[] = featureMenu.map((g) => ({
    id: g.id,
    label: g.label,
    summary: g.summary,
    items: g.items.flatMap((it) => {
      const c = landingCard(it.slug);
      return c ? [{ href: c.href, icon: c.icon, label: it.label, blurb: c.blurb }] : [];
    }),
  }));
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Features", path: "/features" }]),
          webPageLd({ path: "/features", type: "CollectionPage", name: "GrowX features", description: "Every GrowX feature for growing on X (Twitter), grouped by job, with what is Free and what is Premium." }),
          {
            "@type": "ItemList",
            "@id": `${abs("/features")}#pages`,
            name: "GrowX features by job",
            itemListElement: featureMenu
              .flatMap((g) => g.items)
              .map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, url: abs(`/features/${it.slug}`) })),
          },
          faqLd(faqs),
        ]}
      />
      <PageHero
        eyebrow="Features"
        title={<>Every tool you need to <span className="text-gradient">grow on X.</span></>}
        actions={
          <>
            <CwsButton campaign="features" content="hero" size="lg" data-magnetic="6">
              <IconChrome size={20} /> Add to Chrome, free
            </CwsButton>
            <LinkButton href="/pricing" variant="secondary" size="lg">
              Compare plans
            </LinkButton>
          </>
        }
      >
        <p>
          Auto follow, List follow, a post scheduler, the GrowX AI writer, the AI Reply Assistant, analytics, an unfollower tracker and
          cleanup tools, grouped by the job you want done: everything in the GrowX Chrome extension, and what is Free versus Premium.{" "}
          <Link href="/whats-new" className="link-draw font-semibold text-accent-ink">
            What&apos;s new in {CURRENT_VERSION}
          </Link>
          .
        </p>
      </PageHero>

      <FeaturesHubView groups={groups} faqs={faqs} />
    </>
  );
}
