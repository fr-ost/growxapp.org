import { describe, expect, it } from "vitest";
import { isAutomatedVisit } from "@/lib/automated-visit";
import { socialProof } from "@/config/social-proof";
// @ts-expect-error a plain Node script without types
import { nextNumbers, parseListing } from "../scripts/refresh-store-numbers.mjs";

const CHROME_LINUX = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

describe("automated visits are left out of Web Analytics", () => {
  it("drops browsers that say a program drives them", () => {
    expect(isAutomatedVisit({ webdriver: true, userAgent: CHROME_LINUX })).toBe(true);
    expect(isAutomatedVisit({ webdriver: false, userAgent: CHROME_LINUX.replace("Chrome/", "HeadlessChrome/") })).toBe(true);
  });
  it("keeps everyone else, people on Linux included", () => {
    expect(isAutomatedVisit({ webdriver: false, userAgent: CHROME_LINUX })).toBe(false);
    expect(isAutomatedVisit({ userAgent: CHROME_LINUX })).toBe(false);
    expect(isAutomatedVisit(undefined)).toBe(false);
  });
});

describe("store numbers", () => {
  const page = (rating: string, count: string, users: string) =>
    `<script>"1 out of 5 9 ratings 9 users"</script><h2>${rating} out of 5</h2><p><a>${count} ratings</a></p><div>${count} ratings</div><div>${users} users</div>
     <div>Another tool <span>4.5</span> Average rating 4.5 out of 5 stars. 90,000 users</div>`;
  const last = { cwsRating: 4.9, cwsRatingCount: 38, cwsUsers: 412, updatedAt: "2026-12-19" };

  it("reads the listing's own rating, ratings and users", () => {
    expect(parseListing(page("4.9", "43", "395"))).toEqual({ cwsRating: 4.9, cwsRatingCount: 43, cwsUsers: 395 });
    expect(parseListing(page("5", "1,204", "12,000"))).toEqual({ cwsRating: 5, cwsRatingCount: 1204, cwsUsers: 12000 });
  });
  it("returns nothing instead of guessing", () => {
    expect(parseListing("<p>Sorry, something went wrong</p>")).toBeNull();
    expect(parseListing(page("4.9", "1.2K", "395")), "a rounded count is not a count").toBeNull();
    expect(parseListing(page("9.9", "43", "395"))).toBeNull();
  });
  it("keeps the last good numbers when the fetch fails or the page looks wrong", () => {
    expect(nextNumbers(last, null, "2026-12-25")).toBe(last);
    expect(nextNumbers(last, { cwsRating: 4.9, cwsRatingCount: 4, cwsUsers: 395 }, "2026-12-25")).toBe(last);
    expect(nextNumbers(last, { cwsRating: 4.9, cwsRatingCount: 43, cwsUsers: 395 }, "2026-12-25")).toEqual({ cwsRating: 4.9, cwsRatingCount: 43, cwsUsers: 395, updatedAt: "2026-12-25" });
  });
  it("the committed numbers are real values", () => {
    expect(socialProof.cwsRating).toBeGreaterThanOrEqual(1);
    expect(socialProof.cwsRating).toBeLessThanOrEqual(5);
    expect(Number.isInteger(socialProof.cwsRatingCount) && Number.isInteger(socialProof.cwsUsers)).toBe(true);
    expect(socialProof.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
