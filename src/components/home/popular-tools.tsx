import { IntentLink } from "@/components/ui/intent-link";
import { Container } from "@/components/ui/primitives";

/**
 * "Popular tools" above the footer on the home page: the owner pages of the main keywords in docs/keyword-map.md
 * (rows 1, 4, 6, 9, 12, 14, 16 and 19), each linked with its primary keyword as the anchor.
 */
const POPULAR: { href: string; label: string }[] = [
  { href: "/features/twitter-unfollower-tracker", label: "Who unfollowed me on Twitter" },
  { href: "/features/twitter-unfollow-tool", label: "Twitter unfollow tool" },
  { href: "/features/mass-unfollow-twitter", label: "Mass unfollow on X" },
  { href: "/features/twitter-follow-back-checker", label: "Twitter follow back checker" },
  { href: "/features/twitter-auto-follow", label: "Twitter auto follow extension" },
  { href: "/features/twitter-follower-tracker", label: "Twitter follower tracker" },
  { href: "/features/twitter-reply-targets", label: "AI Twitter reply generator" },
  { href: "/features/twitter-post-scheduler", label: "Twitter scheduler extension" },
];

export function PopularTools() {
  return (
    <section aria-labelledby="popular-tools" className="pb-14 sm:pb-16">
      <Container>
        <div className="border-t border-hairline pt-8">
          <h2 id="popular-tools" className="font-sans text-base font-bold tracking-normal">
            Popular tools
          </h2>
          <ul className="mt-4 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {POPULAR.map((t) => (
              <li key={t.href}>
                <IntentLink href={t.href} className="font-semibold text-text-2 hover:text-accent-ink">
                  {t.label}
                </IntentLink>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
