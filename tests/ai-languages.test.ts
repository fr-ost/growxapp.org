import { describe, expect, it } from "vitest";
import { AI_LANGUAGE_COUNT, LANGUAGES, TEMPLATE_LANGUAGE_COUNT } from "@/config/site-facts";
import { AI_LANGUAGES, languageNames, ON_DEVICE_AI_LANGUAGES, TEMPLATE_LANGUAGES } from "@/content/ai-languages";
import { featurePages } from "@/content/feature-pages";

describe("the languages GrowX AI and the templates come in", () => {
  it("the counts the copy says match the lists", () => {
    expect(AI_LANGUAGES).toHaveLength(AI_LANGUAGE_COUNT);
    expect(new Set(AI_LANGUAGES.map((l) => l.code)).size).toBe(AI_LANGUAGE_COUNT);
    expect(new Set(AI_LANGUAGES.map((l) => l.english)).size).toBe(AI_LANGUAGE_COUNT);
    expect(new Set(TEMPLATE_LANGUAGES).size).toBe(TEMPLATE_LANGUAGE_COUNT);
    expect(TEMPLATE_LANGUAGES).toHaveLength(TEMPLATE_LANGUAGE_COUNT);
  });

  it("template and on-device languages are languages GrowX AI writes in", () => {
    const codes = AI_LANGUAGES.map((l) => l.code);
    expect(TEMPLATE_LANGUAGES.filter((c) => !codes.includes(c))).toEqual([]);
    const names = AI_LANGUAGES.map((l) => l.english);
    expect(ON_DEVICE_AI_LANGUAGES.filter((n) => !names.includes(n))).toEqual([]);
  });

  it("every language GrowX is shown in is one its AI writes in", () => {
    const base = new Set(AI_LANGUAGES.map((l) => l.code.split("-")[0]));
    expect(LANGUAGES.map((l) => l.code.split("-")[0]).filter((c) => !base.has(c))).toEqual([]);
  });

  it("the AI writer page names every language, and which ones the on-device model writes itself", () => {
    const text = JSON.stringify(featurePages.find((f) => f.slug === "ai-tweet-writer")!.sections);
    expect(AI_LANGUAGES.filter((l) => !text.includes(l.english)).map((l) => l.english)).toEqual([]);
    expect(text).toContain(`The on-device model writes ${languageNames(ON_DEVICE_AI_LANGUAGES)} itself.`);
  });

  it("languageNames joins names the way a sentence does", () => {
    expect(languageNames(["English", "Spanish", "French"])).toBe("English, Spanish and French");
    expect(languageNames(["English"])).toBe("English");
  });
});
