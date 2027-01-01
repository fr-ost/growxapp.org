import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";
import UseCasesPage from "@/app/use-cases/page";
import {
  GROWX_SAFE_ANSWER,
  X_ALLOWS_AUTO_FOLLOW_ANSWER,
  X_AUTOMATION_URL,
  X_DAILY_FOLLOW_LIMIT,
  X_FOLLOW_LIMITS,
  X_FOLLOW_LIMITS_LINKED,
  X_LIMITS_URL,
  X_RATIO_LIMIT_FROM,
  X_RULES_URL,
} from "@/config/site-facts";
import { allFaqs } from "@/content/faq";
import { SAFETY } from "@/content/feature-extras";
import { getFeaturePage } from "@/content/feature-pages";
import type { FeatureSlug } from "@/content/feature-slugs";
import { faqs as homeFaqs } from "@/content/home-faqs";
import { jobPages } from "@/content/job-pages";
import { getPost } from "@/content/posts";
import { useCases } from "@/content/use-cases";
import { plainText } from "@/lib/plain-text";
import { BASE_FOLLOWING_CAP } from "@/lib/x-math";

/** X's own sentence, read on help.x.com on 1 January 2027. */
const RULE = '"Automated proactive following and automated un-following are not allowed."';
const ANSWER =
  `No. X's Help Center says ${RULE} GrowX is an independent extension that X has not approved, so auto follow puts your account at some risk, including limits or suspension. GrowX lowers that risk with a slow default pace, breaks, hourly and daily caps and a slow-down after any warning from X, but it cannot remove it. Following by hand is the safest choice.`;
/** Everything after the first word: the part that is the same under every question. */
const SHARED = ANSWER.slice("No. ".length);
const answerTo = (list: { q: string; a: string }[] | undefined, q: string) => list?.find((f) => f.q === q)?.a ?? "";

