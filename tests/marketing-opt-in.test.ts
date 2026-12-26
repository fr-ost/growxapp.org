import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------- mocks: Supabase client, session registration, Next request APIs
const signUp = vi.fn(async () => ({ data: { session: null, user: null }, error: null }));
const signInWithOAuth = vi.fn(async () => ({ data: { url: "https://x.supabase.co/auth/v1/authorize?provider=google" }, error: null }));
const exchangeCodeForSession = vi.fn();
const updateUser = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { signUp, signInWithOAuth, exchangeCodeForSession, updateUser, signOut: async () => ({ error: null }), initialize: async () => ({ error: null }) },
  }),
}));
vi.mock("@/lib/session/web", () => ({ registerWebSession: async () => true }));
vi.mock("@/lib/referrals/lookup", () => ({ lookupReferralCode: async (code: string) => ({ status: "ok", code }) }));
vi.mock("next/navigation", () => ({
  redirect: (u: string) => {
    throw new Error(`REDIRECT:${u}`);
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "www.growxapp.org", "x-forwarded-proto": "https" }),
  cookies: async () => ({ getAll: () => [], get: () => undefined, set: () => undefined, delete: () => undefined }),
}));

const { googleAction, googleSignUpAction, signupAction } = await import("@/app/login/actions");
const { GET: callback } = await import("@/app/auth/callback/route");
const { isOptIn, OPT_IN_AT_KEY, OPT_IN_FIELD, OPT_IN_PARAM, OPT_IN_VIA_KEY } = await import("@/lib/marketing/opt-in");
const { MarketingOptInBox, MarketingOptInHiddenInput, MarketingOptInProvider } = await import("@/components/auth/marketing-opt-in");

const LABEL = "Send me GrowX tips and offers by email. I can unsubscribe at any time.";
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pk";
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ external: { email: true, google: true } }), { status: 200 })));
  for (const m of [signUp, signInWithOAuth]) m.mockClear();
  exchangeCodeForSession.mockReset();
  updateUser.mockReset();
  updateUser.mockResolvedValue({ data: {}, error: null });
  log = vi.spyOn(console, "log").mockImplementation(() => undefined);
});
afterEach(() => {
  log.mockRestore();
  vi.unstubAllGlobals();
});

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("the consent box", () => {
  it("starts unticked, is optional, and posts nothing until it is ticked", () => {
    const out = renderToStaticMarkup(
      createElement(MarketingOptInProvider, null, createElement(MarketingOptInBox), createElement("form", null, createElement(MarketingOptInHiddenInput))),
    );
    expect(out).toContain(LABEL);
    expect(out).toContain('type="checkbox"');
    expect(out).not.toMatch(/checked|required/);
    expect(out).toContain("<form></form>");
  });

  it("does not exist outside /signup's provider (the log-in page)", () => {
    expect(renderToStaticMarkup(createElement(MarketingOptInBox))).toBe("");
    expect(renderToStaticMarkup(createElement(MarketingOptInHiddenInput))).toBe("");
  });

  it("only an exact 1 is a tick", () => {
    for (const no of [null, undefined, "", "0", "on", "true", " 1", 1, true]) expect(isOptIn(no)).toBe(false);
    expect(isOptIn("1")).toBe(true);
  });
});

describe("email sign-up", () => {
  const base = { email: "friend@example.com", password: "correct-horse-1" };
  const sentData = () => (signUp.mock.calls[0] as unknown as [{ options: { data?: Record<string, unknown> } }])[0].options.data;

  it("saves the time and the way with the account when ticked", async () => {
    expect((await signupAction({}, form({ ...base, [OPT_IN_FIELD]: "1" }))).success).toBeTruthy();
    expect(sentData()).toEqual({ [OPT_IN_AT_KEY]: expect.stringMatching(ISO), [OPT_IN_VIA_KEY]: "email" });
  });

  it("works the same without a tick and saves nothing about it", async () => {
    expect((await signupAction({}, form(base))).success).toBeTruthy();
    expect(sentData()).toBeUndefined();
  });

  it("keeps the referral code next to the tick", async () => {
    await signupAction({}, form({ ...base, referral_code: "gx7k2q", [OPT_IN_FIELD]: "1" }));
    expect(sentData()).toMatchObject({ growx_referral_code: "GX7K2Q", [OPT_IN_VIA_KEY]: "email" });
  });
});

