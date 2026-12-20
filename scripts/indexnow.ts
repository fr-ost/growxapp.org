#!/usr/bin/env node
/**
 * Tells IndexNow (Bing, Yandex, Seznam, Naver and others) which pages are new or changed. Bing feeds ChatGPT search,
 * so run it after every production deploy:
 *
 *   INDEXNOW_KEY=<key> node scripts/indexnow.ts                       # sitemap URLs whose <lastmod> is in the last 3 days
 *   INDEXNOW_KEY=<key> node scripts/indexnow.ts --since 2026-11-27    # ...changed on or after a date
 *   INDEXNOW_KEY=<key> node scripts/indexnow.ts --all                 # every URL in the sitemap
 *   INDEXNOW_KEY=<key> node scripts/indexnow.ts /pricing /use-cases   # only these paths
 *   INDEXNOW_KEY=<key> node scripts/indexnow.ts --previous state.json --save state.json
 *       # every URL that is new or whose <lastmod> differs from the last submitted sitemap (falls back to --since or
 *       # the last 3 days when state.json is missing), then saves the current sitemap there after a successful submit
 *   add --dry-run to print the URLs without sending them
 *
 * The key must already be live at https://www.growxapp.org/<key>.txt: set the same INDEXNOW_KEY in Vercel (Production)
 * and redeploy (src/app/api/indexnow-key/[key]/route.ts serves it). A key is 8-128 letters, digits or dashes; any
 * random value works, e.g. `openssl rand -hex 16`. SITE=https://... checks another host.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const SITE = (process.env.SITE ?? "https://www.growxapp.org").replace(/\/$/, "");
const HOST = new URL(SITE).host;
const KEY = (process.env.INDEXNOW_KEY ?? "").trim();
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const valueOf = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const sinceArg = valueOf("--since");
const previousFile = valueOf("--previous");
const saveFile = valueOf("--save");
const VALUE_FLAGS = new Set(["--since", "--previous", "--save"]);

if (!/^[A-Za-z0-9-]{8,128}$/.test(KEY)) {
  console.error("Set INDEXNOW_KEY (8-128 letters, digits or dashes), the same value as on Vercel.");
  process.exit(2);
}

const paths = args.filter((a, i) => a.startsWith("/") && !VALUE_FLAGS.has(args[i - 1]));
let urls: string[];
let current: Record<string, string> | null = null;
if (paths.length) {
  urls = paths.map((p) => `${SITE}${p === "/" ? "" : p}`);
} else {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1].match(/<loc>([^<]+)<\/loc>/)?.[1] ?? "",
    lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "",
  }));
  if (!entries.length) {
    console.error(`No URLs found in ${SITE}/sitemap.xml`);
    process.exit(1);
  }
  current = Object.fromEntries(entries.filter((e) => e.loc).map((e) => [e.loc, e.lastmod]));
  let previous: Record<string, string> | null = null;
  if (previousFile && existsSync(previousFile)) {
    try {
      previous = JSON.parse(readFileSync(previousFile, "utf8"));
    } catch {
      console.log(`Could not read ${previousFile}, falling back to dates.`);
    }
  }
  if (!flag("--all") && previous) {
    // Exact diff against the sitemap of the last successful submit: new URLs and URLs whose <lastmod> changed.
    const prev = previous;
    urls = Object.keys(current).filter((loc) => prev[loc] !== current![loc]);
    console.log(`${entries.length} URLs in the sitemap, ${urls.length} new or with a changed <lastmod> since the last submit`);
  } else {
    const since = flag("--all") ? "" : sinceArg && /^\d{4}-\d{2}-\d{2}$/.test(sinceArg) ? sinceArg : new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
    urls = entries.filter((e) => e.loc && (!since || e.lastmod.slice(0, 10) >= since)).map((e) => e.loc);
    console.log(`${entries.length} URLs in the sitemap, ${urls.length} ${since ? `changed on or after ${since}` : "selected (--all)"}`);
  }
}

function saveState() {
  if (!saveFile || !current || flag("--dry-run")) return;
  mkdirSync(dirname(saveFile), { recursive: true });
  writeFileSync(saveFile, JSON.stringify(current, null, 1));
  console.log(`Saved ${Object.keys(current).length} sitemap entries to ${saveFile}`);
}

if (!urls.length) {
  console.log("Nothing to submit.");
  saveState();
  process.exit(0);
}
console.log(urls.join("\n"));
if (flag("--dry-run")) process.exit(0);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
// 200 or 202: accepted. 403: the key file is not live (or holds another key). 422: a URL is not on this host.
console.log(`IndexNow: HTTP ${res.status} for ${urls.length} URL(s)`);
if (!res.ok) {
  console.log((await res.text()).slice(0, 500));
  process.exit(1);
}
saveState();
