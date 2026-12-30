import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Deleting an account from the admin panel, around the database function (tested in admin-delete-user-db.test.ts): the
 * API route, what the admin reads before deleting, and how the admin lists show a payment or log entry whose account is
 * gone.
 */
const apiUser = vi.fn();
const rpc = vi.fn();
let adminIds = new Set<string>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace() {}, refresh() {} }) }));
vi.mock("@/lib/api/guards", async (orig) => ({ ...(await orig<typeof import("@/lib/api/guards")>()), requireApiUser: (...a: unknown[]) => apiUser(...a) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: (...a: unknown[]) => rpc(...a),
    from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: adminIds.has(id) ? { user_id: id } : null, error: null }) }) }) }),
  }),
}));

const route = await import("@/app/api/admin/users/[id]/delete/route");
const { DELETED_ACCOUNT, DELETE_REASONS, deletionWarnings } = await import("@/lib/admin/deletion");
const { emailsFor } = await import("@/lib/admin/emails");
const { loadAdminActions, loadDeletionCheck, loadPaymentsAdmin } = await import("@/lib/admin/console");
const { loadInvoices } = await import("@/lib/admin/data");
const { DeleteAccount } = await import("@/components/admin/delete-account");
const { UserLink } = await import("@/components/admin/user-link");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const GONE = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const EMAIL = "leaving@example.com";
const H = { origin: "https://www.growxapp.org", host: "www.growxapp.org", "content-type": "application/json" };
const call = (body: unknown, id = USER) =>
  route.POST(new NextRequest(`https://www.growxapp.org/api/admin/users/${id}/delete`, { method: "POST", headers: H, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
const as = (id: string | null) => apiUser.mockResolvedValue(id ? { ok: true, user: { id, email_confirmed_at: "2026-01-01" } } : { ok: false, response: new Response("{}", { status: 401 }) });
const good = { email: EMAIL, reason: "user_request" };
const html = (el: ReactElement) => renderToStaticMarkup(el).replace(/<!-- -->/g, "");

beforeEach(() => {
  vi.clearAllMocks();
  adminIds = new Set([ADMIN]);
  as(ADMIN);
  rpc.mockResolvedValue({ data: { status: "deleted", payments_kept: 1, orders_kept: 1, trial_kept: true }, error: null });
});

describe("POST /api/admin/users/:id/delete", () => {
  it("is for administrators only: 404 for everyone else, 401 signed out, same-origin and verified email required", async () => {
    as(USER);
    expect((await call(good)).status).toBe(404);
    as(null);
    expect((await call(good)).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
    expect(apiUser).toHaveBeenLastCalledWith(expect.anything(), { mutating: true, verifiedEmail: true });
  });

  it("needs the typed email and one of the fixed reasons, and takes nothing else", async () => {
    for (const body of [null, {}, { email: EMAIL }, { reason: "user_request" }, { email: "  ", reason: "user_request" }, { email: EMAIL, reason: "they were rude" }, { ...good, admin: USER }, { ...good, force: true }])
      expect((await call(body)).status, JSON.stringify(body)).toBe(400);
    expect((await call(good, "not-an-id")).status).toBe(404);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("deletes through the database function, with the admin from the session", async () => {
    const r = await call({ ...good, email: ` ${EMAIL} ` });
    expect([r.status, await r.json()]).toEqual([200, { status: "deleted" }]);
    expect(rpc.mock.calls).toEqual([["admin_delete_user", { p_admin: ADMIN, p_user: USER, p_email: EMAIL, p_reason: "user_request" }]]);
  });

  it("says why it refuses, and that nothing was deleted", async () => {
    const answers: [unknown, number, string, RegExp][] = [
      [{ status: "blocked", blocks: ["card_renews", "payout_open"] }, 409, "blocked", /^Nothing was deleted\. .*Freemius.*withdrawal/],
      [{ status: "blocked", blocks: ["target_is_admin"] }, 409, "blocked", /administrator/],
      [{ status: "email_mismatch" }, 409, "email_mismatch", /not this account's email.*Nothing was deleted/],
      [{ status: "user_not_found" }, 404, "user_not_found", /no longer exists/],
      [{ status: "something_new" }, 503, "unavailable", /still there/],
      [null, 503, "unavailable", /still there/],
    ];
    for (const [data, status, code, message] of answers) {
      rpc.mockResolvedValueOnce({ data, error: null });
      const r = await call(good);
      const { error } = await r.json();
      expect([r.status, error.code]).toEqual([status, code]);
      expect(error.message).toMatch(message);
    }
  });

  it("before the database change is applied: says so, nothing happens", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202", message: "Could not find the function" } });
    const r = await call(good);
    const { error } = await r.json();
    expect([r.status, error.code]).toEqual([503, "not_installed"]);
    expect(error.message).toMatch(/not switched on yet.*Nothing was deleted/);
  });

  it("a database error is logged by its code only, never with the address", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: null, error: { code: "57014", message: `canceling statement for ${EMAIL}` } });
    const r = await call(good);
    expect([r.status, (await r.json()).error.code]).toEqual([503, "unavailable"]);
    expect(log.mock.calls).toEqual([[JSON.stringify({ event: "admin_delete_user_failed", code: "57014" })]]);
    log.mockRestore();
  });
});

describe("before deleting", () => {
  it("loads what stands in the way; a missing function is not an error of the page", async () => {
    rpc.mockResolvedValueOnce({ data: { status: "ok", blocks: ["payment_open"] }, error: null });
    const admin = { rpc } as unknown as SupabaseClient;
    expect(await loadDeletionCheck(admin, ADMIN, USER)).toEqual({ status: "ok", blocks: ["payment_open"] });
    expect(rpc).toHaveBeenLastCalledWith("admin_delete_check", { p_admin: ADMIN, p_user: USER });
    rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } });
    expect(await loadDeletionCheck(admin, ADMIN, USER)).toEqual({ status: "not_installed" });
    for (const answer of [{ data: null, error: { code: "57014" } }, { data: { status: "user_not_found" }, error: null }]) {
      rpc.mockResolvedValueOnce(answer);
      expect(await loadDeletionCheck(admin, ADMIN, USER)).toEqual({ status: "error" });
    }
    rpc.mockRejectedValueOnce(new Error("network"));
    expect(await loadDeletionCheck(admin, ADMIN, USER)).toEqual({ status: "error" });
  });

  it("warns only about what this account would lose", () => {
    const none = { refundsDue: 0, balance: { availableMinor: 0, pendingMinor: 0 }, paidPlan: null, suspended: false };
    expect(deletionWarnings(none)).toEqual([]);
    expect(deletionWarnings({ ...none, refundsDue: 1 })).toEqual([expect.stringMatching(/refund/i)]);
    expect(deletionWarnings({ ...none, balance: { availableMinor: 1000, pendingMinor: 234 } })).toEqual([expect.stringContaining("$12.34")]);
    expect(deletionWarnings({ ...none, balance: null })).toEqual([expect.stringMatching(/balance could not be checked/)]);
    expect(deletionWarnings({ ...none, paidPlan: "Premium Lifetime" })).toEqual([expect.stringContaining("Premium Lifetime")]);
    expect(deletionWarnings({ ...none, suspended: true })).toEqual([expect.stringMatching(/sign up again/)]);
  });

  const panel = (check: Parameters<typeof DeleteAccount>[0]["check"], warnings: string[] = []) => html(createElement(DeleteAccount, { userId: USER, email: EMAIL, check, warnings }));

  it("shows the button when nothing stands in the way", () => {
    const out = panel({ status: "ok", blocks: [] });
    expect(out).toContain("Delete account");
    expect(out).toMatch(/<button[^>]*data-testid="delete-open"/);
    expect(out).not.toMatch(/<button[^>]*data-testid="delete-forever"/); // only after opening
  });

  it("shows what to do first instead of the button, or that it is not switched on yet", () => {
    const blocked = panel({ status: "ok", blocks: ["card_renews", "payout_open"] });
    expect(blocked).toMatch(/Freemius/);
    expect(blocked).toMatch(/Withdrawals/);
    expect(panel({ status: "not_installed" })).toMatch(/not switched on yet/);
    expect(panel({ status: "error" })).toMatch(/could not be checked/);
    for (const out of [blocked, panel({ status: "not_installed" }), panel({ status: "error" })]) expect(out).not.toContain("<button");
  });

  it("has a readable label for every reason the database accepts", () => {
    expect(DELETE_REASONS.map((r) => r.id)).toEqual(["user_request", "duplicate", "abuse"]);
    for (const r of DELETE_REASONS) expect(r.label.length).toBeGreaterThan(5);
  });
});

