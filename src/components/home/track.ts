import type { PACE_PRESETS } from "@/config/paces";

type Pace = (typeof PACE_PRESETS)[number];

/**
 * The running track of the home page: one lane per follow pace, one dot per follow. The dots are not decoration, they are
 * the pace: they sit as far apart as the follows are in time, in rounds that end with the pace's break.
 */

/** Width of a lane and of the white line between two lanes, in px. */
export const LANE = 54;
export const LINE = 4;

/** Radius of the inside edge of the first lane in the bend. */
const INSIDE = 236;
/** Where the bend turns: the lanes come from the left below this point and go up on its right. */
export const TURN = { x: 860, y: 300 };
/** The drawing's size (the SVG's viewBox); its bottom edge is the outside edge of the last lane. */
export const TRACK_SIZE = { width: 1300, height: TURN.y + INSIDE + 4 * LANE + 3 * LINE };

/** The length of lane that stands for one hour. */
const HOUR = 2150;

/** Radius of the middle of lane i in the bend. */
export const laneRadius = (i: number) => INSIDE + i * (LANE + LINE) + LANE / 2;

/** The middle of lane i, from the start line on the left, round the bend and up. */
export function lanePath(i: number): string {
  const r = laneRadius(i);
  return `M200 ${TURN.y + r}H${TURN.x}A${r} ${r} 0 0 0 ${TURN.x + r} ${TURN.y}V-40`;
}

/** The stroke dashes that draw one round of a pace: a dot (no length, round ends) and the gap to the next one. */
export function laneDots({ perHour, restEvery }: Pick<Pace, "perHour" | "restEvery">): string {
  const share = HOUR / perHour;
  // Follows come a little closer together than their share of the hour; what that saves is the break at the end.
  const gap = share * 0.86;
  const rest = gap + share * 0.14 * restEvery;
  return Array.from({ length: restEvery }, (_, i) => `0 ${(i === restEvery - 1 ? rest : gap).toFixed(1)}`).join(" ");
}

/** The numbers the demo popup shows for a pace: three hours into the day, a little before the next follow. */
export function demoDay({ delay: [min, max], perHour }: Pick<Pace, "delay" | "perHour">) {
  return {
    done: 3 * perHour,
    hour: Math.round(perHour * 0.86),
    /** Seconds until the next follow, and until the one after it. */
    next: Math.round(((min + max) / 2) * 0.56),
    after: Math.round(min + (max - min) * 0.6),
  };
}
