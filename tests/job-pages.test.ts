import { describe, expect, it } from "vitest";
import { JOB_SLUGS, FEATURE_SLUGS } from "@/content/feature-slugs";
import { JOB_GROUPS, jobPages } from "@/content/job-pages";
import { featurePages } from "@/content/feature-pages";
import { getPost } from "@/content/posts";
import { featureMenu, featureNav, toolNav } from "@/config/nav";
import { getLanding } from "@/content/landing";
import { fullTitle } from "@/lib/seo";
import { hasKeyword } from "@/lib/keywords";
import sitemap from "@/app/sitemap";

const strip = (s: string) => s.replace(/\*\*/g, "").replace(/`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
const words = (s: string) => strip(s).split(/\s+/).filter(Boolean).length;

/** Every word a visitor reads in the page body (hero lead, cards, steps, sections, safety, FAQ). */
function bodyWords(j: (typeof jobPages)[number]) {
  const parts = [
    j.lead,
    ...j.highlights.flatMap((h) => [h.title, h.text]),
    ...j.steps.flatMap((s) => [s.title, s.text]),
    ...j.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])]),
    j.safety.question,
    j.safety.rule ?? "",
    ...j.safety.points,
    ...j.faq.flatMap((f) => [f.q, f.a]),
  ];
  return parts.reduce((n, t) => n + words(t), 0);
}

describe("job pages (SEO gap fix, Task 2)", () => {
  it("has one entry per slug, in order", () => {
    expect(jobPages.map((j) => j.slug)).toEqual([...JOB_SLUGS]);
  });

  it.each(jobPages.map((j) => [j.slug, j] as const))("%s follows the job page rules", (slug, j) => {
    // Same matching as scripts/check-keywords.ts (src/lib/keywords.ts): case and punctuation do not matter.
    const kw = j.primaryKeyword;
    const title = fullTitle(j.seoTitle);
    expect(title.length, title).toBeLessThanOrEqual(60);
    expect(hasKeyword(j.seoTitle, kw), `keyword "${kw}" in the title`).toBe(true);
    expect(hasKeyword(j.h1, kw), `keyword "${kw}" in the H1`).toBe(true);
    expect(hasKeyword(strip(j.lead), kw), `keyword "${kw}" in the first paragraph`).toBe(true);
    expect(hasKeyword(j.description, kw), `keyword "${kw}" in the description`).toBe(true);
    expect(hasKeyword(j.blurb, kw), `keyword "${kw}" in the hub card text`).toBe(true);
    expect(j.description.length, j.description).toBeGreaterThanOrEqual(140);
    expect(j.description.length, j.description).toBeLessThanOrEqual(160);
    expect(words(j.lead), "40 to 70 word direct answer").toBeGreaterThanOrEqual(40);
    expect(words(j.lead)).toBeLessThanOrEqual(70);
    const n = bodyWords(j);
    expect(n, `${slug}: ${n} words`).toBeGreaterThanOrEqual(900);
    expect(n, `${slug}: ${n} words`).toBeLessThanOrEqual(1500);
    expect(j.steps).toHaveLength(3);
    expect(j.faq.length).toBeGreaterThanOrEqual(4);
    expect(j.faq.length).toBeLessThanOrEqual(6);
    expect(j.safety.points.length).toBeGreaterThanOrEqual(3);
    expect(j.nav.length).toBeLessThanOrEqual(26);
    expect(j.image.src).toMatch(/^\/screens\/.+\.webp$/);
    expect(FEATURE_SLUGS as readonly string[], "parent is a feature page").toContain(j.parent);
    expect(j.relatedPosts.length).toBeGreaterThanOrEqual(2);
    for (const s of j.relatedPosts) expect(getPost(s), `post ${s}`).toBeTruthy();
    expect(j.tools.length).toBeGreaterThanOrEqual(1);
    for (const t of j.tools) expect(toolNav.some((x) => x.href === t), `tool ${t}`).toBe(true);
    expect(j.related).not.toContain(j.slug);
    // The page body links its parent or a sibling at least once in running text, besides the cards.
    expect(JSON.stringify(j.sections)).toMatch(/\]\(\/(features|blog)\//);
  });

  it("titles and descriptions are unique across every landing page", () => {
    const all = [...featurePages, ...jobPages];
    expect(new Set(all.map((p) => fullTitle(p.seoTitle))).size).toBe(all.length);
    expect(new Set(all.map((p) => p.description)).size).toBe(all.length);
    expect(new Set(all.map((p) => p.h1)).size).toBe(all.length);
  });

  it("copy has no dashes and no promises", () => {
    const text = JSON.stringify(jobPages);
    expect(text).not.toMatch(/[–—]/);
    expect(text).not.toMatch(/\b(guarantee[sd]?|100% safe|risk-free|undetectable|unlimited follows)\b/i);
  });

  it("every landing page sits in exactly one job group", () => {
    const grouped = JOB_GROUPS.flatMap((g) => g.pages);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual([...FEATURE_SLUGS, ...JOB_SLUGS].sort());
    for (const j of jobPages) expect(JOB_GROUPS.find((g) => g.id === j.group)?.pages).toContain(j.slug);
  });

  it("menu labels match each page's nav label", () => {
    for (const g of featureMenu)
      for (const i of g.items) expect([getLanding(i.slug)?.page.nav, featureNav.find((f) => f.slug === i.slug)?.label], i.slug).toContain(i.label);
  });

  it("every job page is in the sitemap, with a real Updated date (scripts/page-dates.mjs)", () => {
    const entries = sitemap();
    for (const s of JOB_SLUGS) {
      const entry = entries.find((e) => e.url.endsWith(`/features/${s}`));
      expect(entry, s).toBeDefined();
      expect(String(entry?.lastModified ?? ""), `${s} lastModified`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
