/** URL slugs of the feature landing pages (/features/<slug>). Content lives in feature-pages.ts. */
export const FEATURE_SLUGS = [
  "twitter-auto-follow",
  "twitter-post-scheduler",
  "ai-tweet-writer",
  "twitter-analytics",
  "twitter-unfollower-tracker",
  "twitter-unfollow-tool",
  "twitter-reply-targets",
  "twitter-list-follow",
  "twitter-toolkit",
] as const;
export type FeatureSlug = (typeof FEATURE_SLUGS)[number];
/**
 * The seven main pillars (menus, footer, home bento). Other landing pages, such as List follow and All Tools (2.6.0),
 * are linked where they fit.
 */
export type PillarSlug = Exclude<FeatureSlug, "twitter-list-follow" | "twitter-toolkit">;

/**
 * Job pages (/features/<slug>): one page per job a person searches for, on the feature page template, each linked to
 * its parent feature page. Content lives in job-pages.ts. Grouped by job in JOB_GROUPS (the /features hub and menus).
 */
export const JOB_SLUGS = [
  "follow-followers-of-any-account",
  "follow-from-post-likes-and-replies",
  "follow-from-hashtags-and-search",
  "bulk-follow-twitter",
  "auto-unfollow-non-followers",
  "unfollow-inactive-twitter-accounts",
  "mass-unfollow-twitter",
  "twitter-follow-back-checker",
  "twitter-follower-tracker",
  "twitter-thread-scheduler",
  "best-time-to-post-on-twitter",
  "x-reply-buttons",
  "twitter-audience-quality",
  "twitter-top-fans",
  "manage-multiple-x-accounts",
  // All Tools (2.6.0): content in job-pages-tools.ts.
  "twitter-following-tracker",
  "twitter-mention-tracker",
  "remove-twitter-followers",
  "delete-old-tweets",
  "bulk-schedule-tweets",
  "export-twitter-followers",
  "twitter-list-manager",
  "twitter-bookmarks-manager",
  "twitter-giveaway-picker",
  "twitter-circle-generator",
  // New follower DM (2.6.2) and Auto follow back (2.6.3): content in job-pages-tools.ts.
  "twitter-auto-follow-back",
  "twitter-auto-dm",
] as const;
export type JobSlug = (typeof JOB_SLUGS)[number];

/** Every page under /features/<slug>. */
export type LandingSlug = FeatureSlug | JobSlug;
export const LANDING_SLUGS: readonly LandingSlug[] = [...FEATURE_SLUGS, ...JOB_SLUGS];
