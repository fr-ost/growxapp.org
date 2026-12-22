import { coverFile, coverSvg } from "@/components/blog/cover-art";
import { posts } from "@/content/posts";

/**
 * Post covers as static SVG files: /blog/cover/<slug>.<fingerprint>.svg, kept by browsers for a year because a redrawn
 * cover gets a new address. The two layer files each cover used to have redirect to it, for old links to the images.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const FILES = new Map<string, string>(posts.map(({ slug }) => [coverFile(slug), slug]));
const OLD_FILES = new Map<string, string>(posts.flatMap(({ slug }) => [[`${slug}-front.svg`, slug], [`${slug}-back.svg`, slug]]));

export function generateStaticParams() {
  return [...FILES.keys(), ...OLD_FILES.keys()].map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const slug = FILES.get(file);
  if (slug) {
    return new Response(coverSvg(slug), {
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  }
  const moved = OLD_FILES.get(file);
  if (!moved) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 308, headers: { Location: `/blog/cover/${coverFile(moved)}`, "Cache-Control": "public, max-age=3600" } });
}
