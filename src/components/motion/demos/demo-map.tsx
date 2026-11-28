import type { FeatureSlug } from "@/content/feature-slugs";
import type { DemoName } from "./lazy-demo";

/** The demo for each feature page and each /features group (rendered in the browser by LazyDemo). */
export const FEATURE_DEMO: Partial<Record<FeatureSlug, DemoName>> = {
  "twitter-auto-follow": "follow-queue",
  "twitter-post-scheduler": "queue-slots",
  "ai-tweet-writer": "ai-draft",
  "twitter-analytics": "heatmap",
  "twitter-unfollower-tracker": "follower-diff",
  "twitter-unfollow-tool": "cleanup",
  "twitter-reply-targets": "reply-targets",
};

export type DemoGroup = "grow" | "create" | "ai" | "engage" | "insights" | "cleanup" | "more";

export const GROUP_DEMO: Record<DemoGroup, DemoName> = {
  grow: "follow-queue",
  create: "queue-slots",
  ai: "ai-draft",
  engage: "reply-targets",
  insights: "heatmap",
  cleanup: "cleanup",
  more: "palette",
};
