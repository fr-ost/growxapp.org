import { afterEach, describe, expect, it, vi } from "vitest";
import { cardPaymentsLiveFrom } from "@/config/card-live";
import { cardPaymentsLive } from "@/lib/billing/config";

/** The build-time switch for the public payment wording (card payments named only once they are live). */
const KEYS = { FREEMIUS_PRODUCT_ID: "46819", FREEMIUS_API_KEY: "a", FREEMIUS_SECRET_KEY: "s", FREEMIUS_PUBLIC_KEY: "p" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("card payments switch", () => {
  it("next.config.ts's flag agrees with the server's freemiusStatus in every case", () => {
    const cases: Record<string, string | undefined>[] = [
      {},
      { ...KEYS },
      { ...KEYS, FREEMIUS_SANDBOX: "true" },
      { ...KEYS, FREEMIUS_SANDBOX: "false" },
      { ...KEYS, FREEMIUS_SANDBOX: "false", BILLING_LIVE_APPROVED: "true" },
      { ...KEYS, FREEMIUS_SANDBOX: " false ", BILLING_LIVE_APPROVED: "true" },
      { ...KEYS, FREEMIUS_PRODUCT_ID: "1", FREEMIUS_SANDBOX: "false", BILLING_LIVE_APPROVED: "true" },
      { ...KEYS, FREEMIUS_SECRET_KEY: "", FREEMIUS_SANDBOX: "false", BILLING_LIVE_APPROVED: "true" },
    ];
    for (const env of cases) expect(cardPaymentsLiveFrom(env), JSON.stringify(env)).toBe(cardPaymentsLive(env));
    expect(cases.filter((env) => cardPaymentsLiveFrom(env))).toHaveLength(2);
  });

  it("off: every page keeps its crypto-only wording", async () => {
    vi.stubEnv("NEXT_PUBLIC_CARD_PAYMENTS", "0");
    const { PLAN_SUMMARY } = await import("@/config/pricing");
    expect(PLAN_SUMMARY.PRO_MONTHLY).toBe("Premium for 30 days, prepaid in crypto. Does not renew automatically.");
  });

  it("on: the wording names card payments, says card plans renew until canceled, and keeps crypto's no-renewal promise", async () => {
    vi.stubEnv("NEXT_PUBLIC_CARD_PAYMENTS", "1");
    const { PLAN_SUMMARY } = await import("@/config/pricing");
    const { allFaqs } = await import("@/content/faq");
    expect(PLAN_SUMMARY.PRO_MONTHLY).toMatch(/renews by card until you cancel/);
    expect(PLAN_SUMMARY.PRO_MONTHLY).toMatch(/prepaid in crypto that never renew/);
    const how = allFaqs.find((i) => i.q === "How do I pay?");
    expect(how?.a).toMatch(/^By card through Freemius, our reseller and merchant of record/);
    expect(how?.a).toMatch(/never renew by themselves/);
    for (const text of [...Object.values(PLAN_SUMMARY), how?.a ?? ""]) expect(text).not.toMatch(/[\u2013\u2014]/);
  });
});
