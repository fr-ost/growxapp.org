import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";
import { X_ALLOWS_AUTO_FOLLOW_ANSWER, X_AUTOMATION_URL, X_RULES_URL } from "@/config/site-facts";
import { allFaqs } from "@/content/faq";
import { getFeaturePage } from "@/content/feature-pages";
import { faqs as homeFaqs } from "@/content/home-faqs";
import { jobPages } from "@/content/job-pages";
import { getPost } from "@/content/posts";
import { plainText } from "@/lib/plain-text";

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

  it.each(["auto-unfollow-non-followers", "twitter-auto-follow-back", "bulk-follow-twitter", "mass-unfollow-twitter"])("/features/%s quotes the rule right under its safety question", (slug) => {
    const rule = jobPages.find((j) => j.slug === slug)!.safety.rule ?? "";
    expect(plainText(rule)).toContain(`X's Help Center says ${RULE}`);
    expect(rule).toContain(`](${X_RULES_URL})`);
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
    ["following or unfollowing safely", /\b(?:un)?follow(?:ing|s|ers)?\b[^.?!"`]{0,45}\bsafely\b|\bsafely\b[^.?!"`]{0,25}\b(?:un)?follow/gi],
  ])("%s", (_, pattern) => {
    const found = copyFiles().flatMap((f) => [...f.text.matchAll(pattern)].map((m) => `${f.path}: ${m[0]}`));
    expect(found).toEqual([]);
  });

  it("the auto follow page's title says paced, not safe", () => {
    expect(getFeaturePage("twitter-auto-follow")?.seoTitle).toBe("Twitter Auto Follow Extension: Smart, Paced Follows");
  });
});
