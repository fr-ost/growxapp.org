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

const withdrawalRoute = await import("@/app/api/admin/withdrawals/[id]/route");
const referralRoute = await import("@/app/api/admin/referrals/[id]/route");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const H = { origin: "https://www.growxapp.org", host: "www.growxapp.org", "content-type": "application/json" };
const req = (path: string, body: unknown) => new NextRequest(`https://www.growxapp.org${path}`, { method: "POST", headers: H, body: JSON.stringify(body) });
const as = (id: string | null) =>
  apiUser.mockResolvedValue(id ? { ok: true, user: { id, email_confirmed_at: "2026-01-01" } } : { ok: false, response: new Response(JSON.stringify({ error: { code: "unauthenticated" } }), { status: 401 }) });
const withdrawal = (body: unknown, id = ID) => withdrawalRoute.POST(req(`/api/admin/withdrawals/${id}`, body), { params: Promise.resolve({ id }) });
const referral = (body: unknown, id = USER) => referralRoute.POST(req(`/api/admin/referrals/${id}`, body), { params: Promise.resolve({ id }) });
const answer = (data: unknown) => rpc.mockResolvedValueOnce({ data, error: null });

beforeEach(() => {
  vi.clearAllMocks();
  adminIds = new Set([ADMIN]);
  as(ADMIN);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("admin referral endpoints: authorization and input", () => {
  it("non-admins get 404, signed-out callers 401; nothing reaches the database", async () => {
    as(USER);
    expect((await withdrawal({ action: "start" })).status).toBe(404);
    expect((await referral({ action: "cancel", reason: "abuse" })).status).toBe(404);
    as(null);
    expect((await withdrawal({ action: "start" })).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("writes require same-origin and a verified email; bad ids and bodies are refused before the database", async () => {
    answer({ status: "started" });
    await withdrawal({ action: "start" });
    expect(apiUser).toHaveBeenLastCalledWith(expect.anything(), { mutating: true, verifiedEmail: true });
    rpc.mockClear();
    expect((await withdrawal({ action: "start" }, "nope")).status).toBe(404);
    for (const bad of [{ action: "approve" }, { action: "start", extra: 1 }, { action: "pay", txHash: "0x" }, { action: "reject" }, null]) expect((await withdrawal(bad)).status).toBe(400);
    expect((await referral({ action: "cancel" })).status).toBe(400);
    expect((await referral({ action: "cancel", reason: "x", userId: USER })).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("POST /api/admin/withdrawals/:id", () => {
  it("calls each admin function with the session admin's id", async () => {
    const hash = `0x${"a".repeat(64)}`;
    const cases: [unknown, string, Record<string, unknown>, Record<string, unknown>][] = [
      [{ action: "start" }, "admin_start_withdrawal", { p_admin: ADMIN, p_id: ID }, { status: "started", started_at: "2026-12-04T10:00:00Z", network: "tron_usdt", address: "T1", amount_minor: 1500 }],
      [{ action: "release", reason: "wrong network" }, "admin_release_withdrawal", { p_admin: ADMIN, p_id: ID, p_reason: "wrong network" }, { status: "released" }],
      [{ action: "approve", txHash: hash }, "admin_approve_withdrawal", { p_admin: ADMIN, p_id: ID, p_tx_hash: hash }, { status: "paid" }],
      [{ action: "reject", reason: "abuse", expected: "pending" }, "admin_reject_withdrawal", { p_admin: ADMIN, p_id: ID, p_reason: "abuse", p_expected_status: "pending" }, { status: "rejected" }],
      [{ action: "reject", reason: "no funds sent", expected: "processing" }, "admin_reject_withdrawal", { p_admin: ADMIN, p_id: ID, p_reason: "no funds sent", p_expected_status: "processing" }, { status: "rejected" }],
      [{ action: "correct", txHash: hash, reason: "sent before reject" }, "admin_correct_withdrawal", { p_admin: ADMIN, p_id: ID, p_tx_hash: hash, p_reason: "sent before reject" }, { status: "corrected" }],
    ];
    for (const [body, fn, args, data] of cases) {
      answer(data);
      const res = await withdrawal(body);
      expect(res.status, fn).toBe(200);
      expect(rpc).toHaveBeenLastCalledWith(fn, args);
      expect((await res.json()).status).toBe(data.status);
    }
  });

  it("returns camelCase fields on success", async () => {
    answer({ status: "started", started_at: "2026-12-04T10:00:00Z", amount_minor: 1500 });
    expect(await (await withdrawal({ action: "start" })).json()).toEqual({ status: "started", startedAt: "2026-12-04T10:00:00Z", amountMinor: 1500 });
  });

  it("maps refusals to HTTP statuses with a plain message", async () => {
    const cases: [Record<string, unknown>, number][] = [
      [{ status: "not_found" }, 404],
      [{ status: "self" }, 403],
      [{ status: "invalid_tx_hash" }, 400],
      [{ status: "reason_required" }, 400],
      [{ status: "not_pending" }, 409],
      [{ status: "not_processing" }, 409],
      [{ status: "state_changed", current: "processing" }, 409],
      [{ status: "on_hold", hold_until: "2026-12-05T10:00:00Z" }, 409],
      [{ status: "tx_hash_used" }, 409],
      [{ status: "not_correctable" }, 409],
    ];
    for (const [data, http] of cases) {
      answer(data);
      const res = await withdrawal({ action: "start" });
      expect(res.status, String(data.status)).toBe(http);
      const json = await res.json();
      expect(json).toMatchObject({ status: data.status, error: { code: data.status } });
      expect(json.error.message).not.toMatch(/[–—]/);
    }
    answer({ status: "on_hold", hold_until: "2026-12-05T10:00:00Z" });
    expect(await (await withdrawal({ action: "start" })).json()).toMatchObject({ holdUntil: "2026-12-05T10:00:00Z" });
  });

  it("not_correctable names both correctable states (rejected or canceled after a start) and the likely cause", async () => {
    answer({ status: "not_correctable" });
    const msg = (await (await withdrawal({ action: "correct", txHash: "0x" + "a".repeat(64), reason: "sent after all" })).json()).error.message as string;
    expect(msg).toContain("may already be recorded as paid");
    expect(msg).toContain("rejected or canceled after its payout started");
    answer({ status: "not_processing" });
    expect((await (await withdrawal({ action: "approve", txHash: "0x" + "a".repeat(64) })).json()).error.message).toMatch(/released, rejected or paid/);
  });

  it("a reject must say which status the admin acted on; a stale view gets 409 state_changed and nothing is applied", async () => {
    rpc.mockClear();
    for (const bad of [{ action: "reject", reason: "abuse" }, { action: "reject", reason: "abuse", expected: "paid" }]) expect((await withdrawal(bad)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    answer({ status: "state_changed", current: "processing" });
    const res = await withdrawal({ action: "reject", reason: "address looks wrong", expected: "pending" });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ status: "state_changed", current: "processing", error: { code: "state_changed" } });
  });

  it("a forbidden database answer (42501) is a 404; any other error a 503", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" } });
    expect((await withdrawal({ action: "start" })).status).toBe(404);
    rpc.mockResolvedValueOnce({ data: null, error: { code: "08006" } });
    const res = await withdrawal({ action: "start" });
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("unavailable");
  });
});

describe("POST /api/admin/referrals/:id", () => {
  it("cancels a referral by the friend's user id", async () => {
    answer({ status: "canceled", days_removed: 7, reversed_minor: 120 });
    const res = await referral({ action: "cancel", reason: "same person" });
    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenLastCalledWith("admin_cancel_referral", { p_admin: ADMIN, p_referred: USER, p_reason: "same person" });
    expect(await res.json()).toEqual({ status: "canceled", daysRemoved: 7, reversedMinor: 120 });
  });

  it("maps already_canceled to 409 and self to 403", async () => {
    answer({ status: "already_canceled" });
    expect((await referral({ action: "cancel", reason: "again" })).status).toBe(409);
    answer({ status: "self" });
    expect((await referral({ action: "cancel", reason: "mine" })).status).toBe(403);
  });
});
