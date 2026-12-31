import { IntentLink } from "@/components/ui/intent-link";
import { PostCard, formatPostDate } from "@/components/blog";
import { postCover } from "@/components/blog/cover-art";
import { PostCover } from "@/components/blog/post-cover";
import { CtaBand } from "@/components/home/cta-band";
import { JsonLd, ORG_ID, abs, breadcrumbLd, webPageLd } from "@/components/json-ld";
import { ScrollSpy } from "@/components/motion/scroll-spy";
import { Container, PageHero } from "@/components/ui/primitives";
import { latestFirst, type Post } from "@/content/posts";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Twitter (X) Growth Blog: Guides & Tips",
  description: "Practical guides to grow on X (Twitter): auto follow, scheduling, best time to post, threads, analytics, replies and unfollowers. Start reading free.",
  path: "/blog", defaultImage: false,
  keywords: ["Twitter growth blog", "X growth guides", "how to grow on Twitter", "Twitter tips", "schedule tweets", "Twitter analytics guide"],
});

const ORDER: { cat: Post["category"]; label: string }[] = [
  { cat: "Guides", label: "Growth guides" },
  { cat: "Create", label: "Posting and threads" },
  { cat: "Engage", label: "Engagement and replies" },
  { cat: "Insights", label: "Analytics and followers" },
  { cat: "How it works", label: "How GrowX works" },
  { cat: "Features", label: "GrowX features" },
  { cat: "Roadmap", label: "What's new" },
];

/** The newest post, large: its cover on the left, the words on the right. The whole of it is one link, through the title. */
function FeaturedPost({ post }: { post: Post }) {
  return (
    <article className="group relative grid items-center gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <PostCover eager cover={postCover(post)} className="aspect-[16/8] rounded-3xl" />
      <div>
        <p className="text-[0.9375rem] text-muted">
          <span className="font-semibold text-accent-ink">{post.category}</span>, <time dateTime={post.datePublished}>{formatPostDate(post.datePublished)}</time>
        </p>
        <h3 className="mt-3 font-display text-3xl font-extrabold leading-[1.12] tracking-[-0.02em] sm:text-4xl">
          <IntentLink href={`/blog/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-accent-ink">
            {post.title}
          </IntentLink>
        </h3>
        <p className="mt-4 text-pretty text-lg leading-relaxed text-text-2">{post.excerpt}</p>
        <p className="mt-4 text-[0.9375rem] text-muted">{post.readMinutes} min read</p>
      </div>
    </article>
  );
}

export default function BlogIndexPage() {
  const posts = latestFirst();
  const [latest, ...older] = posts;
  const groups = ORDER.map((o) => ({ cat: o.label, id: o.cat.toLowerCase().replace(/\s+/g, "-"), posts: older.filter((p) => p.category === o.cat) })).filter((g) => g.posts.length);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }]),
          webPageLd({
            path: "/blog",
            type: "CollectionPage",
            name: "GrowX Blog",
            description: "Guides on growing on X (Twitter): auto follow, scheduling, threads, analytics, replies and cleanup.",
            about: false,
            extra: {
              publisher: { "@id": ORG_ID },
              // A plain list of URLs (Google's summary-page format); each post page carries its full BlogPosting.
              mainEntity: {
                "@type": "ItemList",
                itemListElement: posts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/blog/${p.slug}`) })),
              },
            },
          }),
        ]}
      />
      <PageHero title="Learn to grow on X, one guide at a time.">
        <p>Practical, honest guides on growing an X (Twitter) account: who to follow, what and when to post, how to reply and how to read your numbers.</p>
      </PageHero>
      {latest ? (
        <section id="latest" aria-labelledby="latest-h" className="scroll-mt-20 pt-12 sm:pt-16">
          <Container>
            <h2 id="latest-h" className="sr-only">Latest guide</h2>
            <FeaturedPost post={latest} />
          </Container>
        </section>
      ) : null}

      <div className="mt-12 sm:mt-16">
        <nav
          id="blog-categories"
          aria-label="Blog categories"
          className="sticky top-16 z-30 overflow-x-auto overscroll-x-contain border-y border-hairline bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ul className="mx-auto flex w-max gap-1 px-5 py-2.5 sm:px-7">
            {groups.map((g) => (
              <li key={g.cat}>
                <a href={`#${g.id}`} className="chip">
                  {g.cat}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ScrollSpy navId="blog-categories" />

        <Container className="space-y-20 py-14 sm:py-20">
          {groups.map((g) => (
            <section key={g.cat} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-36">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h2 id={`${g.id}-h`} className="text-section font-extrabold">{g.cat}</h2>
                <p className="text-muted">
                  {g.posts.length} {g.posts.length === 1 ? "article" : "articles"}
                </p>
              </div>
              <ul className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {g.posts.map((p) => (
                  <li key={p.slug} className="relative">
                    <PostCard post={p} headingLevel="h3" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-text-2">
            Subscribe with the <a className="text-link" href="/blog/feed.xml">RSS feed</a>.
          </p>
        </Container>
      </div>
      <CtaBand campaign="blog" />
    </>
  );
}
