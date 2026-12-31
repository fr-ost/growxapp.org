import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { googleScripts } from "@/components/consent/consented-scripts";
import { GoogleTag } from "@/components/google-tag";

afterEach(() => vi.unstubAllEnvs());

/** Tag Manager loads Google Ads by itself for every Ads ID it finds in the page. */
describe("Google's two tag scripts", () => {
  it("give the page no Ads ID before advertising is allowed, so Tag Manager cannot load Google Ads against the visitor's choice", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const [snippet, scripts] = (GoogleTag() as ReactElement<{ children: [ReactElement<{ children: string }>, ReactElement<{ aw: string; gtm: string }>] }>).props.children;
    expect(scripts.props.aw).toMatch(/^AW-\d+$/);
    expect(scripts.props.gtm).toMatch(/^GTM-/);
    expect(snippet.props.children).toContain("gtag('consent','default'");
    expect(snippet.props.children).not.toContain(scripts.props.aw);
  });

  it("load one after the other: Tag Manager first meant the Ads script was downloaded twice", () => {
    expect(googleScripts({ ads: true, analytics: true }, false)).toEqual({ adsTag: true, tagManager: false });
    expect(googleScripts({ ads: true, analytics: true }, true)).toEqual({ adsTag: true, tagManager: true });
  });

  it("follow the visitor's choice", () => {
    expect(googleScripts({ ads: false, analytics: false }, false)).toEqual({ adsTag: false, tagManager: false });
    expect(googleScripts({ ads: false, analytics: true }, false)).toEqual({ adsTag: false, tagManager: true });
    expect(googleScripts({ ads: true, analytics: false }, true)).toEqual({ adsTag: true, tagManager: true });
  });

  it("stay away from previews and local runs", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(GoogleTag()).toBeNull();
  });
});
