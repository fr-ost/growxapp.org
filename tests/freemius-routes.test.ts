import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/** Card checkout routes and service with the Freemius SDK, auth, admin check and early-bird state mocked. */
const apiUser = vi.fn();
const isAdmin = vi.fn();
const earlyBird = vi.fn();
const slotCheck = vi.fn();
const sync = vi.fn();
const rpc = vi.fn();
const builder = {
  setUser: vi.fn(() => builder),
  setPricing: vi.fn(() => builder),
  setCurrency: vi.fn(() => builder),
  setCancelButton: vi.fn(() => builder),
  serialize: vi.fn(() => ({ options: { product_id: "46819", plan_id: "83158" }, link: "https://checkout.freemius.com/product/46819/plan/83158/", baseUrl: "https://checkout.freemius.com" })),
};
const sdk = { checkout: { create: vi.fn(async () => builder), processRedirect: vi.fn() } };

vi.mock("@/lib/api/guards", async (orig) => ({ ...(await orig<typeof import("@/lib/api/guards")>()), requireApiUser: (...a: unknown[]) => apiUser(...a) }));
vi.mock("@/lib/admin/auth", () => ({ isAdmin: (...a: unknown[]) => isAdmin(...a) }));
vi.mock("@/lib/billing/early-bird", () => ({ getEarlyBird: () => earlyBird() }));
vi.mock("@/lib/x-accounts/purchase-limit", async (orig) => ({ ...(await orig<typeof import("@/lib/x-accounts/purchase-limit")>()), checkSlotPurchase: () => slotCheck() }));
vi.mock("@/lib/billing/freemius/client", () => ({ getFreemius: () => sdk, freemiusSandbox: () => process.env.FREEMIUS_SANDBOX !== "false" }));
vi.mock("@/lib/billing/freemius/sync", () => ({ syncFreemiusLicense: (...a: unknown[]) => sync(...a) }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: (...a: unknown[]) => rpc(...a) }) }));
vi.mock("@/lib/origin", () => ({ requestOrigin: async () => "https://www.growxapp.org" }));

const checkout = await import("@/app/api/billing/card/checkout/route");
const confirm = await import("@/app/api/billing/card/confirm/route");
const redirect = await import("@/app/api/billing/card/redirect/route");
const webhook = await import("@/app/api/webhooks/freemius/route");
const { freemiusStatus, cardPaymentsLive } = await import("@/lib/billing/config");

const KEYS = { FREEMIUS_PRODUCT_ID: "46819", FREEMIUS_API_KEY: "api", FREEMIUS_SECRET_KEY: "sk_x", FREEMIUS_PUBLIC_KEY: "pk_x" };
const H = { origin: "https://www.growxapp.org", host: "www.growxapp.org", "content-type": "application/json" };
const post = (path: string, body: unknown) => new NextRequest(`https://www.growxapp.org${path}`, { method: "POST", headers: H, body: JSON.stringify(body) });
const USER = { id: "user-1", email: "buyer@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(process.env, KEYS, { FREEMIUS_SANDBOX: "false", BILLING_LIVE_APPROVED: "true" });
  apiUser.mockResolvedValue({ ok: true, user: USER });
  isAdmin.mockResolvedValue(false);
  earlyBird.mockResolvedValue({ state: "sold_out", total: 100, remaining: 0 });
  slotCheck.mockResolvedValue({ ok: true, owned: 0, open: 0 });
  rpc.mockImplementation(async (fn: string) => (fn === "create_checkout_order" ? { data: { status: "ok", order_id: "ord-1" }, error: null } : { data: null, error: null }));
});

describe("configuration", () => {
  it("is unavailable without keys, with another product, or live without approval; sandbox is the default", () => {
    expect(freemiusStatus({}).problems).toEqual(expect.arrayContaining(["FREEMIUS_PRODUCT_ID", "FREEMIUS_API_KEY", "FREEMIUS_SECRET_KEY", "FREEMIUS_PUBLIC_KEY"]));
    expect(freemiusStatus({ ...KEYS })).toMatchObject({ available: true, sandbox: true });
    expect(freemiusStatus({ ...KEYS, FREEMIUS_PRODUCT_ID: "1" }).available).toBe(false);
    expect(freemiusStatus({ ...KEYS, FREEMIUS_SANDBOX: "false" }).problems).toContain("BILLING_LIVE_APPROVED (live card payments not approved)");
    expect(freemiusStatus({ ...KEYS, FREEMIUS_SANDBOX: "false", BILLING_LIVE_APPROVED: "true" })).toMatchObject({ available: true, sandbox: false });
    expect(freemiusStatus({ ...KEYS }).billables).toEqual(["PRO_MONTHLY", "PRO_YEARLY", "PRO_LIFETIME", "PRO_LIFETIME_EARLY"]);
    expect(cardPaymentsLive({ ...KEYS })).toBe(false); // sandbox is never public
    expect(cardPaymentsLive({ ...KEYS, FREEMIUS_SANDBOX: "false", BILLING_LIVE_APPROVED: "true" })).toBe(true);
  });
});

