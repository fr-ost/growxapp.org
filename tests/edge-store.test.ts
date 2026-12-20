import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isEdgeBrowser } from "@/lib/edge-store";

const EDGE = "https://microsoftedge.microsoft.com/addons/detail/growx/abcdefghijklmnop";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Microsoft Edge support", () => {
  it("detects Edge from client hint brands or Edg/ in the user agent", () => {
    expect(isEdgeBrowser({ userAgentData: { brands: [{ brand: "Microsoft Edge" }, { brand: "Chromium" }] } })).toBe(true);
    expect(isEdgeBrowser({ userAgent: "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0.2903.70" })).toBe(true);
    expect(isEdgeBrowser({ userAgent: "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36" })).toBe(false);
    expect(isEdgeBrowser({ userAgentData: { brands: [{ brand: "Google Chrome" }] }, userAgent: "Chrome/131.0" })).toBe(false);
    expect(isEdgeBrowser(undefined)).toBe(false);
  });

  it("while the Edge URL is empty: Chrome only, no Edge button, no Edge in the facts", async () => {
    vi.stubEnv("NEXT_PUBLIC_EDGE_STORE_URL", "");
    const facts = await import("@/config/site-facts");
    expect(facts.HAS_EDGE).toBe(false);
    expect(facts.BROWSERS).toBe("Chrome");
    const { CwsButton } = await import("@/components/cws-link");
    const html = renderToStaticMarkup(createElement(CwsButton, { campaign: "home", content: "hero" }, "Add to Chrome"));
    expect(html).not.toContain("Add to Edge");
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

  it("once the Edge URL is set: an Edge button with the same UTM pattern, Edge in the copy, schema and llms.txt", async () => {
    vi.stubEnv("NEXT_PUBLIC_EDGE_STORE_URL", EDGE);
    const facts = await import("@/config/site-facts");
    expect(facts.HAS_EDGE).toBe(true);
    expect(facts.BROWSERS).toBe("Chrome and Microsoft Edge");
    const { CwsButton } = await import("@/components/cws-link");
    const html = renderToStaticMarkup(createElement(CwsButton, { campaign: "feature-x", content: "hero" }, "Add to Chrome"));
    expect(html).toContain("Add to Edge");
    expect(html).toContain(`href="${EDGE}?utm_source=growxapp.org&amp;utm_medium=website&amp;utm_campaign=feature-x&amp;utm_content=hero"`);
    // Server render: Chrome first and main; Edge visitors get Edge first after hydration.
    expect(html.indexOf('data-store="chrome"')).toBeLessThan(html.indexOf('data-store="edge"'));
    const { organizationLd, softwareLd } = await import("@/components/json-ld");
    expect(organizationLd.sameAs).toContain(EDGE);
    expect(softwareLd.operatingSystem).toBe("Chrome, Microsoft Edge");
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
});
