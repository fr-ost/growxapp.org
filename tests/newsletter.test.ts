import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** The newsletter (docs/EMAIL_MARKETING.md): the box on the dashboard, who is on the list, and the file for Resend. */

const apiUser = vi.fn();
const listUsers = vi.fn();
let adminIds = new Set<string>();

vi.mock("@/lib/api/guards", async (orig) => ({ ...(await orig<typeof import("@/lib/api/guards")>()), requireApiUser: (...a: unknown[]) => apiUser(...a) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    auth: { admin: { listUsers: (...a: unknown[]) => listUsers(...a) } },
    from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: adminIds.has(id) ? { user_id: id } : null, error: null }) }) }) }),
  }),
}));
vi.mock("@/app/dashboard/actions", () => ({ marketingOptInAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {}, prefetch() {} }) }));

const { GET } = await import("@/app/api/admin/newsletter/export/route");
const { NewsletterList } = await import("@/components/admin/newsletter-list");
const { DashboardOptIn } = await import("@/components/dashboard-opt-in");
const { mayGetNewsletter, newsletterEmails } = await import("@/lib/marketing/list");
const { OPT_IN_AT_KEY, OPT_IN_LABEL, OPT_IN_VIA_KEY } = await import("@/lib/marketing/opt-in");
const { createAdminClient } = await import("@/lib/supabase/admin");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const JOINED = Date.parse("2026-12-27T10:00:00Z");
const at = (seconds: number) => new Date(JOINED + seconds * 1000).toISOString();
const tick = (via: string, seconds = 0) => ({ [OPT_IN_AT_KEY]: at(seconds), [OPT_IN_VIA_KEY]: via });

/** An account as GoTrue's admin list returns it: its identities are not in there, only the names of its providers. */
let n = 0;
const user = (o: Partial<User> = {}): User => {
  n++;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, aud: "authenticated", email: `user${n}@example.com`, created_at: at(0),
    confirmation_sent_at: at(1), email_confirmed_at: at(300), app_metadata: { provider: "email", providers: ["email"] }, user_metadata: tick("email"), ...o,
  };
};

let users: User[] = [];
beforeEach(() => {
  vi.clearAllMocks();
  adminIds = new Set([ADMIN]);
  apiUser.mockResolvedValue({ ok: true, user: { id: ADMIN, email_confirmed_at: "2026-01-01" } });
  users = [];
  listUsers.mockImplementation(async ({ page, perPage }: { page: number; perPage: number }) => ({ data: { users: users.slice((page - 1) * perPage, page * perPage) }, error: null }));
});

describe("the box on the dashboard", () => {
  const box = (optedIn: boolean) => renderToStaticMarkup(createElement(DashboardOptIn, { optedIn, card: true }));

  it("has a card of its own when no coupon banner carries it: same wording, unticked, Save waits for the tick", () => {
    const html = box(false);
    expect(html).toMatch(/^<section[^>]*data-testid="newsletter-box"/);
    expect(html).toContain(OPT_IN_LABEL);
    expect(html).not.toMatch(/checked=|required/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*Save/);
  });

  it("leaves no empty card once the person has agreed", () => {
    expect(box(true)).toBe("");
  });

  it("is on the page exactly once: in the banner while there is one, otherwise in its card", () => {
    const page = readFileSync("src/app/dashboard/page.tsx", "utf8");
    expect(page).toContain("{promo ? null : <DashboardOptIn card optedIn={hasOptedIn(user.user_metadata)} />}");
    expect(page.match(/<(DashboardOptIn|PromoBanner) /g)).toHaveLength(2);
  });
});

describe("who may get the newsletter", () => {
  it("only people who ticked the box and confirmed their address", () => {
    expect(mayGetNewsletter(user())).toBe(true);
    expect(mayGetNewsletter(user({ user_metadata: {} }))).toBe(false);
    expect(mayGetNewsletter(user({ user_metadata: { [OPT_IN_VIA_KEY]: "dashboard" } }))).toBe(false); // no time, no record
    expect(mayGetNewsletter(user({ email_confirmed_at: undefined }))).toBe(false);
    expect(mayGetNewsletter(user({ email: undefined }))).toBe(false);
  });

  it("a tick on the dashboard or before Continue with Google counts, however old the account is", () => {
    const google = { provider: "google", providers: ["google"] };
    expect(mayGetNewsletter(user({ user_metadata: tick("google", 5), app_metadata: google, confirmation_sent_at: undefined }))).toBe(true);
    expect(mayGetNewsletter(user({ user_metadata: tick("dashboard", 90 * 86400), recovery_sent_at: at(200) }))).toBe(true);
  });

  it("a tick at an email sign-up counts only when that sign-up's own link confirmed the address", () => {
    const no: Partial<User>[] = [
      { confirmation_sent_at: at(3600) }, // the address signed up again later: the first tick may be someone else's
      { recovery_sent_at: at(200) }, // a password reset confirmed it
      { app_metadata: { provider: "email", providers: ["email"], growx_referral_untrusted: true } }, // an administrator did
      { app_metadata: { provider: "google", providers: ["google"] } }, // Google took the unconfirmed account over
      { user_metadata: tick("email", 3600) }, // not written together with the account
      { user_metadata: { [OPT_IN_AT_KEY]: at(0) }, app_metadata: {} },
    ];
    for (const o of no) expect(mayGetNewsletter(user(o)), JSON.stringify(o)).toBe(false);
    expect(mayGetNewsletter(user({ recovery_sent_at: at(9000) }))).toBe(true); // a reset long after the confirmation
  });
});

