/**
 * Blog content. Facts come from docs/PRODUCT_FACTS.md (GrowX extension v2.4.4:
 * Grow, Create, GrowX AI, Engage, Insights, Cleanup, plans). Nothing unreleased
 * is described as live. No statistics, testimonials or result promises are invented.
 *
 * Inline syntax in text: [label](/path) internal/external link, **bold**.
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; text: string }
  /** A small data table (real HTML, so search and AI engines can read it). Cells support **bold** and [label](/path). */
  | { type: "table"; caption: string; head: string[]; rows: string[][] };

export interface PostSection {
  id: string;
  heading: string;
  blocks: Block[];
}

export interface Post {
  slug: string;
  /** <title> text (without the " | GrowX" suffix). */
  seoTitle: string;
  /** On-page H1. */
  title: string;
  /** Meta description, 120-160 chars. */
  description: string;
  excerpt: string;
  category: "How it works" | "Features" | "Roadmap" | "Guides" | "Create" | "Insights" | "Engage";
  keywords: string[];
  /** The day the post went live (UTC). Never moved. */
  datePublished: string;
  /** The day its text last really changed: new facts or advice, not a new cover or a reworded link. */
  dateModified: string;
  /**
   * The day links were last added to its text, a line from the config changed (which browsers GrowX runs on) or a few words
   * were corrected, when nothing else changed. Readers never see it ("Updated" stays dateModified); it only moves the
   * sitemap's <lastmod>, so search engines hear about the change.
   */
  linksModified?: string;
  readMinutes: number;
  sections: PostSection[];
  /** Slugs of related posts. */
  related: string[];
  /** Optional questions and answers, rendered after the sections and as FAQPage structured data. */
  faq?: { q: string; a: string }[];
  /** The version of the GrowX feature this post is about, when Edge may not have it yet (FEATURE_VERSIONS in site-facts.ts). */
  since?: string;
  /** Newer GrowX features the post mentions; the call to action says which of them Edge does not have yet. */
  newer?: FeatureVersionKey[];
  /** Optional "Key takeaways" box (3 or 4 short bullets) shown above the first section. Inline syntax as in text. */
  takeaways?: string[];
}

import type { FeatureVersionKey } from "@/config/site-facts";
import { brandPosts } from "./posts-brand";
import { comparePosts } from "./posts-compare";
import { round4Posts } from "./posts-round4";
import { round5Posts } from "./posts-round5";
import { pillarPosts } from "./posts-pillar";
import { round6Posts } from "./posts-round6";
import { round7Posts } from "./posts-round7";
import { createPosts } from "./posts-create";
import { growthPosts } from "./posts-growth";
import { insightPosts } from "./posts-insights";
import { marketingPosts } from "./posts-marketing";
import { profilePosts } from "./posts-profile";
import { strategyPosts } from "./posts-strategy";

/** Product documentation posts moved to the feature pages and /how-it-works (see src/content/redirects.ts). */
const corePosts: Post[] = [];

export const posts: Post[] = [...corePosts, ...growthPosts, ...createPosts, ...insightPosts, ...strategyPosts, ...profilePosts, ...marketingPosts, ...brandPosts, ...comparePosts, ...round4Posts, ...round5Posts, ...pillarPosts, ...round6Posts, ...round7Posts];

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const latestFirst = () => [...posts].sort((a, b) => b.datePublished.localeCompare(a.datePublished));
