import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AlternativePage from "@/app/alternatives/[slug]/page";
import { PRICES, X_ALLOWS_AUTO_FOLLOW_ANSWER, edgePendingLine } from "@/config/site-facts";
import { alternativePages, getAlternative } from "@/content/alternatives";
import { CIRCLEBOOM } from "@/content/circleboom-facts";
import { longDate } from "@/content/compare-shared";
import { getPost } from "@/content/posts";
import { MERGED_URLS } from "@/content/redirects";

const LIST = "/blog/circleboom-alternatives";
const post = () => getPost("circleboom-alternatives")!;
const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

describe("the list of Circleboom alternatives", () => {
  it("is a page again, and only its two sister posts still redirect", () => {
    expect(post()).toBeTruthy();
    expect(post().datePublished).toBe("2026-10-31");
    const from = MERGED_URLS.map((r) => r.from);
    expect(from).not.toContain(LIST);
    for (const old of ["/blog/circleboom-vs-growx", "/blog/growx-vs-circleboom-cost"]) expect(MERGED_URLS.find((r) => r.from === old)?.to).toBe("/alternatives/circleboom");
  });

  it("answers first and says that we make GrowX, then shows one table with every tool and the day we checked", () => {
    const [answer, table] = post().sections[0].blocks;
    expect(answer).toEqual({
      type: "p",
      text: `The best **Circleboom alternatives** for X (Twitter) depend on the job. GrowX, which we make, covers auto follow, cleanup, scheduling and analytics from ${PRICES.free}, or ${PRICES.yearly} a year for Premium. Fedica suits audience analysis, SocialDog suits people who work from a phone, and Typefully suits writers. Stay with Circleboom if you need phone access and follower search in one tool.`,
    });
    if (table.type !== "table") throw new Error("the second block is not a table");
    expect(table.head).toEqual(["Tool", "Best for", "Free plan", "Cheapest paid plan", "Follows accounts for you", "Shows who unfollowed you", "Works on a phone"]);
    expect(table.rows.map((r) => plain(r[0]))).toEqual(["GrowX", "Fedica", "SocialDog", "Typefully", "Hypefury", "PhantomBuster", "Circleboom"]);
    for (const row of table.rows) expect(row).toHaveLength(table.head.length);
    expect(table.caption).toContain(longDate(CIRCLEBOOM.checked));
    expect(post().sections.flatMap((s) => s.blocks).filter((b) => b.type === "table")).toHaveLength(1);
  });

  it("never promises followers", () => {
    expect(JSON.stringify(post())).not.toMatch(/(?:want|get|gain|need|bring you) more followers/i);
  });

  it("is where the guide on broken follow tools sends people for a comparison with dates", () => {
    const text = JSON.stringify(getPost("why-twitter-auto-follow-tools-broke"));
    expect(text).toMatch(/\]\(\/blog\/circleboom-alternatives\)[^.]*date we checked/);
    expect(text).not.toMatch(/best-twitter-growth-tools\) compares/);
  });

  it("says what X allows in the shared words, and names its own limits", () => {
    expect(post().faq?.find((f) => f.q === "Does X allow auto follow tools?")?.a).toBe(X_ALLOWS_AUTO_FOLLOW_ANSWER);
    const growx = JSON.stringify(post().sections.find((s) => s.heading.startsWith("1. GrowX")));
    for (const limit of ["Microsoft Edge", "no phone app", "only X", "does not allow"]) expect(growx, limit).toContain(limit);
  });
});

describe("Circleboom's prices", () => {
  it("are the same numbers in the list, on the comparison page and in the pricing guide", () => {
    const page = getAlternative("circleboom")!;
    const guide = getPost("circleboom-pricing")!;
    expect(page.factsChecked).toBe(CIRCLEBOOM.checked);
    expect(page.answer).toBe(`GrowX is a cheaper Circleboom alternative for X: Premium costs ${PRICES.yearly} a year, and Circleboom Pro costs ${CIRCLEBOOM.pro.year} a year for up to 25,000 followers.`);
    for (const text of [JSON.stringify(post()), JSON.stringify(page), JSON.stringify(guide)]) for (const price of [CIRCLEBOOM.limited.yearly, CIRCLEBOOM.pro.yearly]) expect(text).toContain(price);
    expect(JSON.stringify(guide)).toContain(longDate(CIRCLEBOOM.checked));
  });

  it("add up: two months of Pro, and the yearly totals", () => {
    const usd = (s: string) => Number(s.replace(/[$,]/g, ""));
    expect(usd(CIRCLEBOOM.pro.twoMonths)).toBeCloseTo(2 * usd(CIRCLEBOOM.pro.monthly), 2);
    for (const plan of [CIRCLEBOOM.limited, CIRCLEBOOM.pro, CIRCLEBOOM.plus, CIRCLEBOOM.premium]) expect(Math.abs(usd(plan.year) - 12 * usd(plan.yearly)), plan.year).toBeLessThan(0.1);
    expect(JSON.stringify(post())).toContain(`two months cost ${CIRCLEBOOM.pro.twoMonths}. GrowX Premium for life costs ${PRICES.lifetime} once.`);
  });
});

