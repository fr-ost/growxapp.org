import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AlternativesPage, { metadata } from "@/app/alternatives/page";
import { alt } from "@/app/alternatives/opengraph-image";
import { SOFTWARE_REQUIREMENTS, TRIAL_DAYS } from "@/config/site-facts";
import { alternativePages } from "@/content/alternatives";
import { posts } from "@/content/posts";
import { plainText } from "@/lib/plain-text";

const html = renderToStaticMarkup(AlternativesPage());
const text = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const names = alternativePages.map((a) => a.name);
/** The page's own words, without the cards of the four guides ("how to pick a Chrome extension"). */
const own = text.slice(0, text.indexOf("Comparison guides")) + text.slice(text.indexOf("Comparison questions"));

describe("/alternatives, the list of comparisons (round 5, Part 6)", () => {
  it("names all seven tools in its description and its picture", () => {
    expect(metadata.description).toBe("Compare GrowX with Circleboom, Tweet Hunter, Fedica, SocialDog, Typefully, Hypefury and PhantomBuster: prices, features and who should pick which.");
    for (const name of names) {
      expect(metadata.description, name).toContain(name);
      expect(alt, name).toContain(name);
    }
  });

  it("starts with Circleboom and Tweet Hunter, in the list and in the structured data", () => {
    expect(alternativePages.slice(0, 2).map((a) => a.slug)).toEqual(["circleboom", "tweet-hunter"]);
    const at = names.map((n) => text.indexOf(`${n} alternative`));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    const list = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"].find((n: { mainEntity?: { "@type": string } }) => n.mainEntity?.["@type"] === "ItemList").mainEntity.itemListElement;
    expect(list.map((i: { name: string }) => i.name)).toEqual(names.map((n) => `${n} alternative`));
  });

  it("shows the four differences right after the sentence that announces them", () => {
    const announced = html.indexOf("Four differences come up in every comparison:");
    expect(announced).toBeGreaterThan(0);
    const between = html.slice(announced, html.indexOf("No X password, no X OAuth"));
    expect(between).not.toContain("In Microsoft Edge");
    expect(text).toContain("In Microsoft Edge");
  });

  it("says what the tables really show when a site does not say", () => {
    const answer = text.slice(text.indexOf("Are these comparisons fair?"));
    expect(answer).toContain('"Not listed on"');
    expect(text).not.toMatch(/the table says Check/);
  });

  it("names both browsers wherever it says where GrowX runs, and takes the trial length from the config", () => {
    expect(text).toContain(SOFTWARE_REQUIREMENTS);
    expect(own).not.toMatch(/Chrome extension|Chrome's storage|needs? Chrome running|in desktop Chrome \d+ or newer\./);
    expect(text).toContain(`${TRIAL_DAYS} days`);
  });
});

describe("we say openly that we make GrowX", () => {
  const OTHER_TOOLS = ["Circleboom", "Tweet Hunter", "Fedica", "SocialDog", "Typefully", "Hypefury", "PhantomBuster", "BlackMagic"];
  const MADE_BY_US = /\b[Ww]e make GrowX|GrowX, (?:which|the extension) we make|GrowX is ours/;

  it("on /alternatives", () => {
    expect(text).toMatch(MADE_BY_US);
  });

  it("in every guide that names another tool", () => {
    const silent = posts.filter((p) => {
      const t = plainText(JSON.stringify([p.takeaways, p.sections, p.faq]));
      return OTHER_TOOLS.some((n) => t.includes(n)) && !MADE_BY_US.test(t);
    });
    expect(silent.map((p) => p.slug)).toEqual([]);
  });
});
