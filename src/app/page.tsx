import type { Metadata } from "next";
import { JsonLd, faqLd, softwareLd, webPageLd } from "@/components/json-ld";
import { HomeView } from "@/components/home/home-view";
import { faqs } from "@/content/home-faqs";
import { latestFirst } from "@/content/posts";
import { CURRENT_VERSION, releases } from "@/content/releases";
import { site } from "@/config/site";
import { pageMetadata } from "@/lib/seo";

const metadataTitle = "GrowX: Auto Follow & Growth Chrome Extension for X (Twitter)";
const metadataDescription =
  "Auto follow, unfollow tool, tweet scheduler, unfollower tracker and AI replies for X (Twitter). Safe pacing, no password. GrowX is free to start.";

export const metadata: Metadata = {
  ...pageMetadata({
    title: metadataTitle,
    absoluteTitle: true,
    description: metadataDescription,
    path: "/",
    keywords: [
      "X growth tool",
      "Twitter growth tool",
      "how to grow on Twitter",
      "Twitter auto follow",
      "Twitter scheduler",
      "AI tweet writer",
      "Twitter analytics",
      "who unfollowed me on Twitter",
    ],
  }),
  // Toolfound listing verification (home page only).
  other: { "toolfound-verify": "9eb0ec65d3fe914812dfb406c44e5c452a634e953d04d2b6" },
};

export default function HomePage() {
  const posts = latestFirst()
    .slice(0, 3)
    .map(({ slug, title, excerpt, category, readMinutes, datePublished }) => ({ slug, title, excerpt, category, readMinutes, datePublished }));
  return (
    <>
      <JsonLd data={[webPageLd({ path: "/", name: metadataTitle, description: metadataDescription }), softwareLd, faqLd(faqs)]} />
      <HomeView posts={posts} release={{ version: CURRENT_VERSION, title: releases[0].title }} definition={site.definition} />
    </>
  );
}
