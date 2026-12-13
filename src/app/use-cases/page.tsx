import { CtaBand } from "@/components/home/cta-band";
import { IconArrowRight, IconChrome } from "@/components/icons";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { Faq } from "@/components/home/faq";
import { BROWSERS } from "@/config/site-facts";
import { TRIAL_DAYS } from "@/config/pricing";
import { stagger } from "@/components/motion/stagger";
import { CwsButton } from "@/components/cws-link";
import { LinkButton } from "@/components/ui/button";
import { IntentLink } from "@/components/ui/intent-link";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { useCases } from "@/content/use-cases";
import { pageMetadata } from "@/lib/seo";

const description =
  "How different X (Twitter) accounts grow with GrowX: crypto and Web3 accounts, brand new accounts and creators or founders who build in public. Free to start.";

export const metadata = pageMetadata({
  title: "GrowX Use Cases: Who It Helps Grow on X",
  description,
  path: "/use-cases",
  defaultImage: false,
  keywords: ["GrowX use cases", "grow crypto Twitter", "grow a new X account", "build in public on X", "X growth for founders"],
});

/** One or two more sentences under each card: who the case is for and what the plan covers. */
const CASE_DETAILS: Record<string, string> = {
  "crypto-twitter": "For crypto and Web3 accounts that want followers who care about their lane. The plan covers choosing source accounts, replying early under the big names and keeping every follow slow and safe.",
  "new-x-account": "For accounts that are days or weeks old. The plan starts with the profile, then a slow warm-up where the daily follow cap starts at 60 and rises by 20 a day, then steady posting.",
  "creators-and-founders": "For people who build in public. The plan covers a posting rhythm you can keep, threads and templates, honest numbers in analytics and replying early to people in your space.",
};

/** Visible on the page and marked up as FAQPage. */
const USE_CASES_FAQ = [
  {
    q: "Which use case should I read first?",
    a: "Pick the one closest to your account today. If your account is new, start with the new X account plan even if you post about crypto or build a product, because the warm-up comes first. The other plans assume an account that already posts.",
  },
  {
    q: "Does GrowX work for my niche if it is not listed here?",
    a: "Yes. The same tools work in any niche: you choose source accounts in your own topic, and GrowX follows their newest followers, queues your posts and shows what works. These pages are worked examples, not a list of the only accounts GrowX supports.",
  },
  {
    q: "Is it safe to use GrowX on a new or small account?",
    a: "No tool can promise zero risk on X. GrowX lowers the risk with random delays, breaks, hourly and daily caps, warm-up for new accounts, a slow-down after any X warning and an emergency stop. It never asks for your X password.",
  },
  {
    q: "Do I need Premium to follow these plans?",
    a: `No. Every plan can start on the free plan, which includes auto follow at the Slow pace, scheduling with up to 10 posts waiting and basic analytics. Premium adds faster paces, unlimited scheduling, GrowX AI and full analytics, and can be tried free for ${TRIAL_DAYS} days with no card.`,
  },
  {
    q: "How long until I see results?",
    a: "Nobody can promise a number of followers by a date. Most accounts grow over weeks of steady posting, replying and careful following. GrowX shows who followed you back and which posts work, so you can see what is helping.",
  },
];

export default function UseCasesPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Use cases", path: "/use-cases" },
          ]),
          webPageLd({ path: "/use-cases", name: "GrowX use cases", description }),
          faqLd(USE_CASES_FAQ),
        ]}
      />
      <PageHero
        eyebrow="Use cases"
        title={
          <>
            Who GrowX <span className="text-gradient">helps grow on X</span>
          </>
        }
        actions={
          <>
            <CwsButton campaign="use-cases" content="hero" size="lg">
              <IconChrome size={20} /> Add to Chrome, free
            </CwsButton>
            <LinkButton href="/features" variant="secondary" size="lg">
              See all features
            </LinkButton>
          </>
        }
      >
        <p>
          GrowX is a {BROWSERS} extension that grows an X (Twitter) account with safe auto follow, scheduling, on-device AI writing and replies,
          analytics and an unfollower tracker. The same tools fit different accounts in different ways. Pick the case closest to yours for a
          concrete plan.
        </p>
      </PageHero>
      <Section className="pt-6 sm:pt-8">
        <Container>
          <ul data-spotlight-group="" className="grid gap-5 md:grid-cols-3">
            {useCases.map((u, i) => (
              <li key={u.slug} className="reveal" style={stagger(i)}>
                <IntentLink
                  href={`/use-cases/${u.slug}`}
                  data-spotlight=""
                  className="group lift flex h-full flex-col rounded-3xl border border-hairline bg-white p-6 shadow-[var(--shadow-hair)]"
                >
                  <h2 className="text-xl font-bold group-hover:text-accent-ink">{u.nav}</h2>
                  <p className="mt-2 text-sm font-semibold leading-relaxed text-text-2">{u.blurb}</p>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-text-2">{CASE_DETAILS[u.slug]}</p>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-accent-ink">
                    Read the plan <IconArrowRight size={15} className="nudge" />
                  </span>
                </IntentLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <Section className="pt-0 sm:pt-0">
        <Container className="max-w-[68ch] space-y-4 text-[1.05rem] leading-8 text-text-2">
          <h2 className="text-2xl font-extrabold tracking-tight text-text sm:text-3xl">What a use case page gives you</h2>
          <p>
            Each page is a plan for one kind of account. It explains what makes that kind of account grow on X, which GrowX features help, which settings to start with and
            which mistakes to avoid. Every number in the plans is a real GrowX setting, such as a pace or a daily cap, not a promised result.
          </p>
          <p>
            The pages are for people who already know what they want to post about and want a clear routine around it: a crypto account choosing its crowd, a new account that
            needs a careful start, or a founder or creator who wants to post steadily while building something. If none fits exactly, the{" "}
            <IntentLink href="/blog/how-to-grow-on-x" className="font-semibold text-accent-ink underline-offset-4 hover:underline">
              guide to growing on X
            </IntentLink>{" "}
            covers the basics for every account.
          </p>
          <h2 className="pt-4 text-2xl font-extrabold tracking-tight text-text sm:text-3xl">The routine every plan shares</h2>
          <p>
            The plans differ in their sources, their pace and what to post, but the weekly routine is the same. It takes a few minutes a day once it is set up.
          </p>
          <ol className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-accent">
            <li>Pick three to five source accounts in your niche, or press Find sources for me, and let auto follow work through their newest followers at a careful pace.</li>
            <li>Fill your queue slots for the week in one sitting, so a post goes out at your best times even on busy days.</li>
            <li>Reply early to a few fresh posts from bigger accounts in your niche each day. Good replies bring profile visits.</li>
            <li>Once a week, read your analytics and the follower tracker. Keep the sources and post types that bring followers who stay.</li>
          </ol>
          <p>
            Start on the free Slow pace, raise it only after a few clean days and stop for the day if X shows a warning. The plans never promise a follower count, because no
            tool can.
          </p>
        </Container>
      </Section>
      <Section className="bg-surface-2">
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="Questions" title="Use cases FAQ" center />
          <div className="mt-8">
            <Faq items={USE_CASES_FAQ} />
          </div>
        </Container>
      </Section>
      <CtaBand campaign="use-cases" />
    </>
  );
}
