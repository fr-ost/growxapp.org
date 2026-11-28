"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { DemoProps } from "./frame";

/**
 * The decorative mini-demos, rendered in the browser only. Their markup and props stay out of the page's HTML and RSC
 * payload (Task 6, page weight); each demo's code and CSS load as their own chunk when it mounts. A placeholder of the
 * demo's fixed height (sm 205px, md 249px, lg 337px, measured) holds the space, so nothing shifts when it appears.
 */
const demos = {
  "follow-queue": dynamic(() => import("./follow-queue").then((m) => m.DemoFollowQueue), { ssr: false }),
  "queue-slots": dynamic(() => import("./queue-slots").then((m) => m.DemoQueueSlots), { ssr: false }),
  "ai-draft": dynamic(() => import("./ai-draft").then((m) => m.DemoAiDraft), { ssr: false }),
  heatmap: dynamic(() => import("./heatmap").then((m) => m.DemoHeatmap), { ssr: false }),
  "follower-diff": dynamic(() => import("./follower-diff").then((m) => m.DemoFollowerDiff), { ssr: false }),
  cleanup: dynamic(() => import("./cleanup").then((m) => m.DemoCleanup), { ssr: false }),
  "reply-targets": dynamic(() => import("./reply-targets").then((m) => m.DemoReplyTargets), { ssr: false }),
  palette: dynamic(() => import("./palette").then((m) => m.DemoPalette), { ssr: false }),
} as const;

export type DemoName = keyof typeof demos;

const RESERVE: Record<NonNullable<DemoProps["size"]>, string> = { sm: "min-h-[205px]", md: "min-h-[249px]", lg: "min-h-[337px]" };

const subscribe = (query: string) => (cb: () => void) => {
  const m = window.matchMedia(query);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * A demo by name. `minWidth` mounts it only at that viewport width and up (for demos that are hidden below it anyway);
 * `reserve` keeps the placeholder height (off for absolutely positioned demos, which take no space).
 */
export function LazyDemo({ name, minWidth, reserve = true, ...props }: DemoProps & { name: DemoName; minWidth?: number; reserve?: boolean }) {
  const query = `(min-width: ${minWidth ?? 0}px)`;
  const show = useSyncExternalStore(
    subscribe(query),
    () => window.matchMedia(query).matches,
    () => false,
  );
  const Demo = demos[name];
  return <div className={reserve ? RESERVE[props.size ?? "md"] : undefined}>{show ? <Demo {...props} /> : null}</div>;
}
