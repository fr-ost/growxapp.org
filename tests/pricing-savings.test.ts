import { describe, expect, it } from "vitest";
import { formatUsd, getTier, monthsOfMonthly, yearlySavings } from "@/config/pricing";

describe("pricing: what Yearly and Lifetime save against Monthly", () => {
  it("uses the configured prices", () => {
    expect(getTier("PRO_MONTHLY").priceCents).toBe(299);
    expect(getTier("PRO_MONTHLY").priceLabel).toBe("$2.99");
    expect(getTier("PRO_YEARLY").priceCents).toBe(1499);
  });

  it("12 Monthly payments vs one Yearly payment", () => {
    const s = yearlySavings();
    expect(s.yearOfMonthlyCents).toBe(3588);
    expect(s.savedCents).toBe(2089);
    // (3588 - 1499) / 3588 = 58.2%: rounded down, never overstated
    expect(s.pct).toBe(58);
    expect(formatUsd(s.yearOfMonthlyCents)).toBe("$35.88");
    expect(formatUsd(s.savedCents)).toBe("$20.89");
  });

  it("Lifetime in months of Monthly", () => {
    expect(monthsOfMonthly(getTier("PRO_LIFETIME").priceCents ?? 0)).toBe(20);
    expect(monthsOfMonthly(getTier("PRO_LIFETIME").earlyBird?.priceCents ?? 0)).toBe(10);
  });
});
