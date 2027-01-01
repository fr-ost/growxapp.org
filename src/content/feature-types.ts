import type { FeatureVersionKey } from "@/config/site-facts";
import type { FeatureSlug, JobSlug, LandingSlug } from "./feature-slugs";

export type FeatureIcon =
  | "target"
  | "calendar"
  | "wand"
  | "chart"
  | "users"
  | "userX"
  | "message"
  | "list"
  | "layers"
  | "eye"
  | "at"
  | "broom"
  | "download"
  | "gift"
  | "bookmark";

/** One part of a page's long text. */
export interface PageSection {
  /** For links to this part (/features/<slug>#<id>). */
  id?: string;
  heading: string;
  /** A real screenshot under the heading (demo data or example settings, said in the alt text). */
  image?: { src: string; alt: string };
  paragraphs: string[];
  bullets?: string[];
}

/** A feature landing page at /features/<slug>. Inline text supports **bold**, `code` and [label](/path). */
export interface FeaturePage {
  slug: FeatureSlug;
  /**
   * The extension version this feature arrived in, when it is 2.6.0 or newer (FEATURE_VERSIONS in site-facts.ts). Newer
   * than the version live on Microsoft Edge: the page has no Edge button and says it is coming to Edge.
   */
  since?: string;
  /** Newer parts of an older feature: the page keeps its Edge button and says which parts Edge does not have yet. */
  newer?: FeatureVersionKey[];
  /** Short label for menus and cards, e.g. "Post scheduler". */
  nav: string;
  /** One line for menus and cards. */
  blurb: string;
  icon: FeatureIcon;
  /** <title> without the " | GrowX" suffix, at most 55 characters. */
  seoTitle: string;
  /** Meta description, 110-160 characters. */
  description: string;
  keywords: string[];
  eyebrow: string;
  h1: string;
  /** 1-2 sentences under the H1. */
  lead: string;
  image: { src: string; alt: string };
  /**
   * A store button right after the three steps, with this line above it, and on phones a way to send the page to a
   * computer instead of a store button that cannot install anything. Only on the pages that set it.
   */
  install?: { title: string; text: string };
  /** Six short benefit cards. */
  highlights: { title: string; text: string; premium?: boolean }[];
  /** Three "how it works" steps. */
  steps: { title: string; text: string }[];
  /** Three or four deeper sections. */
  sections: PageSection[];
  plans: { free: string[]; premium: string[] };
  faq: { q: string; a: string }[];
  /** Heading over the highlights, with the X keyword variant ("X post scheduler", "auto follow on X"). */
  xHeading: string;
  /** Free vs Premium at a glance, real limits only ("-" = not included). */
  limits: { label: string; free: string; premium: string }[];
  /** Free tools (/tools/...) that help with the same job. */
  tools: string[];
  /** Blog post slugs to recommend. */
  relatedPosts: string[];
  /** Other feature pages to recommend. */
  related: FeatureSlug[];
}

/** The jobs the /features hub and the menus group pages by ("tools" is All Tools, new in 2.6.0). */
export type JobGroup = "follow" | "cleanup" | "write" | "analytics" | "tools";

/**
 * A job page at /features/<slug>: one job a person searches for, on the feature page template. Shorter than a feature
 * page (900 to 1,500 words, tests/job-pages.test.ts) and always linked to its parent feature page. Every product claim
 * comes from docs/PRODUCT_FACTS.md or the site copy. Inline text supports **bold**, `code` and [label](/path).
 */
export interface JobPage {
  slug: JobSlug;
  /**
   * The extension version this feature arrived in, when it is 2.6.0 or newer (FEATURE_VERSIONS in site-facts.ts). Newer
   * than the version live on Microsoft Edge: the page has no Edge button and says it is coming to Edge.
   */
  since?: string;
  /** Newer parts of an older feature: the page keeps its Edge button and says which parts Edge does not have yet. */
  newer?: FeatureVersionKey[];
  group: JobGroup;
  /** The feature page this job belongs to: linked from the hero, the breadcrumb and the related cards. */
  parent: FeatureSlug;
  /** Short label for menus and cards (at most 26 characters). */
  nav: string;
  /** One line for menus and cards. */
  blurb: string;
  icon: FeatureIcon;
  /** The one keyword this page targets: in the title, the H1 and the lead (case-insensitive, tests check it). */
  primaryKeyword: string;
  /** <title> without the " | GrowX" suffix. */
  seoTitle: string;
  /** Meta description, 140-160 characters. */
  description: string;
  keywords: string[];
  eyebrow: string;
  h1: string;
  /** The first paragraph: a 40-70 word direct answer that contains the primary keyword. */
  lead: string;
  /** A real screenshot (demo data). A TODO comment marks pages that still borrow a nearby screen. */
  image: { src: string; alt: string };
  highlights: { title: string; text: string; premium?: boolean }[];
  /** Three "how it works" steps. */
  steps: { title: string; text: string }[];
  sections: PageSection[];
  /** "Is it safe?" plus the limits that apply to this job. */
  safety: {
    question: string;
    /** What X itself says about this job, shown first, right under the question. */
    rule?: string;
    points: string[];
  };
  /** Heading over the highlights. */
  xHeading: string;
  /** Free vs Premium at a glance, real limits only ("-" = not included). */
  limits: { label: string; free: string; premium: string }[];
  faq: { q: string; a: string }[];
  /** Free tools (/tools/...): at least one. */
  tools: string[];
  /** Blog posts: at least two. */
  relatedPosts: string[];
  /** Other landing pages to recommend (the parent is always shown first). */
  related: LandingSlug[];
}