describe("Continue with Google", () => {
  const redirectTo = () => new URL((signInWithOAuth.mock.calls[0] as unknown as [{ options: { redirectTo: string } }])[0].options.redirectTo);

  it("carries the tick to the callback from both Google forms, and nothing without one", async () => {
    for (const start of [(f: FormData) => googleAction(f), (f: FormData) => googleSignUpAction({}, f)]) {
      signInWithOAuth.mockClear();
      await expect(start(form({ [OPT_IN_FIELD]: "1" }))).rejects.toThrow("REDIRECT:https://x.supabase.co");
      expect(redirectTo().searchParams.get(OPT_IN_PARAM)).toBe("1");
      signInWithOAuth.mockClear();
      await expect(start(form({}))).rejects.toThrow("REDIRECT:https://x.supabase.co");
      expect(redirectTo().searchParams.has(OPT_IN_PARAM)).toBe(false);
    }
  });

  const user = { id: "11111111-1111-4111-8111-111111111111", email: "new.person@gmail.com", created_at: "2026-03-01T10:00:00Z", app_metadata: { provider: "google", providers: ["google"] } };
  const call = (qs: string) => callback(new NextRequest(`https://www.growxapp.org/auth/callback?${qs}`));

  it("the callback saves a tick after the sign-in, and writes nothing without one", async () => {
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a.b.c" }, user }, error: null });
    await call(`code=abc&flow=google&${OPT_IN_PARAM}=1`);
    expect(updateUser).toHaveBeenCalledTimes(1);
    expect(updateUser).toHaveBeenCalledWith({ data: { [OPT_IN_AT_KEY]: expect.stringMatching(ISO), [OPT_IN_VIA_KEY]: "google" } });
    updateUser.mockClear();
    await call("code=abc&flow=google");
    await call(`code=abc&${OPT_IN_PARAM}=1`); // an email link never carries it
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("a failed sign-in saves nothing", async () => {
    exchangeCodeForSession.mockResolvedValue({ data: { session: null, user: null }, error: { code: "flow_state_not_found", message: "x" } });
    await call(`code=abc&flow=google&${OPT_IN_PARAM}=1`);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("a failed save never blocks the sign-in, and is logged without personal data", async () => {
    exchangeCodeForSession.mockResolvedValue({ data: { session: { access_token: "a.b.c" }, user }, error: null });
    for (const fail of [() => updateUser.mockRejectedValueOnce(new Error("network down")), () => updateUser.mockResolvedValueOnce({ data: null, error: { code: "unexpected_failure" } })]) {
      fail();
      const r = await call(`code=abc&flow=google&next=%2Fpricing&${OPT_IN_PARAM}=1`);
      expect(r.headers.get("location")).toBe("https://www.growxapp.org/pricing");
    }
    const out = log.mock.calls.map((c: unknown[]) => String(c[0])).join("\n");
    expect(out.match(/marketing_opt_in_failed/g)).toHaveLength(2);
    expect(out).not.toContain("new.person@gmail.com");
  });
});

describe("where it is shown", () => {
  const read = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").replace(/\s+/g, " ");

  it("/signup puts the box above Continue with Google in both layouts, and /login has none", () => {
    const signup = read("src/app/signup/page.tsx");
    expect(signup.match(/<MarketingOptInProvider> <MarketingOptInBox \/> <GoogleButton/g)).toHaveLength(2);
    expect(read("src/app/login/page.tsx")).not.toContain("MarketingOptIn");
  });

  it("the privacy page says what the tick is used for", () => {
    expect(read("src/app/privacy/page.tsx")).toContain(
      "If you tick the box when you sign up or on your dashboard, we use your email address to send you GrowX tips and offers through Resend, and we keep the date you agreed. You can unsubscribe at any time.",
    );
  });
});