describe("the list", () => {
  it("goes through every user, also when a sign-up moves the pages, and has everyone once", async () => {
    users = Array.from({ length: 2300 }, (_, i) => user(i % 2 ? {} : { user_metadata: {} })); // the one at the end of page 1 ticked it
    const all = users;
    listUsers.mockImplementation(async ({ page, perPage }: { page: number; perPage: number }) => {
      const now = page === 1 ? all : [user({ user_metadata: {} }), ...all];
      return { data: { users: now.slice((page - 1) * perPage, page * perPage) }, error: null };
    });
    const emails = await newsletterEmails(createAdminClient());
    expect(emails).toHaveLength(1150);
    expect(new Set(emails).size).toBe(1150);
  });

  it("still has everyone when the server gives fewer users per page than asked for", async () => {
    users = Array.from({ length: 130 }, () => user());
    listUsers.mockImplementation(async ({ page }: { page: number }) => ({ data: { users: users.slice((page - 1) * 50, page * 50) }, error: null }));
    expect(await newsletterEmails(createAdminClient())).toHaveLength(130);
  });

  it("leaves out an address that a spreadsheet would run as a formula, instead of changing it", async () => {
    users = [user({ email: "=1+1@example.com" }), user({ email: "+x@example.com" }), user({ email: "ann+news@example.com" })];
    expect(await newsletterEmails(createAdminClient())).toEqual(["ann+news@example.com"]);
  });
});

describe("GET /api/admin/newsletter/export", () => {
  const get = () => GET(new NextRequest("https://www.growxapp.org/api/admin/newsletter/export"));

  it("is for admins only: others get 404 and signed-out callers 401, and no user is read", async () => {
    apiUser.mockResolvedValueOnce({ ok: true, user: { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", email_confirmed_at: "2026-01-01" } });
    expect((await get()).status).toBe(404);
    apiUser.mockResolvedValueOnce({ ok: false, response: new Response("{}", { status: 401 }) });
    expect((await get()).status).toBe(401);
    expect(listUsers).not.toHaveBeenCalled();
  });

  it("sends the addresses and nothing else about the people, in a file that no cache keeps", async () => {
    users = [user({ email: "ann@example.com" }), user({ email: "no@example.com", user_metadata: {} }), user({ email: '"b,o"@example.com' })];
    const res = await get();
    expect(await res.text()).toBe('email\r\nann@example.com\r\n"""b,o""@example.com"\r\n');
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-disposition")).toBe(`attachment; filename="growx-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`);
  });

  it("sends an error instead of half a list", async () => {
    users = [user()];
    listUsers.mockImplementation(async ({ page }: { page: number }) => (page === 1 ? { data: { users }, error: null } : { data: { users: [] }, error: { code: "unexpected_failure" } }));
    expect((await get()).status).toBe(503);
    listUsers.mockRejectedValue(new Error("network down"));
    expect((await get()).status).toBe(503);
  });
});

describe("the newsletter line on /admin/users", () => {
  const line = async () => renderToStaticMarkup(await NewsletterList()).replace(/<!-- -->/g, "");
  const LINK = 'href="/api/admin/newsletter/export"';

  it("says how many people are on the list, and why, and offers the file", async () => {
    users = [user(), user({ user_metadata: {} }), user({ email_confirmed_at: undefined })];
    expect(await line()).toContain("1 person ticked the box and confirmed their email.");
    users.push(user());
    const html = await line();
    expect(html).toContain("2 people ticked the box and confirmed their email.");
    expect(html).toContain(LINK);
  });

  it("offers no empty file, and says so when the list cannot be read", async () => {
    users = [user({ email_confirmed_at: undefined })]; // ticked it, but the address is not confirmed
    const none = await line();
    expect(none).toContain("nobody has ticked the box and confirmed their email yet.");
    expect(none).not.toContain(LINK);
    listUsers.mockResolvedValue({ data: { users: [] }, error: { code: "unexpected_failure" } });
    expect(await line()).toMatch(/could not be read/);
    expect(await line()).not.toContain(LINK);
  });

  it("stands above the whole list only, because a search or filter does not change it", () => {
    expect(readFileSync("src/app/admin/users/page.tsx", "utf8")).toMatch(/!q && filter === "all" && page === 1 \? \([\s\S]{0,200}<NewsletterList \/>/);
  });
});
