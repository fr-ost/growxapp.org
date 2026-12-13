/**
 * JSON-LD check for built pages. Run after `npm run build`:
 *   node scripts/validate-jsonld.mjs                       # the homepage, one feature page, one alternative page
 *   node scripts/validate-jsonld.mjs / /pricing /earn ...  # any routes (dynamic ones need `next start` on :3000)
 *
 * For every <script type="application/ld+json"> block it checks that the JSON parses, that every node has an @type,
 * that the properties Google and schema.org need for each type are there, that every {"@id": ...} reference points at
 * a node on the same page (or, for #software, on the home page), and that there is no aggregateRating or review markup. Exits 1 on any error.
 */
import { existsSync, readFileSync } from "node:fs";

const routes = process.argv.slice(2).length ? process.argv.slice(2) : ["/", "/features/twitter-auto-follow", "/alternatives/circleboom"];
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

const REQUIRED = {
  Organization: ["name", "url", "logo", "sameAs"],
  Person: ["name"],
  WebSite: ["name", "url"],
  WebPage: ["name", "url"],
  AboutPage: ["name", "url"],
  CollectionPage: ["name", "url"],
  SoftwareApplication: ["name", "operatingSystem", "applicationCategory", "offers"],
  BreadcrumbList: ["itemListElement"],
  FAQPage: ["mainEntity"],
  Article: ["headline", "datePublished", "author"],
  BlogPosting: ["headline", "datePublished", "author"],
  HowTo: ["name", "step"],
  ItemList: ["itemListElement"],
};

async function htmlFor(route) {
  const file = `.next/server/app${route === "/" ? "/index" : route}.html`;
  if (existsSync(file)) return readFileSync(file, "utf8");
  const res = await fetch(BASE + route);
  if (!res.ok) throw new Error(`${route}: HTTP ${res.status} from ${BASE} (not prerendered; is next start running?)`);
  return res.text();
}

let home;
async function homeIds() {
  if (!home) {
    const html = await htmlFor("/");
    home = new Set([...html.matchAll(/"@id":"([^"]+)"/g)].map((m) => m[1]));
  }
  return home;
}

const types = (n) => [n["@type"]].flat().filter(Boolean);

let errors = 0;
for (const route of routes) {
  const fail = (msg) => {
    errors++;
    console.log(`FAIL  ${route}: ${msg}`);
  };
  const html = await htmlFor(route);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!blocks.length) fail("no JSON-LD on the page");
  const nodes = [];
  for (const b of blocks) {
    let data;
    try {
      data = JSON.parse(b);
    } catch (e) {
      fail(`JSON does not parse: ${e.message}`);
      continue;
    }
    for (const top of [data].flat()) {
      if (top["@context"] !== "https://schema.org") fail(`@context is ${JSON.stringify(top["@context"])}, not https://schema.org`);
      nodes.push(...(top["@graph"] ?? [top]));
    }
  }
  const ids = new Set();
  const refs = [];
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === "object") {
      const keys = Object.keys(v);
      if (keys.length === 1 && keys[0] === "@id") refs.push(v["@id"]);
      else if (v["@id"]) ids.add(v["@id"]);
      for (const [k, x] of Object.entries(v)) {
        if (/^(aggregateRating|review)$/.test(k)) fail(`${k} markup found`);
        walk(x);
      }
    }
  };
  walk(nodes);
  // #software is defined on the home page only (see SOFTWARE_ID in json-ld.tsx); other pages may point at it by @id.
  for (const r of refs) if (!ids.has(r) && !(r.endsWith("/#software") && (await homeIds()).has(r))) fail(`@id reference ${r} has no node on the page`);

  for (const n of nodes) {
    const t = types(n);
    if (!t.length) {
      fail(`a node without @type: ${JSON.stringify(n).slice(0, 80)}`);
      continue;
    }
    for (const type of t) for (const p of REQUIRED[type] ?? []) if (n[p] == null || (Array.isArray(n[p]) && !n[p].length)) fail(`${type} is missing ${p}`);
    if (t.includes("SoftwareApplication")) {
      for (const o of [n.offers].flat()) {
        if (o?.price == null || !o?.priceCurrency) fail(`SoftwareApplication offer without price or priceCurrency: ${JSON.stringify(o).slice(0, 80)}`);
      }
    }
    if (t.includes("BreadcrumbList")) {
      n.itemListElement.forEach((li, i) => {
        if (li.position !== i + 1 || !li.name || (!li.item && i < n.itemListElement.length - 1)) fail(`breadcrumb item ${i + 1} needs position, name and item`);
      });
    }
    if (t.includes("FAQPage")) {
      for (const q of n.mainEntity) if (types(q)[0] !== "Question" || !q.name || !q.acceptedAnswer?.text) fail(`FAQ entry needs a Question name and acceptedAnswer.text`);
    }
    if (n.dateModified && !/^\d{4}-\d{2}-\d{2}/.test(n.dateModified)) fail(`dateModified ${n.dateModified} is not an ISO date`);
  }
  const summary = [...new Set(nodes.flatMap(types))].join(", ");
  console.log(`ok    ${route}: ${blocks.length} block(s), ${nodes.length} nodes (${summary})`);
}

console.log(errors ? `\n${errors} JSON-LD error(s).` : `\nJSON-LD valid on ${routes.length} page(s).`);
process.exit(errors ? 1 : 0);
