import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/consent-region/route";
import { consentRequiredIn } from "@/config/consent";
import { consentSignals, parseConsent } from "@/lib/consent";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

const ask = async (country?: string) => (await GET(new Request("https://x.test/", { headers: country ? { "x-vercel-ip-country": country } : {} })).json()).required;

/** A fresh consent module in a fake browser. */
async function browser(cookie: string, fetchImpl: () => Promise<unknown>) {
  const gtag = vi.fn();
  vi.stubGlobal("document", { cookie });
  vi.stubGlobal("location", { protocol: "https:", hostname: "www.growxapp.org" });
  vi.stubGlobal("window", { gtag });
  vi.stubGlobal("fetch", vi.fn(fetchImpl));
  const m = await import("@/lib/consent");
  m.subscribeConsent(() => {});
  await vi.waitFor(() => expect(m.consentNow().status).not.toBe("loading"));
  return { m, gtag };
}
const region = (required: boolean) => async () => ({ ok: true, json: async () => ({ required }) });

describe("cookie consent", () => {
  it("asks in the EEA, UK and Switzerland, and when the country is unknown", async () => {
    for (const c of ["DE", "FR", "NO", "IS", "LI", "GB", "CH", "RE"]) expect(await ask(c), c).toBe(true);
    for (const c of ["BD", "US", "IN"]) expect(await ask(c), c).toBe(false);
    expect(await ask()).toBe(true);
    expect(consentRequiredIn("??")).toBe(true);
  });

  it("reads only a well-formed saved choice", () => {
    expect(parseConsent("a=1; gx_consent=a1m0; b=2")).toEqual({ ads: true, analytics: false });
    expect(parseConsent("gx_consent=yes")).toBeNull();
    expect(parseConsent("xgx_consent=a1m1")).toBeNull();
  });

  it("sends all four Consent Mode v2 signals", () => {
    expect(consentSignals({ ads: false, analytics: true })).toEqual({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  });

  it("allows nothing until a visitor who must be asked answers, or when the lookup fails", async () => {
    expect((await browser("", region(true))).m.consentNow()).toMatchObject({ status: "ask", ads: false, analytics: false });
    vi.resetModules();
    expect((await browser("", () => Promise.reject(new Error("offline")))).m.consentNow()).toMatchObject({ status: "ask", ads: false, analytics: false });
  });

  it("allows both elsewhere, but a saved no wins everywhere", async () => {
    expect((await browser("", region(false))).m.consentNow()).toMatchObject({ status: "free", ads: true, analytics: true });
    vi.resetModules();
    expect((await browser("gx_consent=a0m0", region(false))).m.consentNow()).toMatchObject({ status: "set", ads: false, analytics: false });
  });

  it("applies and saves a choice at once", async () => {
    const { m, gtag } = await browser("", region(true));
    m.chooseConsent({ ads: true, analytics: false });
    expect(gtag).toHaveBeenCalledWith("consent", "update", consentSignals({ ads: true, analytics: false }));
    expect(m.consentNow()).toMatchObject({ status: "set", ads: true, analytics: false });
    expect(document.cookie).toMatch(/^gx_consent=a1m0; Max-Age=15724800; Path=\/; SameSite=Lax; Secure$/);
  });
});
