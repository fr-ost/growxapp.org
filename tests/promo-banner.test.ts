import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------- mocks: the signed-in user and the Supabase client
type TestUser = { id: string; email_confirmed_at: string | null; user_metadata: Record<string, unknown> };
let currentUser: TestUser | null = null;
const updateUser = vi.fn();
vi.mock("@/lib/supabase/user", () => ({ getCurrentUser: async () => currentUser }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { updateUser } }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {}, prefetch() {} }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined, delete: () => undefined }) }));

const { marketingOptInAction } = await import("@/app/dashboard/actions");
const { PromoBanner } = await import("@/components/promo-banner");
const { PROMO, PROMO_PRICE, PROMO_REGULAR_PRICE, promoActive, showPromo } = await import("@/config/promo");
const { hasOptedIn, OPT_IN_AT_KEY, OPT_IN_FIELD, OPT_IN_LABEL, OPT_IN_VIA_KEY } = await import("@/lib/marketing/opt-in");

const during = Date.parse("2027-01-02T12:00:00Z");
const render = (optedIn = false) => renderToStaticMarkup(createElement(PromoBanner, { optedIn })).replace(/<!-- -->/g, "");

describe("who sees the coupon banner", () => {
  const free = { now: during, plan: "FREE", cardOpen: true, earlyBirdOn: false };

  it("every signed-in plan except Lifetime", () => {
    for (const plan of ["FREE", "TRIAL", "PRO_MONTHLY", "PRO_YEARLY"]) expect(showPromo({ ...free, plan })).toBe(true);
    expect(showPromo({ ...free, plan: "PRO_LIFETIME" })).toBe(false);
    expect(showPromo({ ...free, plan: null })).toBe(false); // plan not loaded: never offered to a possible owner
  });

  it("only while the code can be used: card open, and no early-bird plan in its place", () => {
    expect(showPromo({ ...free, cardOpen: false })).toBe(false);
    expect(showPromo({ ...free, earlyBirdOn: true })).toBe(false);
  });

  it("stops by itself after the last day", () => {
    expect(promoActive(Date.parse("2027-01-08T23:59:59Z"))).toBe(true);
    expect(promoActive(Date.parse("2027-01-09T00:00:00Z"))).toBe(false);
    expect(showPromo({ ...free, now: Date.parse("2027-01-09T00:00:00Z") })).toBe(false);
    const last = new Date(Date.parse(PROMO.endsAt) - 1);
    expect(last.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })).toBe(PROMO.lastDay);
  });
});

describe("what the banner says", () => {
  it("greeting, code, price, Lifetime only, last day, how to use it, and the link to the Lifetime plan", () => {
    const html = render();
    const words = html.replace(/<[^>]+>/g, "");
    expect([PROMO_REGULAR_PRICE, PROMO_PRICE]).toEqual(["$59.99", "$43.79"]);
    expect(html).toContain(">NEW27<");
    for (const text of ["Happy New Year 2027", "27% off Premium Lifetime", "Pay $43.79 once instead of $59.99", "Lifetime plan only, until January 8, 2027.", "choose Pay by card", "does not work for crypto payments"]) expect(words).toContain(text);
    expect(html).toMatch(/<span class="whitespace-nowrap">January 8, 2027<\/span>/); // the date never breaks in two
    expect(html).toContain('href="/checkout?plan=PRO_LIFETIME"');
  });

  it("has the sign-up box's wording, unticked, and Save waits for the tick", () => {
    const html = render();
    expect(html).toContain(OPT_IN_LABEL);
    expect(html).toContain('type="checkbox"');
    expect(html).not.toMatch(/checked=|required/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*Save/);
  });

  it("does not ask again once the account has agreed", () => {
    expect(render(true)).not.toContain("checkbox");
    expect(render(true)).toContain(`>${PROMO.code}<`);
  });

  it("the dashboard shows it through the rule above", () => {
    const page = readFileSync(path.join(process.cwd(), "src/app/dashboard/page.tsx"), "utf8");
    expect(page).toContain("{promo ? <PromoBanner optedIn={hasOptedIn(user.user_metadata)} /> : null}");
    expect(page).toContain("const promo = showPromo({ now, plan: entitlement?.plan ?? null,");
  });
});

describe("saving the box", () => {
  let log: ReturnType<typeof vi.spyOn>;
  const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  const send = (tick?: string) => {
    const f = new FormData();
    if (tick !== undefined) f.set(OPT_IN_FIELD, tick);
    return marketingOptInAction({}, f);
  };

  beforeEach(() => {
    currentUser = { id: "11111111-1111-4111-8111-111111111111", email_confirmed_at: "2026-03-01T10:00:00Z", user_metadata: {} };
    updateUser.mockReset();
    updateUser.mockResolvedValue({ data: {}, error: null });
    log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  });
  afterEach(() => log.mockRestore());

  it("records the time and that it was given on the dashboard", async () => {
    expect((await send("1")).ok).toBe(true);
    expect(updateUser).toHaveBeenCalledExactlyOnceWith({ data: { [OPT_IN_AT_KEY]: expect.stringMatching(ISO), [OPT_IN_VIA_KEY]: "dashboard" } });
  });

  it("saves nothing without a tick, signed out, or for an unconfirmed address", async () => {
    for (const no of [undefined, "", "0", "on"]) expect((await send(no)).ok).toBeUndefined();
    currentUser = { ...currentUser!, email_confirmed_at: null };
    expect((await send("1")).ok).toBeUndefined();
    currentUser = null;
    expect((await send("1")).ok).toBeUndefined();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("keeps the date of an earlier consent", async () => {
    currentUser = { ...currentUser!, user_metadata: { [OPT_IN_AT_KEY]: "2026-12-26T00:00:00.000Z", [OPT_IN_VIA_KEY]: "google" } };
    expect(hasOptedIn(currentUser.user_metadata)).toBe(true);
    expect((await send("1")).ok).toBe(true);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("says so when it could not be saved", async () => {
    updateUser.mockResolvedValueOnce({ data: null, error: { code: "unexpected_failure" } });
    expect((await send("1")).ok).toBeUndefined();
    updateUser.mockRejectedValueOnce(new Error("network down"));
    expect(await send("1")).toEqual({ message: "Could not save this right now. Please try again." });
    expect(log).toHaveBeenCalledTimes(2);
  });
});
