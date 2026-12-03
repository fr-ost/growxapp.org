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
});
