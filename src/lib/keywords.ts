/**
 * Keyword matching shared by scripts/check-keywords.ts and the content tests (docs/keyword-map.md). Case- and
 * punctuation-insensitive ("non-followers" matches "non followers", "Twitter?" matches "twitter"), and the small words
 * "on", "for" and "in" may sit between two keyword words ("mass unfollow on Twitter" matches "mass unfollow twitter").
 * Plain TypeScript with no imports, so Node can run the script without a build step.
 */

/** Lowercase words only: "Doesn't (X)?" becomes "doesnt x". */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True when the keyword's words appear in `text` in order, allowing "on", "for" or "in" between them. */
export function hasKeyword(text: string, keyword: string): boolean {
  const words = normalize(keyword).split(" ").filter(Boolean);
  if (!words.length) return false;
  const re = new RegExp(`(?:^| )${words.map(escape).join("(?: (?:on|for|in))* ")}(?: |$)`);
  return re.test(normalize(text));
}
