import { getLanding, landingPages } from "@/content/landing";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export function generateStaticParams() {
  return landingPages.map((f) => ({ slug: f.slug }));
}

export async function generateImageMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const page = getLanding((await params).slug)?.page;
  return [{ id: "card", alt: page ? `GrowX ${page.nav}: ${page.blurb}` : "GrowX feature", size: OG_SIZE, contentType: OG_TYPE }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const page = getLanding((await params).slug)?.page;
  return ogImage({ kicker: page?.eyebrow.split(" · ")[0] ?? "Features", title: page?.h1 ?? "GrowX features", subtitle: page?.blurb });
}
