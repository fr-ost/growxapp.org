import { IntentLink } from "@/components/ui/intent-link";
import { CtaBand } from "@/components/home/cta-band";
import { IconArrowRight } from "@/components/icons";
import { JsonLd, breadcrumbLd, faqLd, webPageLd } from "@/components/json-ld";
import { Faq } from "@/components/home/faq";
import { CountUp } from "@/components/motion/count-up";
import { stagger } from "@/components/motion/stagger";
import { ToolGlyph, toolKey } from "@/components/motion/tool-glyph";
import { Container, Eyebrow, PageHero, Section, SectionHeading } from "@/components/ui/primitives";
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

/** Static, aria-hidden 2x4 instrument panel: the seven tool glyphs plus a "no sign-up" tile. */
function ToolCluster() {
  return (
    <div aria-hidden="true" className="relative mx-auto max-w-md">
      <span className="glow-soft -inset-10 [--glow:rgba(225,29,46,0.16)]" data-decor="" />
      <div
        data-spotlight-group=""
        className="relative grid grid-cols-4 gap-3 rounded-[2rem] bg-white/80 p-4 shadow-[var(--shadow-float)] ring-1 ring-hairline"
      >
        {/* seven glyphs + the "No sign-up" tile fill two rows of four */}
        {toolNav.slice(0, 7).map((t, i) => (
          <span
            key={t.href}
            data-spotlight=""
            className={`grid aspect-square place-items-center rounded-2xl bg-surface-2 ring-1 ring-hairline ${i >= 4 ? "translate-y-3" : ""}`}
          >
            <ToolGlyph tool={toolKey(t.href)} size="sm" />
          </span>
        ))}
        <span
          data-spotlight=""
          className="grid aspect-square translate-y-3 place-items-center rounded-2xl border border-dashed border-accent/30 bg-tint px-1 text-center text-[11px] font-bold uppercase leading-tight tracking-wider text-accent-ink"
        >
          No sign-up
        </span>
      </div>
    </div>
  );
}

export default function ToolsPage() {
  return (
    <>
      <JsonLd data={[breadcrumbLd([{ name: "Home", path: "/" }, { name: "Free tools", path: "/tools" }]), webPageLd({ path: "/tools", type: "CollectionPage", name: "Free X (Twitter) tools", description: "Free browser tools for X (Twitter) from GrowX. No sign-up.", about: false }), faqLd(TOOLS_FAQ)]} />
      <PageHero
        eyebrow={
          <Eyebrow>
            <CountUp value={toolNav.length} /> free tools
          </Eyebrow>
        }
        title={<>Free X (Twitter) tools, <span className="text-gradient">no sign-up.</span></>}
        aside={<ToolCluster />}
      >
        <p>Small, fast tools for X (Twitter). No sign-up and no X password.</p>
      </PageHero>
      <Section className="pt-4 sm:pt-6">
        <Container className="max-w-[68ch] space-y-4 text-[1.05rem] leading-8 text-text-2">
          <h2 className="text-2xl font-extrabold tracking-tight text-text sm:text-3xl">What these tools are for</h2>
          <p>
            This page collects the free X (Twitter) tools made by GrowX. Each one does a single job well: count a post the way X counts it, split a long text into a thread,
            work out an engagement rate, test for a shadowban, or write a better bio and username. You do not need an account, and you never give anyone your X password.
          </p>
          <p>
            They are for anyone who posts on X: people starting a new account, creators who post every day, founders building in public and social media managers who want quick
            answers without opening a spreadsheet. Pick a tool below, use it as often as you like, and copy the result straight into X.
          </p>
        </Container>
      </Section>
      <Section className="pt-0 sm:pt-0">
        <Container>
          <ul data-spotlight-group="" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {toolNav.map((t, i) => (
              <li key={t.href} className="reveal" style={stagger(i % 4)}>
                <IntentLink
                  href={t.href}
                  data-spotlight=""
                  className="lift group flex h-full flex-col rounded-3xl border border-hairline bg-white p-7 shadow-[var(--shadow-hair)]"
                >
                  <ToolGlyph tool={toolKey(t.href)} size="lg" />
                  <h2 className="mt-6 text-balance font-display text-xl font-extrabold tracking-tight">{t.label}</h2>
                  <p className="mt-2 text-pretty font-semibold text-text-2">{t.blurb}</p>
                  <p className="mt-2 flex-1 text-pretty text-sm leading-relaxed text-text-2">{TOOL_DETAILS[t.href]}</p>
                  <span className="mt-6 inline-flex items-center gap-1 text-sm font-bold text-accent-ink">
                    Open tool <IconArrowRight size={16} className="nudge" />
                  </span>
                </IntentLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <Section className="bg-surface-2">
        <Container>
          <SectionHeading eyebrow="Want more?" title="The full GrowX toolkit lives in Chrome." center>
            Auto follow, scheduling, AI writing, analytics and cleanup, in one free extension.
          </SectionHeading>
          <ul className="reveal mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2" style={stagger(3)}>
            {featureNav.map((f) => (
              <li key={f.slug}>
                <IntentLink
                  href={`/features/${f.slug}`}
                  className="inline-flex rounded-full border border-hairline-strong bg-white px-4 py-2 text-sm font-semibold text-text-2 shadow-[var(--shadow-hair)] hover:border-accent/40 hover:text-accent-ink motion-ok:transition-[scale] motion-ok:duration-200 motion-ok:ease-glide fx:hover:scale-[1.03]"
                >
                  {f.label}
                </IntentLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>
      <Section>
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="Questions" title="Free X tools FAQ" center />
          <div className="mt-8">
            <Faq items={TOOLS_FAQ} />
          </div>
        </Container>
      </Section>
      <CtaBand campaign="tools" />
    </>
  );
}
