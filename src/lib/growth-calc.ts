/**
 * The free Twitter growth calculator (/tools/twitter-growth-calculator). A plain estimate, shown with its formula:
 *   followers needed = goal - current followers
 *   follows needed   = followers needed / follow-back rate
 *   days to goal     = follows needed / follows per day
 * It ignores unfollows, followers you gain without following anyone, and X's own limits. Runs in the browser.
 */
export interface GrowthInput {
  current: number;
  goal: number;
  /** Follows per day. */
  dailyFollows: number;
  /** Follow-back rate in percent (0-100], entered by the user. */
  followBackRate: number;
}

export type GrowthEstimate =
  | { status: "incomplete" }
  | { status: "invalid-rate" }
  | { status: "reached" }
  | { status: "ok"; needed: number; follows: number; days: number; gainedPerDay: number };

/** "8", "8.5", "8,5" or "8%" as a percent; NaN when it is not a number. */
export function parseRate(v: string): number {
  const t = v.trim().replace(/%$/, "").replace(",", ".").trim();
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

export function growthEstimate({ current, goal, dailyFollows, followBackRate }: GrowthInput): GrowthEstimate {
  if (!(goal > 0) || !(dailyFollows > 0) || Number.isNaN(followBackRate) || current < 0) return { status: "incomplete" };
  if (!(followBackRate > 0) || followBackRate > 100) return { status: "invalid-rate" };
  if (goal <= current) return { status: "reached" };
  const needed = goal - current;
  const follows = Math.ceil(needed / (followBackRate / 100));
  const days = Math.ceil(follows / dailyFollows);
  return { status: "ok", needed, follows, days, gainedPerDay: (dailyFollows * followBackRate) / 100 };
}
