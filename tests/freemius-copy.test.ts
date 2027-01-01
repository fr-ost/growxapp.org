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

  it("on: no page still promises that every plan is prepaid or never renews, or sends buyers to Telegram to pay", async () => {
    vi.stubEnv("NEXT_PUBLIC_CARD_PAYMENTS", "1");
    const texts = await allPaymentTexts();
    const sentences = texts.flatMap((t) => t.split(/(?<=[.!?])\s+/));
    const noRenew = /never renew|do(?:es)? not renew|don't renew|no auto-?renew|no automatic renewal|prepaid, no subscription/i;
    // a no-renewal promise is only true for crypto, so it must say so in the same sentence
    const unqualified = sentences.filter((x) => noRenew.test(x) && !/crypto/i.test(x));
    expect(unqualified).toEqual([]);
    expect(sentences.filter((x) => /pay another way/i.test(x))).toEqual([]);
    // the monthly and yearly card plans renew, so the plans as a whole are not "prepaid"
    expect(sentences.filter((x) => /prepaid Premium plans/i.test(x))).toEqual([]);
    // paying by card is no longer a reason to pick a competitor
    expect(sentences.filter((x) => /need to pay by card/i.test(x))).toEqual([]);
    const { allFaqs } = await import("@/content/faq");
    expect(allFaqs.find((i) => i.q === "Does Premium renew automatically?")?.a).toMatch(/^Only card subscriptions do/);
    expect(allFaqs.find((i) => i.q === "How much does GrowX Premium cost?")?.a).toMatch(/renew until you cancel/);
  });

  it("off: the crypto-only wording (and its Telegram fallback) stays as it was", async () => {
    vi.stubEnv("NEXT_PUBLIC_CARD_PAYMENTS", "0");
    const { allFaqs } = await import("@/content/faq");
    expect(allFaqs.find((i) => i.q === "How do I pay?")?.a).toMatch(/Message us on Telegram/);
    const texts = await allPaymentTexts();
    // no GrowX card wording yet (competitor reasons such as "you need to pay by card" stay)
    expect(texts.join(" ")).not.toMatch(/by card or|card or crypto|renews? by card|card subscriptions? do/i);
  });
});

describe("plan button label", () => {
  it("names every way the plan can be paid right now", async () => {
    const { payLabel } = await import("@/components/billing/buy-buttons");
    expect(payLabel(true, true)).toBe("Pay with Card/Crypto");
    expect(payLabel(false, true)).toBe("Pay with crypto");
    expect(payLabel(true, false)).toBe("Pay with card");
  });
});

/** Every piece of public copy that talks about paying or renewing (FAQ, home FAQ, plan blurbs, comparisons, posts). */
async function allPaymentTexts(): Promise<string[]> {
  const { allFaqs } = await import("@/content/faq");
  const { faqs } = await import("@/content/home-faqs");
  const { pricingTiers, PLAN_SUMMARY } = await import("@/config/pricing");
  const { alternativePages } = await import("@/content/alternatives");
  const { posts } = await import("@/content/posts");
  const flat = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(flat) : v && typeof v === "object" ? Object.values(v).flatMap(flat) : []);
  return [allFaqs, faqs, pricingTiers, PLAN_SUMMARY, alternativePages, posts].flatMap(flat).filter((t) => /renew|prepaid|pay|card|crypto/i.test(t));
}

