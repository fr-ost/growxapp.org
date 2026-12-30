import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

/** The Freemius sync service with a fake SDK and a recording admin client: which billing effects it applies, and when not. */
/** Freemius payments of the user: served by the low-level client in pages (count/offset), like the real API. */
let payments: Record<string, unknown>[] = [];
let paymentsStatus = 200;
const GET = vi.fn(async (_path: string, opts: { params: { query: { count: number; offset: number } } }) => {
  const { count, offset } = opts.params.query;
  return paymentsStatus === 200 ? { response: { status: 200 }, data: { payments: payments.slice(offset, offset + count) } } : { response: { status: paymentsStatus }, data: undefined };
});
const sdk = {
  purchase: { retrievePurchase: vi.fn(), retrievePurchasesByEmail: vi.fn() },
  api: { productId: "21000", license: { retrieve: vi.fn() }, __unstable_ApiClient: { GET } },
};
let sandbox = false;
vi.mock("@/lib/billing/freemius/client", () => ({ getFreemius: () => sdk, freemiusSandbox: () => sandbox }));
const { syncFreemiusLicense, reconcileFreemiusOrder } = await import("@/lib/billing/freemius/sync");
const { licenseIdOf } = await import("@/lib/billing/freemius/webhook");
const { productForFreemiusPlan, FREEMIUS_PLANS } = await import("@/config/freemius");

type Call = [string, Record<string, unknown>];
function fakeAdmin(bind: Record<string, unknown> = { status: "ok", order_id: "ord-1", user_id: "user-1", bound: "open_order" }) {
  const calls: Call[] = [];
  const rpc = vi.fn(async (fn: string, args: Record<string, unknown>) => {
    calls.push([fn, args]);
    if (fn === "freemius_bind_order") return { data: bind, error: null };
    if (fn === "billing_apply") return { data: { result: "applied" }, error: null };
    return { data: null, error: null };
  });
  return { admin: { rpc } as unknown as SupabaseClient, calls, effects: () => calls.filter((c) => c[0] === "billing_apply").map((c) => c[1]) };
}

const purchase = (o: Record<string, unknown> = {}) => ({
  email: "buyer@example.com", userId: "7", planId: "83158", pricingId: "125960", licenseId: "900", expiration: null, canceled: false,
  // A lifetime license has no subscription: the real SDK sets initialAmount and currency to null (they come from the
  // subscription), which is why a lifetime amount is read from payments.json.
  subscriptionId: null, initialAmount: null, currency: null, created: new Date("2026-12-02T10:00:00Z"), ...o,
});

beforeEach(() => {
  vi.clearAllMocks();
  sandbox = false;
  sdk.purchase.retrievePurchase.mockResolvedValue(purchase());
  sdk.api.license.retrieve.mockResolvedValue({ id: "900", environment: 0 });
  payments = [];
  paymentsStatus = 200;
});

describe("plan map", () => {
  it("maps the four card plans; the Freemius slot plan (83175, $2.99) is deliberately not sold by card", () => {
    expect([productForFreemiusPlan("83159"), productForFreemiusPlan(83154), productForFreemiusPlan("83158"), productForFreemiusPlan("83174")]).toEqual(["PRO_MONTHLY", "PRO_YEARLY", "PRO_LIFETIME", "PRO_LIFETIME_EARLY"]);
    expect(productForFreemiusPlan("83175")).toBeNull();
    expect(FREEMIUS_PLANS.X_ACCOUNT_SLOT).toBeNull();
    expect(productForFreemiusPlan("1")).toBeNull();
    expect(productForFreemiusPlan(undefined)).toBeNull();
    for (const p of Object.values(FREEMIUS_PLANS)) if (p) expect(p.planId).toMatch(/^\d+$/);
  });
});

