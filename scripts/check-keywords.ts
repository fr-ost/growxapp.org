#!/usr/bin/env node
/**
 * Keyword map check on a production build. Reads the table in docs/keyword-map.md and, for every row:
 *   - main rows (the first row of each owner page): the primary keyword is in the <title>, the H1, the first
 *     paragraph after the H1 and the meta description;
 *   - second rows of the same owner page: the keyword is in an H2, plus the title ("title variant": the keyword
 *     without "twitter"/"x") or an FAQ question when the Action column asks for it (a quoted question in the Action
 *     must appear word for word);
 *   - every row: no other page in the sitemap uses the primary keyword in its title or H1.
 *
 *   npm run build && npm run start      # port 3000 (or any running deployment)
 *   node scripts/check-keywords.ts      # BASE=http://localhost:3000 by default; --verbose prints every check
 *
 * Matching (docs/keyword-map.md explains it too): case- and punctuation-insensitive, and the small words "on", "for"
 * and "in" may sit between two keyword words. Exit code 1 when anything fails.
 */
import { readFileSync } from "node:fs";
import { hasKeyword, normalize } from "../src/lib/keywords.ts";

const BASE = (process.env.BASE ?? "http://localhost:3000").replace(/\/$/, "");
const verbose = process.argv.includes("--verbose");
const MAP = new URL("../docs/keyword-map.md", import.meta.url);

interface Row {
  n: number;
  primary: string;
  secondary: string[];
  owner: string;
  action: string;
  main: boolean;
}

/** Splits a markdown table row on "|" that is not escaped as "\|". */
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, "|"));

function readMap(): Row[] {
  const lines = readFileSync(MAP, "utf8").split("\n");
  const head = lines.findIndex((l) => /^\|\s*#\s*\|\s*Primary keyword/i.test(l));
  if (head < 0) throw new Error("No keyword table in docs/keyword-map.md");
  const rows: Row[] = [];
  const owners = new Set<string>();
  for (const line of lines.slice(head + 2)) {
    if (!line.startsWith("|")) break;
    const [n, primary, secondary, owner, action] = cells(line);
    rows.push({
      n: Number(n),
      primary,
      secondary: secondary.split(",").map((s) => s.trim()).filter(Boolean),
      owner,
      action,
      main: !owners.has(owner),
    });
    owners.add(owner);
  }
  return rows;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)));
const text = (html: string) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

interface Page {
  title: string;
  description: string;
  h1: string;
  firstParagraph: string;
  h2: string[];
  faq: string[];
}

function parse(html: string): Page {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  const h1At = body.search(/<h1[\s>]/i);
  const afterH1 = h1At >= 0 ? body.slice(h1At) : "";
  return {
    title: text(body.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? ""),
    description: decode(body.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? ""),
    h1: text(afterH1.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ""),
    firstParagraph: text(afterH1.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, "").match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""),
    h2: [...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => text(m[1])),
    faq: [...body.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/gi)].map((m) => text(m[1])),
  };
}

async function get(path: string): Promise<string> {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  if (res.status !== 200) throw new Error(`${path} answered ${res.status}`);
  return res.text();
}

const rows = readMap();
const failures: string[] = [];
const fail = (msg: string) => failures.push(msg);
const ok = (msg: string) => verbose && console.log(`  ok  ${msg}`);

const pages = new Map<string, Page>();
const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, "") || "/");
for (const path of new Set([...paths, ...rows.map((r) => r.owner)])) {
  try {
    pages.set(path, parse(await get(path)));
  } catch (e) {
    fail(`${path}: ${(e as Error).message}`);
  }
}

for (const r of rows) {
  const page = pages.get(r.owner);
  if (!page) {
    fail(`#${r.n} "${r.primary}": owner ${r.owner} not found`);
    continue;
  }
  const check = (where: string, value: string | string[]) => {
    const found = Array.isArray(value) ? value.some((v) => hasKeyword(v, r.primary)) : hasKeyword(value, r.primary);
    if (found) ok(`#${r.n} "${r.primary}" in ${where} of ${r.owner}`);
    else fail(`#${r.n} "${r.primary}": not in the ${where} of ${r.owner}${Array.isArray(value) ? "" : ` ("${value}")`}`);
  };
  if (r.main) {
    check("title", page.title);
    check("H1", page.h1);
    check("first paragraph", page.firstParagraph);
    check("meta description", page.description);
  } else {
    check("H2s", page.h2);
    if (/title variant/i.test(r.action)) {
      const variant = normalize(r.primary)
        .split(" ")
        .filter((w) => w !== "twitter" && w !== "x")
        .join(" ");
      if (hasKeyword(page.title, variant)) ok(`#${r.n} title variant "${variant}"`);
      else fail(`#${r.n} "${r.primary}": title variant "${variant}" not in the title of ${r.owner} ("${page.title}")`);
    }
    const quoted = r.action.match(/"([^"]+\?)"/)?.[1];
    if (quoted) {
      if (page.faq.some((q) => normalize(q) === normalize(quoted))) ok(`#${r.n} FAQ "${quoted}"`);
      else fail(`#${r.n}: FAQ "${quoted}" not on ${r.owner}`);
    } else if (/faq/i.test(r.action)) check("FAQ questions", page.faq);
  }
  // No other page may use the keyword in its title or H1.
  for (const [path, other] of pages) {
    if (path === r.owner) continue;
    if (hasKeyword(other.title, r.primary)) fail(`#${r.n} "${r.primary}": also in the title of ${path} ("${other.title}")`);
    if (hasKeyword(other.h1, r.primary)) fail(`#${r.n} "${r.primary}": also in the H1 of ${path} ("${other.h1}")`);
  }
}

if (failures.length) {
  console.error(`\n${failures.length} keyword check(s) failed:`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`All ${rows.length} keyword rows pass on ${pages.size} pages (title, H1, first paragraph, description, H2s, conflicts).`);
