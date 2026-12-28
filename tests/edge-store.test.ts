import { readFileSync, readdirSync } from "node:fs";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { edgeSoon, onEdge, versionAtLeast } from "@/config/browsers";
import { EDGE_SOON, EDGE_STORE_URL, EDGE_VERSION, FEATURE_VERSIONS, edgePendingLine, type FeatureVersionKey } from "@/config/site-facts";
import { EDGE_SCRIPT, markEdge } from "@/lib/edge-store";

const EDGE = "https://microsoftedge.microsoft.com/addons/detail/growx-the-ultimate-x-tw/lggdbcaefmmbnimcehcjmfdiopnpmjaa";

afterEach(() => {
  vi.doUnmock("@/config/browsers");
  vi.unstubAllGlobals();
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

const button = async (since?: string, label = "Add to Chrome") => {
  const { CwsButton } = await import("@/components/cws-link");
  const props = { campaign: "feature-x", content: "hero", since, size: "lg" } as ComponentProps<typeof CwsButton>;
  return renderToStaticMarkup(createElement(CwsButton, props, label));
};
/** The links in some HTML: where each one goes, its classes and its text. */
const linksIn = (html: string) =>
  [...html.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map(([, attrs, inner]) => ({
    store: /href="https:\/\/chromewebstore\.google\.com/.test(attrs) ? "chrome" : attrs.includes(`href="${EDGE}`) ? "edge" : "other",
    classes: (attrs.match(/class="([^"]*)"/)?.[1] ?? "").split(" ").filter(Boolean),
    text: inner.replace(/<[^>]+>/g, "").trim(),
    inner,
  }));
const note = async (props: { since?: string; newer?: FeatureVersionKey[] }) => {
  const { EdgeNote } = await import("@/components/edge-note");
  return renderToStaticMarkup(createElement(EdgeNote, props));
};

describe("Microsoft Edge support", () => {
  it("marks the page in Microsoft Edge, on a computer or a phone, and in no other browser", () => {
    /** What <html data-browser> is for a visitor with this user agent: from the script in <head>, and set again by <EdgeMark>. */
    const mark = (userAgent: string) => {
      const [first, again] = [new Function(EDGE_SCRIPT), markEdge].map((run) => {
        const documentElement = { dataset: {} as Record<string, string> };
        vi.stubGlobal("navigator", { userAgent });
        vi.stubGlobal("document", { documentElement });
        run();
        return documentElement.dataset.browser;
      });
      expect(again, userAgent).toBe(first);
      return first;
    };
    const windows = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
    const android = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
    const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
    for (const edge of [`${windows} Edg/143.0.0.0`, `${android} EdgA/143.0.0.0`, `${iphone} Version/18.0 EdgiOS/143.0.0.0 Mobile/15E148 Safari/605.1.15`]) {
      expect(mark(edge), edge).toBe("edge");
    }
    for (const other of [
      windows,
      android,
      `${windows} OPR/127.0.0.0`,
      `${iphone} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`,
      `${iphone} Version/18.5 Mobile/15E148 Safari/604.1`,
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0",
      "",
    ]) {
      expect(mark(other), other).toBeUndefined();
    }
  });

  it("shows a visitor one store button: Edge's in Microsoft Edge, Chrome's in every other browser", async () => {
    const [chrome, edge, ...more] = linksIn(await button());
    expect(more).toEqual([]);
    expect([chrome.store, edge.store]).toEqual(["chrome", "edge"]);
    // The same button for both, apart from who sees it: phones too.
    expect(chrome.classes).toContain("edge:hidden");
    expect(edge.classes).toContain("not-edge:hidden");
    expect(chrome.classes.filter((c) => c !== "edge:hidden")).toEqual(edge.classes.filter((c) => c !== "not-edge:hidden"));
    expect(chrome.classes).toEqual(expect.arrayContaining(["btn-primary", "btn-lg"]));
  });

  it("says the same on both buttons, with the browser's own name and icon", async () => {
    const said = async (text: string) => {
      const [chrome, edge] = linksIn(await button(undefined, text));
      expect(chrome.text).toBe(text);
      expect(chrome.inner).toContain("#i-chrome");
      expect(edge.inner).not.toContain("#i-chrome");
      for (const { inner } of [chrome, edge]) expect(inner).toMatch(/^<svg[^>]*width="20"/);
      return edge.text;
    };
    expect(await said("Add to Chrome, free")).toBe("Add to Edge, free");
    expect(await said("Add to Chrome")).toBe("Add to Edge");
    expect(await said("Get the update")).toBe("Get the update");
  });

  it("links the visitor's own store in the footer", async () => {
    const { FooterStoreLink } = await import("@/components/footer-store-link");
    const [chrome, edge, ...more] = linksIn(renderToStaticMarkup(createElement(FooterStoreLink, { className: "pill" })));
    expect(more).toEqual([]);
    expect([chrome.store, chrome.text, edge.store, edge.text]).toEqual(["chrome", "Chrome Web Store", "edge", "Edge Add-ons"]);
    expect(chrome.classes).toEqual(["pill", "edge:hidden"]);
    expect(edge.classes).toEqual(["pill", "not-edge:hidden"]);
  });

  it("never tells every visitor to add GrowX to Chrome, or to Edge: only a store button names one browser", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    const said = files.flatMap((f) => {
      const copy = readFileSync(`src/${f}`, "utf8")
        .replace(/<CwsButton[\s\S]*?<\/CwsButton>/g, "")
        .replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
      return (copy.match(/.*\b(?:add|install) (?:it |growx |the (?:free )?extension )?(?:to|from the) (?:chrome|edge|microsoft edge)\b.*/gi) ?? []).filter((l) => !/free to install/.test(l)).map((l) => `${f}: ${l.trim().slice(0, 120)}`);
    });
    expect(said).toEqual([]);
  });

  it("has the live listing: an Edge button with the same UTM pattern, Edge in the copy, schema and llms.txt", async () => {
    const facts = await import("@/config/site-facts");
    expect(facts.EDGE_STORE_URL).toBe(EDGE);
    expect(facts.HAS_EDGE).toBe(true);
    expect(facts.BROWSERS).toBe("Chrome and Microsoft Edge");
    expect(await button()).toContain(`href="${EDGE}?utm_source=growxapp.org&amp;utm_medium=website&amp;utm_campaign=feature-x&amp;utm_content=hero"`);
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

  it("without a listing: the Chrome button for everyone, Edge visitors too, and no Edge in the facts", async () => {
    const facts = await withEdge({ url: "" });
    const [chrome, ...more] = linksIn(await button());
    expect([chrome.store, chrome.classes.includes("edge:hidden"), more.length]).toEqual(["chrome", false, 0]);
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
      xSchedule: /^Posts go out with the computer off/,
      accountHealth: /^Account Health:/,
      postCheck: /^Post check:/,
      firstHours: /^First 2 hours:/,
      rising: /^Rising in your niche:/,
    };
    for (const [key, re] of Object.entries(said) as [FeatureVersionKey, RegExp][]) {
      const first = [...releases].reverse().find((r) => r.groups.some((g) => g.items.some((i) => re.test(i))));
      expect(first?.version, key).toBe(FEATURE_VERSIONS[key].since);
    }
  });

  it("has no Edge button, only one line, until the Edge version has the feature", async () => {
    await withEdge({ version: "2.6.0" });
    expect(await button("2.6.0")).toContain("Add to Edge");
    // Chrome visitors keep their button; Edge visitors do not get "Add to Chrome" instead of the missing one.
    const [chrome, ...more] = linksIn(await button("2.6.2"));
    expect([chrome.store, chrome.classes.includes("edge:hidden"), more.length]).toEqual(["chrome", true, 0]);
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
    expect(facts.edgePendingLine(["writeLikeMe", "firstHours"])).toBe("In Microsoft Edge, First 2 hours comes with the next update.");
    expect(facts.edgePendingLine(["xSchedule"])).toBe("In Microsoft Edge, scheduled posts with the computer off come with the next update.");
    facts = await withEdge({ version: "2.8.0" });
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
    expect(edgePendingLine()).toBe(EDGE_VERSION === "2.6.0" ? edgePendingLine(["openAi", "newFollowerDm", "autoFollowBack", "aiLanguages", "writeLikeMe", "templateLanguages", "xSchedule", "accountHealth", "postCheck", "firstHours", "rising"]) : edgePendingLine());
    expect(EDGE_STORE_URL).toBe(EDGE);
  });
});