describe("syncFreemiusLicense", () => {
  it("lifetime: binds by the checkout email, then one payment effect that fulfils (no subscription, no adjustment)", async () => {
    payments = [{ id: "p1", license_id: "900", type: "payment", gross: 59.99, currency: "usd", created: "2026-12-02 10:00:05" }];
    const { admin, calls, effects } = fakeAdmin();
    const r = await syncFreemiusLicense(admin, "900");
    expect(r).toMatchObject({ status: "ok", orderId: "ord-1", userId: "user-1", product: "PRO_LIFETIME" });
    expect(calls[0]).toEqual(["freemius_bind_order", { p_license: "900", p_email: "buyer@example.com", p_product: "PRO_LIFETIME", p_amount_minor: 5999, p_currency: "USD" }]);
    expect(effects()).toEqual([
      expect.objectContaining({
        p_provider: "freemius", p_event_id: "fs:900:payment", p_event_type: "freemius.purchase", p_occurred_at: "2026-12-02T10:00:00.000Z",
        p_effect: expect.objectContaining({ kind: "payment", order_id: "ord-1", provider_payment_id: "900", product: "PRO_LIFETIME", price_product: "PRO_LIFETIME", amount_minor: 5999, currency: "USD", status: "succeeded", fulfill: true, customer_ref: "7", provider_status: "freemius:live", subscription_ref: undefined }),
      }),
    ]);
  });

  it("early bird: binds and pays as PRO_LIFETIME_EARLY at the server's $29.99 (the database claims the shared spot)", async () => {
    sdk.purchase.retrievePurchase.mockResolvedValue(purchase({ planId: "83174", pricingId: "125980" }));
    payments = [{ id: "p1", license_id: "900", type: "payment", gross: 29.99, currency: "usd" }];
    const { admin, calls, effects } = fakeAdmin();
    expect((await syncFreemiusLicense(admin, "900")).status).toBe("ok");
    expect(calls[0][1]).toMatchObject({ p_product: "PRO_LIFETIME_EARLY", p_amount_minor: 2999 });
    expect(effects()).toHaveLength(1);
    expect(effects()[0].p_effect).toMatchObject({ product: "PRO_LIFETIME_EARLY", price_product: "PRO_LIFETIME_EARLY", amount_minor: 2999, fulfill: true });
  });

  it("lifetime amount: the license's first live charge in payments.json (the SDK's initialAmount is null), then fills a 0", async () => {
    payments = [
      { id: "p9", license_id: "900", type: "payment", gross: 70, currency: "usd", created: "2026-12-09 10:00:00" },
      { id: "p0", license_id: "900", type: "payment", gross: 59.99, currency: "usd", created: "2026-12-02 10:00:05" },
      { id: "s1", license_id: "900", type: "payment", gross: 1, currency: "usd", environment: 1, created: "2026-12-01 10:00:00" },
      { id: "e1", license_id: "900", type: "payment", gross: 55, currency: "eur", created: "2026-12-01 09:00:00" },
      { id: "o1", license_id: "901", type: "payment", gross: 5, currency: "usd", created: "2026-11-01 10:00:00" },
      { id: "r1", license_id: "900", type: "refund", gross: -59.99, bound_payment_id: "p0", created: "2026-12-10 10:00:00" },
    ];
    const { admin, calls, effects } = fakeAdmin();
    const r = await syncFreemiusLicense(admin, "900");
    expect(effects()[0].p_effect).toMatchObject({ kind: "payment", amount_minor: 5999, currency: "USD" });
    // A payment written as 0 before the fix is filled in from the same charge; the database only ever fills a 0.
    expect(calls.filter((c) => c[0] === "freemius_fill_payment_amount")).toEqual([["freemius_fill_payment_amount", { p_license: "900", p_amount_minor: 5999, p_currency: "USD" }]]);
    expect(r.status === "ok" && r.results.amount).toBeDefined();
  });

  it("lifetime with no charge listed yet: amount 0 and nothing is filled (a later sync fills it)", async () => {
    payments = [{ id: "o1", license_id: "901", type: "payment", gross: 5, currency: "usd" }];
    const { admin, calls, effects } = fakeAdmin();
    await syncFreemiusLicense(admin, "900");
    expect(effects()[0].p_effect).toMatchObject({ amount_minor: 0 });
    expect(calls.some((c) => c[0] === "freemius_fill_payment_amount")).toBe(false);
  });

  it("lifetime while payments.json is down (buyer-facing caller): the purchase still applies; no fill until the next sync", async () => {
    paymentsStatus = 503;
    const { admin, calls, effects } = fakeAdmin();
    const r = await syncFreemiusLicense(admin, "900", { strictPayments: false });
    expect(r).toMatchObject({ status: "ok", results: { payments: "unavailable" } });
    expect(effects()[0].p_effect).toMatchObject({ kind: "payment", amount_minor: 0, fulfill: true });
    expect(calls.some((c) => c[0] === "freemius_fill_payment_amount")).toBe(false);
  });

  it("a sandbox license in sandbox mode counts its own sandbox charge", async () => {
    sandbox = true;
    sdk.api.license.retrieve.mockResolvedValue({ id: "900", environment: 1 });
    payments = [{ id: "s1", license_id: "900", type: "payment", gross: 59.99, currency: "usd", environment: 1 }];
    const { admin, effects } = fakeAdmin();
    await syncFreemiusLicense(admin, "900");
    expect(effects()[0].p_effect).toMatchObject({ amount_minor: 5999, sandbox: true });
  });

  it("monthly and yearly keep the subscription's initial amount and never call the fill", async () => {
    const end = new Date(Date.now() + 30 * 86_400_000);
    sdk.purchase.retrievePurchase.mockResolvedValue(purchase({ planId: "83154", pricingId: "125956", initialAmount: 11.24, currency: "usd", expiration: end, subscriptionId: "s1" }));
    payments = [{ id: "p1", license_id: "900", type: "payment", gross: 14.99, currency: "usd" }];
    const { admin, calls, effects } = fakeAdmin();
    await syncFreemiusLicense(admin, "900");
    expect(effects()[0].p_effect).toMatchObject({ product: "PRO_YEARLY", amount_minor: 1124 });
    expect(calls.some((c) => c[0] === "freemius_fill_payment_amount")).toBe(false);
  });

  it("a fill error is logged and never fails the sync", async () => {
    payments = [{ id: "p1", license_id: "900", type: "payment", gross: 59.99, currency: "usd" }];
    const { admin, calls } = fakeAdmin();
    type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
    const rpc = (admin as unknown as { rpc: ReturnType<typeof vi.fn<Rpc>> }).rpc;
    const base = rpc.getMockImplementation()!;
    rpc.mockImplementation(async (fn, args) =>
      fn === "freemius_fill_payment_amount" ? (calls.push([fn, args]), { data: null, error: { code: "57014" } }) : base(fn, args),
    );
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await syncFreemiusLicense(admin, "900");
    expect(r).toMatchObject({ status: "ok", results: { amount: "unavailable" } });
    expect(spy.mock.calls.flat().join(" ")).toContain("freemius_fill_amount_failed");
    expect(spy.mock.calls.flat().join(" ")).not.toContain("buyer@example.com");
    spy.mockRestore();
  });

  it("monthly: the payment carries the subscription reference, then the license state is synced (active until expiration)", async () => {
    const end = new Date(Date.now() + 30 * 86_400_000);
    sdk.purchase.retrievePurchase.mockResolvedValue(purchase({ planId: "83159", pricingId: "125961", initialAmount: 2.99, expiration: end, canceled: true, subscriptionId: "s1" }));
    const { admin, effects } = fakeAdmin();
    await syncFreemiusLicense(admin, "900");
    const [pay, sub] = effects();
    expect(pay.p_effect).toMatchObject({ kind: "payment", product: "PRO_MONTHLY", amount_minor: 299, subscription_ref: "900" });
    expect(sub.p_event_id).toMatch(/^fs:900:sub:[0-9a-f]{16}$/);
    expect(sub.p_effect).toEqual({ kind: "subscription_sync", provider_subscription_id: "900", order_id: "ord-1", customer_ref: "7", plan: "PRO_MONTHLY", status: "active", period_end: end.toISOString(), cancel_at_period_end: true });
    expect(Date.parse(String(sub.p_occurred_at))).toBeGreaterThan(Date.now() - 5000);
  });

  it("an expired subscription syncs as canceled; a changed state gets a new event id", async () => {
    const past = new Date(Date.now() - 86_400_000);
    sdk.purchase.retrievePurchase.mockResolvedValue(purchase({ planId: "83154", pricingId: "125956", initialAmount: 14.99, expiration: past }));
    const a = fakeAdmin();
    await syncFreemiusLicense(a.admin, "900");
    const expired = a.effects()[1];
    expect(expired.p_effect).toMatchObject({ plan: "PRO_YEARLY", status: "canceled", period_end: past.toISOString() });
    sdk.purchase.retrievePurchase.mockResolvedValue(purchase({ planId: "83154", pricingId: "125956", initialAmount: 14.99, expiration: new Date(Date.now() + 86_400_000) }));
    const b = fakeAdmin();
    await syncFreemiusLicense(b.admin, "900");
    expect(b.effects()[1].p_event_id).not.toBe(expired.p_event_id);
  });

  it("refunds and chargebacks of THIS license become adjustments (full or partial); other licenses' payments are ignored", async () => {
    payments = [
      { id: "p1", license_id: "900", type: "payment", gross: 59.99 },
      { id: "r1", license_id: "900", type: "refund", gross: -59.99, bound_payment_id: "p1", created: "2026-12-03 10:00:00" },
      { id: "r2", license_id: "900", type: "refund", gross: -10, bound_payment_id: "p1" },
      { id: "c1", license_id: "900", type: "lost_dispute", gross: -59.99, bound_payment_id: "p1" },
      { id: "d1", license_id: "900", type: "disputed", gross: -59.99, bound_payment_id: "p1" },
      { id: "x1", license_id: "901", type: "refund", gross: -59.99 },
    ];
    const { admin, effects } = fakeAdmin();
    const r = await syncFreemiusLicense(admin, "900");
    const adj = effects().filter((e) => (e.p_effect as { kind: string }).kind === "adjustment");
    expect(adj.map((e) => [e.p_event_id, (e.p_effect as Record<string, unknown>).action, (e.p_effect as Record<string, unknown>).adj_type, (e.p_effect as Record<string, unknown>).amount_minor])).toEqual([
      ["fs:900:adj:r1", "refund", "full", 5999],
      ["fs:900:adj:r2", "refund", "partial", 1000],
      ["fs:900:adj:c1", "chargeback", "full", 5999],
    ]);
    expect(adj[0].p_effect).toMatchObject({ provider_payment_id: "900", adjustment_id: "fs:r1", status: "approved" });
    expect(r.status).toBe("ok");
  });

  it("a sandbox license never grants anything in live mode, and counts in sandbox mode", async () => {
    sdk.api.license.retrieve.mockResolvedValue({ id: "900", environment: 1 });
    const live = fakeAdmin();
    expect(await syncFreemiusLicense(live.admin, "900")).toEqual({ status: "sandbox_ignored", licenseId: "900" });
    expect(live.calls).toHaveLength(0);
    sandbox = true;
    const test = fakeAdmin();
    expect((await syncFreemiusLicense(test.admin, "900")).status).toBe("ok");
    expect(test.effects()[0].p_effect).toMatchObject({ provider_status: "freemius:sandbox" });
  });

  it("refuses bad ids, unknown licenses, unmapped plans and unknown buyers without applying anything", async () => {
    const a = fakeAdmin();
    expect(await syncFreemiusLicense(a.admin, "../x")).toEqual({ status: "invalid_request", licenseId: "../x" });
    expect(sdk.purchase.retrievePurchase).not.toHaveBeenCalled();
    sdk.purchase.retrievePurchase.mockResolvedValueOnce(null);
    expect((await syncFreemiusLicense(a.admin, "900")).status).toBe("not_found");
    sdk.purchase.retrievePurchase.mockResolvedValueOnce(purchase({ planId: "12345" }));
    expect((await syncFreemiusLicense(a.admin, "900")).status).toBe("unmapped_plan");
    expect(a.calls).toHaveLength(0);
    const b = fakeAdmin({ status: "error", code: "user_not_found" });
    expect((await syncFreemiusLicense(b.admin, "900")).status).toBe("user_not_found");
    expect(b.effects()).toHaveLength(0);
  });

  it("throws when the database refuses (so a webhook gets a 500 and Freemius retries)", async () => {
    const admin = { rpc: vi.fn(async () => ({ data: null, error: { code: "57014" } })) } as unknown as SupabaseClient;
    await expect(syncFreemiusLicense(admin, "900")).rejects.toThrow(/freemius_bind_order failed/);
  });
});

