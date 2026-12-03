import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCKUP_WHITE_SVG } from "@/lib/brand-svg";

const pub = (f: string) => readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8");

describe("logo pack files", () => {
  it("the social cards draw the same white lockup as public/brand", () => {
    expect(LOCKUP_WHITE_SVG).toBe(pub("brand/growx-logo-horizontal-white.svg"));
  });

  it("the favicon SVG and logo.svg are the pack's icon, and no logo file carries scripts or outside links", () => {
    expect(pub("icon.svg")).toBe(pub("brand/growx-icon.svg"));
    expect(pub("logo.svg")).toBe(pub("brand/growx-icon.svg"));
    for (const f of ["icon.svg", "logo.svg", "badges/growx-badge.svg", "brand/growx-logo-horizontal-onlight.svg", "brand/growx-logo-horizontal-ondark.svg", "brand/growx-wordmark-white.svg"]) {
      expect(pub(f), f).not.toMatch(/<script|<foreignObject|href=|\son[a-z]+\s*=/i);
    }
  });

  it("the embeddable badge keeps its 220 x 56 size (sites embed it with fixed width and height)", () => {
    expect(pub("badges/growx-badge.svg")).toMatch(/<svg[^>]*width="220" height="56" viewBox="0 0 220 56"/);
  });

  it("the badge nests the current white lockup, at least 100 px wide with clear space (rebuild: scripts/make-icons.mjs)", () => {
    const badge = pub("badges/growx-badge.svg");
    const lockup = pub("brand/growx-logo-horizontal-white.svg");
    const inner = lockup.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<title>[\s\S]*?<\/title>/, "");
    expect(badge).toContain(inner);
    const m = badge.match(/<svg x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" viewBox="0 0 ([\d.]+) ([\d.]+)">/);
    expect(m, "nested lockup").not.toBeNull();
    const [x, y, w, h, vw, vh] = m!.slice(1).map(Number);
    expect(w).toBeGreaterThanOrEqual(100);
    expect(w / h).toBeCloseTo(vw / vh, 2);
    // Clear space of half the icon's height (the lockup's height) above and below, inside the 56 px pill.
    expect(y).toBeGreaterThanOrEqual(h / 2);
    expect(56 - (y + h)).toBeGreaterThanOrEqual(h / 2);
    expect(x + w).toBeLessThanOrEqual(220 - h / 2);
  });
});
