/**
 * X (Twitter) username ideas and a local format check (/tools/twitter-username-generator). The check covers only
 * length (4 to 15 characters, as the tool states) and characters (letters, numbers and underscores). Whether a name is
 * free, and any other rule, only X can tell. Deterministic, runs in the browser, nothing is sent anywhere.
 */
export const HANDLE_MIN = 4;
export const HANDLE_MAX = 15;
const ALLOWED = /^[A-Za-z0-9_]+$/;

export interface HandleCheck {
  handle: string;
  ok: boolean;
  problems: string[];
}

export function checkHandle(raw: string): HandleCheck {
  const handle = raw.trim().replace(/^@+/, "");
  const problems: string[] = [];
  if (!handle) return { handle, ok: false, problems: ["Type a username to check."] };
  const n = [...handle].length;
  if (n < HANDLE_MIN) problems.push(`Too short: ${n} characters. Use at least ${HANDLE_MIN}.`);
  if (n > HANDLE_MAX) problems.push(`Too long: ${n} characters. Use at most ${HANDLE_MAX}.`);
  if (!ALLOWED.test(handle)) problems.push("Use only letters, numbers and underscores: no spaces, dots, dashes or accents.");
  return { handle, ok: problems.length === 0, problems };
}

/** Plain ASCII letters and digits from a word ("José" -> "Jose"). */
const ascii = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]/g, "");
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s);
const words = (s: string) => s.split(/[\s,;/+&-]+/).map(ascii).filter(Boolean);

/**
 * Up to 30 username ideas from a name ("Sam Rivera") and niche words ("design, saas"). Every idea passes checkHandle;
 * ideas are CamelCase for readability. Availability is never known here.
 */
export function usernameIdeas(name: string, niche: string, limit = 30): string[] {
  const n = words(name).slice(0, 3);
  const k = words(niche).slice(0, 4);
  if (!n.length && !k.length) return [];
  const first = cap(n[0] ?? "");
  const last = cap(n.length > 1 ? n[n.length - 1] : "");
  const initials = n.map((w) => w[0].toUpperCase()).join("");
  const raw: string[] = [];
  const push = (...parts: string[]) => raw.push(parts.join(""));
  if (first && last) {
    push(first, last);
    push(first, "_", last);
    push(first, last[0]);
    push("The", first, last);
    push(first, last, "HQ");
  }
  if (first) {
    push("Hey", first);
    push("Its", first);
    push(first, "Writes");
    push(first, "Builds");
    push("Ask", first);
  }
  for (const w of k.map(cap)) {
    if (first) {
      push(first, w);
      push(w, first);
      push(first, "_", w);
      push(w, "With", first);
      push(first, "On", w);
      push(first, w, "HQ");
      if (last) push(first, last[0], w);
    }
    if (initials.length >= 2) push(initials, w);
    if (!first) {
      push("The", w);
      push(w, "Daily");
      push(w, "HQ");
      push(w, "Notes");
    }
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of raw) {
    const key = r.toLowerCase();
    if (seen.has(key) || !checkHandle(r).ok) continue;
    seen.add(key);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}
