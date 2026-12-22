import { postCover } from "@/components/blog/cover-art";
import type { PostSummary } from "@/components/blog/post-card";
import type { Post } from "@/content/posts";

/** What a teaser card shows, picked on the server so the browser gets nothing more of the post. */
export const postSummary = (post: Post): PostSummary => {
  const { slug, title, excerpt, category, readMinutes } = post;
  return { slug, title, excerpt, category, readMinutes, cover: postCover(post) };
};