describe("the admin lists after a deletion", () => {
  /** Tables as arrays; every filter is accepted, and only `in("id", ...)` on profiles really filters. */
  const fake = (tables: Record<string, unknown[]>, failing: string[] = []) => {
    const asked: unknown[][] = [];
    const client = {
      from: (t: string) => {
        let data = tables[t] ?? [];
        const q: Record<string, unknown> = {};
        for (const m of ["select", "order", "limit", "eq", "neq", "like"]) q[m] = () => q;
        q.in = (c: string, ids: unknown[]) => {
          if (t === "profiles") {
            asked.push(ids);
            data = data.filter((r) => ids.includes((r as Record<string, unknown>)[c]));
          }
          return q;
        };
        q.then = (done: (r: unknown) => void) => done(failing.includes(t) ? { data: null, error: { code: "57014" } } : { data, error: null });
        return q;
      },
    };
    return { client: client as unknown as SupabaseClient, asked };
  };
  const profiles = [{ id: ADMIN, email: "boss@example.com" }, { id: USER, email: EMAIL }];
  const payment = (id: string, user_id: string | null) => ({ id, user_id, product: "PRO_LIFETIME", amount_minor: 5999, currency: "USD", status: "succeeded", refunded_minor: 0, provider: "nowpayments", created_at: "2026-12-01T00:00:00Z" });
  const order = (id: string, user_id: string | null) => ({ id, user_id, provider_ref: "5077", product: "PRO_LIFETIME", expected_amount_minor: 5999, currency: "USD", status: "refund_required", created_at: "2026-12-01T00:00:00Z" });

  it("tells a deleted account from one whose address could not be read", async () => {
    const { client, asked } = fake({ profiles });
    const emails = await emailsFor(client, [USER, null, undefined, GONE, USER]);
    expect([...emails]).toEqual([[USER, EMAIL]]);
    expect(asked).toEqual([[USER, GONE]]); // no empty ids: the database refuses those
    const broken = await emailsFor(fake({ profiles }, ["profiles"]).client, [USER, GONE]);
    expect([...broken]).toEqual([[USER, USER], [GONE, GONE]]);
  });

  it("payments and refunds without an account have no buyer and no link target", async () => {
    const { client } = fake({ profiles, payments: [payment("p1", USER), payment("p2", null)], checkout_orders: [order("o1", USER), order("o2", null)] });
    const r = await loadPaymentsAdmin(client, "all");
    expect(r.payments.map((p) => [p.id, p.userId, p.buyer])).toEqual([["p1", USER, EMAIL], ["p2", null, null]]);
    expect(r.refundRequired.map((o) => [o.id, o.userId, o.buyer, o.providerRef])).toEqual([["o1", USER, EMAIL, "5077"], ["o2", null, null, "5077"]]);
    expect((await loadInvoices(client)).map((i) => i.customer)).toEqual([EMAIL, DELETED_ACCOUNT]);
  });

  it("log entries about a deleted account keep their place, without a link to a page that is gone", async () => {
    const entry = (id: number, target_user_id: string, action: string, reason: string | null) => ({ id, admin_id: ADMIN, target_user_id, action, reason, details: {}, created_at: "2026-12-30T00:00:00Z" });
    const { client } = fake({ profiles, admin_actions: [entry(2, GONE, "delete_account", "user_request"), entry(1, USER, "suspend", "spam")] });
    expect((await loadAdminActions(client)).map((a) => [a.label, a.target, a.targetUserId, a.reason])).toEqual([
      ["Deleted the account and its data", DELETED_ACCOUNT, null, "The user asked for it"],
      ["Suspended", EMAIL, USER, "spam"],
    ]);
  });

  it("a user link names a deleted account instead of linking to it", () => {
    expect(html(createElement(UserLink, { id: USER, email: EMAIL }))).toMatch(new RegExp(`<a [^>]*href="/admin/users/${USER}"[^>]*>${EMAIL}</a>`));
    for (const props of [{ id: null, email: null }, { id: GONE, email: null }]) {
      const out = html(createElement(UserLink, props));
      expect(out).toContain(DELETED_ACCOUNT);
      expect(out).not.toContain("<a ");
    }
  });
});
