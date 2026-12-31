import { CtaBand } from "@/components/home/cta-band";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/json-ld";
import { RichText } from "@/components/rich-text";
import { CwsButton } from "@/components/cws-link";
import { EdgeNote } from "@/components/edge-note";
import { LinkButton } from "@/components/ui/button";
import { Container, PageHero, Section } from "@/components/ui/primitives";
import { AI_LANGUAGE_COUNT, TEMPLATE_LANGUAGE_COUNT } from "@/config/site-facts";
import { CURRENT_VERSION, LANGUAGES, releases } from "@/content/releases";
import { pageMetadata } from "@/lib/seo";
import { formatPostDate } from "@/components/blog/format-date";

/** Title, description and H1 come from the latest release entry, so they follow every release by themselves. */
const latestRelease = releases[0];
const fullTitle = `What's New in GrowX ${latestRelease.version}: ${latestRelease.title}`;
export const whatsNewTitle = fullTitle.length <= 60 ? fullTitle : `What's New in ${latestRelease.version} | GrowX for X (Twitter)`;
export const whatsNewDescription = `GrowX ${latestRelease.version} release notes: ${latestRelease.title}. Every version of the Chrome extension, newest first, with its date and a short summary.`;

export const metadata = pageMetadata({
  title: whatsNewTitle,
  description: whatsNewDescription,
  path: "/whats-new",
  defaultImage: false,
  keywords: ["GrowX update", "GrowX changelog", "GrowX release notes", `GrowX ${CURRENT_VERSION}`, "GrowX First 2 hours", "GrowX Rising in your niche", "GrowX Account Health", "GrowX write like me", "GrowX auto follow back", "GrowX new follower DM", "GrowX OpenAI", "GrowX All Tools", "GrowX account watcher", "GrowX mention monitor", "what's new in GrowX"],
});

export default function WhatsNewPage() {
  const [latest, ...older] = releases;
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "What's new", path: "/whats-new" }]),
          webPageLd({ path: "/whats-new", name: `What's new in GrowX ${CURRENT_VERSION}`, description: "Release notes for the GrowX Chrome extension, newest first." }),
        ]}
      />
      <PageHero
        eyebrow={`Version ${latest.version}, ${formatPostDate(latest.date)}`}
        title={
          <>
            What&apos;s new in GrowX {latest.version}: {latest.title}
          </>
        }
        actions={
          <>
            <CwsButton campaign="whats-new" content="hero" since={CURRENT_VERSION} size="lg">
              Get the update
            </CwsButton>
            <LinkButton href="/features/twitter-reply-targets" variant="secondary" size="lg">
              See First 2 hours
            </LinkButton>
          </>
        }
      >
        <p>
          The latest improvements to the GrowX Chrome extension. Chrome updates extensions by itself; GrowX shows a What&apos;s new window once after
          each update.
        </p>
        <EdgeNote since={CURRENT_VERSION} className="mt-3" />
      </PageHero>

      <Section>
        <Container>
          <ReleaseNotes release={latest} latest />
        </Container>
      </Section>

      <Section className="bg-tint">
        <Container className="split-list">
          <nav aria-labelledby="versions-h" className="split">
            <h2 id="versions-h" className="dd-h2">
              Every version, newest first
            </h2>
            <ol className="-my-3 divide-y divide-hairline-strong" data-testid="version-list">
              {releases.map((r) => (
                <li key={r.version} className="py-3.5 leading-relaxed text-text-2">
                  <a href={`#${anchor(r.version)}`} className="font-semibold text-text hover:text-accent-ink">
                    GrowX {r.version}: {r.title}
                  </a>{" "}
                  <time dateTime={r.date} className="whitespace-nowrap text-sm text-muted">
                    ({formatPostDate(r.date)})
                  </time>
                  <span className="mt-0.5 block text-[0.9375rem]">{r.intro}</span>
                </li>
              ))}
            </ol>
          </nav>
          <section id="languages" aria-labelledby="languages-h" className="split scroll-mt-24">
            <h2 id="languages-h" className="dd-h2">
              GrowX in {LANGUAGES.length} languages
            </h2>
            <div>
              <p className="leading-relaxed text-text-2">
                GrowX picks your browser&apos;s language by itself. To choose another, open Settings, Appearance in the GrowX dashboard.
              </p>
              <p className="mt-3 leading-relaxed text-text-2">
                <RichText
                  text={`Your posts can be in more languages still: [GrowX AI](/features/ai-tweet-writer) (Premium) writes in ${AI_LANGUAGE_COUNT} languages, and the free post templates come in ${TEMPLATE_LANGUAGE_COUNT}.`}
                />
              </p>
              <ul className="mt-6 flex flex-wrap gap-2" data-testid="language-list">
                {LANGUAGES.map((l) => (
                  <li key={l.code}>
                    <span
                      lang={l.code}
                      dir={l.code === "ar" ? "rtl" : undefined}
                      title={l.english}
                      className="inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-[0.9375rem] font-semibold"
                    >
                      {l.native}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </Container>
      </Section>

      <Section>
        <Container className="split-list">
          {older.map((r) => (
            <ReleaseNotes key={r.version} release={r} />
          ))}
        </Container>
      </Section>
      <CtaBand campaign="whats-new" since={CURRENT_VERSION} />
    </>
  );
}

const anchor = (version: string) => `v${version.replace(/\./g, "-")}`;

/** One version: its number and date on the left, what changed on the right. */
function ReleaseNotes({ release, latest = false }: { release: (typeof releases)[number]; latest?: boolean }) {
  return (
    <article id={anchor(release.version)} aria-labelledby={`${anchor(release.version)}-h`} className="split scroll-mt-24">
      <p className={latest ? "" : "lg:pt-1"}>
        <span className={`block font-display font-extrabold leading-none text-accent ${latest ? "text-[5rem] tracking-[-0.04em] sm:text-[7.5rem]" : "text-4xl"}`}>
          {release.version}
        </span>
        <span className="mt-3 block text-text-2">
          {latest ? "The latest version, " : ""}
          <time dateTime={release.date}>{formatPostDate(release.date)}</time>
        </span>
      </p>
      <div>
        <h2 id={`${anchor(release.version)}-h`} className="dd-h2">
          {release.title}
        </h2>
        <p className="mt-3 text-lg leading-relaxed text-text-2">{release.intro}</p>
        <div className="mt-8 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {release.groups.map((g) => (
            <div key={g.title}>
              <h3 className="text-lg font-bold">{g.title}</h3>
              <ul className="mt-3 list-disc space-y-2.5 pl-5 leading-relaxed text-text-2 marker:text-accent">
                {g.items.map((it) => (
                  <li key={it}>
                    <RichText text={it} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
