import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------- mocks
// Referral lookup: GX7K2Q and ABCD12 resolve; everything else does not.
const LIVE = new Set(["GX7K2Q", "ABCD12"]);
const lookup = vi.fn(async (code: string) => (LIVE.has(code) ? { status: "ok" as const, code } : { status: "not_found" as const }));
vi.mock("@/lib/referrals/lookup", () => ({ lookupReferralCode: (c: string) => lookup(c) }));

// next/headers: one cookie jar for the server-action / route-handler cookie store.
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "www.growxapp.org", "x-forwarded-proto": "https" }),
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    set: (n: string, v: string) => void jar.set(n, v),
    delete: (n: string) => void jar.delete(n),
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (u: string) => redirect(u) }));

const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: (...a: unknown[]) => rpc(...a) }) }));

const exchangeCodeForSession = vi.fn();
const signInWithPassword = vi.fn();
const getUser = vi.fn();
const signUp = vi.fn(async () => ({ data: { session: null, user: null }, error: null }));
const signInWithOAuth = vi.fn(async () => ({ data: { url: "https://x.supabase.co/auth/v1/authorize?provider=google" }, error: null }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession, signInWithPassword, getUser, signInWithOAuth, signUp, signOut: async () => ({ error: null }), initialize: async () => ({ error: null }) } }),
}));
vi.mock("@/lib/session/web", () => ({ registerWebSession: async () => true }));
vi.mock("@/lib/session/active", () => ({ verifiedSessionId: async () => "55555555-5555-4555-8555-555555555555", checkActiveSession: async () => "active" }));
vi.mock("@/lib/geo/record-country", () => ({ rememberCountry: () => undefined }));
const loadEntitlement = vi.fn();
vi.mock("@/lib/entitlement/load", () => ({ loadEntitlement: (...a: unknown[]) => loadEntitlement(...a), EntitlementLoadError: class extends Error {} }));
vi.mock("@/lib/x-accounts", () => ({ loadXAccounts: async () => ({ linkedXAccounts: [] }) }));
let currentUser: unknown = null;
vi.mock("@/lib/supabase/user", () => ({ getCurrentUser: async () => currentUser }));
vi.mock("@/lib/supabase/proxy-session", () => ({ updateSession: vi.fn() }));

const { GET: referralLink } = await import("@/app/r/[code]/route");
const { proxy } = await import("@/proxy");
const { GET: callback } = await import("@/app/auth/callback/route");
const { GET: entitlement } = await import("@/app/api/entitlement/route");
const { loginAction, googleSignUpAction, signupAction } = await import("@/app/login/actions");
const { applyReferralCodeAction } = await import("@/app/dashboard/referral-actions");
const { signupReferralPrefill } = await import("@/lib/referrals/prefill");
const { seenToken } = await import("@/lib/referrals/cookies");
const { dashboardSafetyNet } = await import("@/app/dashboard/safety-net");

const ORIGIN = "https://www.growxapp.org";
const OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"; // the code owner, who signed in on this browser before
const FRIEND = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

/** Cookie value a response sets (undefined when it does not touch the cookie). */
const setCookie = (res: Response, name: string) => (res as unknown as { cookies: { get(n: string): { value: string } | undefined } }).cookies.get(name)?.value;
const location = (res: Response) => res.headers.get("location");

