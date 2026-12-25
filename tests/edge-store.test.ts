import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { edgeSoon, onEdge, versionAtLeast } from "@/config/browsers";
import { EDGE_SOON, EDGE_STORE_URL, EDGE_VERSION, FEATURE_VERSIONS, edgePendingLine, type FeatureVersionKey } from "@/config/site-facts";
import { isEdgeBrowser } from "@/lib/edge-store";

const EDGE = "https://microsoftedge.microsoft.com/addons/detail/growx-the-ultimate-x-tw/lggdbcaefmmbnimcehcjmfdiopnpmjaa";

afterEach(() => {
  vi.doUnmock("@/config/browsers");
  vi.resetModules();
});

/** The site with other Edge settings than today's: `url` "" is no listing, `version` is the version live on Edge. */
async function withEdge({ url = EDGE, version = EDGE_VERSION }: { url?: string; version?: string }) {
  vi.resetModules();
  const real = await vi.importActual<typeof import("@/config/browsers")>("@/config/browsers");
  const has = url.length > 0;
  const on = (since?: string) => has && (!since || real.versionAtLeast(version, since));
  vi.doMock("@/config/browsers", () => ({
    ...real,
    EDGE_STORE_URL: url,
    HAS_EDGE: has,
    EDGE_VERSION: version,
    BROWSERS: has ? "Chrome and Microsoft Edge" : "Chrome",
    onEdge: on,
    edgeSoon: (since?: string) => has && !on(since),
  }));
  return import("@/config/site-facts");
}

const button = async (since?: string) => {
  const { CwsButton } = await import("@/components/cws-link");
  return renderToStaticMarkup(createElement(CwsButton, { campaign: "feature-x", content: "hero", since }, "Add to Chrome"));
};
const note = async (props: { since?: string; newer?: FeatureVersionKey[] }) => {
  const { EdgeNote } = await import("@/components/edge-note");
  return renderToStaticMarkup(createElement(EdgeNote, props));
};

describe("Microsoft Edge support", () => {
  it("detects Edge from client hint brands or Edg/ in the user agent", () => {
    expect(isEdgeBrowser({ userAgentData: { brands: [{ brand: "Microsoft Edge" }, { brand: "Chromium" }] } })).toBe(true);
    expect(isEdgeBrowser({ userAgent: "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0.2903.70" })).toBe(true);
    expect(isEdgeBrowser({ userAgent: "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36" })).toBe(false);
    expect(isEdgeBrowser({ userAgentData: { brands: [{ brand: "Google Chrome" }] }, userAgent: "Chrome/131.0" })).toBe(false);
    expect(isEdgeBrowser(undefined)).toBe(false);
  });

  it("has the live listing: an Edge button with the same UTM pattern, Edge in the copy, schema and llms.txt", async () => {
    const facts = await import("@/config/site-facts");
    expect(facts.EDGE_STORE_URL).toBe(EDGE);
    expect(facts.HAS_EDGE).toBe(true);
    expect(facts.BROWSERS).toBe("Chrome and Microsoft Edge");
    const html = await button();
    expect(html).toContain("Add to Edge");
    expect(html).toContain(`href="${EDGE}?utm_source=growxapp.org&amp;utm_medium=website&amp;utm_campaign=feature-x&amp;utm_content=hero"`);
    // Server render: Chrome first and main; Edge visitors get Edge first after hydration. Phones keep the one button.
    expect(html.indexOf('data-store="chrome"')).toBeLessThan(html.indexOf('data-store="edge"'));
    expect(html).toMatch(/btn-primary[^"]*"[^>]*data-store="chrome"|data-store="chrome"[^>]*class="[^"]*btn-primary/);
    expect(html).toMatch(/class="[^"]*max-sm:hidden pointer-coarse:hidden/);
    const { organizationLd, softwareLd } = await import("@/components/json-ld");
    expect(organizationLd.sameAs).toContain(EDGE);
    expect(softwareLd.operatingSystem).toBe("Chrome, Microsoft Edge");
    expect(softwareLd.browserRequirements).toContain("Microsoft Edge");
    const { GET } = await import("@/app/llms.txt/route");
    expect(await GET().text()).toContain(`(${EDGE})`);
    const { allFaqs } = await import("@/content/faq");
    const answer = allFaqs.find((f) => f.q === "Which browsers does GrowX work on?")?.a ?? "";
    expect(answer).toContain("GrowX works in desktop Chrome 116 or newer and in Microsoft Edge");
    expect(answer).toContain(`[Microsoft Edge Add-ons](${EDGE})`);
    expect(answer).toContain(`[Chrome Web Store](${facts.CWS_URL})`);
    // JSON-LD gets the plain text: no markdown link syntax in the Answer.
    const { faqLd } = await import("@/components/json-ld");
    const ld = JSON.stringify(faqLd(allFaqs));
    expect(ld).toContain("Install it from the Chrome Web Store or from Microsoft Edge Add-ons.");
    expect(ld).not.toContain("](");
    expect(facts.BROWSER_BADGE).toBe("Chrome 116+ · Edge");
    expect(facts.BROWSER_REQUIREMENT_LINE).toBe("Chrome 116+ or Edge · desktop");
    expect(facts.EXTENSION_KIND).toBe("browser extension");
  });

  it("without a listing: Chrome only, no Edge button, no Edge in the facts", async () => {
    const facts = await withEdge({ url: "" });
    expect(await button()).not.toContain("Add to Edge");
    expect(await note({ since: "9.9.9" })).toBe("");
    const { organizationLd } = await import("@/components/json-ld");
    expect(organizationLd.sameAs.some((u: string) => u.includes("microsoftedge"))).toBe(false);
    expect(facts.BROWSER_SUPPORT_ANSWER).toContain("only Chrome is supported");
    expect(facts.BROWSER_SUPPORT_ANSWER).not.toContain("Edge");
    expect(facts.BROWSER_BADGE).toBe("Chrome 116+");
    expect(facts.BROWSER_REQUIREMENT_LINE).toBe("Chrome 116+ · desktop");
    expect(facts.EXTENSION_KIND).toBe("Chrome extension");
    const { GET } = await import("@/app/llms.txt/route");
    expect(await GET().text()).not.toContain("Edge");
  });
});

