import { describe, expect, it } from "vitest";
import { demoDay, laneDots, LANE, lanePath, laneRadius, LINE } from "@/components/home/track";
import { PACE_PRESETS } from "@/config/paces";

const gaps = (dots: string) => dots.split(" ").map(Number).filter((_, i) => i % 2 === 1);
const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);

describe("the home page's running track: one lane per pace, one dot per follow", () => {
  it("draws as many dots between two breaks as the pace follows people, with the longest gap for the break", () => {
    for (const p of PACE_PRESETS) {
      const g = gaps(laneDots(p));
      expect(g, p.id).toHaveLength(p.restEvery);
      expect(Math.max(...g.slice(0, -1)), p.id).toBeLessThan(g[g.length - 1]);
    }
  });

  it("spaces the dots by the pace's follows per hour, so a faster lane has closer dots", () => {
    const perFollow = PACE_PRESETS.map((p) => sum(gaps(laneDots(p))) / p.restEvery);
    PACE_PRESETS.forEach((p, i) => expect(perFollow[i] * p.perHour, p.id).toBeCloseTo(perFollow[0] * PACE_PRESETS[0].perHour, -1));
    for (let i = 1; i < perFollow.length; i++) expect(perFollow[i]).toBeLessThan(perFollow[i - 1]);
  });

  it("lays the lanes side by side, each with the same white line before the next", () => {
    for (let i = 1; i < PACE_PRESETS.length; i++) expect(laneRadius(i) - laneRadius(i - 1)).toBe(LANE + LINE);
    expect(new Set(PACE_PRESETS.map((_, i) => lanePath(i))).size).toBe(PACE_PRESETS.length);
  });

  it("shows a day in the popup that this pace really allows, also after one more follow", () => {
    for (const p of PACE_PRESETS) {
      const d = demoDay(p);
      expect(d.done + 1, p.id).toBeLessThanOrEqual(p.perDay);
      expect(d.hour + 1, p.id).toBeLessThanOrEqual(p.perHour);
      expect(d.hour, p.id).toBeLessThanOrEqual(d.done);
      expect(d.next, p.id).toBeGreaterThan(0);
      expect(d.next, p.id).toBeLessThanOrEqual(p.delay[1]);
      expect(d.after, p.id).toBeGreaterThanOrEqual(p.delay[0]);
      expect(d.after, p.id).toBeLessThanOrEqual(p.delay[1]);
    }
  });
});
