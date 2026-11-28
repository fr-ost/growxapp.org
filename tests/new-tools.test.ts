import { describe, expect, it } from "vitest";
import { growthEstimate, parseRate } from "@/lib/growth-calc";
import { HANDLE_MAX, HANDLE_MIN, checkHandle, usernameIdeas } from "@/lib/username";
import { WEIGHTS, bioPoints, profileCheck } from "@/lib/profile-check";

describe("growth calculator", () => {
  it("follows the formula shown on the page", () => {
    // 1,000 more followers at a 10% follow-back rate = 10,000 follows; at 100 a day = 100 days.
    expect(growthEstimate({ current: 500, goal: 1500, dailyFollows: 100, followBackRate: 10 })).toEqual({ status: "ok", needed: 1000, follows: 10000, days: 100, gainedPerDay: 10 });
    expect(growthEstimate({ current: 0, goal: 7, dailyFollows: 3, followBackRate: 33 })).toMatchObject({ follows: 22, days: 8 });
  });
  it("needs every input, and a rate between 0 and 100", () => {
    expect(growthEstimate({ current: 10, goal: 0, dailyFollows: 100, followBackRate: 10 }).status).toBe("incomplete");
    expect(growthEstimate({ current: 10, goal: 50, dailyFollows: 0, followBackRate: 10 }).status).toBe("incomplete");
    expect(growthEstimate({ current: 10, goal: 50, dailyFollows: 100, followBackRate: Number.NaN }).status).toBe("incomplete");
    expect(growthEstimate({ current: 10, goal: 50, dailyFollows: 100, followBackRate: 0 }).status).toBe("invalid-rate");
    expect(growthEstimate({ current: 10, goal: 50, dailyFollows: 100, followBackRate: 120 }).status).toBe("invalid-rate");
    expect(growthEstimate({ current: 80, goal: 50, dailyFollows: 100, followBackRate: 10 }).status).toBe("reached");
  });
  it("reads rates with a %, a comma or a dot", () => {
    expect(parseRate("8")).toBe(8);
    expect(parseRate("8.5%")).toBe(8.5);
    expect(parseRate("8,5")).toBe(8.5);
    expect(parseRate("")).toBeNaN();
    expect(parseRate("ten")).toBeNaN();
  });
});

describe("username generator", () => {
  it("checks only length and characters", () => {
    expect(checkHandle("@sam_rivera").ok).toBe(true);
    expect(checkHandle("sam").problems[0]).toMatch(/Too short/);
    expect(checkHandle("a".repeat(16)).problems[0]).toMatch(/Too long/);
    expect(checkHandle("sam.rivera").ok).toBe(false);
    expect(checkHandle("josé").ok).toBe(false);
    expect(checkHandle("").ok).toBe(false);
  });
  it("only suggests names that pass the check, without duplicates", () => {
    const ideas = usernameIdeas("José Rivera", "design, SaaS");
    expect(ideas.length).toBeGreaterThan(10);
    for (const i of ideas) {
      expect(checkHandle(i).ok, i).toBe(true);
      expect(i.length).toBeGreaterThanOrEqual(HANDLE_MIN);
      expect(i.length).toBeLessThanOrEqual(HANDLE_MAX);
    }
    expect(new Set(ideas.map((i) => i.toLowerCase())).size).toBe(ideas.length);
    expect(ideas).toContain("JoseRivera");
    expect(usernameIdeas("", "")).toEqual([]);
    expect(usernameIdeas("", "crypto").length).toBeGreaterThan(0);
  });
});

describe("profile checker", () => {
  it("weights add up to 100", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it("waits for every answer", () => {
    expect(profileCheck({ bio: "" })).toEqual({ status: "incomplete", answered: 0, total: 6 });
  });
  it("scores a complete profile 100 and lists no fixes", () => {
    const r = profileCheck({ photo: "face", banner: "custom", bio: "Designer helping SaaS founders ship clearer products. Posts on UX, onboarding and pricing pages.", pinned: "best", link: "yes", frequency: "daily" });
    expect(r).toMatchObject({ status: "ok", score: 100, fixes: [] });
  });
  it("lists the biggest fixes first", () => {
    const r = profileCheck({ photo: "none", banner: "none", bio: "", pinned: "none", link: "no", frequency: "rare" });
    if (r.status !== "ok") throw new Error("expected a result");
    expect(r.score).toBe(3);
    expect(r.fixes.map((f) => f.points)).toEqual([...r.fixes.map((f) => f.points)].sort((a, b) => b - a));
    expect(r.fixes[0].area).toMatch(/Bio|Posting/);
  });
  it("flags long bios and hashtag-heavy bios", () => {
    expect(bioPoints("x".repeat(170)).fixes[0]).toMatch(/160/);
    expect(bioPoints("Short").points).toBe(12);
    expect(bioPoints("Designer helping founders ship better products every week #ux #saas #design").fixes.join(" ")).toMatch(/hashtags/);
  });
});
