import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/** POST /api/admin/payments/freemius-sync: admin only, Freemius payments only, runs the normal sync, always audited. */
const apiUser = vi.fn();
const rpc = vi.fn();
const sync = vi.fn();
let adminIds = new Set<string>();
let payment: Record<string, unknown> | null = null;
let amountAfter = 5999;

vi.mock("@/lib/api/guards", async (orig) => ({ ...(await orig<typeof import("@/lib/api/guards")>()), requireApiUser: (...a: unknown[]) => apiUser(...a) }));
vi.mock("@/lib/billing/freemius/sync", () => ({ syncFreemiusLicense: (...a: unknown[]) => sync(...a) }));
let reads = 0;
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: (...a: unknown[]) => rpc(...a),
    from: (table: string) => ({
      select: () => ({
        eq: (_c: string, id: string) => ({
          maybeSingle: async () => {
            if (table === "admins") return adminIds.has(id) ? { data: { user_id: id }, error: null } : { data: null, error: null };
            if (table !== "payments" || !payment || payment.id !== id) return { data: null, error: null };
            reads++;
            return { data: reads > 1 ? { ...payment, amount_minor: amountAfter } : payment, error: null };
          },
        }),
      }),
    }),
  }),
}));

const route = await import("@/app/api/admin/payments/freemius-sync/route");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BUYER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PAY = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const H = { origin: "https://www.growxapp.org", host: "www.growxapp.org", "content-type": "application/json" };
const call = (body: unknown) => route.POST(new NextRequest("https://www.growxapp.org/api/admin/payments/freemius-sync", { method: "POST", headers: H, body: JSON.stringify(body) }));
const as = (id: string | null) =>
  apiUser.mockResolvedValue(id ? { ok: true, user: { id, email_confirmed_at: "2026-01-01" } } : { ok: false, response: new Response(JSON.stringify({ error: { code: "unauthenticated" } }), { status: 401 }) });

beforeEach(() => {
  vi.clearAllMocks();
  reads = 0;
  amountAfter = 5999;
  adminIds = new Set([ADMIN]);
  as(ADMIN);
  payment = { id: PAY, user_id: BUYER, provider: "freemius", provider_payment_id: "2124492", amount_minor: 0, currency: "USD" };
  sync.mockResolvedValue({ status: "ok", licenseId: "2124492", orderId: "ord-1", userId: BUYER, product: "PRO_LIFETIME", results: { payment: "duplicate", amount: "filled" } });
  rpc.mockResolvedValue({ data: { status: "ok", id: 1 }, error: null });
});

describe("admin Freemius re-sync", () => {
  it("non-admins get 404 and signed-out callers 401; nothing is synced", async () => {
    as(BUYER);
    expect((await call({ paymentId: PAY })).status).toBe(404);
    as(null);
    expect((await call({ paymentId: PAY })).status).toBe(401);
    expect(sync).not.toHaveBeenCalled();
  });

  it("takes only a payment id: an amount or anything else is refused", async () => {
    expect((await call({ paymentId: PAY, amountMinor: 5999 })).status).toBe(400);
    expect((await call({ paymentId: "2124492" })).status).toBe(400);
    expect(sync).not.toHaveBeenCalled();
  });

  it("only Freemius payments: a crypto payment or an unknown id is 404", async () => {
    payment = { ...payment!, provider: "nowpayments", provider_payment_id: "555" };
    expect((await call({ paymentId: PAY })).status).toBe(404);
    expect((await call({ paymentId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd" })).status).toBe(404);
    expect(sync).not.toHaveBeenCalled();
  });

  it("a payment whose account was deleted cannot be re-synced", async () => {
    payment = { ...payment!, user_id: null };
    const res = await call({ paymentId: PAY });
    expect([res.status, (await res.json()).error.code]).toEqual([409, "account_deleted"]);
    expect(sync).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("re-syncs the payment's license from Freemius, audits before and after, and answers the new amount", async () => {
    const res = await call({ paymentId: PAY });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", amountMinor: 5999, currency: "USD" });
    expect(sync).toHaveBeenCalledWith(expect.anything(), "2124492");
    expect(rpc).toHaveBeenCalledWith("admin_log_action", {
      p_admin: ADMIN,
      p_target: BUYER,
      p_action: "freemius_resync",
      p_reason: "Re-sync from Freemius",
      p_details: { payment_id: PAY, license_id: "2124492", sync: "ok", amount_before: 0, amount_after: 5999, currency: "USD", results: { payment: "duplicate", amount: "filled" } },
    });
  });

  it("a sync that does not complete is still audited and answered as an error", async () => {
    sync.mockResolvedValue({ status: "unmapped_plan", licenseId: "2124492" });
    amountAfter = 0;
    const res = await call({ paymentId: PAY });
    expect(res.status).toBe(409);
    expect(rpc).toHaveBeenCalledWith("admin_log_action", expect.objectContaining({ p_action: "freemius_resync", p_details: expect.objectContaining({ sync: "unmapped_plan", amount_after: 0 }) }));
  });

  it("Freemius down: 502 and nothing is logged as done", async () => {
    sync.mockRejectedValue(new Error("freemius_payments_failed: 503"));
    expect((await call({ paymentId: PAY })).status).toBe(502);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("an audit failure is reported, never hidden", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "22023" } });
    expect((await call({ paymentId: PAY })).status).toBe(500);
  });
});
