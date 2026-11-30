import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { XAccountSummary } from "@/lib/x-accounts";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
const { XAccountsManager } = await import("@/components/x-accounts-manager");

const linked = (n: number) => Array.from({ length: n }, (_, i) => ({ username: `acct${i}`, normalizedUsername: `acct${i}`, linkedAt: "2026-11-01T00:00:00Z" }));
const summary = (purchased: number, gifted = 0, used = 2 + purchased + gifted): XAccountSummary => {
  const allowed = 2 + purchased + gifted;
  return { linkedXAccounts: linked(used), baseAccountSlots: 2, purchasedExtraSlots: purchased, giftedExtraSlots: gifted, allowedAccountSlots: allowed, usedAccountSlots: used, availableAccountSlots: Math.max(0, allowed - used) };
};
const render = (s: XAccountSummary, checkoutAvailable = true) =>
  renderToStaticMarkup(createElement(XAccountsManager, { summary: s, priceLabel: "$0.99", checkoutAvailable, suggestion: null })).replace(/<!-- -->/g, "");

describe("dashboard X accounts: the 10 purchased slot limit", () => {
  it("states the limit next to the price", () => {
    expect(render(summary(0, 0, 1))).toContain("extra slots cost $0.99 each, one-time, up to 10 per account.");
  });

  it("offers one more slot while fewer than 10 are bought", () => {
    const html = render(summary(9));
    expect(html).toContain("Buy 1 extra slot ($0.99)");
    expect(html).toContain("Each account can buy up to 10 extra slots.");
    expect(html).not.toContain('data-testid="x-slot-limit"');
  });

  it("shows no buy button once 10 are bought", () => {
    const html = render(summary(10));
    expect(html).toContain('data-testid="x-slot-limit"');
    expect(html).toContain("This account has bought the maximum of <strong>10 extra slots</strong>, so no more slots can be bought.");
    expect(html).not.toContain("Buy 1 extra slot");
  });

  it("gifted slots do not count toward the limit", () => {
    const html = render(summary(3, 9));
    expect(html).toContain("Buy 1 extra slot ($0.99)");
    expect(html).not.toContain('data-testid="x-slot-limit"');
  });

  it("with free slots left, the link form shows and nothing is offered for sale", () => {
    const html = render(summary(10, 0, 11));
    expect(html).toContain("Add an X username");
    expect(html).not.toContain("Buy 1 extra slot");
    expect(html).not.toContain('data-testid="x-slot-limit"');
  });
});