beforeEach(() => {
  jar.clear();
  rpc.mockReset();
  lookup.mockClear();
  redirect.mockClear();
  exchangeCodeForSession.mockReset();
  signInWithPassword.mockReset();
  getUser.mockReset();
  loadEntitlement.mockReset();
  currentUser = null;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pk";
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("capture: /r/CODE and ?ref=", () => {
  /** A tiny browser: carries gx_ref between requests like a real cookie store. */
  const browser = () => {
    let ref: string | undefined;
    const headers = () => (ref ? { cookie: `gx_ref=${ref}` } : undefined);
    const take = (res: Response) => {
      const v = setCookie(res, "gx_ref");
      if (v !== undefined) ref = v;
      return res;
    };
    return {
      get ref() {
        return ref;
      },
      r: async (code: string) => take(await referralLink(new NextRequest(`${ORIGIN}/r/${code}`, { headers: headers() }), { params: Promise.resolve({ code }) })),
      page: async (p: string) => take(await proxy(new NextRequest(`${ORIGIN}${p}`, { headers: headers() }))),
    };
  };

  it("after /r/GX7K2Q, /?ref=producthunt and /r/NOPE22 leave GX7K2Q in place", async () => {
    const b = browser();
    const first = await b.r("GX7K2Q");
    expect(first.status).toBe(307);
    expect(location(first)).toBe(`${ORIGIN}/signup?ref=GX7K2Q`);
    expect(first.headers.get("cache-control")).toBe("no-store");
    expect(first.headers.get("x-robots-tag")).toBe("noindex");
    expect(b.ref).toBe("GX7K2Q");

    const directory = await b.page("/?ref=producthunt");
    expect(setCookie(directory, "gx_ref")).toBeUndefined();
    expect(b.ref).toBe("GX7K2Q");

    const dead = await b.r("NOPE22");
    expect(location(dead)).toBe(`${ORIGIN}/signup`);
    expect(setCookie(dead, "gx_ref")).toBeUndefined();
    expect(b.ref).toBe("GX7K2Q");

    // a dead ?ref= never replaces a working cookie either; a live one does
    await b.page("/pricing?ref=NOPE22");
    expect(b.ref).toBe("GX7K2Q");
    await b.page("/pricing?ref=abcd12");
    expect(b.ref).toBe("ABCD12");
  });

  it("stores ?ref= without a lookup when there is no cookie yet, and ignores bad formats and reserved names", async () => {
    const b = browser();
    await b.page("/?ref=gx7k2q");
    expect(b.ref).toBe("GX7K2Q");
    expect(lookup).not.toHaveBeenCalled();
    const fresh = browser();
    for (const v of ["x", "growx", "admin", "%3Cscript%3E"]) await fresh.page(`/?ref=${v}`);
    expect(fresh.ref).toBeUndefined();
    const reserved = await browser().r("admin");
    expect(location(reserved)).toBe(`${ORIGIN}/signup`);
  });

  it("a directory's own ?ref= tag never sets or replaces gx_ref, even when it would resolve as someone's code", async () => {
    LIVE.add("BETALIST"); // as if someone had claimed it before it was reserved: reserved names are dropped before any lookup
    try {
      const fresh = browser();
      for (const tag of ["betalist", "saashub", "reddit", "newsletter", "uneed"]) await fresh.page(`/?ref=${tag}`);
      expect(fresh.ref).toBeUndefined();
      const b = browser();
      await b.r("GX7K2Q");
      await b.page("/pricing?ref=betalist");
      expect(b.ref).toBe("GX7K2Q");
      expect(await signupReferralPrefill("betalist", "GX7K2Q")).toBe("GX7K2Q");
    } finally {
      LIVE.delete("BETALIST");
    }
  });

  it("an unavailable check stores the code only when there is no cookie", async () => {
    lookup.mockResolvedValueOnce({ status: "unavailable" } as never);
    const b = browser();
    await b.r("ZZZZ99");
    expect(b.ref).toBe("ZZZZ99");
    lookup.mockResolvedValueOnce({ status: "unavailable" } as never);
    const res = await b.r("YYYY88");
    expect(location(res)).toBe(`${ORIGIN}/signup?ref=YYYY88`);
    expect(b.ref).toBe("ZZZZ99");
  });
});

describe("/signup pre-fill", () => {
  it("tries ?ref then gx_ref: ?ref=NOPE22 with cookie GX7K2Q pre-fills GX7K2Q", async () => {
    expect(await signupReferralPrefill("NOPE22", "GX7K2Q")).toBe("GX7K2Q");
    expect(await signupReferralPrefill("abcd12", "GX7K2Q")).toBe("ABCD12");
    expect(await signupReferralPrefill(["gx7k2q"], undefined)).toBe("GX7K2Q");
    expect(await signupReferralPrefill("NOPE22", "NOPE33")).toBeNull();
    expect(await signupReferralPrefill("producthunt", null)).toBeNull();
    expect(await signupReferralPrefill(undefined, undefined)).toBeNull();
  });
});

describe("email sign-up with a typed code", () => {
  const form = (code: string) => {
    const f = new FormData();
    f.set("email", "friend@example.com");
    f.set("password", "correct-horse-1");
    f.set("referral_code", code);
    return f;
  };
  beforeEach(() => {
    signUp.mockClear();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ external: { google: false } }), { status: 200 })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const sentData = () => (signUp.mock.calls[0] as unknown as [{ options: { data?: Record<string, unknown> } }])[0].options.data;

  it("keeps a well-formed code in the sign-up metadata when the check is unavailable (the attach checks it again)", async () => {
    lookup.mockResolvedValueOnce({ status: "unavailable" } as never);
    const r = await signupAction({}, form(" bob222 "));
    expect(r.success).toBeTruthy();
    expect(sentData()).toMatchObject({ growx_referral_code: "BOB222" });
  });

  it("an accepted code goes in the metadata; no code sends no referral data", async () => {
    await signupAction({}, form("gx7k2q"));
    expect(sentData()).toMatchObject({ growx_referral_code: "GX7K2Q" });
    signUp.mockClear();
    await signupAction({}, form(""));
    expect(sentData()).toBeUndefined();
  });
});

describe("Continue with Google on /signup: the referral box and gx_ref", () => {
  const AUTHORIZE = "REDIRECT:https://x.supabase.co/auth/v1/authorize?provider=google";
  const settings = async () => new Response(JSON.stringify({ external: { google: true } }), { status: 200 });
  const form = (code: string, prefill: string) => {
    const f = new FormData();
    f.set("referral_code", code);
    f.set("referral_prefill", prefill);
    return f;
  };
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(settings));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("an empty box that started empty (the pre-fill check was unavailable) keeps the gx_ref that /r stored", async () => {
    jar.set("gx_ref", "GX7K2Q");
    await expect(googleSignUpAction({}, form("", ""))).rejects.toThrow(AUTHORIZE);
    expect(jar.get("gx_ref")).toBe("GX7K2Q");
    expect(lookup).not.toHaveBeenCalled();
  });

  it("clearing a pre-filled code deletes gx_ref", async () => {
    jar.set("gx_ref", "GX7K2Q");
    await expect(googleSignUpAction({}, form(" ", "GX7K2Q"))).rejects.toThrow(AUTHORIZE);
    expect(jar.has("gx_ref")).toBe(false);
  });

  it("a typed code whose check is unavailable replaces an older gx_ref and goes on the callback URL as typed_ref", async () => {
    // weeks ago /r/ALICE1 stored ALICE1; the person replaced it with a friend's code and the check timed out
    jar.set("gx_ref", "ALICE1");
    lookup.mockResolvedValueOnce({ status: "unavailable" } as never);
    signInWithOAuth.mockClear();
    await expect(googleSignUpAction({}, form(" bob222 ", "ALICE1"))).rejects.toThrow(AUTHORIZE);
    expect(jar.get("gx_ref")).toBe("BOB222");
    const redirectTo = new URL((signInWithOAuth.mock.calls[0] as unknown as [{ options: { redirectTo: string } }])[0].options.redirectTo);
    expect(redirectTo.searchParams.get("typed_ref")).toBe("BOB222");
  });

  it("no typed code, no typed_ref on the callback URL", async () => {
    signInWithOAuth.mockClear();
    jar.set("gx_ref", "GX7K2Q");
    await expect(googleSignUpAction({}, form("", ""))).rejects.toThrow(AUTHORIZE);
    const redirectTo = new URL((signInWithOAuth.mock.calls[0] as unknown as [{ options: { redirectTo: string } }])[0].options.redirectTo);
    expect(redirectTo.searchParams.has("typed_ref")).toBe(false);
  });

  it("an accepted code sets gx_ref; a code that does not resolve deletes it and returns the field error", async () => {
    await expect(googleSignUpAction({}, form("abcd12", ""))).rejects.toThrow(AUTHORIZE);
    expect(jar.get("gx_ref")).toBe("ABCD12");
    const r = await googleSignUpAction({}, form("NOPE22", "ABCD12"));
    expect(r.fieldErrors?.referral_code).toBeTruthy();
    expect(jar.has("gx_ref")).toBe(false);
  });
});