describe("what X allows, said the same way everywhere (round 5, Part 3)", () => {
  it("one shared answer, word for word", () => {
    expect(X_ALLOWS_AUTO_FOLLOW_ANSWER).toBe(ANSWER);
  });

  it("/features/twitter-auto-follow has its own section with both X pages linked", () => {
    const section = getFeaturePage("twitter-auto-follow")?.sections.find((s) => s.id === "does-x-allow-auto-follow");
    expect(section?.heading).toBe("Does X allow auto follow tools?");
    const text = section!.paragraphs.join("\n");
    expect(text).toContain(ANSWER);
    expect(text).toContain(`](${X_RULES_URL})`);
    expect(text).toContain(`](${X_AUTOMATION_URL})`);
  });

  it("links to that section point at an id that exists", () => {
    const ids = new Set(getFeaturePage("twitter-auto-follow")!.sections.map((s) => s.id));
    const hashes = copyFiles().flatMap((f) => [...f.text.matchAll(/\/features\/twitter-auto-follow#([\w-]+)/g)].map((m) => m[1]));
    expect(hashes.length).toBeGreaterThan(0);
    for (const h of hashes) expect(ids, h).toContain(h);
  });

  it.each([
    ["the auto follow page", getFeaturePage("twitter-auto-follow")?.faq, "Is auto follow on Twitter (X) safe?"],
    ["the bulk follow page", jobPages.find((j) => j.slug === "bulk-follow-twitter")?.faq, "Is bulk following against X's rules?"],
    ["/faq", allFaqs, "Is GrowX safe for my X account?"],
    ["the home page", homeFaqs, "Is it safe for my X account?"],
    ["the guide on broken tools", getPost("why-twitter-auto-follow-tools-broke")?.faq, "Is automated following against X's rules?"],
    ["the followers guide", getPost("how-to-get-more-followers-on-twitter")?.faq, "Is auto following against X's rules?"],
    ["the list of Circleboom alternatives", getPost("circleboom-alternatives")?.faq, "Does X allow auto follow tools?"],
  ])("%s answers with it", (_, list, question) => {
    const answer = plainText(answerTo(list, question));
    expect(answer, question).toContain(SHARED);
    // The opening fits the question ("No.", "Yes.", "Not fully.") and stays short.
    expect(answer.indexOf(SHARED)).toBeLessThanOrEqual(45);
  });

  /** Every page about a tool that follows or unfollows for you, except auto follow itself, which has its own section. */
  const FOLLOWS_OR_UNFOLLOWS = [
    "auto-unfollow-non-followers",
    "twitter-auto-follow-back",
    "bulk-follow-twitter",
    "mass-unfollow-twitter",
    "follow-followers-of-any-account",
    "follow-from-post-likes-and-replies",
    "follow-from-hashtags-and-search",
    "unfollow-inactive-twitter-accounts",
    "twitter-list-follow",
    "twitter-unfollow-tool",
  ];
  it.each(FOLLOWS_OR_UNFOLLOWS)("/features/%s quotes the rule right under its safety question", (slug) => {
    const rule = (jobPages.find((j) => j.slug === slug)?.safety ?? SAFETY[slug as FeatureSlug]).rule ?? "";
    expect(plainText(rule)).toContain(`X's Help Center says ${RULE}`);
    expect(rule).toContain(`](${X_RULES_URL})`);
  });

  it.each(["auto-follow-back-twitter", "why-twitter-auto-follow-tools-broke", "how-to-get-verified-on-twitter"])("the guide %s quotes the rule, not a softer version of it", (slug) => {
    const text = plainText(JSON.stringify(getPost(slug)!.sections)).replaceAll('\\"', '"');
    expect(text).toContain(`X's Help Center says ${RULE}`);
    expect(JSON.stringify(getPost(slug))).not.toMatch(/X's rules on aggressive following still|X's rules prohibit aggressive following/);
  });

  it("the guide on following back answers its first question with the rule", () => {
    expect(plainText(answerTo(getPost("auto-follow-back-twitter")?.faq, "Can you auto follow back on Twitter (X)?"))).toContain(`X's Help Center says ${RULE}`);
  });

  it("the follow for follow guide says that X does not allow swapping follows by agreement", () => {
    const guide = getPost("follow-for-follow-twitter")!;
    expect(answerTo(guide.faq, "Is follow for follow against X's rules?")).toMatch(/^Yes, when people agree to swap follows\./);
    expect(JSON.stringify(guide.sections)).toContain("https://help.x.com/en/rules-and-policies/authenticity");
    expect(plainText(JSON.stringify(guide.sections))).toMatch(/follow-back[^.]*\. X does not allow automated following/);
  });

  it("the use cases answer 'is it safe' with the shared answer", () => {
    expect(answerTo(useCases.find((u) => u.slug === "crypto-twitter")?.faq, "Is it safe to use GrowX on a crypto account?")).toBe(GROWX_SAFE_ANSWER);
    const html = renderToStaticMarkup(UseCasesPage()).replace(/<script[\s\S]*?<\/script>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
    expect(html).toContain(GROWX_SAFE_ANSWER);
  });

  it("the plan for a new account says that X does not allow it", () => {
    const plan = useCases.find((u) => u.slug === "new-x-account")!;
    const pace = plan.sections.find((s) => s.id === "how-many-follows")!.paragraphs.join(" ");
    expect(pace).toContain("X does not allow automated following");
    expect(answerTo(plan.faq, "Can following people get a new account limited?")).toContain("X does not allow automated following");
  });

  it("/llms.txt quotes the rule in its safety part", async () => {
    const safety = (await GET().text()).split("## Safety and privacy")[1].split("\n## ")[0];
    expect(safety).toContain(RULE);
  });

  it("no two questions on /faq have the same text", () => {
    const questions = allFaqs.map((f) => f.q.toLowerCase());
    expect(new Set(questions).size).toBe(questions.length);
  });
});

/**
 * Every file that holds text a visitor reads, without comments and without the page titles (titles that rank keep their
 * words). Left out: old addresses, and the two tools that follow nobody (bookmarks and X Lists).
 */
const NOT_ABOUT_FOLLOWING = /(redirects|twitter-bookmarks-manager|twitter-list-manager)\.ts$/;
function copyFiles(): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!/src\/app\/(admin|api)$/.test(path)) walk(path);
      } else if (/\.tsx?$/.test(entry.name) && !NOT_ABOUT_FOLLOWING.test(path)) {
        const lines = readFileSync(path, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\/?\*|seoTitle:)/.test(l));
        out.push({ path, text: lines.join("\n") });
      }
    }
  };
  for (const dir of ["src/app", "src/components", "src/config", "src/content"]) walk(dir);
  return out;
}

