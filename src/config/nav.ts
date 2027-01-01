import type { FeatureIcon, JobGroup } from "@/content/feature-types";
import type { LandingSlug, PillarSlug } from "@/content/feature-slugs";

/** The feature menu (header, footer, home). Kept small so the client header stays light. */
export const featureNav: { slug: PillarSlug; label: string; blurb: string; icon: FeatureIcon }[] = [
  { slug: "twitter-auto-follow", label: "Smart auto follow", blurb: "Follow people likely to follow back, at a human pace", icon: "target" },
  { slug: "twitter-post-scheduler", label: "Post scheduler", blurb: "Queue posts and threads for your best times", icon: "calendar" },
  { slug: "ai-tweet-writer", label: "GrowX AI writer", blurb: "Ideas, hooks and threads in your voice and language", icon: "wand" },
  { slug: "twitter-analytics", label: "Analytics", blurb: "Every post's numbers and your best time to post", icon: "chart" },
  { slug: "twitter-unfollower-tracker", label: "Unfollower tracker", blurb: "See who followed and who unfollowed you", icon: "users" },
  { slug: "twitter-unfollow-tool", label: "Unfollow tool", blurb: "Clean up non-followers and inactive accounts", icon: "userX" },
  { slug: "twitter-reply-targets", label: "AI Reply Assistant", blurb: "Fresh posts in your niche, with AI replies you approve", icon: "message" },
];

/**
 * Every page under /features, grouped by job: the /features hub, the header menu, the footer and llms.txt. Labels match
 * each page's `nav` (tests/job-pages.test.ts). Kept here, apart from the page copy, so the client header stays light.
 */
export const featureMenu: readonly { id: JobGroup; label: string; summary: string; items: readonly { slug: LandingSlug; label: string }[] }[] = [
  {
    id: "follow",
    label: "Follow",
    summary: "Find the right people, follow them at a human pace, and welcome the people who follow you.",
    items: [
      { slug: "twitter-auto-follow", label: "Smart auto follow" },
      { slug: "twitter-list-follow", label: "List follow" },
      { slug: "follow-followers-of-any-account", label: "Followers of any account" },
      { slug: "follow-from-post-likes-and-replies", label: "Post likers and repliers" },
      { slug: "follow-from-hashtags-and-search", label: "Hashtag and search" },
      { slug: "bulk-follow-twitter", label: "Bulk follow" },
      { slug: "twitter-auto-follow-back", label: "Auto follow back" },
      { slug: "twitter-auto-dm", label: "New follower DM" },
    ],
  },
  {
    id: "cleanup",
    label: "Unfollow and cleanup",
    summary: "See who left, clear out non-followers and bot followers, and delete old posts with a backup first.",
    items: [
      { slug: "twitter-unfollow-tool", label: "Unfollow tool" },
      { slug: "twitter-unfollower-tracker", label: "Unfollower tracker" },
      { slug: "auto-unfollow-non-followers", label: "Auto unfollow" },
      { slug: "unfollow-inactive-twitter-accounts", label: "Unfollow inactive accounts" },
      { slug: "mass-unfollow-twitter", label: "Mass unfollow" },
      { slug: "twitter-follow-back-checker", label: "Follow back checker" },
      { slug: "twitter-follower-tracker", label: "Follower tracker" },
      { slug: "remove-twitter-followers", label: "Remove followers" },
      { slug: "delete-old-tweets", label: "Delete old tweets" },
    ],
  },
  {
    id: "write",
    label: "Write and schedule",
    summary: "Write posts, threads and replies, and post them at your best times.",
    items: [
      { slug: "twitter-post-scheduler", label: "Post scheduler" },
      { slug: "ai-tweet-writer", label: "GrowX AI writer" },
      { slug: "twitter-reply-targets", label: "AI Reply Assistant" },
      { slug: "twitter-thread-scheduler", label: "Thread scheduler" },
      { slug: "best-time-to-post-on-twitter", label: "Best time to post" },
      { slug: "x-reply-buttons", label: "AI reply buttons" },
      { slug: "bulk-schedule-tweets", label: "Bulk schedule (CSV)" },
    ],
  },
  {
    id: "analytics",
    label: "Analytics",
    summary: "Know what works, who is real and who your fans are.",
    items: [
      { slug: "twitter-analytics", label: "Analytics" },
      { slug: "twitter-audience-quality", label: "Audience quality" },
      { slug: "twitter-top-fans", label: "Top fans" },
      { slug: "manage-multiple-x-accounts", label: "Multiple X accounts" },
    ],
  },
  {
    id: "tools",
    label: "All Tools",
    summary: "Watch accounts and mentions, export lists, manage X Lists and run giveaways.",
    items: [
      { slug: "twitter-toolkit", label: "All Tools" },
      { slug: "twitter-following-tracker", label: "Account watcher" },
      { slug: "twitter-mention-tracker", label: "Mention tracker" },
      { slug: "export-twitter-followers", label: "Export followers" },
      { slug: "twitter-list-manager", label: "X List manager" },
      { slug: "twitter-bookmarks-manager", label: "Bookmarks manager" },
      { slug: "twitter-giveaway-picker", label: "Giveaway picker" },
      { slug: "twitter-circle-generator", label: "My X Circle" },
    ],
  },
];

export const toolNav = [
  { href: "/tools/twitter-shadowban-checker", label: "Shadowban checker", blurb: "Test for a search ban and hidden replies" },
  { href: "/tools/tweet-character-counter", label: "Tweet character counter", blurb: "Count characters the way X does" },
  { href: "/tools/twitter-thread-maker", label: "Twitter thread maker", blurb: "Split long text into a numbered thread" },
  { href: "/tools/twitter-engagement-rate-calculator", label: "Engagement rate calculator", blurb: "How well a post landed with its viewers" },
  { href: "/tools/twitter-follower-ratio-calculator", label: "Follower ratio calculator", blurb: "Your ratio and room left under the following cap" },
  { href: "/tools/twitter-bold-text-generator", label: "Bold text generator", blurb: "Bold and italic letters for posts and bios" },
  { href: "/tools/tweet-templates", label: "52 tweet templates", blurb: "Fill-in formats for hooks, threads and more" },
  { href: "/tools/twitter-bio-generator", label: "Bio generator", blurb: "X bio ideas that fit 160 characters" },
  { href: "/tools/twitter-growth-calculator", label: "Growth calculator", blurb: "Days and follows to reach your follower goal" },
  { href: "/tools/twitter-username-generator", label: "Username generator", blurb: "X handle ideas that fit 4 to 15 characters" },
  { href: "/tools/x-profile-checker", label: "Profile checker", blurb: "Score your X profile and get a list of fixes" },
] as const;

/** The landing page ads point at: a plain header and footer, not indexed (src/app/get/page.tsx). */
export const AD_LANDING_PATH = "/get";
