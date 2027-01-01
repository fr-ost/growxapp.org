import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AlternativePage from "@/app/alternatives/[slug]/page";
import { edgePendingLine } from "@/config/site-facts";
import { alternativePages, getAlternative } from "@/content/alternatives";
import { longDate } from "@/content/compare-shared";
import { getPost, posts } from "@/content/posts";
import { TWEET_HUNTER } from "@/content/tweet-hunter-facts";

/** Tweet Hunter closes on 31 January 2027 and takes no new customers. No page may still send people to it. */
const CLOSES = "31 January 2027";
const CLOSED_TO_NEW = "Closed to new customers since 15 December 2026";

describe("the dates in Tweet Hunter's notice", () => {
  it("are kept in one place", () => {
    expect(longDate(TWEET_HUNTER.closes)).toBe(CLOSES);
    expect(longDate(TWEET_HUNTER.closedToNew)).toBe("15 December 2026");
    expect(longDate(TWEET_HUNTER.autoDmStopped)).toBe("31 December 2026");
    expect(TWEET_HUNTER.dataDeletedBy).toBe("the end of February 2027");
    expect(TWEET_HUNTER.noticeUrl).toBe("https://intercom.help/tweethunter/en/articles/19020141-tweethunter-is-closing-what-you-need-to-know");
  });
});

describe("/alternatives/tweet-hunter", () => {
  const page = getAlternative("tweet-hunter")!;
  const html = async () => renderToStaticMarkup(await AlternativePage({ params: Promise.resolve({ slug: "tweet-hunter" }) }));

  it("says in the title, the H1, the description and the first lines that Tweet Hunter is closing", () => {
    expect(page.seoTitle).toBe("Tweet Hunter Alternative for X (It Closes Jan 31, 2027)");
    expect(page.h1).toBe("A Tweet Hunter alternative for X, now that Tweet Hunter is closing");
    expect(page.description).toBe(
      "Tweet Hunter closes on January 31, 2027. See what to export first, what GrowX replaces on X, what it does not, and what it costs. Free plan, no card.",
    );
    expect(page.lead).toBe(
      "Tweet Hunter closes on 31 January 2027 and has taken no new customers since 15 December 2026. For X (Twitter), GrowX can take over scheduling, AI writing and post analytics, and it adds paced auto follow, reply help and an unfollower tracker. It has a free plan. It has no library of viral posts, so choose another tool if that library was your main reason.",
    );
    expect(page.factsChecked).toBe(TWEET_HUNTER.checked);
  });

  it("opens with what to do before the closing date, as numbered steps with a link to the notice", async () => {
    const out = await html();
    const h2 = [...out.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) => m[1]);
    expect(h2[0]).toBe("What to do before Tweet Hunter closes");
    const section = out.slice(out.indexOf(h2[0]), out.indexOf("The short answer"));
    expect(section).toContain(`href="${TWEET_HUNTER.noticeUrl}"`);
    expect(section).toContain("<ol");
    expect(section.match(/<li/g)!.length).toBeGreaterThanOrEqual(4);
    for (const fact of ["Export as CSV", "by hand", CLOSES, "31 December 2026", "refund", "the end of February 2027"]) expect(section).toContain(fact);
  });

  it("shows no trial, price or plan of a product that nobody can buy", () => {
    const row = (label: string) => page.table.find((r) => r.label === label)!.them;
    for (const label of ["Free plan", "Starting price", "Billing"]) expect(row(label)).toContain(CLOSED_TO_NEW);
    const them = JSON.stringify([page.summary, page.theyDoWell, page.table.map((r) => r.them), page.sections, page.faq, page.first]);
    expect(them).not.toMatch(/\$49|\$99\b|7-day|free trial of|30-day refund/);
  });

  it("never tells people to choose Tweet Hunter; it names the cases where another kind of tool fits better", async () => {
    const out = await html();
    expect(out).not.toMatch(/choose Tweet Hunter|pick Tweet Hunter|Tweet Hunter (?:still )?fits better/i);
    expect(out).toContain("When another kind of tool fits better");
    const cases = page.pickThem.join(" ");
    expect(cases).not.toContain("Tweet Hunter");
    for (const reason of [/phone/, /several networks/, /library of viral posts/, /threads/i]) expect(cases).toMatch(reason);
    expect(page.sections.map((s) => s.heading)).not.toContain("Using both together");
  });

  it("names the closest GrowX feature for ideas without calling it a library, and says Edge waits for it", async () => {
    const text = JSON.stringify(page.sections);
    expect(text).toContain("Rising in your niche");
    expect(text).toMatch(/not a library of old viral posts/);
    if (edgePendingLine(["rising"])) expect(await html()).toMatch(/In Microsoft Edge, [^.]*Rising in your niche[^.]* with the next update\./);
  });

  it("answers the questions people ask now", () => {
    const q = page.faq.map((f) => f.q);
    expect(q.slice(0, 4)).toEqual([
      "When does Tweet Hunter close?",
      "Can I export my Tweet Hunter posts?",
      "Is GrowX a full Tweet Hunter replacement?",
      "Is there a free alternative to Tweet Hunter?",
    ]);
    expect(page.faq[0].a).toContain(CLOSES);
    expect(page.faq[2].a).toMatch(/^No\./);
    expect(page.faq[2].a).toMatch(/library/);
  });
});

describe("every other page that names Tweet Hunter", () => {
  const naming = [
    ...posts.filter((p) => JSON.stringify(p.sections).includes("Tweet Hunter")).map((p) => [`/blog/${p.slug}`, p.sections, p.faq] as const),
    ...alternativePages.filter((a) => a.slug !== "tweet-hunter" && JSON.stringify(a.sections).includes("Tweet Hunter")).map((a) => [`/alternatives/${a.slug}`, a.sections, a.faq] as const),
  ];
  it("there are some", () => expect(naming.length).toBeGreaterThanOrEqual(3));
  it.each(naming)("%s: gives the closing date and does not recommend it", (_path, sections, faq) => {
    const text = JSON.stringify([sections, faq]);
    expect(text).toContain(CLOSES);
    expect(text).not.toMatch(/(?:pick|choose|try|start with) Tweet Hunter|Tweet Hunter or Typefully|Tweet Hunter is known for/i);
  });

  it("the three-way comparison keeps its URL and opens with the closing date", () => {
    const post = getPost("typefully-vs-tweet-hunter")!;
    const first = post.sections[0].blocks[0];
    expect(first.type === "p" && first.text).toContain(CLOSES);
    expect(post.excerpt).toContain(CLOSES);
    expect(post.dateModified >= "2027-01-01", post.dateModified).toBe(true);
    expect(post.faq?.map((f) => f.q)).toContain("When does Tweet Hunter close?");
    expect(JSON.stringify(post.faq)).not.toMatch(/Try both/);
  });
});