describe("no page promises that following or unfollowing with a tool is safe", () => {
  // "Safe" with a capital S is the name of the free unfollow pace (30 an hour, 200 a day), so it stays.
  it.each([
    ["a safe pace, safe pacing, safe batches, safe auto follow", /\b(?:safe,? (?:human )?pace|safe pacing|Safe pacing|safe batches|safe auto follow|safe(?:,)? follows|Safe Follows|safe bulk following|Safe Bulk Following)\b/g],
    ["what X is used to", /X is used to/g],
    ["that a tool never adds risk", /(?:never|doesn't|does not) adds? (?:any )?risk/g],
    ["following or unfollowing safely", /\b(?:un)?follow(?:ing|s|ers)?\b[^.?!"`]{0,45}\bsafely\b|\bsafely\b[^.?!"`]{0,25}\b(?:un)?follow/gi],
  ])("%s", (_, pattern) => {
    const found = copyFiles().flatMap((f) => [...f.text.matchAll(pattern)].map((m) => `${f.path}: ${m[0]}`));
    expect(found).toEqual([]);
  });

  it("the auto follow page's title says paced, not safe", () => {
    expect(getFeaturePage("twitter-auto-follow")?.seoTitle).toBe("Twitter Auto Follow Extension: Smart, Paced Follows");
  });
});

/**
 * X's Help Center, "About X limits" and "About following on X" (read through the search index on 1 January 2027): "The
 * technical follow limit is 400 per day", and after 5,000 follows the number "is different for each account and is
 * automatically calculated based on your unique ratio of followers to following". Until then our pages said that X gives no
 * number (29 November 2026: help.x.com could not be read).
 */
describe("X's own follow limits, with X's numbers", () => {
  it("one shared sentence, built from the two numbers", () => {
    expect(X_DAILY_FOLLOW_LIMIT).toBe(400);
    expect(X_RATIO_LIMIT_FROM).toBe(5_000);
    expect(X_FOLLOW_LIMITS).toBe(
      "X's Help Center gives a technical limit of 400 follows a day. After 5,000 follows in total, your own ratio of followers to following decides how many more accounts you can follow.",
    );
    expect(plainText(X_FOLLOW_LIMITS_LINKED)).toBe(X_FOLLOW_LIMITS);
    expect(X_FOLLOW_LIMITS_LINKED).toContain(`](${X_LIMITS_URL})`);
  });

  it("the calculators use the same 5,000", () => {
    expect(BASE_FOLLOWING_CAP).toBe(X_RATIO_LIMIT_FROM);
  });

  it("no page says that X keeps these numbers to itself", () => {
    // Still true, so still allowed: X gives no number for welcome messages.
    const pattern = /publish(?:es)? (?:an? |the |one |any )?(?:exact |safe |fixed )?(?:number|formula)[^.]{0,40}/g;
    const found = copyFiles().flatMap((f) => [...f.text.matchAll(pattern)].map((m) => `${f.path}: ${m[0]}`).filter((m) => !m.includes("welcome messages")));
    expect(found).toEqual([]);
  });

  it("the guide on follow limits answers with the number in its first lines, and links X's page", () => {
    const post = getPost("mass-follow-twitter-limits")!;
    const first = post.sections[0].blocks[0];
    const opening = first.type === "p" ? first.text : "";
    for (const text of [post.excerpt, post.description, opening]) expect(text).toMatch(/follow limit per day\*{0,2} (?:on X )?is 400/);
    expect(opening).toContain(`](${X_LIMITS_URL})`);
    for (const q of ["Does Twitter have a follow limit?", "Is the Twitter follow limit 7,500?"]) {
      const answer = plainText(answerTo(post.faq, q));
      expect(answer, q).toContain("400 follows a day");
      expect(answer, q).toContain("5,000");
    }
  });

  it("every text that offers the 800 a day also gives X's 400", () => {
    // Short lines and the plan table (src/config/features.ts) are labels: they only name the setting.
    const silent = copyFiles().filter((f) => !f.path.startsWith("src/config")).flatMap((f) =>
      f.text
        .split("\n")
        .filter((l) => l.length > 200 && /(?<![,\d])800\b(?! accounts)/.test(l) && !/\b400\b|X_DAILY_FOLLOW_LIMIT|X_PREMIUM_PACE_LIMIT/.test(l))
        .map((l) => `${f.path}: ${l.trim().slice(0, 110)}`),
    );
    expect(silent).toEqual([]);
  });

  it.each([
    ["the auto follow page", getFeaturePage("twitter-auto-follow")?.faq],
    ["/faq", allFaqs],
  ])("%s says that the X Premium pace is above X's number", (_, list) => {
    const answer = list!.find((f) => /how many (?:people|accounts) can (?:growx|i) (?:auto )?follow/i.test(f.q))?.a ?? "";
    expect(answer).toMatch(/about 800|800 on/);
    expect(answer).toContain("400 follows a day");
  });
});