describe("/alternatives/circleboom", () => {
  it("links to the list near the top, and no longer repeats it", () => {
    const page = getAlternative("circleboom")!;
    expect(page.more).toBe(`Looking for more options? See the [Circleboom alternatives by job](${LIST}).`);
    const other = page.sections.find((s) => /other circleboom alternatives/i.test(s.heading))!;
    expect(other.bullets ?? []).toHaveLength(0);
    expect(other.paragraphs.join(" ")).toContain(`](${LIST})`);
    expect(other.paragraphs.join(" ").split(/[.?!](?:\s|$)/).filter((s) => s.trim())).toHaveLength(2);
  });
});

describe("/alternatives/circleboom on Circleboom's own scheduler", () => {
  it("says the same in every part: a planner inside its X tool, and Publish for other networks", () => {
    const page = getAlternative("circleboom")!;
    expect(page.sections.find((s) => s.heading === "Scheduling and writing")!.paragraphs[0]).toContain("X Post Planner");
    expect(page.faq.find((f) => /main difference/i.test(f.q))!.a).toMatch(/post planner/i);
    expect(JSON.stringify(page)).not.toMatch(/scheduling in (?:\*\*Circleboom Publish\*\*|a separate product)/);
  });

  it("gives the small print of the AI writer in the Limited plan", () => {
    expect(getAlternative("circleboom")!.table.find((r) => r.label === "AI writing")!.them).toContain("first invoice period");
  });
});

describe("every comparison page", () => {
  const html = async (slug: string) => renderToStaticMarkup(await AlternativePage({ params: Promise.resolve({ slug }) }));

  it.each(alternativePages.map((p) => [p.slug, p] as const))("%s: says that GrowX runs in Chrome and Microsoft Edge", (_slug, page) => {
    const { sections, faq, lead, summary, theyDoWell, growxDiffers, pickThem, pickGrowx, table } = page;
    const text = JSON.stringify([lead, summary, theyDoWell, growxDiffers, pickThem, pickGrowx, sections, faq, table.map((r) => r.growx)]);
    expect(JSON.stringify([lead, summary])).toContain("Chrome and Microsoft Edge");
    expect(text).not.toMatch(/Chrome extension|\b(?:in|to|from|own|same|need|needs|with) (?:your )?(?:desktop )?Chrome\b(?! (?:and|or) Microsoft Edge| 116)/);
  });

  it.each(alternativePages.map((p) => [p.slug] as const))("%s: says who makes GrowX before the first heading, and what Edge does not have yet", async (slug) => {
    const page = await html(slug);
    expect(page.slice(0, page.indexOf("<h2"))).toContain("We make GrowX.");
    const pending = edgePendingLine(["newFollowerDm", "autoFollowBack", "xSchedule"]);
    for (const name of ["New follower DM", "Auto follow back", "scheduled posts with the computer off"]) if (pending.includes(name)) expect(page).toMatch(new RegExp(`In Microsoft Edge, [^.]*${name}[^.]* with the next update\\.`));
  });

  it.each(alternativePages.map((p) => [p.slug, p] as const))("%s: compares, and does not call GrowX the best", (_slug, page) => {
    expect(JSON.stringify(page)).not.toMatch(/\bbest\b[^.]{0,80}\bis GrowX\b|GrowX is the best/i);
  });

  it.each(alternativePages.map((p) => [p.slug] as const))("%s: says under the table that X does not allow automated following", async (slug) => {
    const page = await html(slug);
    const under = page.slice(page.lastIndexOf("</table>"));
    expect(under).toContain("No tool can promise zero risk on X, and X does not allow automated following.");
    expect(under).toContain('href="/features/twitter-auto-follow#does-x-allow-auto-follow"');
  });

  it("circleboom: the link to the list stands before the first heading", async () => {
    const page = await html("circleboom");
    expect(page.slice(0, page.indexOf("<h2"))).toContain(`href="${LIST}"`);
  });
});

describe("dates on the comparison pages", () => {
  const DATE = /\b\d{1,2} (?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?) 20\d\d\b/g;
  /** Dates that are facts of their own, not the day we checked something. */
  const EVENTS: Record<string, string[]> = { "tweet-hunter": ["31 January 2027", "15 December 2026", "31 December 2026"], hypefury: ["31 January 2027", "20 April 2026"] };
  it.each(alternativePages.map((p) => [p.slug, p] as const))("%s: every checked date in the text is the page's own", (slug, page) => {
    const own = [longDate(page.factsChecked), ...(page.billingTerms ? [longDate(page.billingTerms.checked)] : []), ...(EVENTS[slug] ?? [])];
    for (const date of JSON.stringify(page).match(DATE) ?? []) expect(own).toContain(date);
  });
});
