"use client";

import { IntentLink } from "@/components/ui/intent-link";
import { PostCover, type PostCoverData } from "@/components/blog/post-cover";
import { IconArrowRight, IconClock } from "@/components/icons";
import { Badge } from "@/components/ui/primitives";
import type { Post } from "@/content/posts";

/** What a teaser shows (made by postSummary). Pages pass only this, so a long list of cards stays small in the page payload. */
export type PostSummary = Pick<Post, "slug" | "title" | "excerpt" | "category" | "readMinutes"> & { cover: PostCoverData };

/**
 * Post teaser used on home, feature pages and the blog. Scroll reveal (`reveal={false}` in long lists such as the blog
 * index, where every card animating in as it scrolls past costs frames) + 2px hover lift,
 * a cursor spotlight (fine pointers) and the post's own cover illustration, which zooms a little on hover.
 * The whole card is clickable through the title's stretched link. No date here: posts went live in batches, so a list of
 * cards only repeated the same few days. Every post page shows when it was published and last updated.
 * A client component with plain-data props: its markup is server-rendered once, and the page's hydration data
 * carries only the summary instead of a second copy of the markup.
 */
export function PostCardView({ post, headingLevel = "h2", reveal = true }: { post: PostSummary; headingLevel?: "h2" | "h3"; reveal?: boolean }) {
  const H = headingLevel;
  return (
    <article
      data-spotlight=""
      className={`${reveal ? "reveal " : ""}lift group pcard`}
    >
      <PostCover cover={post.cover} className="pcard-cover" />
      <div className="flex">
        <Badge tone="accent">{post.category}</Badge>
      </div>
      <H className="pcard-title">
        <IntentLink href={`/blog/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-accent-ink">
          {post.title}
        </IntentLink>
      </H>
      <p className="pcard-excerpt">{post.excerpt}</p>
      <div className="pcard-foot">
        <span className="flex items-center gap-1.5 tabular-nums text-muted">
          <IconClock size={14} /> {post.readMinutes} min read
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-accent-ink">
          Read <IconArrowRight size={15} className="nudge" />
        </span>
      </div>
    </article>
  );
}