describe("a license whose account was deleted (the order is kept without an account)", () => {
  const detached = { status: "ok", order_id: "ord-1", user_id: null, bound: "existing" };
  const refunded = [
    { id: "p1", license_id: "900", type: "payment", gross: 59.99, currency: "usd", created: "2026-12-02 10:00:05" },
    { id: "r1", license_id: "900", type: "refund", gross: -59.99, currency: "usd", bound_payment_id: "p1", created: "2026-12-03 10:00:00" },
  ];

  it("grants and records nothing new, but still books a refund and takes back its commission", async () => {
    payments = refunded;
    const { admin, calls, effects } = fakeAdmin(detached);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await syncFreemiusLicense(admin, "900")).toEqual({ status: "account_deleted", licenseId: "900" });
    expect(effects().map((e) => [e.p_event_id, (e.p_effect as { kind: string }).kind])).toEqual([["fs:900:adj:r1", "adjustment"]]);
    expect(calls.map((c) => c[0])).toEqual(["freemius_bind_order", "billing_apply", "referral_freemius_reversal"]);
    expect(error).not.toHaveBeenCalled(); // an expected state, not a failure
    error.mockRestore();
  });

  it("a subscription never gets a plan again; one that still renews is reported, because Freemius keeps charging the card", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const monthly = (canceled: boolean, days: number) => purchase({ planId: "83159", pricingId: "125961", initialAmount: 2.99, currency: "usd", expiration: new Date(Date.now() + days * 86_400_000), canceled, subscriptionId: "s1" });
    for (const [canceled, days, reports] of [[true, 1, 0], [false, -1, 0], [false, 1, 1]] as const) {
      error.mockClear();
      sdk.purchase.retrievePurchase.mockResolvedValue(monthly(canceled, days));
      const { admin, effects } = fakeAdmin(detached);
      expect((await syncFreemiusLicense(admin, "900")).status).toBe("account_deleted");
      expect(effects()).toHaveLength(0);
      expect(error.mock.calls.map((c) => String(c[0]))).toEqual(Array(reports).fill(JSON.stringify({ event: "freemius_deleted_account_renews", license_id: "900" })));
    }
    error.mockRestore();
  });

  it("a payments list that does not load is retried for webhooks, like for any other license", async () => {
    paymentsStatus = 500;
    await expect(syncFreemiusLicense(fakeAdmin(detached).admin, "900")).rejects.toThrow(/freemius_payments_failed/);
    expect(await syncFreemiusLicense(fakeAdmin(detached).admin, "900", { strictPayments: false })).toEqual({ status: "account_deleted", licenseId: "900" });
  });
});

