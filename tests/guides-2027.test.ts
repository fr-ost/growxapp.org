import { describe, expect, it } from "vitest";
import { X_FOLLOW_RULE } from "@/config/site-facts";
import { getPost, posts, type Post } from "@/content/posts";
import { plainText } from "@/lib/plain-text";

/** Every text of a guide, one string per paragraph, list item, table cell, takeaway, question and answer. */
function texts(p: Post): string[] {
  const blocks = p.sections.flatMap((s) => [
    s.heading,
    ...s.blocks.flatMap((b) => ("items" in b ? b.items : "rows" in b ? [b.caption, ...b.head, ...b.rows.flat()] : [b.text])),
  ]);
  return [p.seoTitle, p.title, p.description, p.excerpt, ...(p.takeaways ?? []), ...blocks, ...(p.faq ?? []).flatMap((f) => [f.q, f.a])];
}
const firstParagraph = (p: Post) => p.sections[0].blocks.find((b) => b.type === "p")!.text as string;

/** Read from start to end on 1 January 2027, with their facts checked again (round 5, Part 5). */
const CHECKED_FOR_2027 = [
  "circleboom-pricing",
  "best-chrome-extensions-for-twitter",
  "how-to-grow-on-x",
  "how-to-get-more-followers-on-twitter",
  "twitter-growth-hacks",
  "twitter-analytics-tools",
  "twitter-algorithm-explained",
];

describe("the guides that were checked for 2027", () => {
  it.each(CHECKED_FOR_2027)("%s says 2027 where a reader looks first", (slug) => {
    const p = getPost(slug)!;
    expect(`${p.seoTitle} ${p.title}`).toContain("2027");
    expect(p.dateModified >= "2027-01-01", p.dateModified).toBe(true);
    // 2026 stays where the text tells what happened then, never in a title, a heading, a question or the opening.
    const seen = [p.seoTitle, p.title, p.description, p.excerpt, firstParagraph(p), ...p.keywords, ...p.sections.map((s) => s.heading), ...(p.faq ?? []).map((f) => f.q)];
    expect(seen.filter((t) => t.includes("2026"))).toEqual([]);
  });

  it("a year in a title is the year the guide was last checked", () => {
    for (const p of posts) {
      if (p.slug === "why-twitter-auto-follow-tools-broke") continue; // about what happened in 2026
      for (const year of `${p.seoTitle} ${p.title}`.match(/\b20\d\d\b/g) ?? []) expect(p.dateModified.slice(0, 4), `${p.slug} says ${year}`).toBe(year);
    }
    expect(getPost("why-twitter-auto-follow-tools-broke")!.title).toContain("2026");
  });

  it.each(["how-to-grow-on-x", "how-to-get-more-followers-on-twitter", "best-chrome-extensions-for-twitter", "twitter-growth-hacks"])("%s recommends auto follow, so it quotes X's rule", (slug) => {
    expect(plainText(texts(getPost(slug)!).join("\n"))).toContain(X_FOLLOW_RULE);
  });
});

describe("X closed Communities in May 2026", () => {
  it("no other guide sends readers into one", () => {
    const wrong = posts
      .filter((p) => p.slug !== "x-communities-guide")
      .flatMap((p) => texts(p).filter((t) => /X Communities|Communities guide/.test(t) && !/\bclosed\b|\bwithout Communities\b/.test(t)).map((t) => `${p.slug}: ${t.slice(0, 90)}`));
    expect(wrong).toEqual([]);
  });
});