describe("features newer than the Edge version", () => {
  it("compares versions by number, not by text", () => {
    expect(versionAtLeast("2.6.0", "2.6.0")).toBe(true);
    expect(versionAtLeast("2.6.4", "2.6.2")).toBe(true);
    expect(versionAtLeast("2.10.0", "2.9.9")).toBe(true);
    expect(versionAtLeast("2.6.0", "2.6.2")).toBe(false);
    expect(onEdge(undefined)).toBe(true);
    expect(edgeSoon(undefined)).toBe(false);
  });

  it("knows the version each feature arrived in from the release notes", async () => {
    const { releases } = await import("@/content/releases");
    const said: Record<FeatureVersionKey, RegExp> = {
      allTools: /See All Tools/,
      openAi: /OpenAI and your own API key/,
      newFollowerDm: /^New follower DM:/,
      autoFollowBack: /^Auto follow back:/,
      aiLanguages: /one of 54 languages/,
      writeLikeMe: /^Write like me:/,
      templateLanguages: /templates come in 22 languages/,
    };
    for (const [key, re] of Object.entries(said) as [FeatureVersionKey, RegExp][]) {
      const first = [...releases].reverse().find((r) => r.groups.some((g) => g.items.some((i) => re.test(i))));
      expect(first?.version, key).toBe(FEATURE_VERSIONS[key].since);
    }
  });

  it("shows only the Chrome button and one line, until the Edge version has the feature", async () => {
    await withEdge({ version: "2.6.0" });
    expect(await button("2.6.0")).toContain("Add to Edge");
    expect(await button("2.6.2")).not.toContain("Edge");
    expect(await button("2.6.2")).toContain("Add to Chrome");
    expect(await note({ since: "2.6.2" })).toContain(EDGE_SOON);
    expect(await note({ since: "2.6.0" })).toBe("");
    await withEdge({ version: "2.6.4" });
    expect(await button("2.6.2")).toContain("Add to Edge");
    expect(await note({ since: "2.6.4" })).toBe("");
  });

  it("names the newer parts of an older feature", async () => {
    let facts = await withEdge({ version: "2.6.0" });
    expect(facts.edgePendingLine(["openAi", "writeLikeMe"])).toBe("In Microsoft Edge, OpenAI with your own API key and Write like me come with the next update.");
    expect(facts.edgePendingLine(["newFollowerDm"])).toBe("In Microsoft Edge, New follower DM comes with the next update.");
    expect(facts.BROWSER_SUPPORT_ANSWER).toContain("Auto follow back");
    facts = await withEdge({ version: "2.6.4" });
    expect(facts.edgePendingLine()).toBe("");
    expect(facts.BROWSER_SUPPORT_ANSWER).not.toContain("next update");
  });

  it("covers every page and post about one newer feature", async () => {
    const { landingPages } = await import("@/content/landing");
    const { posts } = await import("@/content/posts");
    const since = (slug: string) => landingPages.find((p) => p.slug === slug)?.since;
    expect(since("twitter-auto-dm")).toBe(FEATURE_VERSIONS.newFollowerDm.since);
    expect(since("twitter-auto-follow-back")).toBe(FEATURE_VERSIONS.autoFollowBack.since);
    expect(posts.find((p) => p.slug === "auto-dm-new-followers-twitter")?.since).toBe(FEATURE_VERSIONS.newFollowerDm.since);
    expect(posts.find((p) => p.slug === "auto-follow-back-twitter")?.since).toBe(FEATURE_VERSIONS.autoFollowBack.since);
    // A page whose eyebrow says "New in 2.6.x" must carry the same version as its `since`.
    for (const p of landingPages) {
      const said = p.eyebrow.match(/new in (?:version )?(\d+\.\d+\.\d+)/i)?.[1];
      if (said && !/^Analytics|^Audience/.test(p.eyebrow)) expect(p.since, p.slug).toBe(said);
    }
    expect(edgePendingLine()).toBe(EDGE_VERSION === "2.6.0" ? edgePendingLine(["openAi", "newFollowerDm", "autoFollowBack", "aiLanguages", "writeLikeMe", "templateLanguages"]) : edgePendingLine());
    expect(EDGE_STORE_URL).toBe(EDGE);
  });
});