describe("the same-browser rule", () => {
  const newGoogleUser = () => {
    const now = new Date().toISOString();
    return {
      id: FRIEND,
      email: "friend@gmail.com",
      created_at: now,
      last_sign_in_at: now,
      email_confirmed_at: now,
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [{ provider: "google", created_at: now, last_sign_in_at: now }],
      user_metadata: {},
    };
  };

  it("a callback whose gx_seen holds the owner's token returns same_device and a 14-day trial", async () => {
    const owner = seenToken(OWNER);
    jar.set("gx_seen", owner);
    jar.set("gx_ref", "GX7K2Q");
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a" }, user: newGoogleUser() }, error: null });
    rpc.mockResolvedValue({ data: { status: "started", referral: "same_device" }, error: null });

    const res = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&flow=google&next=%2Fdashboard`, { headers: { cookie: `gx_seen=${owner}; gx_ref=GX7K2Q` } }));
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("referral_start_trial", { p_user: FRIEND, p_days: 14, p_referral_days: 21, p_code: "GX7K2Q", p_device: [owner] });
    expect(location(res)).toBe(`${ORIGIN}/dashboard?referral=same_device`);
    // the friend's own token is now first; gx_ref is dropped once the trial started
    expect(setCookie(res, "gx_seen")).toBe(`${seenToken(FRIEND)}.${owner}`);
    expect(setCookie(res, "gx_ref")).toBe("");
  });

  it("a returning Google user never attaches the cookie's code", async () => {
    const u = { ...newGoogleUser(), created_at: "2026-11-30T10:00:00Z", last_sign_in_at: new Date().toISOString() };
    u.identities = [{ provider: "google", created_at: "2026-11-30T10:00:00Z", last_sign_in_at: new Date().toISOString() }];
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a" }, user: u }, error: null });
    rpc.mockResolvedValue({ data: { status: "already_used" }, error: null });
    const res = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&flow=google&next=%2Fdashboard`, { headers: { cookie: "gx_ref=GX7K2Q" } }));
    expect(rpc).toHaveBeenCalledWith("start_account_trial", { p_user: FRIEND, p_days: 14 });
    expect(location(res)).toBe(`${ORIGIN}/dashboard`);
    expect(setCookie(res, "gx_ref")).toBeUndefined();
  });

  it("late entry returns same_device", async () => {
    const owner = seenToken(OWNER);
    jar.set("gx_seen", `${seenToken(FRIEND)}.${owner}`);
    currentUser = { id: FRIEND };
    rpc.mockResolvedValue({ data: { status: "same_device" }, error: null });
    const fd = new FormData();
    fd.set("referral_code", " gx7k2q ");
    const r = await applyReferralCodeAction({}, fd);
    expect(rpc).toHaveBeenCalledWith("referral_apply_code", { p_user: FRIEND, p_code: "GX7K2Q", p_device: [seenToken(FRIEND), owner] });
    expect(r).toEqual({ status: "same_device", message: "This code can't be used for this account." });
  });
});

