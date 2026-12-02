import { beforeEach, describe, expect, it, vi } from "vitest";

/** The admin console's country: where it is read from, how it is shown, and that recording never blocks a request. */
const after = vi.fn();
const rpc = vi.fn();
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => after(fn) }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));

const { countryFromHeaders, rememberCountry, COUNTRY_HEADER } = await import("@/lib/geo/record-country");
const { countryFlag, countryName } = await import("@/lib/geo/country");
const h = (v?: string) => new Headers(v === undefined ? {} : { [COUNTRY_HEADER]: v });

beforeEach(() => {
  after.mockReset();
  rpc.mockReset().mockResolvedValue({ data: "ok", error: null });
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sr";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pk";
});

describe("countryFromHeaders", () => {
  it("trusts the header only on Vercel, which sets it", () => {
    expect(countryFromHeaders(h("BD"), {})).toBeNull();
    expect(countryFromHeaders(h("BD"), { VERCEL: "1" })).toBe("BD");
    expect(countryFromHeaders(h(" de "), { VERCEL: "1" })).toBe("DE");
  });
  it("ignores unknown and malformed values", () => {
    for (const v of [undefined, "", "XX", "T1", "USA", "1A", "B"]) expect(countryFromHeaders(h(v), { VERCEL: "1" }), String(v)).toBeNull();
  });
});

describe("countryName / countryFlag", () => {
  it("shows an English name and a flag for a code, nothing for junk", () => {
    expect(countryName("BD")).toBe("Bangladesh");
    expect(countryName("US")).toBe("United States");
    expect(countryName(null)).toBeNull();
    expect(countryName("usa")).toBeNull();
    expect(countryFlag("BD")).toBe("\u{1F1E7}\u{1F1E9}");
    expect(countryFlag("b")).toBe("");
  });
});

describe("rememberCountry", () => {
  it("records after the response, once per user and country within the throttle window", async () => {
    vi.stubEnv("VERCEL", "1");
    rememberCountry("u-1", h("bd"));
    expect(after).toHaveBeenCalledTimes(1);
    await after.mock.calls[0][0]();
    expect(rpc).toHaveBeenCalledWith("record_user_country", { p_user: "u-1", p_country: "BD" });
    rememberCountry("u-1", h("BD"));
    expect(after).toHaveBeenCalledTimes(1);
    rememberCountry("u-1", h("NP"));
    rememberCountry("u-2", h("BD"));
    expect(after).toHaveBeenCalledTimes(3);
    vi.unstubAllEnvs();
  });

  it("does nothing off Vercel, without a header or without the service key, and never throws", async () => {
    rememberCountry("u-3", h("BD"));
    vi.stubEnv("VERCEL", "1");
    rememberCountry("u-4", h());
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    rememberCountry("u-5", h("BD"));
    expect(after).not.toHaveBeenCalled();
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sr";
    after.mockImplementationOnce(() => {
      throw new Error("outside a request");
    });
    expect(() => rememberCountry("u-6", h("BD"))).not.toThrow();
    vi.unstubAllEnvs();
  });
});
