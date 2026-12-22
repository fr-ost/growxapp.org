import { afterEach, describe, expect, it, vi } from "vitest";
import { adVisitFrom, currentAdVisit, rememberAdVisit, withAd } from "@/lib/ad-visit";
import { cwsReviewsUrl, cwsUrl } from "@/lib/cws";
import { isMobileDevice } from "@/lib/device";
import sitemap from "@/app/sitemap";
import { metadata } from "@/app/get/page";

afterEach(() => vi.unstubAllGlobals());

describe("ad visits", () => {
  it("recognises Google click ids and paid UTM tags, and nothing else", () => {
    expect(adVisitFrom("?gclid=abc&gad_campaignid=123")).toEqual({ source: "google", campaign: "123" });
    expect(adVisitFrom("?wbraid=abc")).toEqual({ source: "google", campaign: "untagged-ad" });
    expect(adVisitFrom("?utm_source=google&utm_medium=cpc&utm_campaign=Search%20US")).toEqual({ source: "google", campaign: "Search-US" });
    expect(adVisitFrom("?utm_source=newsletter&utm_medium=email")).toBeNull();
    expect(adVisitFrom("")).toBeNull();
  });

  it("strips anything odd from names taken from the address bar", () => {
    expect(adVisitFrom(`?gclid=1&utm_campaign=${encodeURIComponent('"><script>x&y=1')}`)!.campaign).toMatch(/^[\w.-]{1,64}$/);
    expect(adVisitFrom(`?gclid=1&utm_campaign=${"a".repeat(200)}`)!.campaign).toHaveLength(64);
  });

  it("remembers the ad on later pages, without the click id", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("sessionStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
    vi.stubGlobal("location", { search: "" });
    expect(currentAdVisit()).toBeNull();
    rememberAdVisit("?gclid=SECRET&utm_campaign=launch");
    expect(currentAdVisit()).toEqual({ source: "google", campaign: "launch" });
    expect([...store.values()].join()).not.toContain("SECRET");
  });

  it("retags store links with the ad and keeps the page and placement", () => {
    const q = new URL(withAd(cwsUrl({ campaign: "get", content: "hero" }), { source: "google", campaign: "launch" })).searchParams;
    expect(Object.fromEntries(q)).toEqual({ utm_source: "google", utm_medium: "cpc", utm_campaign: "launch", utm_content: "get-hero" });
    expect(new URL(withAd(cwsReviewsUrl({ campaign: "get", content: "trust-strip" }), { source: "google", campaign: "x" })).pathname).toMatch(/\/reviews$/);
  });
});

describe("phones and tablets", () => {
  it("tells them from computers", () => {
    expect(isMobileDevice({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" })).toBe(true);
    expect(isMobileDevice({ userAgent: "Mozilla/5.0 (Linux; Android 15)" })).toBe(true);
    expect(isMobileDevice({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 5 })).toBe(true);
    expect(isMobileDevice({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", maxTouchPoints: 0 })).toBe(false);
    expect(isMobileDevice({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", maxTouchPoints: 10 })).toBe(false);
  });
});

describe("the ad landing page", () => {
  it("stays out of search", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(sitemap().some((s) => s.url.endsWith("/get"))).toBe(false);
  });
});
