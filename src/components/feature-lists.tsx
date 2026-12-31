import { IconCheck, IconStar } from "@/components/icons";
import { Screenshot } from "@/components/marketing/screenshot";
import { IntentLink } from "@/components/ui/intent-link";
import { Badge, Container, farHeight } from "@/components/ui/primitives";
import { StickyColumn } from "@/components/ui/sticky-column";
import { featureGroups, type Feature, type FeatureGroup } from "@/config/features";
import { featureMenu } from "@/config/nav";

/** GrowX at the job each group is about (demo data). */
const pictures: Record<FeatureGroup["id"], { src: string; alt: string }> = {
  grow: { src: "/screens/grow-280.webp", alt: "The GrowX Grow page with the autopilot running at the Slow pace, and the other paces to choose from" },
  create: { src: "/screens/studio-280.webp", alt: "The GrowX post writer: a draft with its preview, the post check, and the buttons Schedule, Add to queue and Post now" },
  ai: { src: "/screens/ai-writer-264.webp", alt: "The GrowX AI voice settings: what your account is about, how you write, Write like me, and the language of posts and replies" },
  engage: { src: "/screens/ai-reply-264.webp", alt: "The AI Reply Assistant settings in GrowX: the AI engine, tone, length and approach of the replies, and the button Draft replies for all" },
  insights: { src: "/screens/analytics-280.webp", alt: "GrowX Analytics with a heat map of the best times to post and what works by format" },
  cleanup: { src: "/screens/cleanup-280.webp", alt: "The GrowX Cleanup list of accounts that do not follow back, with four selected" },
  tools: { src: "/screens/tools-280.webp", alt: "The GrowX All Tools page: List follow, Audience exporter and Account Health tiles with their plan badges" },
  more: { src: "/screens/overview-280.webp", alt: "The GrowX dashboard with today's follows, the Growth Score and the next posts" },
};

export function TierBadge({ tier }: { tier: Feature["tier"] }) {
  return tier === "free" ? (
    <Badge tone="ok">
      <IconCheck size={12} /> Free
    </Badge>
  ) : (
    <Badge tone="accent">
      <IconStar size={12} /> Premium
    </Badge>
  );
}

/** What each feature page is called in the menu: the link to it says the same. */
const pageName = new Map(featureMenu.flatMap((m) => m.items.map((i) => [i.slug as string, i.label])));

/** Every feature group: what it does and how it looks at the left (it stays while you read), its features at the right. */
export function FeatureGroups() {
  return (
    // Each group is skipped until it comes near (farHeight), which clips it to its own box: so it is as wide as the page, and
    // the space around it is its own padding.
    <div>
      {featureGroups.map((g) => {
        const rows = Math.ceil(g.features.length / 2);
        return (
          <section
            key={g.id}
            id={g.id}
            aria-labelledby={`g-${g.id}`}
            className="cv-auto scroll-mt-28 py-12 sm:py-16"
            style={farHeight([700 + 164 * g.features.length, 850 + 160 * rows, 690 + 60 * rows])}
          >
            <Container className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <StickyColumn>
                <h2 id={`g-${g.id}`} className="text-section font-extrabold">
                  {g.title}
                </h2>
                <p className="mt-4 text-lg leading-relaxed">{g.summary}</p>
                {g.detail.map((d) => (
                  <p key={d} className="mt-4 leading-relaxed text-text-2">
                    {d}
                  </p>
                ))}
                {g.page ? (
                  <p className="mt-5">
                    <IntentLink href={`/features/${g.page}`} className="text-link">
                      {pageName.get(g.page)}
                    </IntentLink>
                  </p>
                ) : null}
                <Screenshot {...pictures[g.id]} sizes="(min-width: 1024px) 470px, 92vw" className="mt-7" />
              </StickyColumn>
              <ul className="grid content-start gap-x-10 sm:grid-cols-2">
                {g.features.map((ft) => (
                  <li key={ft.id} className="border-t border-hairline-strong py-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold leading-snug">{ft.title}</h3> <TierBadge tier={ft.tier} />
                    </div>
                    <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-text-2">{ft.description}</p>
                  </li>
                ))}
              </ul>
            </Container>
          </section>
        );
      })}
    </div>
  );
}