describe("Freemius payments: paging, errors and referral commission", () => {
  const referralCalls = (calls: Call[]) => calls.filter((c) => c[0].startsWith("referral_"));

  it("fails the sync when Freemius does not answer 200 (no silent 'no refunds'), so the webhook is retried", async () => {
    paymentsStatus = 500;
    const { admin } = fakeAdmin();
    await expect(syncFreemiusLicense(admin, "900")).rejects.toThrow(/freemius_payments_failed/);
    expect(GET).toHaveBeenCalledWith("/products/{product_id}/users/{user_id}/payments.json", { params: { path: { product_id: 21000, user_id: 7 }, query: { count: 50, offset: 0 } } });
  });

  it("buyer-facing callers (strictPayments false): a payments.json failure after the purchase is applied still answers ok", async () => {
    paymentsStatus = 429;
    const { admin, effects, calls } = fakeAdmin();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const r = await syncFreemiusLicense(admin, "900", { strictPayments: false });
    expect(r).toMatchObject({ status: "ok", orderId: "ord-1", userId: "user-1", results: { payment: "applied", payments: "unavailable" } });
    expect(effects().map((e) => (e.p_effect as { kind: string }).kind)).toEqual(["payment"]);
    expect(calls.filter((c) => c[0].startsWith("referral_"))).toHaveLength(0);
    expect(log.mock.calls.map((c) => String(c[0])).filter((l) => l.includes("freemius_payments_unavailable"))).toEqual([JSON.stringify({ event: "freemius_payments_unavailable", license_id: "900" })]);
    log.mockRestore();
    // the default (webhooks) still throws, so Freemius retries
    await expect(syncFreemiusLicense(fakeAdmin().admin, "900")).rejects.toThrow(/freemius_payments_failed/);
  });

  it("pages until a short page (50 per page) and uses every page", async () => {
    payments = Array.from({ length: 53 }, (_, i) => ({ id: `p${i}`, license_id: "900", type: "payment", gross: 2.99, environment: 0, currency: "usd", created: "2026-12-02T10:00:00Z" }));
    const { admin, calls } = fakeAdmin();
    expect((await syncFreemiusLicense(admin, "900")).status).toBe("ok");
    expect(GET.mock.calls.map((c) => c[1].params.query.offset)).toEqual([0, 50]);
    expect(referralCalls(calls).filter((c) => c[0] === "referral_freemius_charge")).toHaveLength(53);
  });

  it("stops after 10 full pages (logged) and goes on with what it has", async () => {
    payments = Array.from({ length: 600 }, (_, i) => ({ id: `q${i}`, license_id: "901", type: "payment", gross: 1 }));
    const { admin } = fakeAdmin();
    expect((await syncFreemiusLicense(admin, "900")).status).toBe("ok");
    expect(GET).toHaveBeenCalledTimes(10);
  });

  it("records live charges (pre-tax gross) before reversals, and each refund or chargeback of a bound charge", async () => {
    payments = [
      { id: "p1", license_id: "900", type: "payment", gross: 2.99, vat: 0.6, environment: 0, currency: "usd", created: "2026-12-02T10:00:00Z" },
      { id: "p2", license_id: "900", type: "payment", gross: 2.99, environment: 1, currency: "usd", created: "2026-12-03T10:00:00Z" }, // sandbox
      { id: "p3", license_id: "900", type: "payment", gross: 0, environment: 0, created: "2026-12-03T10:00:00Z" }, // nothing paid
      { id: "r1", license_id: "900", type: "refund", gross: -1, bound_payment_id: "p1", created: "2026-12-04T10:00:00Z" },
      { id: "c1", license_id: "900", type: "chargeback", gross: -2.99, bound_payment_id: "p1" },
      { id: "r9", license_id: "900", type: "refund", gross: -1 }, // no bound payment: adjustment only
      { id: "w1", license_id: "900", type: "won_dispute", gross: 2.99, bound_payment_id: "p1" },
    ];
    const { admin, calls } = fakeAdmin();
    await syncFreemiusLicense(admin, "900");
    expect(referralCalls(calls)).toEqual([
      ["referral_freemius_charge", { p_license: "900", p_charge_ref: "fs:p1", p_base_minor: 299, p_currency: "USD", p_charged_at: "2026-12-02T10:00:00.000Z" }],
      ["referral_freemius_reversal", { p_license: "900", p_reversal_ref: "fs:r1", p_charge_ref: "fs:p1", p_amount_minor: 100, p_kind: "refund" }],
      ["referral_freemius_reversal", { p_license: "900", p_reversal_ref: "fs:c1", p_charge_ref: "fs:p1", p_amount_minor: 299, p_kind: "chargeback" }],
    ]);
    const firstReferral = calls.findIndex((c) => c[0].startsWith("referral_"));
    const firstAdjustment = calls.findIndex((c) => c[0] === "billing_apply" && (c[1].p_effect as { kind: string }).kind === "adjustment");
    expect(firstReferral).toBeLessThan(firstAdjustment);
  });

  it("payments.json times are zoneless UTC: read as UTC on a host in any time zone, never as local time", async () => {
    const tz = process.env.TZ;
    process.env.TZ = "America/New_York";
    try {
      // the guard: on this zone the old `new Date(raw)` really did shift the instant
      expect(new Date("2026-12-02 10:00:00").toISOString()).toBe("2026-12-02T15:00:00.000Z");
      payments = [
        { id: "p1", license_id: "900", type: "payment", gross: 2.99, environment: 0, currency: "usd", created: "2026-12-02 10:00:00" },
        { id: "p2", license_id: "900", type: "payment", gross: 2.99, environment: 0, currency: "usd", created: "2026-12-03T10:00:00+02:00" },
        { id: "p3", license_id: "900", type: "payment", gross: 2.99, environment: 0, currency: "usd", created: "2026-12-04T10:00:00" }, // no zone, not Freemius form: skipped
        { id: "r1", license_id: "900", type: "refund", gross: -1, bound_payment_id: "p1", created: "2026-12-05 08:30:00" },
      ];
      const { admin, calls, effects } = fakeAdmin();
      await syncFreemiusLicense(admin, "900");
      const charges = referralCalls(calls).filter((c) => c[0] === "referral_freemius_charge").map((c) => [c[1].p_charge_ref, c[1].p_charged_at]);
      expect(charges).toEqual([
        ["fs:p1", "2026-12-02T10:00:00.000Z"],
        ["fs:p2", "2026-12-03T08:00:00.000Z"],
      ]);
      const adj = effects().find((e) => e.p_event_id === "fs:900:adj:r1");
      expect(adj?.p_occurred_at).toBe("2026-12-05T08:30:00.000Z");
    } finally {
      if (tz === undefined) delete process.env.TZ;
      else process.env.TZ = tz;
    }
  });

  it("a referral database error is logged and never fails the sync", async () => {
    payments = [{ id: "p1", license_id: "900", type: "payment", gross: 2.99, created: "2026-12-02T10:00:00Z" }];
    const calls: Call[] = [];
    const rpc = vi.fn(async (fn: string, args: Record<string, unknown>) => {
      calls.push([fn, args]);
      if (fn === "freemius_bind_order") return { data: { status: "ok", order_id: "ord-1", user_id: "user-1" }, error: null };
      if (fn === "billing_apply") return { data: { result: "applied" }, error: null };
      return { data: null, error: { code: "57014", message: "timeout" } };
    });
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const r = await syncFreemiusLicense({ rpc } as unknown as SupabaseClient, "900");
    expect(r).toMatchObject({ status: "ok", results: { "referral:charge:p1": "unavailable" } });
    expect(err.mock.calls.map((c) => String(c[0])).join("\n")).toContain("referral_freemius_charge_failed");
    err.mockRestore();
  });

  it("marks the payment effect with the license environment (payments.sandbox)", async () => {
    const live = fakeAdmin();
    await syncFreemiusLicense(live.admin, "900");
    expect(live.effects()[0].p_effect).toMatchObject({ sandbox: false });
    sandbox = true;
    sdk.api.license.retrieve.mockResolvedValue({ id: "900", environment: 1 });
    const test = fakeAdmin();
    await syncFreemiusLicense(test.admin, "900");
    expect(test.effects()[0].p_effect).toMatchObject({ sandbox: true, provider_status: "freemius:sandbox" });
  });
});

