import Link from "next/link";
import { DIRECTORY_REL, OfficialBadge } from "@/components/featured-on";
import { JsonLd, breadcrumbLd, sameAsLinks, webPageLd } from "@/components/json-ld";
import { APP_LANGUAGES_LINE, BROWSERS, CURRENT_VERSION, PRICES_LINE, SLOT_FACTS, SOFTWARE_REQUIREMENTS, STORE_NAME } from "@/config/site-facts";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import { liveBadges } from "@/data/badges";
import { pageMetadata } from "@/lib/seo";
import { CwsLink } from "@/components/cws-link";

const description =
  "GrowX, the X (Twitter) growth extension for Chrome, is featured on Product Hunt. See the launch, read what it does and add it to your browser for free today.";

export const metadata = pageMetadata({
  title: "GrowX Featured On Product Hunt",
  description,
  path: "/featured",
  defaultImage: false,
  keywords: ["GrowX featured on", "GrowX Product Hunt", "GrowX launch", "X growth tool Product Hunt"],
});

/** The Product Hunt badge (the only badge on the site), with a link to the listing. */
export default function FeaturedPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Featured on", path: "/featured" },
          ]),
          webPageLd({ path: "/featured", name: "GrowX Featured On Product Hunt", description }),
        ]}
      />
      <PageHero
        title="GrowX Featured On Product Hunt"
        actions={
          <>
            <CwsButton campaign="featured" content="hero" size="lg">
              Add to Chrome, free
            </CwsButton>
            <LinkButton href="/" variant="secondary" size="lg">
              Back to home
            </LinkButton>
          </>
        }
      >
        <p>GrowX launched on Product Hunt. Here is its official badge, with a link to the launch page.</p>
      </PageHero>

      <Section>
        <Container className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <ul className="space-y-6">
            {liveBadges.map((b) => {
              const link = b.listingUrl ?? b.href;
              return (
                <li key={b.name} className="rounded-3xl bg-tint p-7 sm:p-9">
                  <h2 className="text-2xl font-extrabold">{b.name}</h2>
                  <OfficialBadge badge={b} className="mt-5 min-h-14 items-center [&_img]:max-w-full" />
                  {link ? (
                    <p className="mt-5">
                      <a href={link} rel={DIRECTORY_REL} className="text-link">
                        {b.listingUrl ? `GrowX on ${b.name}` : `Visit ${b.name}`}
                      </a>
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="dd-body">
            <p>
              GrowX is a {BROWSERS} extension for growing on X (Twitter). Besides its page on the{" "}
              <CwsLink campaign="featured" content="inline-cta" className="text-link">
                Chrome Web Store
              </CwsLink>
              , GrowX is featured on Product Hunt, where new products are launched and discussed. The badge here links to the GrowX page there. A listing
              is not an endorsement or a rating, and Product Hunt is not connected to X Corp.
            </p>
            <p>
              Wherever you found GrowX, the facts are the same: it works inside the x.com tab you are already signed in to, never asks
              for your X password, has a free plan forever and a {TRIAL_DAYS}-day Premium trial with no credit card. See every{" "}
              <Link href="/features" className="text-link">
                feature
              </Link>{" "}
              or compare the{" "}
              <Link href="/pricing" className="text-link">
                plans
              </Link>
              .
            </p>
          </div>
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="split-list">
          <section aria-labelledby="listed-on" className="split">
            <h2 id="listed-on" className="dd-h2">Where GrowX is listed</h2>
            <div className="dd-body">
              <p>
                These are the official GrowX pages on other sites. Each one is about the same product, the {BROWSERS} extension made by the founder of growxapp.org. Other
                products called GrowX are not related to it.
              </p>
              <ul>
                {sameAsLinks.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} rel={DIRECTORY_REL} className="text-link">
                      GrowX on {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-labelledby="at-a-glance" className="split">
            <h2 id="at-a-glance" className="dd-h2">GrowX at a glance</h2>
            <div className="dd-body">
              <ul>
                <li>
                  Store name: &ldquo;{STORE_NAME}&rdquo;. Current version {CURRENT_VERSION}.
                </li>
                <li>Runs in {SOFTWARE_REQUIREMENTS}. {APP_LANGUAGES_LINE}.</li>
                <li>{PRICES_LINE}</li>
                <li>
                  {SLOT_FACTS.short} {SLOT_FACTS.swap}
                </li>
                <li>It works inside the x.com tab you are already signed in to, never asks for your X password, and keeps your queue, history and analytics in your browser.</li>
                <li>It is independent and not affiliated with X Corp. No tool can promise zero risk on X.</li>
              </ul>
            </div>
          </section>

          <section aria-labelledby="what-it-does" className="split">
            <h2 id="what-it-does" className="dd-h2">What GrowX does</h2>
            <div className="dd-body">
              <p>
                GrowX follows the newest followers of accounts in your niche at a human pace, schedules posts and threads for your best times, writes drafts with AI that runs on
                your computer, finds fresh posts to reply to, shows who followed you back and who unfollowed you, and cleans up accounts that never followed back. All Tools adds
                twelve more tools, such as Account Health, an account watcher, a mention monitor and an export center.
              </p>
            </div>
          </section>

          <section aria-labelledby="how-to-try" className="split">
            <h2 id="how-to-try" className="dd-h2">How to try GrowX</h2>
            <div className="dd-body">
              <p>
                Install the extension from the store, open x.com in the same browser profile and finish the short setup wizard. The free plan works right away and never
                expires. Create a free account on this site and every Premium feature unlocks for {TRIAL_DAYS} days, with no credit card. When the trial ends you simply go back
                to the free plan.
              </p>
            </div>
          </section>

          <section aria-labelledby="for-editors" className="split">
            <h2 id="for-editors" className="dd-h2">For editors and directories</h2>
            <div className="dd-body">
              <p>
                If you list or review tools for X, the{" "}
                <Link href="/press" className="text-link">
                  fact sheet
                </Link>{" "}
                has the short description, logos and the facts above in one place. Please describe GrowX as a {BROWSERS} extension for growing an X (Twitter) account, and
                use the store name exactly as written. For anything else, use the{" "}
                <Link href="/contact" className="text-link">
                  contact page
                </Link>
                .
              </p>
              <p>
                Want to know what GrowX does first? See{" "}
                <Link href="/features" className="text-link">
                  all features
                </Link>
                ,{" "}
                <Link href="/pricing" className="text-link">
                  pricing
                </Link>{" "}
                or the{" "}
                <Link href="/" className="text-link">
                  home page
                </Link>
                .
              </p>
            </div>
          </section>
        </Container>
      </Section>
    </>
  );
}
