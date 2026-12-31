import { IntentLink } from "@/components/ui/intent-link";
import { CtaBand } from "@/components/home/cta-band";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { Faq } from "@/components/home/faq";
import { ToolGlyph, toolKey } from "@/components/motion/tool-glyph";
import { Container, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/button";
import { featureNav, toolNav } from "@/config/nav";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Free X (Twitter) Tools: Templates, Counters & More",
  description: "11 free X (Twitter) tools from GrowX: shadowban checker, growth calculator, profile checker, username and bio generators, templates and more. No sign-up.",
  path: "/tools", defaultImage: false,
  keywords: ["free Twitter tools", "free X tools", "tweet character counter", "Twitter thread maker", "Twitter engagement rate calculator", "Twitter bold text generator", "tweet templates", "Twitter bio generator", "Twitter growth calculator", "Twitter username generator", "X profile checker", "Twitter tools online"],
});

/** One or two plain sentences under each card: what the tool does and when to use it. */
const TOOL_DETAILS: Record<(typeof toolNav)[number]["href"], string> = {
  "/tools/twitter-shadowban-checker": "A guided five-step test you run on X from a second account: search suggestions, search results, reply visibility and notices from X. Use it when your reach drops suddenly.",
  "/tools/tweet-character-counter": "Counts a post the way X does: a link counts as 23 characters, and emoji and Chinese, Japanese or Korean letters count as 2. It shows the 280 and 25,000 limits.",
  "/tools/twitter-thread-maker": "Paste a long text and get numbered posts that each fit 280 characters, split at natural breaks. Copy each post into X.",
  "/tools/twitter-engagement-rate-calculator": "Enter a post's views, likes, reposts, replies and bookmarks to get its engagement rate. Compare posts to see which formats work for you.",
  "/tools/twitter-follower-ratio-calculator": "Shows your followers to following ratio and, by a common estimate, how much room is left under X's following limit before you follow more.",
  "/tools/twitter-bold-text-generator": "Turns plain text into bold, italic, script and other Unicode styles you can paste into a post or bio. Use it sparingly: screen readers may read styled letters oddly.",
  "/tools/tweet-templates": "52 fill-in formats for hooks, threads, lists, stories, questions, build in public posts and replies. Pick one, fill the blanks and copy.",
  "/tools/twitter-bio-generator": "Enter what you do, who you help and your topics to get bio ideas that fit X's 160 characters. Edit the one you like best.",
  "/tools/twitter-growth-calculator": "Enter your followers, your goal, daily follows and a follow-back rate to estimate the days and follows needed. It is an estimate, not a promise.",
  "/tools/twitter-username-generator": "Gets handle ideas from your name and niche and checks them for length (4 to 15 characters) and allowed characters. Then look them up on X.",
  "/tools/x-profile-checker": "Answer six questions about your photo, header, bio, pinned post, link and posting, and get a score with a list of fixes.",
};

/** Visible on the page and marked up as FAQPage. */
const TOOLS_FAQ = [
  {
    q: "Are these X (Twitter) tools really free?",
    a: "Yes. All eleven tools are free, with no sign-up, no account and no limit on how often you use them. They are made by GrowX, the Chrome extension for growing on X.",
  },
  {
    q: "Do I need to log in to X or give my password?",
    a: "No. None of these tools asks for your X login or password. The calculators, generators and counters work in your browser, and the shadowban checker is a test you run yourself on X, from your own accounts.",
  },
  {
    q: "Does the text I type get sent anywhere?",
    a: "The counters, calculators and generators run in your browser, so what you type stays on your computer. The shadowban checker only gives you steps to follow on X.",
  },
  {
    q: "Which tool should I start with?",
    a: "If your reach dropped, start with the shadowban checker. If you are setting up or fixing an account, use the profile checker and the bio generator. If you post often, the thread maker, the character counter and the tweet templates save the most time.",
  },
  {
    q: "What is the difference between these tools and the GrowX extension?",
    a: "These pages are single tasks you do by hand. The GrowX extension does the daily work inside your own signed-in x.com tab: auto follow at a human pace, a post scheduler, analytics, an unfollower tracker and AI replies. It has a free plan, and Premium can be tried free.",
  },
];

export default function ToolsPage() {
  return (
    <>
      <JsonLd data={[breadcrumbLd([{ name: "Home", path: "/" }, { name: "Free tools", path: "/tools" }]), webPageLd({ path: "/tools", type: "CollectionPage", name: "Free X (Twitter) tools", description: "Free browser tools for X (Twitter) from GrowX. No sign-up.", about: false }), faqLd(TOOLS_FAQ)]} />
      <PageHero eyebrow={`${toolNav.length} free tools`} title="Free X (Twitter) tools, no sign-up.">
        <p>Small, fast tools for X (Twitter). No sign-up and no X password.</p>
      </PageHero>
      <Section className="pt-10 sm:pt-14">
        <Container>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {toolNav.map((t) => (
              <li key={t.href}>
                <IntentLink href={t.href} className="group flex h-full flex-col rounded-3xl border border-hairline-strong bg-white p-6 hover:border-text sm:p-7">
                  <ToolGlyph tool={toolKey(t.href)} size="lg" />
                  <h2 className="mt-6 text-2xl font-extrabold leading-tight group-hover:text-accent-ink">{t.label}</h2>
                  <p className="mt-2 font-semibold">{t.blurb}</p>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-text-2">{TOOL_DETAILS[t.href]}</p>
                </IntentLink>
              </li>
            ))}
            <li className="on-ink flex flex-col items-start rounded-3xl bg-accent p-6 text-white sm:p-7">
              <p className="font-display text-2xl font-extrabold leading-tight">Want it done for you?</p>
              <p className="mb-6 mt-3 leading-relaxed">
                The GrowX extension does the daily work inside your own x.com tab: auto follow, scheduling, analytics and cleanup. The free plan is free forever.
              </p>
              <LinkButton href="/features" variant="white" className="mt-auto">
                See what GrowX does
              </LinkButton>
            </li>
          </ul>
        </Container>
      </Section>
      <Section className="bg-tint">
        <Container className="split">
          <h2 className="text-section font-extrabold">What these tools are for</h2>
          <div className="dd-body">
            <p>
              This page collects the free X (Twitter) tools made by GrowX. Each one does a single job well: count a post the way X counts it, split a long text into a thread,
              work out an engagement rate, test for a shadowban, or write a better bio and username. You do not need an account, and you never give anyone your X password.
            </p>
            <p>
              They are for anyone who posts on X: people starting a new account, creators who post every day, founders building in public and social media managers who want quick
              answers without opening a spreadsheet. Pick a tool above, use it as often as you like, and copy the result straight into X.
            </p>
          </div>
        </Container>
      </Section>
      <Section>
        <Container>
          <SectionHeading title="The full GrowX toolkit lives in Chrome.">
            Auto follow, scheduling, AI writing, analytics and cleanup, in one free extension.
          </SectionHeading>
          <ul className="mt-8 flex flex-wrap gap-2.5">
            {featureNav.map((f) => (
              <li key={f.slug}>
                <LinkButton href={`/features/${f.slug}`} variant="secondary" size="sm">
                  {f.label}
                </LinkButton>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <Section className="bg-tint">
        <Container className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <SectionHeading title="Free X tools FAQ" />
          <Faq items={TOOLS_FAQ} />
        </Container>
      </Section>
      <CtaBand campaign="tools" />
    </>
  );
}