describe("POST /api/billing/card/checkout", () => {
  it("creates the order, then a Freemius checkout locked to the account email, priced by the server's plan", async () => {
    const r = await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_LIFETIME" }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ orderId: "ord-1", checkout: { options: { product_id: "46819", plan_id: "83158" }, link: "https://checkout.freemius.com/product/46819/plan/83158/", baseUrl: "https://checkout.freemius.com" } });
    expect(apiUser).toHaveBeenCalledWith(expect.anything(), { mutating: true, verifiedEmail: true });
    expect(rpc).toHaveBeenCalledWith("create_checkout_order", expect.objectContaining({ p_user_id: "user-1", p_provider: "freemius", p_product: "PRO_LIFETIME", p_amount_minor: 5999, p_period_days: null }));
    expect(sdk.checkout.create).toHaveBeenCalledWith({ user: { email: "buyer@example.com" }, planId: "83158", isSandbox: false });
    expect(builder.setUser).toHaveBeenCalledWith({ email: "buyer@example.com" }, true);
    expect(builder.setPricing).toHaveBeenCalledWith("125960");
    expect(builder.setCurrency).toHaveBeenCalledWith("usd", "usd", false);
    expect(builder.setCancelButton).toHaveBeenCalledWith("https://www.growxapp.org/checkout/ord-1?canceled=1");
    expect(rpc).toHaveBeenCalledWith("attach_order_ref", { p_order_id: "ord-1", p_ref: null, p_expires_at: null });
  });

  it("accepts only a product (no price, plan id or user id) and needs a signed-in user", async () => {
    for (const b of [{ product: "PRO_LIFETIME_EARLY" }, { product: "PRO_MONTHLY", planId: "1" }, { amount: 1 }, null]) expect((await checkout.POST(post("/api/billing/card/checkout", b))).status).toBe(400);
    apiUser.mockResolvedValue({ ok: false, response: new Response("{}", { status: 401 }) });
    expect((await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_MONTHLY" }))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("in sandbox mode only administrators can pay by card (test cards grant real Premium)", async () => {
    process.env.FREEMIUS_SANDBOX = "true";
    const r = await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_MONTHLY" }));
    expect([r.status, (await r.json()).error.code]).toEqual([503, "card_unavailable"]);
    isAdmin.mockResolvedValue(true);
    expect((await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_MONTHLY" }))).status).toBe(200);
    expect(sdk.checkout.create).toHaveBeenLastCalledWith(expect.objectContaining({ isSandbox: true }));
  });

  it("is unavailable when not configured", async () => {
    delete process.env.FREEMIUS_SECRET_KEY;
    expect((await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_MONTHLY" }))).status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("while the early bird runs, lifetime by card is the $29.99 early-bird plan (the server decides, sharing the count with crypto)", async () => {
    earlyBird.mockResolvedValue({ state: "available", total: 100, remaining: 40 });
    const r = await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_LIFETIME" }));
    expect(r.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("create_checkout_order", expect.objectContaining({ p_provider: "freemius", p_product: "PRO_LIFETIME_EARLY", p_plan: "PRO_LIFETIME", p_amount_minor: 2999 }));
    expect(sdk.checkout.create).toHaveBeenCalledWith(expect.objectContaining({ planId: "83174" }));
    expect(builder.setPricing).toHaveBeenCalledWith("125980");
  });

  it("slots are crypto only (Freemius minimum order $2.99): the limit still answers first, then card checkout is unavailable", async () => {
    slotCheck.mockResolvedValue({ ok: false, reason: "limit_reached", owned: 10, open: 0 });
    let r = await checkout.POST(post("/api/billing/card/checkout", { product: "X_ACCOUNT_SLOT" }));
    expect([r.status, (await r.json()).error.code]).toEqual([409, "slot_limit_reached"]);
    slotCheck.mockResolvedValue({ ok: true, owned: 0, open: 0 });
    r = await checkout.POST(post("/api/billing/card/checkout", { product: "X_ACCOUNT_SLOT" }));
    expect([r.status, (await r.json()).error.code]).toEqual([503, "card_unavailable"]);
  });

  it("maps database refusals (already subscribed) and closes the order when Freemius fails", async () => {
    rpc.mockImplementation(async (fn: string) => (fn === "create_checkout_order" ? { data: { status: "error", code: "already_subscribed" }, error: null } : { data: null, error: null }));
    let r = await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_YEARLY" }));
    expect([r.status, (await r.json()).error.message]).toEqual([409, "You already have a card subscription. Change or cancel it under Card billing on your dashboard."]);
    expect(sdk.checkout.create).not.toHaveBeenCalled();
    rpc.mockImplementation(async (fn: string) => (fn === "create_checkout_order" ? { data: { status: "ok", order_id: "ord-2" }, error: null } : { data: null, error: null }));
    sdk.checkout.create.mockRejectedValueOnce(new Error("HTTP 500"));
    r = await checkout.POST(post("/api/billing/card/checkout", { product: "PRO_YEARLY" }));
    expect([r.status, (await r.json()).error.code]).toEqual([502, "provider_error"]);
    expect(rpc).toHaveBeenCalledWith("close_checkout_order", { p_order_id: "ord-2", p_status: "failed" });
  });
});

describe("POST /api/billing/card/confirm", () => {
  it("re-syncs from Freemius and returns the order only to its owner", async () => {
    sync.mockResolvedValue({ status: "ok", orderId: "ord-1", userId: "user-1" });
    let r = await confirm.POST(post("/api/billing/card/confirm", { licenseId: "900" }));
    expect([r.status, await r.json()]).toEqual([200, { status: "ok", orderId: "ord-1" }]);
    expect(sync).toHaveBeenCalledWith(expect.anything(), "900", { strictPayments: false });
    sync.mockResolvedValue({ status: "ok", orderId: "ord-9", userId: "someone-else" });
    r = await confirm.POST(post("/api/billing/card/confirm", { licenseId: 900 }));
    expect([r.status, await r.json()]).toEqual([202, { status: "pending" }]);
    sync.mockResolvedValue({ status: "account_deleted", licenseId: "900" }); // somebody else's: not told either
    r = await confirm.POST(post("/api/billing/card/confirm", { licenseId: 900 }));
    expect([r.status, await r.json()]).toEqual([202, { status: "pending" }]);
  });
  it("rejects anything but a numeric license id; a failed sync is a 502", async () => {
    for (const b of [{ licenseId: "abc" }, { licenseId: "1", userId: "x" }, {}]) expect((await confirm.POST(post("/api/billing/card/confirm", b))).status).toBe(400);
    sync.mockRejectedValue(new Error("down"));
    expect((await confirm.POST(post("/api/billing/card/confirm", { licenseId: "900" }))).status).toBe(502);
  });
});

describe("GET /api/billing/card/redirect", () => {
  const get = (q: string) => redirect.GET(new NextRequest(`https://www.growxapp.org/api/billing/card/redirect?${q}`));
  it("verifies the signature against the public site URL, syncs, and lands on the order page", async () => {
    sdk.checkout.processRedirect.mockResolvedValue({ license_id: "900" });
    sync.mockResolvedValue({ status: "ok", orderId: "ord-1", userId: "user-1" });
    const r = await get("license_id=900&signature=abc");
    expect(sdk.checkout.processRedirect).toHaveBeenCalledWith("https://www.growxapp.org/api/billing/card/redirect?license_id=900&signature=abc", "https://www.growxapp.org");
    expect([r.status, r.headers.get("location")]).toEqual([303, "https://www.growxapp.org/checkout/ord-1"]);
    // a payments.json hiccup after the purchase is applied must not send the buyer to /dashboard
    expect(sync).toHaveBeenCalledWith(expect.anything(), "900", { strictPayments: false });
  });
  it("an invalid signature never syncs", async () => {
    sdk.checkout.processRedirect.mockResolvedValue(null);
    const r = await get("license_id=900&signature=forged");
    expect(r.headers.get("location")).toBe("https://www.growxapp.org/dashboard?card=unverified");
    expect(sync).not.toHaveBeenCalled();
  });
});

describe("POST /api/webhooks/freemius", () => {
  it("answers 503 when card payments are not configured", async () => {
    delete process.env.FREEMIUS_API_KEY;
    expect((await webhook.POST(post("/api/webhooks/freemius", { type: "license.created" }))).status).toBe(503);
  });
});
