import { Fragment, type ReactNode } from "react";
import { PostCardView } from "@/components/blog/post-card";
import { postSummary } from "@/components/blog/post-summary";
import { IconInfo } from "@/components/icons";
import { ScrollSpy } from "@/components/motion/scroll-spy";
import { RichText } from "@/components/rich-text";
import type { Block, Post } from "@/content/posts";

export { formatPostDate } from "@/components/blog/format-date";

/** A post teaser card (see PostCardView). Pass a full Post; only the summary fields reach the browser. */
export function PostCard({ post, headingLevel = "h2" }: { post: Post; headingLevel?: "h2" | "h3" }) {
  return <PostCardView post={postSummary(post)} headingLevel={headingLevel} />;
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "p":
      return <p><RichText text={block.text} /></p>;
    case "ul":
      return (
        <ul className="list-disc space-y-2 pl-6 marker:text-accent">
          {block.items.map((t) => <li key={t}><RichText text={t} /></li>)}
        </ul>
      );
    case "ol":
      return (
        <ol className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-accent">
          {block.items.map((t) => <li key={t}><RichText text={t} /></li>)}
        </ol>
      );
    case "note":
      return (
        <aside className="flex gap-3 rounded-2xl bg-warn-soft px-5 py-4 text-base leading-relaxed text-warn">
          <IconInfo size={18} className="mt-0.5 shrink-0" />
          <p><RichText text={block.text} /></p>
        </aside>
      );
    case "table": {
      // Six columns or more: smaller type so the table fits the article, and on phones the first column stays in view.
      const wide = block.head.length > 5;
      const pad = wide ? "px-2.5 py-3" : "px-4 py-3";
      const first = wide ? " max-lg:sticky max-lg:left-0 max-lg:bg-white" : "";
      return (
        <div className="overflow-x-auto rounded-2xl border border-hairline-strong">
          <table className={`w-full border-separate border-spacing-0 text-left ${wide ? "min-w-[52rem] text-sm leading-snug lg:min-w-0 lg:text-[0.8125rem]" : "min-w-[34rem] text-[0.9375rem] leading-relaxed"}`}>
            <caption className="sr-only">{block.caption}</caption>
            <thead>
              <tr className="[&>th]:border-b [&>th]:border-hairline-strong [&>th]:bg-tint">
                {block.head.map((h, i) => (
                  <th key={h} scope="col" className={`${pad} font-bold text-text${wide && i === 0 ? " max-lg:sticky max-lg:left-0" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row[0]} className="align-top [&>*]:border-t [&>*]:border-hairline first:[&>*]:border-t-0">
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className={`${pad} font-semibold text-text${first}`}><RichText text={cell} /></th>
                    ) : (
                      <td key={i} className={`${pad} text-text-2`}><RichText text={cell} /></td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
}

/**
 * The post's sections. `afterIntro` is placed right after the first section (the intro), `end` after the last one.
 * data-progress-article drives the reading line under the header.
 */
export function PostBody({ post, afterIntro, end }: { post: Post; afterIntro?: ReactNode; end?: ReactNode }) {
  return (
    <div data-progress-article="" className="space-y-12">
      {post.sections.map((s, i) => (
        <Fragment key={s.id}>
          <section id={s.id} className="scroll-mt-28">
            <h2 className="dd-h2">{s.heading}</h2>
            <div className="mt-4 space-y-4 text-pretty text-[1.0625rem] leading-8 text-text-2">
              {s.blocks.map((b, j) => <BlockView key={j} block={b} />)}
            </div>
          </section>
          {i === 0 ? afterIntro : null}
        </Fragment>
      ))}
      {end}
    </div>
  );
}

/** The article's contents. ScrollSpy marks the part being read (aria-current="location"): red and bold, with a bar on the line. */
export function TableOfContents({ post, id, className = "" }: { post: Post; id: string; className?: string }) {
  return (
    <>
      <nav id={id} aria-label="Table of contents" className={className}>
        <p className="font-bold">In this article</p>
        <ol className="mt-3 border-l-[3px] border-hairline text-[0.9375rem]">
          {post.sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="-ml-[3px] block border-l-[3px] border-transparent py-1.5 pl-4 pr-1 leading-snug text-text-2 hover:text-text aria-[current=location]:border-accent aria-[current=location]:font-semibold aria-[current=location]:text-accent-ink"
              >
                {s.heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <ScrollSpy navId={id} current="location" />
    </>
  );
}
