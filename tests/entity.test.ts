import { TWITTER_HANDLES } from "@/lib/seo";
import { describe, expect, it } from "vitest";
import { BROWSERS, EDGE_STORE_URL, HAS_EDGE, SOURCEFORGE_URL } from "@/config/site-facts";
import { founderLd, organizationLd, ORG_ID, PERSON_ID, softwareLd, softwareOffers, sameAsLinks, websiteLd } from "@/components/json-ld";
import { pricingTiers } from "@/config/pricing";
import { site } from "@/config/site";
import { allFaqs } from "@/content/faq";
import { CURRENT_VERSION } from "@/content/releases";
import { CWS_URL } from "@/lib/cws";

describe("one GrowX entity, described the same way everywhere", () => {
  it("has one canonical definition", () => {
    expect(site.definition).toBe(
      "GrowX is a Chrome and Microsoft Edge extension for X (Twitter) that helps you grow your account with paced auto follow, a post scheduler, on-device AI writing and replies, analytics, and an unfollower tracker. It is free to start.",
    );
    expect(organizationLd.description).toBe(site.definition);
    expect(softwareLd.description).toBe(site.definition);
  });

  it("Organization: names, logo, founder and only real profiles in sameAs", () => {
    expect(organizationLd.name).toBe("GrowX");
    expect(organizationLd.alternateName).toEqual([
      "Grow X",
      "GrowX App",
      "growxapp",
      "GrowX: The Ultimate X (Twitter) Growth Tool",
      "GrowX for X",
      "GrowX X (Twitter) growth tool",
      "GrowX Chrome extension",
    ]);
    expect(organizationLd.disambiguatingDescription).toBe(`GrowX is a ${BROWSERS} extension for growing an X (Twitter) account. It is not related to other products named GrowX.`);
    expect(organizationLd.founder).toEqual({ "@id": PERSON_ID });
    expect(organizationLd.sameAs).toContain(SOURCEFORGE_URL);
    expect(organizationLd.sameAs).toContain("https://x.com/growx_app");
    expect(websiteLd.alternateName).toContain("Grow X");
    expect(organizationLd.sameAs.some((u) => u.includes("producthunt.com"))).toBe(true);
    expect(softwareLd.operatingSystem).toBe(HAS_EDGE ? "Chrome, Microsoft Edge" : "Chrome");
    expect(softwareLd.softwareRequirements).toBe(HAS_EDGE ? "Chrome 116 or newer, or Microsoft Edge, on desktop" : "Chrome 116 or newer on desktop");
    for (const tool of ["Auto follow", "Unfollow tool", "Unfollower tracker", "Tweet scheduler", "Analytics", "AI replies", "All Tools"])
      expect(softwareLd.featureList.some((f) => f.startsWith(`${tool}:`))).toBe(true);
    expect(organizationLd.founder).toEqual({ "@id": PERSON_ID });
    expect(organizationLd.sameAs[0]).toBe(CWS_URL);
    expect(organizationLd.sameAs.every((u) => typeof u === "string" && u.startsWith("https://"))).toBe(true);
    expect(organizationLd.sameAs).not.toContain("");
  });

  it("SoftwareApplication: the store name, category, platform, store URLs, version and offers from /pricing", () => {
    expect(softwareLd.name).toBe("GrowX");
    expect(softwareLd.alternateName).toBe("GrowX: The Ultimate X (Twitter) Growth Tool");
    expect(softwareLd.applicationCategory).toBe("BrowserApplication");
    expect(softwareLd.operatingSystem).toBe("Chrome, Microsoft Edge");
    expect(softwareLd.installUrl).toEqual([CWS_URL, EDGE_STORE_URL]);
    expect(softwareLd.downloadUrl).toEqual([CWS_URL, EDGE_STORE_URL]);
    expect(softwareLd.softwareVersion).toBe(CURRENT_VERSION);
    expect(softwareLd.publisher).toEqual({ "@id": ORG_ID });
    expect(softwareLd.author).toEqual({ "@id": PERSON_ID });
    expect(softwareLd.offers).toBe(softwareOffers);
    expect(softwareOffers.map((o) => o.name)).toEqual(pricingTiers.map((t) => t.name));
    expect(softwareLd.featureList.length).toBeGreaterThan(5);
  });

  it("the founder's profiles", () => {
    expect(founderLd.name).toBe("Shahriar Ahmed");
    expect(founderLd.sameAs).toEqual(["https://x.com/shahriar_bmb", "https://bd.linkedin.com/in/shahriar-bmb", "https://www.shahriarahmed.net"]);
    expect(TWITTER_HANDLES).toHaveProperty("creator", "@shahriar_bmb");
  });
});

describe("brand signals (SEO gap fix, Task 5)", () => {
  it("the disambiguation line, word for word", () => {
    expect(site.disambiguation).toBe(
      "GrowX (growxapp.org) is the Chrome and Microsoft Edge extension for X made by Shahriar Ahmed. It is not connected to other products or companies named GrowX.",
    );
  });
  it("sameAs carries the store listing plus only the profile slots that are filled", () => {
    const filled = Object.values(site.profiles).filter((v) => v.trim()).length;
    // The Chrome Web Store, the Edge listing once set, the filled profile slots and SourceForge.
    expect(organizationLd.sameAs).toHaveLength(1 + (HAS_EDGE ? 1 : 0) + filled + 1);
    expect(sameAsLinks.map((l) => l.url)).toEqual(organizationLd.sameAs);
    for (const k of ["x", "productHunt", "g2", "capterra", "alternativeTo", "crunchbase", "youtube"] as const) expect(site.profiles).toHaveProperty(k);
  });
  it("names the GoodFirms listing the owner gave", () => {
    expect(sameAsLinks).toContainEqual({ label: "GoodFirms", url: "https://www.goodfirms.co/software/growx" });
  });
  it("/faq tells GrowX apart from other products with the same name", () => {
    const answer = allFaqs.find((f) => f.q === "Is this the same GrowX as other apps with that name?")?.a ?? "";
    expect(answer).toContain(site.disambiguation);
    expect(answer).toContain(`](${CWS_URL})`);
    // "This one is listed as" came right after another company's extension and could mean that one.
    expect(answer).toContain("Ours is listed as");
  });
  it("twitter:site appears only once GrowX's own X handle is filled in", () => {
    if (site.profiles.x) expect(TWITTER_HANDLES).toHaveProperty("site", site.profiles.x);
    else expect(TWITTER_HANDLES).not.toHaveProperty("site");
  });
});