describe("activation paths", () => {
  it("/api/entitlement passes attach: false (a trusted sign-up code is not attached there)", async () => {
    const now = new Date().toISOString();
    getUser.mockResolvedValue({
      data: { user: { id: FRIEND, created_at: now, email_confirmed_at: now, identities: [{ provider: "email" }], user_metadata: { growx_referral_code: "GX7K2Q", growx_referral_at: now }, confirmation_sent_at: now } },
      error: null,
    });
    loadEntitlement.mockResolvedValue({ plan: "FREE", trial: { used: false } });
    rpc.mockResolvedValue({ data: { status: "started" }, error: null });
    const res = await entitlement(new NextRequest(`${ORIGIN}/api/entitlement`));
    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("start_account_trial", { p_user: FRIEND, p_days: 14 });
  });

  it("a second loginAction for an account whose trial exists redirects without referral=", async () => {
    const created = "2026-12-01T10:00:00.000Z";
    const user = {
      id: FRIEND,
      created_at: created,
      email_confirmed_at: "2026-12-01T10:05:00.000Z",
      confirmation_sent_at: created,
      identities: [{ provider: "email" }],
      user_metadata: { growx_referral_code: "GX7K2Q", growx_referral_at: created },
    };
    signInWithPassword.mockResolvedValue({ data: { user, session: {} }, error: null });
    const form = () => {
      const fd = new FormData();
      fd.set("email", "friend@example.com");
      fd.set("password", "correct horse battery");
      fd.set("next", "/dashboard");
      return fd;
    };

    jar.set("gx_ref", "GX7K2Q");
    rpc.mockResolvedValueOnce({ data: { status: "started", referral: "attached" }, error: null });
    await expect(loginAction({}, form())).rejects.toThrow("REDIRECT:/dashboard?referral=attached");
    expect(rpc).toHaveBeenLastCalledWith("referral_start_trial", expect.objectContaining({ p_user: FRIEND, p_code: "GX7K2Q", p_referral_days: 21 }));
    expect(jar.has("gx_ref")).toBe(false);
    expect(jar.get("gx_seen")).toBe(seenToken(FRIEND));

    jar.set("gx_ref", "ABCD12");
    rpc.mockResolvedValueOnce({ data: { status: "already_used", referral: "not_new" }, error: null });
    await expect(loginAction({}, form())).rejects.toThrow(/^REDIRECT:\/dashboard$/);
    expect(jar.get("gx_ref")).toBe("ABCD12"); // only a started trial drops it
  });
});

