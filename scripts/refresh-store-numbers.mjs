#!/usr/bin/env node
/**
 * Refreshes src/config/store-numbers.json: the rating, the number of ratings and the number of users that the Chrome
 * Web Store shows for GrowX (used by src/config/social-proof.ts for the "Rated 4.9 (43 ratings)" line).
 *
 *   node scripts/refresh-store-numbers.mjs          # run by hand, then commit the JSON
 *   node scripts/refresh-store-numbers.mjs --build  # what `npm run build` runs first: only does something on Vercel
 *
 * It never guesses and never fails a build. If the store can't be reached, or its page doesn't show all three numbers
 * in the way this script knows, the last good numbers in the JSON stay as they are. The numbers are plain text on the
 * site, never aggregateRating structured data.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const FILE = new URL("../src/config/store-numbers.json", import.meta.url);
const LISTING = "https://chromewebstore.google.com/detail/ofiancichfcakbdgekhcahflpoglfgbh?hl=en";
const ENTITIES = { "&nbsp;": " ", "&#160;": " ", "&amp;": "&", "&#39;": "'", "&quot;": '"' };

/** The three numbers from the listing's HTML, or null when any of them is missing, rounded ("1.2K") or impossible. */
export function parseListing(html) {
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|amp|quot|#160|#39);/g, (e) => ENTITIES[e])
    .replace(/\s+/g, " ");
  // The listing's own block comes before the "related extensions" cards, so the first match of the pair is GrowX's.
  const rated = text.match(/(?<![\d.,])([1-5](?:\.\d)?) out of 5 (\d{1,3}(?:,\d{3})*|\d+) ratings?\b/);
  const users = text.match(/(?<![\d.,])(\d{1,3}(?:,\d{3})*|\d+) users?\b/);
  if (!rated || !users) return null;
  const number = (s) => Number(s.replace(/,/g, ""));
  const out = { cwsRating: Number(rated[1]), cwsRatingCount: number(rated[2]), cwsUsers: number(users[1]) };
  return out.cwsRating >= 1 && out.cwsRating <= 5 && out.cwsRatingCount > 0 && out.cwsUsers > 0 ? out : null;
}

/** New numbers replace the old ones unless ratings or users fell by more than half, which means the page was misread. */
export function nextNumbers(last, fresh, today) {
  if (!fresh) return last;
  if (fresh.cwsRatingCount < last.cwsRatingCount / 2 || fresh.cwsUsers < last.cwsUsers / 2) return last;
  return { ...fresh, updatedAt: today };
}

async function main() {
  if (process.argv.includes("--build") && !process.env.VERCEL) return;
  const last = JSON.parse(readFileSync(FILE, "utf8"));
  try {
    const res = await fetch(LISTING, { headers: { "accept-language": "en" }, signal: AbortSignal.timeout(8000) });
    const fresh = res.ok ? parseListing(await res.text()) : null;
    const next = nextNumbers(last, fresh, new Date().toISOString().slice(0, 10));
    if (next === last) return console.log(`Store numbers not refreshed (${res.ok ? "page not understood" : `HTTP ${res.status}`}): keeping those from ${last.updatedAt}.`);
    writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Store numbers: ${next.cwsRating} from ${next.cwsRatingCount} ratings, ${next.cwsUsers} users.`);
  } catch (e) {
    console.log(`Store numbers not refreshed (${e instanceof Error ? e.message : e}): keeping those from ${last.updatedAt}.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
