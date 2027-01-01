import { describe, expect, it } from "vitest";
import { OFFLINE_POSTS_ANSWER } from "@/config/site-facts";
import { alternativePages } from "@/content/alternatives";
import { faqGroups } from "@/content/faq";
import { featurePages } from "@/content/feature-pages";
import { jobPages } from "@/content/job-pages";
import { posts } from "@/content/posts";
import { useCases } from "@/content/use-cases";

/**
 * Since 2.7.0 single posts go out with the computer off on Premium. AI answers quote one question or one paragraph on its
 * own, so every page that says "your computer must be on" also says what it is true for.
 */
const pages: { where: string; faq: { q: string; a: string }[]; page: unknown }[] = [
  ...[...featurePages, ...jobPages].map((p) => ({ where: p.slug as string, faq: p.faq, page: p })),
  ...posts.map((p) => ({ where: p.slug, faq: p.faq ?? [], page: p })),
  ...useCases.map((p) => ({ where: p.slug as string, faq: p.faq, page: p })),
  ...faqGroups.map((g) => ({ where: "faq", faq: g.items, page: g })),
  ...alternativePages.map((p) => ({ where: `alternatives/${p.slug}`, faq: p.faq, page: p })),
];

const strings = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(strings) : []);

describe("scheduled posts and a computer that is off", () => {
  const asked = pages.flatMap((p) => p.faq.map((f) => ({ where: p.where, ...f }))).filter((f) => /\b(?:scheduled?|posts?)\b/i.test(f.q) && /\b(?:computer|laptop|off|closed)\b/i.test(f.q));

  it("the shared answer reads right under any wording of the question", () => {
    expect(OFFLINE_POSTS_ANSWER).toMatch(/^On Premium, single posts go out even when your computer is off/);
    expect(asked.length).toBeGreaterThanOrEqual(6);
  });

  it.each(asked.map((f) => [`${f.where}: ${f.q}`, f.a] as const))("%s", (_, a) => expect(a.startsWith(OFFLINE_POSTS_ANSWER), a).toBe(true));

  it("the CSV page adds the one click that imported posts need", () => {
    const answer = jobPages.find((j) => j.slug === "bulk-schedule-tweets")!.faq.find((f) => /computer is off/.test(f.q))!.a;
    expect(answer).toMatch(/import from a CSV[^.]*one click/);
  });

  const offRows = alternativePages.flatMap((p) => p.table.filter((r) => /computer is off/i.test(r.label)).map((r) => [p.slug, r.growx] as const));
  it("most comparison tables have a row about it (Hypefury's page answers it in its questions)", () => expect(offRows.length).toBeGreaterThanOrEqual(6));
  it.each(offRows)("/alternatives/%s: the table says which posts go out then", (_, growx) => {
    expect(growx).toMatch(/single posts on Premium: yes, X's own scheduler sends them/i);
  });

  it("the PhantomBuster page says it in its answer about the cloud, too", () => {
    const answer = alternativePages.find((p) => p.slug === "phantombuster")!.faq.find((f) => /run in the cloud/.test(f.q))!.a;
    expect(answer).toMatch(/single (?:scheduled )?posts[^.]*X's own scheduler|X's own scheduler[^.]*single (?:scheduled )?posts/);
  });

  it("no paragraph says that posts need the computer without saying for whom", () => {
    const needs = /\b(?:Chrome|computer|browser|laptop)\b[^.]*\b(?:must|needs? to) be (?:on|running|open)\b/i;
    const wrong = pages.flatMap(({ where, page }) =>
      strings(page)
        .filter((s) => !s.endsWith("?") && needs.test(s) && /\b(?:scheduled|posts?|tweets?)\b/i.test(s))
        // Threads and the free plan do need it, and "a server" is the sentence about tools in general.
        .filter((s) => !/Premium|free plan|threads?\b|a server/i.test(s))
        .map((s) => `${where}: ${s.slice(0, 160)}`),
    );
    expect(wrong).toEqual([]);
  });
});
