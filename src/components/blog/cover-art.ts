/**
 * Blog covers as files (server side only: the drawings never reach a client bundle). Pages pass the small result of
 * postCover() to PostCover; the picture itself is one static SVG served by src/app/blog/cover/[file]/route.ts.
 */
import type { PostCoverData } from "@/components/blog/post-cover";
import { COVERS } from "@/components/blog/covers";
import { hash } from "@/components/motion/demos/seed";
import type { Post } from "@/content/posts";
import { svgMarkup } from "@/lib/svg-markup";

/** A post without its own drawing stops the build here, so two posts can never share a picture. */
function coverOf(slug: string) {
  if (!Object.hasOwn(COVERS, slug)) throw new Error(`The post "${slug}" has no cover. Draw one in src/components/blog/covers/.`);
  return COVERS[slug];
}

/**
 * The cover file: a square scene that fills its frame, so cards crop it to the middle band. On the page the background
 * colour is the frame's own; `solid` paints it into the picture, for places without a frame (the social card).
 */
export function coverSvg(slug: string, solid = false): string {
  const { bg, art } = coverOf(slug);
  const paint = solid ? `<rect y="-90" width="320" height="320" fill="${bg}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -90 320 320" preserveAspectRatio="xMidYMid slice">${paint}${svgMarkup(art)}</svg>`;
}

/**
 * The cover's file name. It carries a fingerprint of the drawing, so browsers can keep the file for a year and still
 * get a redrawn cover at once: a new drawing has a new address.
 */
export const coverFile = (slug: string) => `${slug}.${hash(coverSvg(slug)).toString(36)}.svg`;

/** What PostCover needs to show a post's cover. */
export function postCover({ slug, title }: Pick<Post, "slug" | "title">): PostCoverData {
  const { bg, alt } = coverOf(slug);
  return { src: `/blog/cover/${coverFile(slug)}`, bg, alt: `Cover illustration for "${title}": ${alt}` };
}
