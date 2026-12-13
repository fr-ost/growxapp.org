import Link from "next/link";
import { DIRECTORY_REL, OfficialBadge } from "@/components/featured-on";
import { IconArrowRight, IconChrome } from "@/components/icons";
import { JsonLd, breadcrumbLd, sameAsLinks, webPageLd } from "@/components/json-ld";
import { APP_LANGUAGES_LINE, BROWSERS, CURRENT_VERSION, PRICES_LINE, SLOT_FACTS, SOFTWARE_REQUIREMENTS, STORE_NAME } from "@/config/site-facts";
import { stagger } from "@/components/motion/stagger";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import { liveBadges } from "@/data/badges";
import { pageMetadata } from "@/lib/seo";
import { CwsLink } from "@/components/cws-link";

const description =
  "GrowX, the X (Twitter) growth extension for Chrome, is featured on Product Hunt. See the launch, read what it does and add GrowX to Chrome for free today.";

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
        eyebrow="Featured on"
        title={
          <>
            GrowX Featured On <span className="text-gradient">Product Hunt</span>
          </>
        }
        actions={
          <>
            <CwsButton campaign="featured" content="hero" size="lg">
              <IconChrome size={20} /> Add to Chrome, free
            </CwsButton>
            <LinkButton href="/" variant="secondary" size="lg">
              Back to home
            </LinkButton>
          </>
        }
      >
        <p>GrowX launched on Product Hunt. Here is its official badge, with a link to the launch page.</p>
      </PageHero>

      <Section className="pb-0 pt-10 sm:pt-12">
        <Container className="max-w-[68ch] space-y-4 text-[1.05rem] leading-8 text-text-2 [text-wrap:pretty]">
          <p>
            GrowX is a {BROWSERS} extension for growing on X (Twitter). Besides its page on the{" "}
            <CwsLink campaign="featured" content="inline-cta" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              Chrome Web Store
            </CwsLink>
            , GrowX is featured on Product Hunt, where new products are launched and discussed. The badge below links to the GrowX page there. A listing
            is not an endorsement or a rating, and Product Hunt is not connected to X Corp.
          </p>
          <p>
            Wherever you found GrowX, the facts are the same: it works inside the x.com tab you are already signed in to, never asks
            for your X password, has a free plan forever and a {TRIAL_DAYS}-day Premium trial with no credit card. See every{" "}
            <Link href="/features" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              feature
            </Link>{" "}
            or compare the{" "}
            <Link href="/pricing" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              plans
            </Link>
            .
          </p>
        </Container>
      </Section>

      <Section className="pt-10 sm:pt-14">
        <Container className="max-w-5xl">
          <ul data-spotlight-group="" className="mx-auto grid max-w-sm gap-4">
            {liveBadges.map((b, i) => {
              const link = b.listingUrl ?? b.href;
              return (
                <li key={b.name} className="reveal" style={stagger(i % 3)}>
                  <div className="flex h-full flex-col gap-4 rounded-3xl border border-hairline bg-white p-6 shadow-[var(--shadow-hair)]">
                    <h2 className="text-lg font-bold">{b.name}</h2>
                    <OfficialBadge badge={b} className="min-h-14 items-center [&_img]:max-w-full" />
                    {link ? (
                      <a href={link} rel={DIRECTORY_REL} className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-accent-ink underline-offset-4 hover:underline">
                        {b.listingUrl ? `GrowX on ${b.name}` : `Visit ${b.name}`} <IconArrowRight size={15} className="nudge" />
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mx-auto mt-14 max-w-[68ch] space-y-10 text-[1.05rem] leading-8 text-text-2 [text-wrap:pretty]">
            <section aria-labelledby="listed-on">
              <h2 id="listed-on" className="text-2xl font-extrabold tracking-tight text-text">Where GrowX is listed</h2>
              <p className="mt-3">
                These are the official GrowX pages on other sites. Each one is about the same product, the {BROWSERS} extension made by the founder of growxapp.org. Other
                products called GrowX are not related to it.
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-accent">
                {sameAsLinks.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} rel={DIRECTORY_REL} className="font-semibold text-accent-ink underline-offset-4 hover:underline">
                      GrowX on {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="at-a-glance">
              <h2 id="at-a-glance" className="text-2xl font-extrabold tracking-tight text-text">GrowX at a glance</h2>
              <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-accent">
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
            </section>

            <section aria-labelledby="what-it-does">
              <h2 id="what-it-does" className="text-2xl font-extrabold tracking-tight text-text">What GrowX does</h2>
              <p className="mt-3">
                GrowX follows the newest followers of accounts in your niche at a human pace, schedules posts and threads for your best times, writes drafts with AI that runs on
                your computer, finds fresh posts to reply to, shows who followed you back and who unfollowed you, and cleans up accounts that never followed back. All Tools adds
                eleven more tools, such as an account watcher, a mention monitor and an export center.
              </p>
            </section>

            <section aria-labelledby="how-to-try">
              <h2 id="how-to-try" className="text-2xl font-extrabold tracking-tight text-text">How to try GrowX</h2>
              <p className="mt-3">
                Install the extension from the store, open x.com in the same browser profile and finish the short setup wizard. The free plan works right away and never
                expires. Create a free account on this site and every Premium feature unlocks for {TRIAL_DAYS} days, with no credit card. When the trial ends you simply go back
                to the free plan.
              </p>
            </section>

            <section aria-labelledby="for-editors">
              <h2 id="for-editors" className="text-2xl font-extrabold tracking-tight text-text">For editors and directories</h2>
              <p className="mt-3">
                If you list or review tools for X, the{" "}
                <Link href="/press" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
                  fact sheet
                </Link>{" "}
                has the short description, logos and the facts above in one place. Please describe GrowX as a {BROWSERS} extension for growing an X (Twitter) account, and
                use the store name exactly as written. For anything else, use the{" "}
                <Link href="/contact" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
                  contact page
                </Link>
                .
              </p>
            </section>
          </div>

          <p className="mt-10 text-center text-sm text-text-2">
            Want to know what GrowX does first? See{" "}
            <Link href="/features" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              all features
            </Link>
            ,{" "}
            <Link href="/pricing" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              pricing
            </Link>{" "}
            or the{" "}
            <Link href="/" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              home page
            </Link>
            .
          </p>
        </Container>
      </Section>
    </>
  );
}
