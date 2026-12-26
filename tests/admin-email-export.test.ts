import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/** "Export emails (CSV)" on /admin/users: who may use it, which users are in the file and what the file looks like. */

const apiUser = vi.fn();
const rpc = vi.fn();
let adminIds = new Set<string>();

vi.mock("@/lib/api/guards", async (orig) => ({ ...(await orig<typeof import("@/lib/api/guards")>()), requireApiUser: (...a: unknown[]) => apiUser(...a) }));
vi.mock("@/lib/supabase/require-user", () => ({ requireUser: async () => ({ id: ADMIN, email: "admin@example.com" }) }));
vi.mock("@/components/admin/open-withdrawals", () => ({ OpenWithdrawalsBadge: () => null }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: (...a: unknown[]) => rpc(...a),
    from: (table: string) => ({
      select: () => ({
        eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: table === "admins" && adminIds.has(id) ? { user_id: id } : null, error: null }) }),
        in: async () => ({ data: [], error: null }),
      }),
    }),
  }),
}));

const { GET } = await import("@/app/api/admin/users/export/route");
const { default: AdminUsersPage } = await import("@/app/admin/users/page");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const HEAD = "Email,Plan,Confirmed,Joined";

/** A row as public.admin_list_users returns it. */
const row = (id: number, o: Record<string, unknown> = {}) => ({
  id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`, email: `user${id}@example.com`, created_at: "2026-12-01T10:00:00.123456+00:00", last_sign_in_at: null,
  email_confirmed_at: "2026-12-01T10:05:00+00:00", banned_until: null, providers: ["email"], x_accounts: [], payments: 0, is_admin: false,
  trial_active: false, trial_used: false, paid_active: false, gift_active: false, bonus_active: false, ...o,
});
let users: ReturnType<typeof row>[] = [];

const as = (id: string | null) => apiUser.mockResolvedValue(id ? { ok: true, user: { id, email_confirmed_at: "2026-01-01" } } : { ok: false, response: new Response("{}", { status: 401 }) });
const get = (query = "") => GET(new NextRequest(`https://www.growxapp.org/api/admin/users/export${query}`));
const lines = async (res: Response) => (await res.text()).split("\r\n");
const page = async (sp: Record<string, string> = {}) => renderToStaticMarkup(await AdminUsersPage({ searchParams: Promise.resolve(sp) }));
const exportLink = (html: string) => html.match(/<a [^>]*href="(\/api\/admin\/users\/export[^"]*)"[^>]*>(.*?)<\/a>/);

beforeEach(() => {
  vi.clearAllMocks();
  adminIds = new Set([ADMIN]);
  as(ADMIN);
  users = [row(3), row(2), row(1)];
  // Like the real function: 100 users per call at most (tests/admin-console-db.test.ts).
  rpc.mockImplementation(async (_fn: string, a: { p_limit: number; p_offset: number }) => ({
    data: { status: "ok", total: users.length, rows: users.slice(a.p_offset, a.p_offset + Math.min(a.p_limit, 100)) },
    error: null,
  }));
});

describe("GET /api/admin/users/export", () => {
  it("is for admins only: others get 404 and signed-out callers 401, and no user is read", async () => {
    as(USER);
    expect((await get()).status).toBe(404);
    as(null);
    expect((await get()).status).toBe(401);
    expect(apiUser).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ verifiedEmail: true }));
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends a CSV file that is never stored in a cache", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const today = new Date().toISOString().slice(0, 10);
    expect(res.headers.get("content-disposition")).toBe(`attachment; filename="growx-emails-${today}.csv"`);
    expect((await get("?filter=trial&q=gmail")).headers.get("content-disposition")).toBe(`attachment; filename="growx-emails-trial-search-${today}.csv"`);
  });

  it("has one line per user: address, plan, whether the address is confirmed, and the day they joined", async () => {
    users = [row(3, { trial_active: true }), row(2, { paid_active: true, email_confirmed_at: null }), row(1)];
    expect(await lines(await get())).toEqual([
      HEAD,
      "user3@example.com,Trial,yes,2026-12-01",
      "user2@example.com,Premium (paid),no,2026-12-01",
      "user1@example.com,Free,yes,2026-12-01",
      "",
    ]);
  });

  it("has every user, not only the first 100, newest first and each one once", async () => {
    users = Array.from({ length: 230 }, (_, i) => row(230 - i));
    const [head, ...rest] = await lines(await get());
    expect(head).toBe(HEAD);
    expect(rest.filter(Boolean).map((l) => l.split(",")[0])).toEqual(users.map((u) => u.email));

    // Someone signs up while the file is made: everyone moves down one place, so the 100th user comes up again.
    const before = users;
    rpc.mockImplementation(async (_fn: string, a: { p_limit: number; p_offset: number }) => {
      const now = a.p_offset ? [row(231), ...before] : before;
      return { data: { status: "ok", total: now.length, rows: now.slice(a.p_offset, a.p_offset + 100) }, error: null };
    });
    expect((await lines(await get())).filter(Boolean).slice(1).map((l) => l.split(",")[0])).toEqual(before.map((u) => u.email));
  });

  it("has the users of the same search and filter as the page, and refuses a filter it does not know", async () => {
    await get("?q=%20gmail.com%20&filter=unconfirmed");
    expect(rpc).toHaveBeenCalledWith("admin_list_users", expect.objectContaining({ p_admin: ADMIN, p_query: "gmail.com", p_filter: "unconfirmed", p_offset: 0 }));
    rpc.mockClear();
    expect((await get("?filter=everyone")).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("leaves out accounts without an address", async () => {
    users = [row(2, { email: null }), row(1)];
    expect((await lines(await get())).filter(Boolean)).toHaveLength(2);
  });

  it("cannot run a formula when the file is opened in Excel or Sheets", async () => {
    users = [row(4, { email: "=cmd|'/Ccalc'!A0@evil.example" }), row(3, { email: "+1@example.com" }), row(2, { email: "-1@example.com" }), row(1, { email: '"a,b"@example.com' })];
    expect((await lines(await get())).slice(1, 5).map((l) => l.replace(/,Free,yes,2026-12-01$/, ""))).toEqual([
      "'=cmd|'/Ccalc'!A0@evil.example",
      "'+1@example.com",
      "'-1@example.com",
      '"""a,b""@example.com"',
    ]);
  });

  it("sends an error, never half a file, when the database stops answering", async () => {
    users = Array.from({ length: 150 }, (_, i) => row(150 - i));
    const answer = rpc.getMockImplementation()!;
    rpc.mockImplementation(async (fn: string, a: { p_offset: number }) => (a.p_offset ? { data: null, error: { code: "57014" } } : answer(fn, a)));
    const res = await get();
    expect([res.status, res.headers.get("content-disposition"), (await res.json()).error.code]).toEqual([503, null, "unavailable"]);
  });
});

describe("the button on /admin/users", () => {
  it("downloads the users of the current search and filter, from every page", async () => {
    expect(exportLink(await page())?.slice(1)).toEqual(["/api/admin/users/export", expect.stringContaining("Export emails (CSV)")]);
    expect(exportLink(await page({ q: "a&b", filter: "trial", page: "2" }))?.[1]).toBe("/api/admin/users/export?q=a%26b&amp;filter=trial");
  });

  it("is not there when the list is empty or could not be loaded", async () => {
    users = [];
    expect(exportLink(await page({ q: "nobody" }))).toBeNull();
    rpc.mockResolvedValue({ data: null, error: { code: "XX000" } });
    expect(exportLink(await page())).toBeNull();
  });
});
