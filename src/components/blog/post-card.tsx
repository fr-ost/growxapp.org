"use client";

import { IntentLink } from "@/components/ui/intent-link";
import { PostCover, type PostCoverData } from "@/components/blog/post-cover";
import type { Post } from "@/content/posts";

/** What a teaser shows (made by postSummary). Pages pass only this, so a long list of cards stays small in the page payload. */
export type PostSummary = Pick<Post, "slug" | "title" | "excerpt" | "category" | "readMinutes"> & { cover: PostCoverData };

/**
 * Post teaser used on home, feature pages and the blog: the post's own cover, title and excerpt. The whole card is
 * clickable through the title's stretched link. No date here: posts went live in batches, so a list of cards only repeated
 * the same few days. Every post page shows when it was published and last updated.
 * A client component with plain-data props: its markup is server-rendered once, and the page's hydration data
 * carries only the summary instead of a second copy of the markup.
 */
export function PostCardView({ post, headingLevel: H = "h2" }: { post: PostSummary; headingLevel?: "h2" | "h3" }) {
  return (
    <article className="group pcard">
      <PostCover cover={post.cover} className="pcard-cover" />
      <p className="flex justify-between gap-3 text-sm text-muted">
        <span className="font-semibold text-accent-ink">{post.category}</span>
        <span className="tabular-nums">{post.readMinutes} min read</span>
      </p>
      <H className="pcard-title">
        <IntentLink href={`/blog/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-accent-ink">
          {post.title}
        </IntentLink>
      </H>
      <p className="pcard-excerpt">{post.excerpt}</p>
    </article>
  );
}
