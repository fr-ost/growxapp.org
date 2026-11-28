import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const apiUser = vi.fn();
const rpc = vi.fn();
let adminIds = new Set<string>();

vi.mock("@/lib/api/guards", async (orig) => ({ ...(await orig<typeof import("@/lib/api/guards")>()), requireApiUser: (...a: unknown[]) => apiUser(...a) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: (...a: unknown[]) => rpc(...a),
    from: (table: string) => ({
      select: () => ({
        eq: (_c: string, id: string) => ({ maybeSingle: async () => (table === "admins" && adminIds.has(id) ? { data: { user_id: id }, error: null } : { data: null, error: null }) }),
      }),
    }),
  }),
}));

const grantRoute = await import("@/app/api/admin/slot-gifts/route");
const giftRoute = await import("@/app/api/admin/slot-gifts/[id]/route");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const GIFT = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const H = { origin: "https://www.growxapp.org", host: "www.growxapp.org", "content-type": "application/json" };
const req = (path: string, body: unknown) => new NextRequest(`https://www.growxapp.org${path}`, { method: "POST", headers: H, body: JSON.stringify(body) });
const ctx = { params: Promise.resolve({ id: GIFT }) };
const as = (id: string | null) =>
  apiUser.mockResolvedValue(id ? { ok: true, user: { id, email_confirmed_at: "2026-01-01" } } : { ok: false, response: new Response(JSON.stringify({ error: { code: "unauthenticated" } }), { status: 401 }) });
const grant = (body: unknown) => grantRoute.POST(req("/api/admin/slot-gifts", body));
const revoke = (body: unknown) => giftRoute.POST(req(`/api/admin/slot-gifts/${GIFT}`, body), ctx);

beforeEach(() => {
  vi.clearAllMocks();
  adminIds = new Set([ADMIN]);
  as(ADMIN);
  rpc.mockImplementation(async (fn: string) => ({
    data: { admin_grant_slot_gift: { status: "granted", gift_id: GIFT, allowed_slots: 5 }, admin_revoke_slot_gift: { status: "revoked", allowed_slots: 2 } }[fn],
    error: null,
  }));
});

describe("slot gift endpoints: authorization", () => {
  it("non-admins get 404 and signed-out callers 401; nothing reaches the database", async () => {
    as(USER);
    expect((await grant({ userId: USER, slots: 1 })).status).toBe(404);
    expect((await revoke({ action: "revoke" })).status).toBe(404);
    as(null);
    expect((await grant({ userId: USER, slots: 1 })).status).toBe(401);
    expect((await revoke({ action: "revoke" })).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("writes require same-origin and a verified email, and the admin id is always the session user", async () => {
    await grant({ userId: USER, slots: 3, reason: "beta tester" });
    expect(apiUser).toHaveBeenLastCalledWith(expect.anything(), { mutating: true, verifiedEmail: true });
    expect(rpc).toHaveBeenLastCalledWith("admin_grant_slot_gift", { p_admin: ADMIN, p_user: USER, p_slots: 3, p_reason: "beta tester" });
  });
});

describe("slot gift endpoints: behaviour", () => {
  it("grants and returns the new total", async () => {
    const r = await grant({ userId: USER, slots: 3 });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ status: "granted", giftId: GIFT, allowedSlots: 5 });
  });

  it("rejects bad input before calling the database", async () => {
    for (const body of [{ userId: USER, slots: 0 }, { userId: USER, slots: 21 }, { userId: USER, slots: 1.5 }, { userId: USER, slots: "2" }, { userId: "x", slots: 1 }, { userId: USER, slots: 1, p_admin: USER }]) {
      expect((await grant(body)).status).toBe(400);
    }
    expect((await revoke({ action: "extend" })).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("revokes, and maps database outcomes to clear errors", async () => {
    const r = await revoke({ action: "revoke", reason: "mistake" });
    expect(await r.json()).toEqual({ status: "revoked", allowedSlots: 2 });
    expect(rpc).toHaveBeenLastCalledWith("admin_revoke_slot_gift", { p_admin: ADMIN, p_gift: GIFT, p_reason: "mistake" });
    rpc.mockResolvedValueOnce({ data: { status: "already_revoked" }, error: null });
    expect((await revoke({ action: "revoke" })).status).toBe(409);
    rpc.mockResolvedValueOnce({ data: { status: "user_not_found" }, error: null });
    expect((await grant({ userId: USER, slots: 1 })).status).toBe(404);
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42P01", message: "relation does not exist" } });
    expect((await grant({ userId: USER, slots: 1 })).status).toBe(503);
  });
});
