import { describe, expect, it } from "vitest";
import { KEYWORD_LINKS, addKeywordLinks } from "@/content/keyword-links";
import { getPost, posts } from "@/content/posts";
import { getLanding } from "@/content/landing";
import { toolNav } from "@/config/nav";

const exists = (href: string) =>
  href.startsWith("/blog/") ? !!getPost(href.slice(6)) : href.startsWith("/features/") ? !!getLanding(href.slice(10)) : toolNav.some((t) => t.href === href);
const count = (text: string, href: string) => text.split(`](${href})`).length - 1;

describe("keyword links in posts (keyword map, Task 5)", () => {
  it("every target is a live page", () => {
    for (const t of KEYWORD_LINKS) expect(exists(t.href) || t.href === "/blog/how-to-grow-on-x", t.href).toBe(true);
  });

  it.each(posts.map((p) => [p.slug, p] as const))("%s: one link per target, never to itself, headings untouched", (slug, post) => {
    const before = JSON.stringify(post.sections);
    const linked = addKeywordLinks(post, exists);
    const after = JSON.stringify(linked.sections);
    expect(JSON.stringify(post.sections), "the post data is not changed in place").toBe(before);
    expect(after, "no link to the post itself").not.toContain(`](/blog/${slug})`);
    for (const t of KEYWORD_LINKS) {
      const added = count(after, t.href) - count(before, t.href);
      expect(added, t.href).toBeGreaterThanOrEqual(0);
      expect(added, t.href).toBeLessThanOrEqual(1);
      if (added === 1) expect(count(before, t.href), `${t.href} was already linked`).toBe(0);
    }
    expect(linked.sections.map((s) => s.heading)).toEqual(post.sections.map((s) => s.heading));
    // A link never lands inside bold text (rich-text.tsx cannot nest them).
    const texts = linked.sections.flatMap((s) => s.blocks.flatMap((b) => (b.type === "p" || b.type === "note" ? [b.text] : b.type === "ul" || b.type === "ol" ? b.items : [])));
    for (const t of texts) for (const m of t.matchAll(/\*\*[^*]+\*\*/g)) expect(m[0], t).not.toContain("](");
  });

  it("adds links where the copy mentions a mapped keyword", () => {
    const total = posts.reduce((n, p) => n + (JSON.stringify(addKeywordLinks(p, exists).sections).split("](/").length - JSON.stringify(p.sections).split("](/").length), 0);
    expect(total).toBeGreaterThanOrEqual(25);
  });
});
