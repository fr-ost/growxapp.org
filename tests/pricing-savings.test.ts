import { describe, expect, it } from "vitest";
import { YEARLY_PER_MONTH, formatUsd, getTier, monthsOfMonthly, yearlySavings } from "@/config/pricing";
import { getAlternative } from "@/content/alternatives";

describe("pricing: what Yearly and Lifetime save against Monthly", () => {
  it("uses the configured prices", () => {
    expect(getTier("PRO_MONTHLY").priceCents).toBe(299);
    expect(getTier("PRO_MONTHLY").priceLabel).toBe("$2.99");
    expect(getTier("PRO_YEARLY").priceCents).toBe(1999);
    expect(getTier("PRO_YEARLY").priceLabel).toBe("$19.99");
  });

  it("12 Monthly payments vs one Yearly payment", () => {
    const s = yearlySavings();
    expect(s.yearOfMonthlyCents).toBe(3588);
    expect(s.savedCents).toBe(1589);
    // (3588 - 1999) / 3588 = 44.3%: rounded down, never overstated
    expect(s.pct).toBe(44);
    expect(formatUsd(s.yearOfMonthlyCents)).toBe("$35.88");
    expect(formatUsd(s.savedCents)).toBe("$15.89");
    expect(YEARLY_PER_MONTH).toBe("$1.67");
    expect(getTier("PRO_YEARLY").blurb).toContain("about $1.67 a month");
  });

  it("Lifetime in months of Monthly", () => {
    expect(monthsOfMonthly(getTier("PRO_LIFETIME").priceCents ?? 0)).toBe(20);
    expect(monthsOfMonthly(getTier("PRO_LIFETIME").earlyBird?.priceCents ?? 0)).toBe(10);
  });

  it("Lifetime in years of Yearly, as the Circleboom page words it", () => {
    const yearly = getTier("PRO_YEARLY").priceCents ?? 1;
    const lifetime = getTier("PRO_LIFETIME");
    expect((lifetime.priceCents ?? 0) / yearly).toBeCloseTo(3, 1);
    expect((lifetime.earlyBird?.priceCents ?? 0) / yearly).toBeCloseTo(1.5, 1);
    const page = JSON.stringify(getAlternative("circleboom"));
    expect(page).toContain("about the same as three years of the yearly plan");
    expect(page).toContain("equals a year and a half");
  });
});