describe("reconcileFreemiusOrder", () => {
  it("a bound order re-syncs its license; an unbound one syncs the buyer's matching purchases made after the order", async () => {
    const a = fakeAdmin();
    await reconcileFreemiusOrder(a.admin, { product: "PRO_LIFETIME", provider_ref: "900", created_at: "2026-12-02T09:00:00Z" }, "buyer@example.com");
    expect(sdk.purchase.retrievePurchase).toHaveBeenCalledWith("900");
    expect(sdk.purchase.retrievePurchasesByEmail).not.toHaveBeenCalled();

    vi.clearAllMocks();
    sdk.purchase.retrievePurchase.mockResolvedValue(purchase());
    sdk.api.license.retrieve.mockResolvedValue({ id: "900", environment: 0 });
    payments = [];
    sdk.purchase.retrievePurchasesByEmail.mockResolvedValue([
      purchase({ licenseId: "900", created: new Date("2026-12-02T10:00:00Z") }),
      purchase({ licenseId: "800", created: new Date("2026-11-01T10:00:00Z") }), // older than the order
      purchase({ licenseId: "700", planId: "83159", created: new Date("2026-12-02T10:00:00Z") }), // another product
    ]);
    const b = fakeAdmin();
    await reconcileFreemiusOrder(b.admin, { product: "PRO_LIFETIME", provider_ref: null, created_at: "2026-12-02T09:58:00Z" }, "buyer@example.com");
    expect(sdk.purchase.retrievePurchasesByEmail).toHaveBeenCalledWith("buyer@example.com");
    expect(sdk.purchase.retrievePurchase.mock.calls.map((c) => c[0])).toEqual(["900"]);
  });

  it("is lenient about the payments fetch (the order poll is buyer-facing)", async () => {
    paymentsStatus = 503;
    const a = fakeAdmin();
    await expect(reconcileFreemiusOrder(a.admin, { product: "PRO_LIFETIME", provider_ref: "900", created_at: "2026-12-02T09:00:00Z" }, "buyer@example.com")).resolves.toBeUndefined();
    expect(a.effects()).toHaveLength(1);
  });
});

describe("licenseIdOf (webhook payloads)", () => {
  it("reads the license from the license, payment or subscription object, else data.license_id; never anything else", () => {
    expect(licenseIdOf({ type: "license.created", objects: { license: { id: "11" } } })).toBe("11");
    expect(licenseIdOf({ type: "payment.refund", objects: { payment: { license_id: 12 } } })).toBe("12");
    expect(licenseIdOf({ type: "subscription.cancelled", objects: { subscription: { license_id: "13" } } })).toBe("13");
    expect(licenseIdOf({ type: "license.deleted", objects: { license: false }, data: { license_id: "14" } })).toBe("14");
    expect(licenseIdOf({ type: "user.created", objects: {} })).toBeNull();
    expect(licenseIdOf({ type: "license.created", objects: { license: { id: "1; drop table" } } })).toBeNull();
  });
});