describe("codes nobody typed and codes nobody can prove", () => {
  const newGoogleUser = () => {
    const now = new Date().toISOString();
    return {
      id: FRIEND,
      email: "friend@gmail.com",
      created_at: now,
      last_sign_in_at: now,
      email_confirmed_at: now,
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [{ provider: "google", created_at: now, last_sign_in_at: now }],
      user_metadata: {},
    };
  };

  it("a new Google account whose gx_ref holds an unknown directory tag gets its trial with no 'couldn't find that code' notice", async () => {
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a" }, user: newGoogleUser() }, error: null });
    rpc.mockResolvedValue({ data: { status: "started", referral: "not_found" }, error: null });
    const res = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&flow=google&next=%2Fdashboard`, { headers: { cookie: "gx_ref=AITOOLSHUB" } }));
    expect(rpc).toHaveBeenCalledWith("referral_start_trial", expect.objectContaining({ p_user: FRIEND, p_code: "AITOOLSHUB" }));
    expect(location(res)).toBe(`${ORIGIN}/dashboard`);
    expect(setCookie(res, "gx_ref")).toBe("");

    // a cookie code that resolves still reports its outcome
    rpc.mockResolvedValue({ data: { status: "started", referral: "attached" }, error: null });
    const ok = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&flow=google&next=%2Fdashboard`, { headers: { cookie: "gx_ref=GX7K2Q" } }));
    expect(location(ok)).toBe(`${ORIGIN}/dashboard?referral=attached`);
  });

  it("a code typed in the /signup box before Continue with Google gets the notice when it is not found", async () => {
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a" }, user: newGoogleUser() }, error: null });
    rpc.mockResolvedValue({ data: { status: "started", referral: "not_found" }, error: null });
    const res = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&flow=google&next=%2Fdashboard&typed_ref=NOPE22`, { headers: { cookie: "gx_ref=NOPE22" } }));
    expect(rpc).toHaveBeenCalledWith("referral_start_trial", expect.objectContaining({ p_code: "NOPE22" }));
    expect(location(res)).toBe(`${ORIGIN}/dashboard?referral=not_found`);
    // typed_ref that does not match the cookie (another /r/ link opened since) does not make the cookie typed
    const other = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&flow=google&next=%2Fdashboard&typed_ref=NOPE22`, { headers: { cookie: "gx_ref=AITOOLSHUB" } }));
    expect(location(other)).toBe(`${ORIGIN}/dashboard`);
  });

  it("a typed sign-up code that is not found still shows the notice", async () => {
    const created = new Date().toISOString();
    const user = { id: FRIEND, created_at: created, email_confirmed_at: created, confirmation_sent_at: created, identities: [{ provider: "email" }], user_metadata: { growx_referral_code: "NOPE22", growx_referral_at: created } };
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a" }, user }, error: null });
    rpc.mockResolvedValue({ data: { status: "started", referral: "not_found" }, error: null });
    const res = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&next=%2Fdashboard`));
    expect(location(res)).toBe(`${ORIGIN}/dashboard?referral=not_found`);
  });

  it("a code planted by pre-registering the address is not attached when the victim gets in by password reset", async () => {
    const created = new Date(Date.now() - 3 * 86400_000).toISOString();
    const resetSent = new Date(Date.now() - 120_000).toISOString();
    const confirmed = new Date().toISOString();
    // One attacker sign-up (confirmation_sent_at = created_at); the reset link confirmed the address.
    const user = {
      id: FRIEND,
      created_at: created,
      confirmation_sent_at: created,
      recovery_sent_at: resetSent,
      email_confirmed_at: confirmed,
      identities: [{ provider: "email" }],
      user_metadata: { growx_referral_code: "GX7K2Q", growx_referral_at: created },
    };
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a" }, user }, error: null });
    rpc.mockResolvedValue({ data: { status: "started" }, error: null });
    const res = await callback(new NextRequest(`${ORIGIN}/auth/callback?code=c&next=%2Fdashboard`));
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("start_account_trial", { p_user: FRIEND, p_days: 14 });
    expect(location(res)).toBe(`${ORIGIN}/dashboard`);
  });
});

describe("the dashboard safety net", () => {
  const created = new Date().toISOString();
  const emailUser = { id: FRIEND, created_at: created, email_confirmed_at: created, confirmation_sent_at: created, identities: [{ provider: "email" }], user_metadata: { growx_referral_code: "GX7K2Q", growx_referral_at: created } };

  it("attaching the sign-up code reloads the overview and returns the status for the notice", async () => {
    rpc.mockResolvedValue({ data: { status: "started", referral: "attached" }, error: null });
    const entitlement = vi.fn(async () => "fresh entitlement");
    const overview = vi.fn(async () => ({ status: "ok", lateEntryOpen: false }));
    const net = await dashboardSafetyNet(emailUser, { entitlement, overview });
    expect(rpc).toHaveBeenCalledWith("referral_start_trial", expect.objectContaining({ p_user: FRIEND, p_code: "GX7K2Q" }));
    expect(net).toEqual({ started: true, referral: "attached", entitlement: "fresh entitlement", overview: { status: "ok", lateEntryOpen: false } });
    expect(overview).toHaveBeenCalledTimes(1);
  });

  it("reloads nothing when the trial did not start", async () => {
    rpc.mockResolvedValue({ data: { status: "already_used", referral: "not_new" }, error: null });
    const entitlement = vi.fn();
    const overview = vi.fn();
    expect(await dashboardSafetyNet(emailUser, { entitlement, overview })).toEqual({ started: false });
    expect(await dashboardSafetyNet({ ...emailUser, email_confirmed_at: null }, { entitlement, overview })).toEqual({ started: false });
    expect(entitlement).not.toHaveBeenCalled();
    expect(overview).not.toHaveBeenCalled();
  });
});

describe("the proxy bundle", () => {
  it("imports nothing that imports server-only", () => {
    const root = path.resolve(import.meta.dirname, "..");
    const resolve = (from: string, spec: string): string | null => {
      const base = spec.startsWith("@/") ? path.join(root, "src", spec.slice(2)) : spec.startsWith(".") ? path.resolve(path.dirname(from), spec) : null;
      if (!base) return null;
      for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) if (existsSync(c) && c.match(/\.tsx?$/)) return c;
      throw new Error(`cannot resolve ${spec} from ${from}`);
    };
    const seen = new Set<string>();
    const stack = [path.join(root, "src/proxy.ts")];
    const offenders: string[] = [];
    while (stack.length) {
      const file = stack.pop()!;
      if (seen.has(file)) continue;
      seen.add(file);
      const src = readFileSync(file, "utf8");
      if (/^\s*import\s+["']server-only["']/m.test(src)) offenders.push(path.relative(root, file));
      for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[^"';]*?\s+from\s+)?["']([^"']+)["']/g)) {
        if (/^\s*(?:import|export)\s+type\s/.test(m[0].trim())) continue;
        const next = resolve(file, m[1]);
        if (next) stack.push(next);
      }
    }
    expect(offenders).toEqual([]);
    for (const f of ["src/lib/referrals/lookup.ts", "src/lib/referrals/code.ts", "src/config/referrals.ts", "src/lib/referrals/cookies.ts", "src/lib/supabase/proxy-session.ts"]) {
      expect(seen.has(path.join(root, f)), f).toBe(true);
    }
  });
});
