// End-to-end browser checks against a production build wired to tests/e2e/mock-supabase.mjs.
// Run with: npm run test:e2e
import { chromium } from "playwright-core";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const CURRENT_VERSION = readFileSync(new URL("../../src/config/site-facts.ts", import.meta.url), "utf8").match(/CURRENT_VERSION = "([^"]+)"/)[1];
const BASE = process.env.E2E_BASE_URL || "http://localhost:3113";
const OUT = new URL("./.output/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const executablePath = process.env.CHROMIUM_PATH || (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const results = [];
const ok = (name, cond, extra = "") => { results.push(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  -- " + extra : ""}`); };
// The email form's submit button (log in, sign up, reset): "Continue with Google" above it is a submit button too.
const SUBMIT = "form:has(#email) button[type=submit]";
const b = await chromium.launch({ executablePath });

// ---------- helpers for the look: scroll a page step by step, find text nobody can see or read
const scrollToBottom = async (page) => {
  await page.evaluate(async () => {
    const pause = () => new Promise((r) => setTimeout(r, 60));
    for (let y = 0; y < document.documentElement.scrollHeight - innerHeight; y += innerHeight * 0.8) {
      window.scrollTo({ top: y, behavior: "instant" });
      await pause();
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    await pause();
  });
};
const invisibleText = (page) =>
  page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return ["no <main>"];
    const cache = new Map();
    const opacityOf = (el) => {
      if (!el) return 1;
      if (cache.has(el)) return cache.get(el);
      const v = parseFloat(getComputedStyle(el).opacity) * opacityOf(el.parentElement);
      cache.set(el, v);
      return v;
    };
    const srOnly = (el) => {
      if (el.closest(".sr-only")) return true;
      const r = el.getBoundingClientRect();
      return r.width <= 1 && r.height <= 1;
    };
    const bad = [];
    const seen = new Set();
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || seen.has(el) || !n.textContent.trim()) continue;
      seen.add(el);
      if (el.closest('[aria-hidden="true"], [hidden], script, style, noscript, template')) continue;
      const closed = el.closest("details:not([open])");
      if (closed && !el.closest("summary")) continue;
      if (!el.getClientRects().length || getComputedStyle(el).visibility === "hidden" || srOnly(el)) continue;
      const o = opacityOf(el);
      if (o < 0.05) bad.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} "${n.textContent.trim().slice(0, 30)}" (${o.toFixed(2)})`);
    }
    return bad;
  });

/** Text whose contrast with the plain colour behind it is too low (4.5 to 1, large text 3 to 1). */
const weakText = (page) =>
  page.evaluate(() => {
    const cx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const over = (f, g) => [0, 1, 2].map((i) => f[i] * f[3] + g[i] * (1 - f[3])).concat(1);
    const light = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bad = new Set();
    const range = document.createRange();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!n.textContent.trim() || el.closest("script, style, noscript, option, svg, [data-decor], .sr-only, [aria-disabled=true], :disabled")) continue;
      range.selectNodeContents(n);
      const box = range.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (box.width < 2 || box.height < 2 || cs.visibility === "hidden") continue;
      const layers = [];
      let opacity = 1, picture = false;
      for (let a = el; a; a = a.parentElement) {
        const st = getComputedStyle(a);
        opacity *= Number(st.opacity);
        if (st.backgroundImage !== "none") { picture = true; break; }
        const c = rgba(st.backgroundColor);
        if (c[3] > 0) layers.push(c);
        if (c[3] === 1) break;
      }
      if (picture || opacity < 0.05) continue;
      const back = layers.reverse().reduce((g, f) => over(f, g), [255, 255, 255, 1]);
      const [r, g, bl, al] = rgba(cs.color);
      const [hi, lo] = [light(over([r, g, bl, al * opacity], back)), light(back)].sort((x, y) => y - x);
      const px = parseFloat(cs.fontSize);
      const ratio = (hi + 0.05) / (lo + 0.05);
      if (ratio < (px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5)) bad.add(`${ratio.toFixed(2)} "${n.textContent.trim().slice(0, 30)}"`);
    }
    return [...bad];
  });

// ---------- public crawl, desktop + mobile
const pages = ["/", "/alternatives", "/alternatives/tweet-hunter", "/alternatives/hypefury", "/alternatives/typefully", "/alternatives/circleboom", "/use-cases", "/use-cases/crypto-twitter", "/featured", "/features", "/features/twitter-auto-follow", "/features/twitter-post-scheduler", "/features/ai-tweet-writer", "/features/twitter-analytics", "/features/twitter-unfollower-tracker", "/features/twitter-unfollow-tool", "/features/twitter-reply-targets", "/features/twitter-list-follow", "/tools", "/tools/tweet-character-counter", "/tools/twitter-thread-maker", "/tools/twitter-engagement-rate-calculator", "/tools/twitter-follower-ratio-calculator", "/tools/twitter-bold-text-generator", "/tools/tweet-templates", "/tools/twitter-bio-generator", "/tools/twitter-shadowban-checker", "/press", "/how-it-works", "/pricing", "/about", "/blog", "/blog/mass-follow-twitter-limits", "/blog/how-to-get-more-followers-on-twitter", "/blog/how-to-schedule-tweets", "/blog/who-unfollowed-me-on-twitter", "/blog/twitter-algorithm-explained", "/blog/twitter-bio-ideas", "/blog/circleboom-alternatives", "/faq", "/earn", "/whats-new", "/contact", "/privacy", "/terms", "/refund-policy", "/login", "/signup", "/forgot-password", "/does-not-exist"];
const links = new Set();
// Both sizes at the same time: this is the longest part of the run
await Promise.all([["desktop", { width: 1366, height: 900 }], ["mobile", { width: 375, height: 780 }]].map(async ([label, vp]) => {
  const ctx = await b.newContext({ viewport: vp });
  // Third-party images (the directory badges on /featured) are stubbed, so this check covers the site's own errors
  // and does not depend on other sites being reachable from the test machine.
  await ctx.route((url) => url.protocol === "https:" && !/(^|\.)localhost$/.test(url.hostname), (route) =>
    route.request().resourceType() === "image"
      ? route.fulfill({ status: 200, contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="54"/>' })
      : route.continue(),
  );
  const p = await ctx.newPage();
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("pageerror", (e) => errs.push(String(e)));
  for (const path of pages) {
    const r = await p.goto(BASE + path, { waitUntil: "networkidle" });
    const status = r.status();
    ok(`${label} ${path} status`, path === "/does-not-exist" ? status === 404 : status === 200, String(status));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(`${label} ${path} no horizontal overflow`, overflow <= 0, `${overflow}px`);
    const h1 = await p.locator("h1").count();
    ok(`${label} ${path} has exactly one h1`, h1 === 1, String(h1));
    for (const href of await p.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href")))) links.add(href.split("#")[0]);
    await p.screenshot({ path: OUT + `shot-${label}${path.replaceAll("/", "_") || "_home"}.png`, fullPage: true });
    // All text is there from the start: nothing waits until it is scrolled to, nothing is too pale to read
    const hidden = await invisibleText(p);
    ok(`${label} ${path} all text is visible before anything is scrolled`, hidden.length === 0, hidden.slice(0, 4).join(" | "));
    await scrollToBottom(p);
    const invisible = await invisibleText(p);
    ok(`${label} ${path} no text left invisible after scrolling`, invisible.length === 0, invisible.slice(0, 4).join(" | "));
    const weak = await weakText(p);
    ok(`${label} ${path} all text has enough contrast`, weak.length === 0, weak.slice(0, 6).join(" | "));
    const stars = await p.$$eval("a[href*='/reviews']", (links) => links.filter((l) => l.querySelector("svg") && l.getClientRects().length).map((l) => {
      const words = document.createRange(); words.selectNodeContents(l.lastChild);
      const star = l.querySelector("svg").getBoundingClientRect(), line = words.getClientRects()[0];
      return Math.round(Math.abs(star.top + star.bottom - line.top - line.bottom) * 5) / 10;
    }));
    if (stars.length) ok(`${label} ${path} the stars stand on the first line of the rating`, stars.every((d) => d <= 2), `${stars.join(", ")} px off`);
    // Things move once, on arrival or as an answer, and stop: an endless animation costs battery and attention
    const endless = await p.evaluate(() => document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity).map((a) => `${a.animationName} on ${a.effect.target?.tagName}`));
    ok(`${label} ${path} nothing moves without end`, endless.length === 0, endless.slice(0, 4).join(" | "));
  }
  ok(`${label} no console errors on public pages`, errs.filter((e) => !e.includes("404")).length === 0, errs.join(" | ").slice(0, 300));
  await ctx.close();
}));
// broken internal links
for (const l of links) {
  const r = await fetch(BASE + l, { redirect: "manual" });
  ok(`link ${l}`, [200, 307, 308].includes(r.status), String(r.status));
}


// ---------- SEO audit (rendered HTML, as a crawler sees it)
{
  const SEO_PAGES = ["/", "/alternatives", "/alternatives/tweet-hunter", "/alternatives/hypefury", "/alternatives/typefully", "/alternatives/circleboom", "/use-cases", "/use-cases/crypto-twitter", "/use-cases/new-x-account", "/use-cases/creators-and-founders", "/featured", "/features", "/features/twitter-auto-follow", "/features/twitter-post-scheduler", "/features/ai-tweet-writer", "/features/twitter-analytics", "/features/twitter-unfollower-tracker", "/features/twitter-unfollow-tool", "/features/twitter-reply-targets", "/features/twitter-list-follow", "/tools", "/tools/tweet-character-counter", "/tools/twitter-thread-maker", "/tools/twitter-engagement-rate-calculator", "/tools/twitter-follower-ratio-calculator", "/tools/twitter-bold-text-generator", "/tools/tweet-templates", "/tools/twitter-bio-generator", "/tools/twitter-shadowban-checker", "/press", "/how-it-works", "/pricing", "/about", "/blog", "/blog/circleboom-alternatives", "/blog/how-to-schedule-tweets", "/blog/best-time-to-post-on-twitter", "/blog/how-to-write-a-twitter-thread", "/blog/who-unfollowed-me-on-twitter", "/blog/twitter-analytics-guide", "/blog/twitter-reply-strategy", "/blog/how-to-increase-twitter-engagement", "/blog/twitter-algorithm-explained", "/blog/how-to-go-viral-on-twitter", "/blog/how-often-to-post-on-twitter", "/blog/tweet-ideas", "/blog/twitter-hashtags-guide", "/blog/twitter-bio-ideas", "/blog/twitter-shadowban", "/blog/follow-for-follow-twitter", "/blog/twitter-follower-ratio", "/blog/twitter-lists-guide", "/blog/twitter-marketing-strategy", "/blog/how-to-get-more-likes-on-twitter", "/blog/how-to-get-more-views-on-twitter", "/blog/how-to-get-more-reposts-on-twitter", "/blog/x-communities-guide", "/blog/twitter-content-calendar", "/blog/repurpose-content-for-twitter", "/blog/pinned-tweet-ideas", "/blog/personal-branding-on-twitter", "/blog/build-in-public-on-twitter", "/blog/typefully-vs-tweet-hunter", "/blog/how-to-get-verified-on-twitter", "/blog/twitter-engagement-groups", "/blog/how-to-find-your-niche-on-twitter", "/blog/how-to-build-a-twitter-follow-list", "/blog/grow-on-twitter-in-your-language", "/blog/how-to-get-more-followers-on-twitter", "/blog/twitter-hooks", "/blog/unfollow-inactive-accounts-twitter", "/blog/best-chrome-extensions-for-twitter", "/blog/twitter-growth-plan", "/blog/twitter-analytics-tools", "/faq", "/whats-new", "/contact"];
  const titles = new Set(), descs = new Set();
  const sp = await b.newPage();
  for (const path of SEO_PAGES) {
    await sp.goto(BASE + path, { waitUntil: "networkidle" });
    // Far-away sections are laid out just after loading; innerText leaves out the ones that are not (far-sections.ts)
    await sp.waitForFunction(() => [...document.querySelectorAll(".cv-auto")].every((e) => e.innerText.trim()), null, { timeout: 9000 }).catch(() => {});
    const m = await sp.evaluate(() => {
      const q = (s, a) => document.querySelector(s)?.getAttribute(a) ?? null;
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((n) => { try { return JSON.parse(n.textContent); } catch { return null; } });
      return {
        title: document.title, desc: q('meta[name="description"]', "content"), canonical: q('link[rel="canonical"]', "href"),
        ogTitle: q('meta[property="og:title"]', "content"), ogDesc: q('meta[property="og:description"]', "content"), ogImage: q('meta[property="og:image"]', "content"),
        ogUrl: q('meta[property="og:url"]', "content"), twCard: q('meta[name="twitter:card"]', "content"), robots: q('meta[name="robots"]', "content"),
        lang: document.documentElement.lang, h1: document.querySelectorAll("h1").length, h2: document.querySelectorAll("h2").length,
        imgsNoAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
        // one @graph per page: the types of every node in it
        ld: ld.flat().flatMap((x) => (x && x["@graph"]) || [x]).flatMap((x) => [].concat(x && x["@type"])),
        ldBad: ld.some((x) => x === null),
        words: (document.querySelector("main")?.innerText ?? "").split(/\s+/).length,
      };
    });
    const t = `SEO ${path}`;
    ok(`${t}: title 20-65 chars`, m.title.length >= 20 && m.title.length <= 65, `${m.title.length}: ${m.title}`);
    ok(`${t}: description 110-165 chars`, m.desc && m.desc.length >= 110 && m.desc.length <= 165, String(m.desc?.length));
    ok(`${t}: canonical is absolute https www.growxapp.org`, m.canonical?.startsWith("https://www.growxapp.org"), String(m.canonical));
    ok(`${t}: canonical matches path`, new URL(m.canonical).pathname === path, m.canonical);
    ok(`${t}: Open Graph title/description/url/image`, !!(m.ogTitle && m.ogDesc && m.ogUrl && m.ogImage), JSON.stringify([!!m.ogTitle, !!m.ogDesc, !!m.ogUrl, !!m.ogImage]));
    ok(`${t}: twitter large card`, m.twCard === "summary_large_image", String(m.twCard));
    ok(`${t}: indexable`, !/noindex/.test(m.robots ?? ""), String(m.robots));
    ok(`${t}: html lang=en, one h1, h2s present`, m.lang === "en" && m.h1 === 1 && m.h2 >= 1, JSON.stringify([m.lang, m.h1, m.h2]));
    ok(`${t}: images have alt`, m.imgsNoAlt === 0, String(m.imgsNoAlt));
    ok(`${t}: JSON-LD parses and includes Organization`, !m.ldBad && m.ld.includes("Organization"), JSON.stringify(m.ld));
    ok(`${t}: unique title and description`, !titles.has(m.title) && !descs.has(m.desc), m.title);
    titles.add(m.title); descs.add(m.desc);
    if (path.startsWith("/blog/") ) ok(`${t}: article has BlogPosting + breadcrumb + 900+ words`, m.ld.includes("BlogPosting") && m.ld.includes("BreadcrumbList") && m.words > 900, `${m.words} words`);
    if (path === "/") ok(`${t}: SoftwareApplication + FAQPage`, m.ld.includes("SoftwareApplication") && m.ld.includes("FAQPage"));
    if (path === "/how-it-works") ok(`${t}: HowTo + FAQPage`, m.ld.includes("HowTo") && m.ld.includes("FAQPage"));
    if (path.startsWith("/features/")) ok(`${t}: feature page has WebPage + FAQPage + breadcrumb + 700+ words`, m.ld.includes("WebPage") && m.ld.includes("FAQPage") && m.ld.includes("BreadcrumbList") && m.words > 700, `${m.words} words`);
    if (path.startsWith("/tools/")) ok(`${t}: tool page has WebApplication + FAQPage`, m.ld.includes("WebApplication") && m.ld.includes("FAQPage"));
    if (path.startsWith("/alternatives/")) ok(`${t}: comparison has WebPage + breadcrumb + FAQPage, 800+ words, no reviews`, m.ld.includes("WebPage") && m.ld.includes("BreadcrumbList") && m.ld.includes("FAQPage") && !m.ld.some((x) => /Review|Rating/.test(String(x))) && m.words > 800, `${m.words} words`);
  }
  const noidx = await b.newPage();
  for (const path of ["/login", "/signup", "/forgot-password"]) {
    await noidx.goto(BASE + path, { waitUntil: "networkidle" });
    ok(`SEO ${path}: noindex`, /noindex/.test(await noidx.locator('meta[name="robots"]').getAttribute("content")));
  }
  const txt = async (p) => (await fetch(BASE + p)).text();
  const robots = await txt("/robots.txt");
  ok("robots.txt allows crawling and lists sitemap", /Allow: \//.test(robots) && /Sitemap: https:\/\/www\.growxapp\.org\/sitemap\.xml/.test(robots) && /Disallow: \/dashboard/.test(robots), robots.slice(0, 160));
  const sm = await txt("/sitemap.xml");
  ok("sitemap.xml lists pages and all posts", ["/how-it-works", "/about", "/press", "/faq", "/whats-new", "/features/twitter-list-follow", "/tools/twitter-shadowban-checker", "/features/twitter-post-scheduler", "/tools/tweet-character-counter", "/tools/twitter-bold-text-generator", "/tools/tweet-templates", "/blog/twitter-shadowban", "/blog/mass-follow-twitter-limits", "/blog/how-to-schedule-tweets", "/blog/who-unfollowed-me-on-twitter", "/use-cases", "/use-cases/crypto-twitter", "/alternatives/circleboom"].every((u) => sm.includes("https://www.growxapp.org" + u)) && !sm.includes("/dashboard") && !sm.includes("/login"));
  ok("sitemap.xml leaves out merged URLs", !["/blog/how-growx-auto-follow-works", "/blog/circleboom-vs-growx", "/blog/how-to-grow-on-twitter-x"].some((u) => sm.includes("https://www.growxapp.org" + u + "<")));
  for (const [from, to] of [["/blog/how-growx-auto-follow-works", "/features/twitter-auto-follow"], ["/blog/circleboom-vs-growx", "/alternatives/circleboom"], ["/blog/bulk-follow-twitter-safely", "/blog/mass-follow-twitter-limits"]]) {
    const r = await fetch(BASE + from, { redirect: "manual" });
    ok(`merged ${from} redirects permanently to ${to}`, (r.status === 308 || r.status === 301) && (r.headers.get("location") ?? "").endsWith(to), r.status + " " + r.headers.get("location"));
  }
  const llms = await fetch(BASE + "/llms.txt");
  const llmsText = await llms.text();
  ok("llms.txt served as text with features and guides", llms.status === 200 && (llms.headers.get("content-type") ?? "").includes("text/plain") && llmsText.includes("/features/twitter-post-scheduler") && llmsText.includes("/blog/how-to-schedule-tweets"));
  const feed = await fetch(BASE + "/blog/feed.xml");
  ok("RSS feed served as XML", feed.status === 200 && (feed.headers.get("content-type") ?? "").includes("xml"));
  const og = await fetch(BASE + "/blog/mass-follow-twitter-limits/opengraph-image/card");
  ok("per-post Open Graph image renders (png)", og.status === 200 && (og.headers.get("content-type") ?? "").includes("image/png"), og.status + " " + og.headers.get("content-type"));
  const oldOg = await fetch(BASE + "/blog/mass-follow-twitter-limits/opengraph-image", { redirect: "manual" });
  ok("old per-post Open Graph URLs redirect to the card", oldOg.status === 308 && (oldOg.headers.get("location") ?? "").endsWith("/blog/mass-follow-twitter-limits/opengraph-image/card"), oldOg.status + " " + oldOg.headers.get("location"));
  const mf = await fetch(BASE + "/manifest.webmanifest");
  ok("web manifest served", mf.status === 200);
  // Mahfuz removed from every rendered page
  let leftovers = [];
  for (const path of ["/", "/contact", "/about", "/privacy", "/terms", "/blog"]) { if (/mahfuz|allum/i.test(await txt(path))) leftovers.push(path); }
  ok("no mention of removed contributor on any page", leftovers.length === 0, leftovers.join(","));
  await sp.close(); await noidx.close();
}

// ---------- mobile menu
{
  const p = await b.newPage({ viewport: { width: 375, height: 780 } });
  await p.goto(BASE + "/");
  await p.click("button[data-menu-toggle]");
  ok("mobile menu opens", await p.locator('nav[aria-label="Mobile"]').isVisible());
  await p.click('nav[aria-label="Mobile"] >> text=Pricing');
  await p.waitForURL("**/pricing");
  ok("mobile menu navigates and closes", !(await p.locator('nav[aria-label="Mobile"]').isVisible()));
  await p.close();
}

// ---------- features menu + free tools
{
  const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
  await p.goto(BASE + "/");
  await p.hover('nav[aria-label="Main"] button');
  ok("features menu opens on hover", await p.locator('nav[aria-label="Main"] a[href="/features/twitter-post-scheduler"]').isVisible());
  await p.click('nav[aria-label="Main"] a[href="/features/twitter-post-scheduler"]');
  await p.waitForURL("**/features/twitter-post-scheduler");
  ok("features menu navigates to a feature page", (await p.locator("h1").innerText()).toLowerCase().includes("scheduler"));

  await p.goto(BASE + "/tools/tweet-character-counter", { waitUntil: "networkidle" });
  await p.fill("#cc-text", "Hello 😀 https://www.growxapp.org/a/very/long/link/that/counts/as/twenty-three");
  const cc = await p.locator("main").innerText();
  ok("character counter counts like X (9 + 23 for the link = 32)", /\b32\s*\/\s*280/.test(cc) && cc.includes("248 characters left"), cc.slice(0, 400));

  await p.goto(BASE + "/tools/twitter-thread-maker", { waitUntil: "networkidle" });
  await p.fill("#tm-text", "First part\n---\nSecond part");
  const tm = await p.locator("main").innerText();
  await p.goto(BASE + "/tools/twitter-engagement-rate-calculator", { waitUntil: "networkidle" });
  for (const [id, v] of [["er-views", "2,000"], ["er-likes", "40"], ["er-reposts", "5"], ["er-replies", "3"], ["er-bookmarks", "2"]]) await p.fill(`#${id}`, v);
  const er = await p.locator("main").innerText();
  ok("engagement rate calculator: 50 interactions / 2,000 views = 2.50%", er.includes("2.50%") && er.includes("50 interactions per 2,000 views"), er.slice(0, 300));

  await p.goto(BASE + "/tools/twitter-follower-ratio-calculator", { waitUntil: "networkidle" });
  await p.fill("#fr-followers", "1,000");
  await p.fill("#fr-following", "1500");
  const fr = (await p.locator("main").innerText()).replace(/\s+/g, " ");
  ok("follower ratio calculator: cap 5,000 and 3,500 room left", /Estimated following cap 5,000/i.test(fr) && /Room left to follow 3,500/i.test(fr), fr.slice(0, 400));

  await p.goto(BASE + "/tools/twitter-bold-text-generator", { waitUntil: "networkidle" });
  await p.fill("#bt-text", "Hi 1");
  ok("bold text generator shows bold letters and digits", (await p.locator('[data-style="bold"]').innerText()).includes("𝐇𝐢 𝟏"));

  await p.goto(BASE + "/tools/tweet-templates", { waitUntil: "networkidle" });
  ok("tweet templates: all 52 listed", (await p.locator('[data-testid="template-list"] > li').count()) === 52);
  await p.click('button[aria-pressed]:has-text("Questions")');
  ok("tweet templates: category filter", (await p.locator('[data-testid="template-list"] > li').count()) === 5);
  await p.locator('[data-testid="template-list"] > li', { hasText: "The best advice" }).locator("button", { hasText: "Fill in" }).click();
  await p.locator('[data-testid="template-list"] input').first().fill("cold email");
  ok("tweet templates: fill-in shows the finished post", (await p.locator('[data-testid="template-list"]').innerText()).includes("Best advice you ever got about cold email?"));

  await p.goto(BASE + "/whats-new", { waitUntil: "networkidle" });
  const newest = (await p.locator("article").first().innerText()).trim();
  ok("whats-new: latest release first and 21 languages listed", newest.startsWith(CURRENT_VERSION) && newest.includes("The latest version") && (await p.locator('[data-testid="language-list"] > li').count()) === 21 && (await p.locator('[data-testid="language-list"] [lang="ar"][dir="rtl"]').count()) === 1);
  // the SoftwareApplication is defined once, on the home page; other pages refer to it by @id
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  const swLangs = await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => JSON.parse(s.textContent)["@graph"] ?? []).find((d) => d["@type"] === "SoftwareApplication")?.inLanguage?.length ?? 0);
  ok("home: SoftwareApplication lists the 21 languages", swLangs === 21, String(swLangs));

  await p.goto(BASE + "/faq", { waitUntil: "networkidle" });
  const faqTotal = await p.locator("main details").count();
  const faqLdCount = await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => JSON.parse(s.textContent)["@graph"] ?? []).find((d) => d["@type"] === "FAQPage")?.mainEntity.length ?? 0);
  ok("faq: every question rendered and in FAQPage data", faqTotal >= 40 && faqLdCount === faqTotal, `${faqTotal} details, ${faqLdCount} in JSON-LD`);
  ok("faq: linked from the main navigation", (await p.locator('nav[aria-label="Main"] a[href="/faq"]').count()) === 1);
  await p.fill('[data-testid="faq-search"]', "refund");
  await p.waitForTimeout(150);
  const refundHits = await p.locator("main details").count();
  ok("faq: search filters questions", refundHits > 0 && refundHits < faqTotal && (await p.locator("main details summary", { hasText: "Can I get a refund?" }).count()) === 1);
  await p.fill('[data-testid="faq-search"]', "zzqx nothing matches");
  await p.waitForTimeout(150);
  ok("faq: empty search shows a way to contact support", (await p.locator('[data-testid="faq-empty"]').count()) === 1 && (await p.locator("main details").count()) === 0);

  await p.goto(BASE + "/tools/twitter-shadowban-checker", { waitUntil: "networkidle" });
  const sbPick = (id, v) => p.locator(`label:has(input[name="sb-${id}"][value="${v}"])`).click();
  ok("shadowban checker: five checks, answers locked until a username", (await p.locator('[data-testid="sb-checks"] > li').count()) === 5 && (await p.locator('input[name="sb-search"]').first().isDisabled()));
  await p.fill('[data-testid="sb-user"]', "not a valid name!");
  await p.click('button:has-text("Start the test")');
  ok("shadowban checker: rejects an invalid username", (await p.locator('[data-testid="sb-error"]').count()) === 1);
  await p.fill('[data-testid="sb-user"]', "https://x.com/growx_app");
  await p.click('button:has-text("Start the test")');
  ok(
    "shadowban checker: builds the X links for the username",
    (await p.locator('a[href="https://x.com/search?q=from%3Agrowx_app&src=typed_query&f=live"]').count()) === 1 && (await p.locator('[data-testid="sb-checks"] a[href="https://x.com/growx_app"]').count()) === 1 && p.url().includes("?u=growx_app"),
  );
  for (const id of ["status", "suggest", "search", "replies", "notices"]) await sbPick(id, "ok");
  ok("shadowban checker: all normal reads as no shadowban", (await p.locator('[data-testid="sb-result"]').getAttribute("data-level")) === "clear");
  await sbPick("search", "issue");
  ok("shadowban checker: a hidden search result reads as a search ban", (await p.locator('[data-testid="sb-result"]').getAttribute("data-level")) === "warning" && (await p.locator('[data-testid="sb-result"]').innerText()).includes("Signs of a search ban"));
  await p.reload({ waitUntil: "networkidle" });
  ok("shadowban checker: answers survive a reload", (await p.locator('[data-testid="sb-result"]').getAttribute("data-level")) === "warning" && (await p.locator('input[name="sb-search"][value="issue"]').isChecked()));
  await p.click('button:has-text("Start over")');
  ok("shadowban checker: start over clears the test", (await p.locator('[data-testid="sb-result"]').getAttribute("data-level")) === "none" && !p.url().includes("?u="));

  await p.goto(BASE + "/tools/twitter-bio-generator", { waitUntil: "networkidle" });
  await p.fill("#bio-role", "Founder of Acme");
  await p.fill("#bio-audience", "indie hackers");
  await p.fill("#bio-benefit", "ship faster");
  ok("bio generator: builds bios with a 160 limit", (await p.locator('[data-testid="bio-list"]').innerText()).includes("Founder of Acme, helping indie hackers ship faster.") && (await p.locator('[data-testid="bio-list"]').innerText()).includes("/ 160"));

  ok("thread maker splits at --- and numbers posts", tm.includes("First part 1/2") && tm.includes("Second part 2/2") && tm.includes("(2 posts)"), tm.slice(0, 300));
  await p.close();
}

// one store button per visitor: Edge's in Microsoft Edge, Chrome's in every other browser
const UA = { pc: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", phone: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36" };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
for (const [browser, own, opts] of [
  ["Chrome", "Chrome", { userAgent: UA.pc }],
  ["Edge", "Edge", { userAgent: `${UA.pc} Edg/143.0.0.0` }],
  ["Chrome on a phone", "Chrome", { userAgent: UA.phone, ...PHONE }],
  ["Edge on a phone", "Edge", { userAgent: `${UA.phone} EdgA/143.0.0.0`, ...PHONE }],
]) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  /** The store links this visitor sees: the main button, the one at the end of the page and the one in the footer. */
  const stores = () => p.locator("a").evaluateAll((as) => as.filter((a) => a.getClientRects().length).map((a) => a.innerText.trim()).filter((t) => /^(Add to|Chrome Web Store$|Edge Add-ons$)/.test(t)));
  const only = (seen) => seen.length === 3 && seen.every((t) => t.includes(own));
  // The site's scripts are blocked at first, so this is what the page looks like before they run.
  await p.route("**/_next/static/**/*.js*", (r) => r.abort());
  await p.goto(BASE + "/");
  const first = await stores();
  ok(`${browser}: only the ${own} store from the start`, only(first), first.join(" | "));
  await p.unrouteAll();
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.locator('footer a[href="/features"]').click();
  await p.waitForURL("**/features");
  const next = await stores();
  ok(`${browser}: only the ${own} store after a click to another page`, only(next), next.join(" | "));
  await ctx.close();
}

// ---------- auth flows
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(String(e)));

await p.goto(BASE + "/dashboard");
ok("dashboard redirects signed-out users to login", p.url().includes("/login?next=%2Fdashboard"), p.url());

await p.goto(BASE + "/signup");
await p.fill("#email", "not-an-email"); await p.fill("#password", "short");
await p.click(SUBMIT);
await p.waitForSelector("#email-error");
ok("signup validation shows field errors", (await p.textContent("#email-error")).includes("valid email") && !!(await p.textContent("#password-error")));
ok("signup keeps typed email after error", (await p.inputValue("#email")) === "not-an-email");
await p.fill("#email", "newuser@example.com"); await p.fill("#password", "correct-horse-1");
await p.click(SUBMIT);
await p.waitForSelector("text=Check your inbox");
ok("signup shows check-your-inbox", true);

await p.goto(BASE + "/login");
// "main [role=alert]": the form's message. Next.js's route announcer is an (empty) role=alert outside <main>.
await p.fill("#email", "unconfirmed@example.com"); await p.fill("#password", "correct-horse-1");
await p.click(SUBMIT); await p.waitForSelector("main [role=alert]");
ok("login: unconfirmed email message", (await p.textContent("main [role=alert]")).includes("confirm your email"));

await p.fill("#email", "demo@example.com"); await p.fill("#password", "wrong-password-1");
await p.click(SUBMIT); await p.waitForTimeout(600);
ok("login: wrong password message", (await p.textContent("main [role=alert]")).includes("Invalid email or password"));

await p.goto(BASE + "/login?next=//evil.com");
await p.fill("#email", "demo@example.com"); await p.fill("#password", "correct-horse-1");
await p.click(SUBMIT);
await p.waitForURL("**/dashboard", { timeout: 15000 });
ok("login success -> dashboard (open redirect blocked)", new URL(p.url()).host === "localhost:3113" && p.url().endsWith("/dashboard"), p.url());
await p.locator("h1", { hasText: "Welcome" }).waitFor();
ok("dashboard welcome", true);
ok("header shows Dashboard when signed in", await p.locator("header >> text=Dashboard").first().isVisible());
ok("older account without a trial: the Start button works without an X account", await p.locator("button", { hasText: "Start my 14-day" }).isEnabled() && !(await p.locator("main").innerText()).includes("Link your X account below first") && (await p.locator("main").innerText()).includes("first X account you run the autopilot with"));
ok("new user without subscription sees the real Free plan", /current plan\s*free/i.test(await p.locator("main").innerText()));
ok("no data-error banner for a healthy account", !(await p.locator("text=could not be loaded").count()));
ok("one page: no Account tab or link, no editable username form", (await p.locator('a[href="/account"]').count()) === 0 && (await p.locator("#x_username").count()) === 0 && !(await p.locator("button:has-text('Save username')").count()));
{
  const h2 = await p.locator("main h2").allInnerTexts();
  ok("one page: plan, X accounts, payments, Earn summary and account sections (the referral panels live on /earn)", ["Your plan", "X accounts", "Payments & invoices", "Earn", "Account"].every((t) => h2.some((h) => h.trim() === t)) && !h2.some((h) => ["Refer friends", "Balance"].includes(h.trim())), JSON.stringify(h2));
}
ok("empty payments state", (await p.locator("main").innerText()).includes("No payments yet"));
ok("old /account link lands on the dashboard", (await p.goto(BASE + "/account"), p.url().endsWith("/dashboard")), p.url());

// ---------- X Accounts: permanent bindings with explicit confirmation
const xa = () => p.locator("#x-accounts");
ok("X Accounts: 2 free slots, none used", /Slots used\s*0 of 2/i.test(await xa().innerText()) && /Included free\s*2/i.test(await xa().innerText()));
ok("X Accounts: permanence explained", /cannot be changed or removed from this page/.test(await xa().innerText()) && /contact support/i.test(await xa().innerText()));
ok("X Accounts: nothing linked yet", /No X usernames linked yet/.test(await xa().innerText()));
await p.fill("#x_account_username", "bad name!");
await p.click("button:has-text('Review and link')");
await p.waitForSelector("text=Enter a valid X username");
ok("invalid X username rejected", true);
await p.fill("#x_account_username", "@Demo_User");
await p.click("button:has-text('Review and link')");
await p.waitForSelector("text=Permanently link @Demo_User?");
ok("X Accounts: confirmation step before linking", await p.locator("button:has-text('Link @Demo_User permanently')").isDisabled());
ok("X Accounts: nothing linked before confirmation", (await p.evaluate(async () => (await fetch("/api/x-accounts")).json())).usedAccountSlots === 0);
await p.locator("#x-accounts input[type=checkbox]").check();
await p.click("button:has-text('Link @Demo_User permanently')");
await p.waitForSelector("text=is now permanently linked");
await p.locator("#x-accounts li", { hasText: "@Demo_User" }).waitFor({ timeout: 10000 });
ok("X Accounts: linked and listed as permanent", /Linked permanently/.test(await xa().innerText()) && /Slots used\s*1 of 2/i.test(await xa().innerText()));

const btn = p.locator("button", { hasText: "Start my 14-day" });
await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.includes("Start my 14-day") && !b.disabled), null, { timeout: 10000 }).catch(() => {});
ok("trial button enabled after linking an X account", await btn.isEnabled());
await btn.click();
await p.waitForSelector("text=Your trial is active", { timeout: 15000 });
ok("trial started", true);
ok("a trial started after linking is bound to that X account", (await p.locator("main").innerText()).includes("Linked to @Demo_User"));
await p.reload();
{ await p.locator("main", { hasText: "Premium trial" }).waitFor({ timeout: 10000 }).catch(() => {}); const mt = await p.locator("main").innerText(); ok("plan shows Premium trial", /Premium trial/.test(mt) && (await p.locator("button", { hasText: "Start my 14-day" }).count()) === 0, mt.slice(0, 400).replace(/\s+/g, " ")); }
ok("days-left ring shows 14 for a new trial", (await p.locator('[role=img][aria-label*="days of Premium left"]').getAttribute("aria-label")).startsWith("14"));
const ent = await p.evaluate(async () => (await fetch("/api/entitlement")).json());
ok("/api/entitlement returns TRIAL via cookie", ent.plan === "TRIAL" && ent.isPremium === true, JSON.stringify(ent).slice(0, 120));
await p.fill("#x_account_username", "@Second_Acct");
await p.click("button:has-text('Review and link')");
await p.locator("#x-accounts input[type=checkbox]").check();
await p.click("button:has-text('Link @Second_Acct permanently')");
await p.locator("#x-accounts li", { hasText: "@Second_Acct" }).waitFor({ timeout: 10000 });
await p.locator("text=All your X account slots are in use").waitFor({ timeout: 10000 });
ok("X Accounts: at capacity the add form is replaced by the slot purchase option", (await p.locator("#x_account_username").count()) === 0 && /\$0\.99/.test(await xa().innerText()));
const xApi = await p.evaluate(async () => {
  const j = (m, b) => fetch("/api/x-accounts", { method: m, headers: { "content-type": "application/json" }, body: b ? JSON.stringify(b) : undefined }).then(async (r) => [r.status, await r.json()]);
  return { third: await j("POST", { username: "third_acct", confirm: true }), noConfirm: await j("POST", { username: "third_acct" }), patch: await j("PATCH", { username: "x" }), del: await j("DELETE"), slots: await j("POST", { username: "x", confirm: true, allowedAccountSlots: 9 }), ent: await (await fetch("/api/entitlement")).json() };
});
ok("X Accounts API: third username refused without a slot", xApi.third[0] === 409 && xApi.third[1].error.code === "no_slot_available", JSON.stringify(xApi.third));
ok("X Accounts API: confirmation required", xApi.noConfirm[0] === 400 && xApi.noConfirm[1].error.code === "confirmation_required");
ok("X Accounts API: change/remove refused (405)", xApi.patch[0] === 405 && xApi.del[0] === 405);
ok("X Accounts API: client slot counts rejected", xApi.slots[0] === 400);
ok("entitlement lists linked X accounts and slots", JSON.stringify(xApi.ent.linkedXAccounts) === JSON.stringify([{ username: "Demo_User", normalizedUsername: "demo_user" }, { username: "Second_Acct", normalizedUsername: "second_acct" }]) && xApi.ent.allowedAccountSlots === 2 && xApi.ent.availableAccountSlots === 0 && xApi.ent.plan === "TRIAL", JSON.stringify(xApi.ent).slice(0, 300));
await p.reload(); await p.screenshot({ path: OUT + "shot-dashboard.png", fullPage: true });

await p.click("button:has-text('Sign out')");
await p.waitForURL(BASE + "/");
await p.goto(BASE + "/account");
ok("signed out -> account redirects to login", p.url().includes("/login"), p.url());
const ent2 = await p.evaluate(async () => (await fetch("/api/entitlement")).status);
ok("/api/entitlement 401 after sign out", ent2 === 401, String(ent2));

// second account, same username -> trial refused
await p.goto(BASE + "/login");
await p.fill("#email", "other@example.com"); await p.fill("#password", "correct-horse-1");
await p.click(SUBMIT); await p.waitForURL("**/dashboard");
await p.fill("#x_account_username", "@DEMO_USER");
await p.click("button:has-text('Review and link')");
await p.locator("#x-accounts input[type=checkbox]").check();
await p.click("button:has-text('Link @DEMO_USER permanently')");
await p.waitForSelector("text=This X username is already linked to another GrowX account.");
ok("X Accounts: a username linked to another account is refused (any case/@), nothing revealed", !/demo@example\.com/.test(await p.locator("main").innerText()) && /No X usernames linked yet/.test(await p.locator("#x-accounts").innerText()));

// broken database: sections fail independently with diagnostics, page still works
{
  const bctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const bp = await bctx.newPage();
  const berrs = []; bp.on("pageerror", (e) => berrs.push(String(e)));
  await bp.goto(BASE + "/login");
  await bp.fill("#email", "brokendb@example.com"); await bp.fill("#password", "correct-horse-1");
  await bp.click(SUBMIT); await bp.waitForURL("**/dashboard");
  await bp.locator("h1", { hasText: "Welcome" }).waitFor();
  const body = await bp.locator("main").innerText();
  if (process.env.E2E_DEBUG) console.log("DASH:", body.slice(0, 1500));
  ok("broken DB: dashboard shows actionable banner", body.includes("Some of your account data could not be loaded") && body.includes("migrations have not been applied"));
  ok("broken DB: banner names query + code", body.includes("trials/table_missing (PGRST205)") && body.includes("payments/table_missing"));
  ok("broken DB: no fake plan shown", !/current plan/i.test(body) && body.includes("Your plan could not be loaded") && body.includes("Payments could not be loaded"));
  ok("broken DB: no runtime errors", berrs.length === 0, berrs.join(" | "));
  await bctx.close();

  const nctx = await b.newContext();
  const np = await nctx.newPage();
  await np.goto(BASE + "/login");
  await np.fill("#email", "nopay@example.com"); await np.fill("#password", "correct-horse-1");
  await np.click(SUBMIT); await np.waitForURL("**/dashboard");
  await np.locator("h1", { hasText: "Welcome" }).waitFor();
  const na = await np.locator("main").innerText();
  if (process.env.E2E_DEBUG) console.log("DASH:", na.slice(0, 1500));
  ok("optional failure (payments) does not hide the plan", na.includes("Payments could not be loaded") && /current plan/i.test(na) && /free/i.test(na) && !na.includes("Your plan could not be loaded"), na.slice(0, 200));
  await nctx.close();
}

// health check reports every object
const health = await (await fetch(BASE + "/api/health")).json();
ok("health reports all tables and functions ok", health.ok === true && Object.values(health.tables).every((s) => s === "ok") && health.functions.start_trial === "ok", JSON.stringify(health).slice(0, 200));

// signed-in visiting /login goes to dashboard
await p.goto(BASE + "/login");
ok("signed-in /login -> dashboard", p.url().endsWith("/dashboard"), p.url());

// forgot password
const p2 = await (await b.newContext()).newPage();
await p2.goto(BASE + "/forgot-password");
await p2.fill("#email", "demo@example.com"); await p2.click(SUBMIT);
await p2.waitForSelector("text=reset link is on its way");
ok("forgot password success", true);
await p2.goto(BASE + "/reset-password");
ok("reset-password requires a session", p2.url().includes("/login"), p2.url());

// confirm-disabled signup path
await p2.goto(BASE + "/signup");
await p2.fill("#email", "instant@example.com"); await p2.fill("#password", "correct-horse-1");
await p2.click(SUBMIT); await p2.waitForURL("**/dashboard", { timeout: 15000 });
ok("signup without email confirmation -> dashboard", true);
await p2.locator("text=Your trial is active").waitFor({ timeout: 15000 }).catch(() => {});
{
  const mt = await p2.locator("main").innerText();
  ok("a new account's trial starts by itself, with no X account yet", mt.includes("Your trial is active") && mt.includes("first X account you run the autopilot with") && (await p2.locator("button", { hasText: "Start my 14-day" }).count()) === 0, mt.slice(0, 300));
  const ent = await p2.evaluate(async () => (await fetch("/api/entitlement")).json());
  ok("the new account's entitlement is TRIAL right away", ent.plan === "TRIAL" && ent.isPremium === true && ent.trial.active === true, JSON.stringify(ent).slice(0, 160));
}

// callback errors (fresh, signed-out browser)
const p3 = await (await b.newContext()).newPage();
await p3.goto(BASE + "/auth/callback?error=access_denied&error_code=otp_expired");
ok("expired email link -> friendly message", (await p3.locator("main").innerText()).includes("expired"), p3.url());
const r404 = await fetch(BASE + "/reset-password", { redirect: "manual" });
ok("reset-password signed-out is an HTTP redirect", r404.status === 307, String(r404.status));
await p2.goto(BASE + "/auth/callback?error=access_denied&error_code=otp_expired");
ok("signed-in user hitting an old link lands on dashboard", p2.url().endsWith("/dashboard"), p2.url());

// signout CSRF
const cs = await fetch(BASE + "/auth/signout", { method: "POST", headers: { origin: "https://evil.example" }, redirect: "manual" });
ok("cross-site signout blocked", cs.status === 403, String(cs.status));

ok("no runtime page errors in auth flows", errs.length === 0, errs.join(" | ").slice(0, 300));

// ---------- single active login per account
{
  const MOCK = "http://localhost:54321";
  const state = async () => (await fetch(MOCK + "/__state")).json();
  const login = async (page, email) => {
    await page.goto(BASE + "/login");
    await page.fill("#email", email); await page.fill("#password", "correct-horse-1");
    await page.click(SUBMIT); await page.waitForURL("**/dashboard", { timeout: 15000 });
  };
  const bearerLogin = async (email) => { // what the extension does: sign in against Supabase directly, then register
    const r = await (await fetch(MOCK + "/auth/v1/token?grant_type=password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: "correct-horse-1" }) })).json();
    return { token: r.access_token, refresh: r.refresh_token };
  };
  const api = (token, path, method = "GET") => fetch(BASE + path, { method, headers: { authorization: `Bearer ${token}` } });
  const code = async (r) => (await r.json()).error?.code;

  // website: device A, then device B, same account
  const devA = await (await b.newContext()).newPage(), devB = await (await b.newContext()).newPage(), other = await (await b.newContext()).newPage();
  await login(devA, "other@example.com");
  await login(other, "instant@example.com");
  ok("device A is signed in and can use protected pages", (await devA.goto(BASE + "/dashboard")).status() === 200 && devA.url().endsWith("/dashboard"));
  await login(devB, "other@example.com");
  ok("device B (same account) becomes the active session", devB.url().endsWith("/dashboard"));
  await devA.goto(BASE + "/dashboard");
  await devA.waitForURL("**/login**", { timeout: 15000 }).catch(() => {});
  ok("device A is signed out and told why", devA.url().includes("/login") && devA.url().includes("error=session_replaced"), devA.url());
  ok("device A sees the 'signed in on another device' message", (await devA.locator("main").innerText()).includes("signed in on another device"));
  await devA.goto(BASE + "/account");
  await devA.waitForURL("**/login**", { timeout: 15000 }).catch(() => {});
  ok("device A cannot get back in with its old cookies", devA.url().includes("/login"), devA.url());
  await devB.goto(BASE + "/dashboard");
  ok("device B stays signed in", devB.url().endsWith("/dashboard"));
  await other.goto(BASE + "/dashboard");
  ok("an unrelated user's session is unaffected", other.url().endsWith("/dashboard"));
  const st = await state();
  ok("exactly one live web session remains for the replaced account (the new one)", st.sessions.filter(([, u]) => u === "00000000-0000-4000-8000-000000000003").length === 1 && st.active.some(([k]) => k === "00000000-0000-4000-8000-000000000003:web"), JSON.stringify(st.active));
  // device A signs in again on purpose: it becomes active and B is the one replaced
  await login(devA, "other@example.com");
  await devB.goto(BASE + "/dashboard");
  await devB.waitForURL("**/login**", { timeout: 15000 }).catch(() => {});
  ok("logging in again on A replaces B (last login wins)", devB.url().includes("error=session_replaced"), devB.url());
  // explicit logout leaves no way back
  await devA.click("button:has-text('Sign out')"); await devA.waitForURL(BASE + "/");
  await devA.goto(BASE + "/account");
  ok("explicit logout ends the session", devA.url().includes("/login"));

  // extension-style API clients (Bearer tokens)
  const x1 = await bearerLogin("demo@example.com");
  ok("unregistered pre-existing token: first check claims the slot (rollout rule) and passes", (await api(x1.token, "/api/session")).status === 200);
  const reg1 = await api(x1.token, "/api/session", "POST");
  ok("extension registers its session after login", reg1.status === 200 && (await reg1.json()).client === "extension");
  const ent1 = await api(x1.token, "/api/entitlement");
  ok("active extension session gets its entitlement", ent1.status === 200 && ["FREE", "TRIAL"].includes((await ent1.json()).plan));
  const x2 = await bearerLogin("demo@example.com");
  ok("second extension login registers and revokes the first", (await api(x2.token, "/api/session", "POST")).status === 200);
  const old = await api(x1.token, "/api/session");
  ok("old extension session gets a definitive 401 session_revoked", old.status === 401 && (await code(old)) === "session_revoked");
  const oldEnt = await api(x1.token, "/api/entitlement");
  ok("old extension session cannot read entitlement with its still-valid token", oldEnt.status === 401 && (await code(oldEnt)) === "session_revoked");
  ok("old extension session cannot re-register itself", (await code(await api(x1.token, "/api/session", "POST"))) === "session_revoked");
  const refreshOld = await fetch(MOCK + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ refresh_token: x1.refresh }) });
  ok("the revoked session's refresh token no longer works", refreshOld.status === 400);
  ok("new extension session remains valid", (await api(x2.token, "/api/session")).status === 200 && (await api(x2.token, "/api/entitlement")).status === 200);
  ok("website logins do not log the extension out (separate slots)", await (async () => { const w = await (await b.newContext()).newPage(); await login(w, "demo@example.com"); return (await api(x2.token, "/api/session")).status === 200; })());
  ok("extension logout revokes its session", (await api(x2.token, "/api/session", "DELETE")).status === 200 && (await code(await api(x2.token, "/api/session"))) === "session_revoked");
  ok("bad / missing tokens are plain 401 unauthenticated, not 'revoked'", (await code(await api("x.y.z", "/api/session"))) === "unauthenticated" && (await code(await fetch(BASE + "/api/session"))) === "unauthenticated");
  ok("cross-site cookie POST to /api/session is refused", (await fetch(BASE + "/api/session", { method: "POST", headers: { origin: "https://evil.example" } })).status !== 200);
  for (const pg of [devA, devB, other]) await pg.context().close();
}

// ---------- Continue with Google (mock Google account chooser + Supabase PKCE, see mock-supabase.mjs)
{
  const MOCK = "http://localhost:54321";
  const GBTN = "[data-testid=google-sign-in]";
  const who = async (email) => (await fetch(`${MOCK}/__users?email=${encodeURIComponent(email)}`)).json();
  const pageErrors = [];
  const fresh = async () => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
    const pg = await c.newPage();
    pg.on("pageerror", (e) => pageErrors.push(String(e)));
    return { c, pg };
  };
  /** Presses Continue with Google on `from` and stops at the (mock) Google account chooser. */
  const toChooser = async (pg, from = "/login") => {
    await pg.goto(BASE + from);
    await pg.click(GBTN);
    await pg.waitForURL(`${MOCK}/auth/v1/authorize**`, { timeout: 15000 });
    return new URL(pg.url());
  };
  /** Chooses `email` on the chooser; resolves with the Set-Cookie header of the website's /auth/callback response. */
  const choose = async (pg, email) => {
    const cb = pg.waitForResponse((r) => r.url().startsWith(BASE + "/auth/callback"), { timeout: 15000 });
    await pg.fill("#google-email", email);
    await pg.click("#google-continue");
    return (await (await cb).allHeaders())["set-cookie"] || "";
  };
  const contexts = [];
  const open = async () => { const f = await fresh(); contexts.push(f.c); return f; };
  /** The dashboard's text once it has finished streaming (its Account panel is last). */
  const dash = async (pg) => { await pg.locator("[data-testid=sign-in-methods]").waitFor({ timeout: 15000 }); return pg.locator("main").innerText(); };

  // the button on every sign-in surface
  const { pg: g0 } = await open();
  for (const path of ["/login", "/signup"]) {
    await g0.goto(BASE + path);
    const btn = g0.locator(GBTN);
    ok(`${path}: Continue with Google button with the Google G`, (await btn.isVisible()) && (await btn.innerText()).includes("Continue with Google") && (await btn.locator("svg path").count()) === 4 && (await btn.isEnabled()));
    const above = await g0.evaluate((sel) => { const g = document.querySelector(sel); const e = document.querySelector("#email"); return !!g && !!e && !!(g.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING); }, GBTN);
    ok(`${path}: Google above an "or" divider and the email form`, above && /\bor\b/i.test(await g0.locator("[data-testid=google-sign-in-block]").innerText()));
  }
  ok("/forgot-password has no Google button (not a sign-in form)", (await g0.goto(BASE + "/forgot-password"), (await g0.locator(GBTN).count()) === 0));

  // what the button sends to Supabase
  const start = await toChooser(g0, "/login?next=%2Fpricing");
  const rt = new URL(start.searchParams.get("redirect_to") || "about:blank");
  ok("Google start: provider google, PKCE S256 and the account chooser (prompt=select_account)", start.searchParams.get("provider") === "google" && start.searchParams.get("code_challenge_method") === "s256" && !!start.searchParams.get("code_challenge") && start.searchParams.get("prompt") === "select_account", start.search.slice(0, 300));
  ok("Google start: callback on this host with next and flow=google", rt.origin === BASE && rt.pathname === "/auth/callback" && rt.searchParams.get("next") === "/pricing" && rt.searchParams.get("flow") === "google", rt.href);

  // Back from Google's page: the button is usable again (no stuck spinner from the back/forward cache)
  await g0.goBack();
  await g0.waitForURL("**/login**", { timeout: 15000 });
  ok("back from Google: both ways in are usable again", (await g0.locator(GBTN).isEnabled()) && (await g0.locator(SUBMIT).isEnabled()));

  // cancel on Google's page
  await toChooser(g0, "/login?next=%2Fpricing");
  await g0.click("#google-cancel");
  await g0.waitForURL("**/login?**", { timeout: 15000 });
  const cu = new URL(g0.url());
  ok("cancel on Google -> log in page with a plain message, next kept", cu.searchParams.get("error") === "google_cancelled" && cu.searchParams.get("next") === "/pricing" && (await g0.locator("main").innerText()).includes("Google sign-in was cancelled"), g0.url());

  // while the sign-in starts, both buttons are disabled (the server action is slowed down to look)
  await g0.goto(BASE + "/login");
  await g0.route("**/login*", async (route) => { if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
  await g0.click(GBTN);
  await g0.waitForTimeout(400);
  const busy = { google: await g0.locator(GBTN).isDisabled(), email: await g0.locator(SUBMIT).isDisabled(), aria: await g0.locator(GBTN).getAttribute("aria-busy") };
  ok("while Google sign-in starts, the Google button and the email form are disabled", busy.google && busy.email && busy.aria === "true", JSON.stringify(busy));
  await g0.waitForURL(`${MOCK}/auth/v1/authorize**`, { timeout: 15000 });
  await g0.unroute("**/login*");

  // a brand-new Google account (from the sign-up page)
  const NEW = "new.google.person@gmail.com";
  ok("new Google email: no GrowX account yet", (await who(NEW)).count === 0);
  const { c: c1, pg: g1 } = await open();
  await c1.addInitScript(() => { window.__conversions = []; window.gtag = (...args) => window.__conversions.push(args); });
  await toChooser(g1, "/signup");
  const sc1 = await choose(g1, NEW);
  await g1.waitForURL("**/dashboard", { timeout: 15000 });
  ok("first Google sign-in lands on the dashboard, signed in", (await g1.locator("h1", { hasText: "Welcome" }).count()) === 1, g1.url());
  ok("first Google sign-in sets the one-time sign-up marker", /gx_new_signup=google/.test(sc1), sc1.slice(0, 200));
  await g1.waitForFunction(() => (window.__conversions || []).length > 0, null, { timeout: 8000 }).catch(() => {});
  const conv = await g1.evaluate(() => window.__conversions);
  ok("first Google sign-in reports the sign-up conversion once", conv.filter((a) => a[0] === "event" && a[1] === "conversion" && a[2]?.send_to === "AW-TEST/signup").length === 1, JSON.stringify(conv));
  ok("the sign-up marker is cleared once reported", !(await c1.cookies()).some((k) => k.name === "gx_new_signup"));
  const main1 = await dash(g1);
  ok("Google account: email confirmed (Google verified it)", /Email status\s*Confirmed/i.test(main1));
  ok("Google account: says how it signs in, offers to set a password", main1.includes("You sign in with Google.") && (await g1.locator("a", { hasText: "Set a password" }).count()) === 1);
  ok("new Google account: the trial starts by itself, before any X account", main1.includes("Your trial is active") && main1.includes("first X account you run the autopilot with") && (await g1.locator("button", { hasText: "Start my 14-day" }).count()) === 0, main1.slice(0, 300));
  // the extension links the X account on the first autopilot run (POST /api/x-accounts, as here): that binds the trial
  const linkG = await g1.evaluate(async () => { const r = await fetch("/api/x-accounts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "Google_Person", confirm: true }) }); return [r.status, await r.json()]; });
  await g1.reload();
  const boundText = await dash(g1);
  ok("the first linked X account binds the new account's trial", linkG[0] === 201 && boundText.includes("Your trial is active") && boundText.includes("Linked to @Google_Person"), JSON.stringify(linkG).slice(0, 120));
  const u1 = await who(NEW);
  ok("Google account: one account for the email, provider google", u1.count === 1 && u1.confirmed && JSON.stringify(u1.providers) === '["google"]', JSON.stringify(u1));

  // the same person comes back two minutes later: same account, not a new sign-up
  await g1.click("button:has-text('Sign out')"); await g1.waitForURL(BASE + "/");
  await fetch(`${MOCK}/__age?email=${encodeURIComponent(NEW)}&seconds=120`);
  await toChooser(g1);
  const sc2 = await choose(g1, NEW);
  await g1.waitForURL("**/dashboard", { timeout: 15000 });
  ok("returning Google user: same account, not counted as a new sign-up", (await who(NEW)).id === u1.id && !/gx_new_signup=google/.test(sc2), sc2.slice(0, 200));

  // the extension: PKCE through chrome.identity.launchWebAuthFlow, then Bearer calls to the website API
  const EXT = "https://ofiancichfcakbdgekhcahflpoglfgbh.chromiumapp.org/";
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authz = await fetch(`${MOCK}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(EXT)}&code_challenge=${challenge}&code_challenge_method=s256`);
  const flowId = (await authz.text()).match(/name="flow" value="([^"]+)"/)?.[1];
  const back = await fetch(`${MOCK}/__google/continue?flow=${flowId}&email=${encodeURIComponent(NEW)}`, { redirect: "manual" });
  const extCode = new URL(back.headers.get("location") || "https://x/").searchParams.get("code");
  ok("extension: Google sends the code to the chromiumapp.org redirect", back.status === 302 && (back.headers.get("location") || "").startsWith(EXT) && !!extCode);
  const pkce = (code_verifier) => fetch(`${MOCK}/auth/v1/token?grant_type=pkce`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ auth_code: extCode, code_verifier }) });
  ok("extension: a wrong PKCE verifier is refused", (await pkce(randomBytes(32).toString("base64url"))).status === 400);
  const tok = await (await pkce(verifier)).json();
  ok("extension: Google sign-in gives the same Supabase user as the website", tok.user?.id === u1.id && !!tok.access_token, JSON.stringify(tok).slice(0, 120));
  ok("extension: an auth code works only once", (await pkce(verifier)).status === 404);
  const ext = (path, method = "GET") => fetch(BASE + path, { method, headers: { authorization: `Bearer ${tok.access_token}` } });
  ok("extension: POST /api/session registers the Google session", (await ext("/api/session", "POST")).status === 200);
  const ent = await ext("/api/entitlement");
  ok("extension: /api/entitlement works with the Google token", ent.status === 200 && ["FREE", "TRIAL"].includes((await ent.json()).plan));
  ok("extension: /api/session and /api/x-accounts work with the Google token", (await ext("/api/session")).status === 200 && (await ext("/api/x-accounts")).status === 200);
  ok("extension sign-in does not sign the website out (separate slots)", (await g1.goto(BASE + "/dashboard"), g1.url().endsWith("/dashboard")), g1.url());

  // an existing password account signs in with Google: the same account, and the device rule applies
  const PW = "pw-first@example.com";
  const pwBefore = await who(PW);
  const { pg: pwDevice } = await open();
  await pwDevice.goto(BASE + "/login"); await pwDevice.fill("#email", PW); await pwDevice.fill("#password", "correct-horse-1");
  await pwDevice.click(SUBMIT); await pwDevice.waitForURL("**/dashboard", { timeout: 15000 });
  const { pg: g2 } = await open();
  await toChooser(g2);
  const sc3 = await choose(g2, PW);
  await g2.waitForURL("**/dashboard", { timeout: 15000 });
  const pwAfter = await who(PW);
  const main2 = await dash(g2);
  ok("password account + Google with the same email: the same account", pwAfter.count === 1 && pwAfter.id === pwBefore.id && pwAfter.providers.includes("email") && pwAfter.providers.includes("google"), JSON.stringify(pwAfter));
  ok("linked account keeps its X account", main2.includes("LinkedEarlier"), main2.slice(0, 300));
  ok("linked account lists both ways in and keeps Change password", main2.includes("You sign in with email and password or Google.") && (await g2.locator("a", { hasText: "Change password" }).count()) === 1);
  ok("linking an existing account is not counted as a new sign-up", !/gx_new_signup=google/.test(sc3));
  await pwDevice.goto(BASE + "/dashboard"); await pwDevice.waitForURL("**/login**", { timeout: 15000 }).catch(() => {});
  ok("device rule: the Google sign-in replaced the account's other website session", pwDevice.url().includes("error=session_replaced"), pwDevice.url());

  // an unconfirmed password account: Google verifies the email, and it stays the same account
  const UC = "unconfirmed-google@example.com";
  const ucBefore = await who(UC);
  const { pg: g3 } = await open();
  await toChooser(g3); const scUC = await choose(g3, UC); await g3.waitForURL("**/dashboard", { timeout: 15000 });
  const ucAfter = await who(UC);
  ok("unconfirmed password account + Google: same account, now confirmed", ucAfter.id === ucBefore.id && !ucBefore.confirmed && ucAfter.confirmed && /Email status\s*Confirmed/i.test(await dash(g3)), JSON.stringify([ucBefore, ucAfter]));
  ok("taking over an unconfirmed email account is not counted as a new sign-up", !/gx_new_signup=google/.test(scUC), scUC.slice(0, 200));

  // Google first, then the email form
  const { pg: g4 } = await open();
  await g4.goto(BASE + "/login"); await g4.fill("#email", NEW); await g4.fill("#password", "correct-horse-1");
  await g4.click(SUBMIT); await g4.waitForSelector("main [role=alert]");
  ok("Google-only account + password -> told to use Continue with Google", (await g4.textContent("main [role=alert]")).includes("If you signed up with Google, use Continue with Google"));
  await g4.goto(BASE + "/signup"); await g4.fill("#email", NEW); await g4.fill("#password", "correct-horse-1");
  await g4.click(SUBMIT); await g4.waitForSelector("text=Check your inbox");
  ok("signing up again with a Google account's email creates no second account", (await who(NEW)).count === 1 && (await g4.locator("main").innerText()).includes("use Continue with Google if you signed up with Google"));

  // next is kept on success; an off-site next is ignored
  const { pg: g5 } = await open();
  await toChooser(g5, "/login?next=%2Fpricing"); await choose(g5, NEW);
  await g5.waitForURL("**/pricing", { timeout: 15000 });
  ok("Google sign-in returns to next", new URL(g5.url()).pathname === "/pricing", g5.url());
  const { pg: g6 } = await open();
  await toChooser(g6, "/login?next=%2F%2Fevil.com"); await choose(g6, NEW);
  await g6.waitForURL("**/dashboard", { timeout: 15000 });
  ok("Google sign-in with next=//evil.com stays on the site", new URL(g6.url()).host === "localhost:3113" && g6.url().endsWith("/dashboard"), g6.url());

  // bad codes and callbacks that cannot finish
  const { pg: g7 } = await open();
  await toChooser(g7, "/login?next=%2Fpricing");
  await g7.goto(BASE + "/auth/callback?code=00000000-dead-4bad-8bad-000000000000&flow=google&next=%2Fpricing");
  await g7.waitForURL("**/login?**", { timeout: 15000 });
  const bu = new URL(g7.url());
  ok("bad or used Google code -> plain message, next kept", bu.searchParams.get("error") === "google_expired" && bu.searchParams.get("next") === "/pricing" && (await g7.locator("main").innerText()).includes("took too long or was already used"), g7.url());
  const { pg: g8 } = await open();
  await g8.goto(BASE + "/auth/callback?code=abc&flow=google");
  ok("Google callback in a browser that did not start it -> plain message", new URL(g8.url()).searchParams.get("error") === "google_other_browser" && (await g8.locator("main").innerText()).includes("same browser"), g8.url());
  await g8.goto(BASE + "/auth/callback?flow=google");
  ok("Google callback without a code -> plain message", new URL(g8.url()).searchParams.get("error") === "google_failed" && (await g8.locator("main").innerText()).includes("Google sign-in didn't work"), g8.url());

  // Google first, then a password: the account adds one and can then use either way in
  await g6.goto(BASE + "/reset-password");
  await g6.fill("#password", "correct-horse-1"); await g6.click("form:has(#password) button[type=submit]");
  await g6.waitForURL("**/dashboard?password=updated", { timeout: 15000 });
  const main6 = await dash(g6);
  ok("Google account that set a password: both ways in listed, Change password offered", main6.includes("You sign in with email and password or Google.") && (await g6.locator("a", { hasText: "Change password" }).count()) === 1, main6.slice(0, 200));
  const { pg: g9 } = await open();
  await g9.goto(BASE + "/login"); await g9.fill("#email", NEW); await g9.fill("#password", "correct-horse-1");
  await g9.click(SUBMIT); await g9.waitForURL("**/dashboard", { timeout: 15000 });
  ok("...and its password sign-in opens the same account", (await who(NEW)).id === u1.id && (await dash(g9)).includes(NEW));

  ok("no runtime page errors in the Google flows", pageErrors.length === 0, pageErrors.join(" | ").slice(0, 300));
  for (const c of contexts) await c.close();
}

// ---------- billing: nothing is configured in this environment, so checkout must be unavailable
{
  const opt = await (await fetch(BASE + "/api/billing/options")).json();
  ok("billing options: no provider available when unconfigured", opt.crypto.available === false && opt.earlyBird.state === "off", JSON.stringify(opt).slice(0, 200));
  ok("billing options expose no keys, price ids or counts", !/pri_|apikey|secret|email|user_id/i.test(JSON.stringify(opt)));
  for (const path of ["/api/billing/crypto/checkout"]) {
    const r = await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product: "PRO_LIFETIME", price: 1 }) });
    ok(`${path} refuses signed-out requests`, r.status === 401 || r.status === 403, String(r.status));
  }
  const ro = await fetch(BASE + "/api/billing/orders/00000000-0000-4000-8000-000000000001");
  ok("order status requires a session", ro.status === 401, String(ro.status));
  for (const [path, header] of [["/api/webhooks/nowpayments", "x-nowpayments-sig"]]) {
    const none = await fetch(BASE + path, { method: "POST", body: JSON.stringify({ event_type: "transaction.completed" }) });
    const bad = await fetch(BASE + path, { method: "POST", headers: { [header]: "ts=1;h1=deadbeef" }, body: JSON.stringify({ event_type: "transaction.completed" }) });
    ok(`${path} rejects unsigned and badly signed requests`, [400, 401, 503].includes(none.status) && [400, 401, 503].includes(bad.status), `${none.status}/${bad.status}`);
  }

  // signed-out visitor: pricing buttons are disabled, no payment UI, no remaining-slot numbers
  const bp = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await bp.goto(BASE + "/pricing", { waitUntil: "networkidle" });
  const soon = await bp.locator("button:has-text('Currently unavailable')").count();
  ok("pricing: paid plans show disabled 'Currently unavailable' while unconfigured", soon >= 3 && (await bp.locator("a:has-text('Pay with crypto')").count()) === 0, String(soon));
  ok("pricing: 'Currently unavailable' buttons are disabled", await bp.locator("button:has-text('Currently unavailable')").evaluateAll((els) => els.every((e) => e.disabled)));
  const priceText = await bp.locator("main").innerText();
  ok("pricing shows fixed prices", ["$2.99", "$19.99", "$59.99"].every((x) => priceText.includes(x)) && !priceText.includes("$0.99"));
  ok("pricing never shows a remaining-slots number", !/\b\d+\s*(slots?|spots?|left|remaining)\b/i.test(priceText));
  await bp.close();

  // Checkout flow with mocked billing endpoints: pricing -> /checkout invoice page -> NOWPayments invoice -> /checkout/{id} status
  const mctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const mp = await mctx.newPage();
  const merrs = []; mp.on("pageerror", (e) => merrs.push(String(e)));
  const ORDER = "00000000-0000-4000-8000-0000000000aa";
  const options = { crypto: { available: true, environment: "sandbox", products: ["PRO_MONTHLY", "PRO_LIFETIME"], prepaid: true }, earlyBird: { state: "off", total: 100, remaining: null } };
  let orderState = { product: "PRO_MONTHLY", status: "pending", paymentStatus: null, providerStatus: null };
  let checkoutBody = null;
  let checkoutReply = { status: 200, json: { orderId: ORDER, invoiceUrl: "https://nowpayments.io/payment/?iid=4522625843" } };
  await mctx.route("**/api/billing/options", (r) => r.fulfill({ json: options }));
  await mctx.route("**/api/billing/crypto/checkout", async (r) => { checkoutBody = r.request().postDataJSON(); await r.fulfill(checkoutReply); });
  await mctx.route("**/api/billing/orders/*", (r) => r.fulfill({ json: orderState }));
  await mctx.route("https://nowpayments.io/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>NOWPayments invoice</title><h1>NOWPayments invoice</h1>" }));

  await mp.goto(BASE + "/pricing", { waitUntil: "networkidle" });
  ok("mocked: crypto config shows 'Pay with crypto' and test-mode notice", (await mp.locator("a:has-text('Pay with crypto')").count()) >= 1 && (await mp.locator("text=Test mode: no real charges").count()) >= 1);
  ok("no card payment option exists; Paddle routes are gone", (await mp.locator("text=Pay by card").count()) === 0 && (await fetch(BASE + "/api/webhooks/paddle", { method: "POST" })).status === 404 && !(await mp.locator("body").innerText()).includes("Paddle"));
  ok("mocked: yearly (not offered) stays 'Currently unavailable'", (await mp.locator("button:has-text('Currently unavailable')").count()) >= 1);
  ok("pricing names the accepted coins (ETH, BNB Smart Chain, USDC on Base), not USDT TRC20", /ETH/.test(await mp.locator("main").innerText()) && /USDC on Base/.test(await mp.locator("main").innerText()) && !/TRC20/i.test(await mp.locator("main").innerText()));
  ok("pricing shows the coin logos, and no card brands while card payments are not live",
    (await mp.locator("[data-testid=coin-logos] img").count()) === 4 && (await mp.locator("[data-testid=card-brands]").count()) === 0);
  await mctx.unroute("**/api/billing/options");
  await mctx.route("**/api/billing/options", (r) => r.fulfill({ json: { ...options, card: { available: true, products: ["PRO_MONTHLY", "PRO_YEARLY", "PRO_LIFETIME"] } } }));
  await mp.goto(BASE + "/pricing", { waitUntil: "networkidle" });
  ok("live card + crypto: the plan button says 'Pay with Card/Crypto'; card only: 'Pay with card'",
    (await mp.locator("a:text-is('Pay with Card/Crypto')").count()) >= 2 && (await mp.locator("a:text-is('Pay with card')").count()) >= 1 && (await mp.locator("button:has-text('Currently unavailable')").count()) === 0);
  await mctx.unroute("**/api/billing/options");
  await mctx.route("**/api/billing/options", (r) => r.fulfill({ json: options }));
  await mp.goto(BASE + "/pricing", { waitUntil: "networkidle" });

  // signed out -> login -> back to the invoice page
  await mp.locator("a:has-text('Pay with crypto')").first().click();
  await mp.waitForURL("**/login?next=*");
  ok("checkout requires login and remembers the plan", decodeURIComponent(mp.url()).includes("next=/checkout?plan=PRO_MONTHLY"), mp.url());
  await mp.fill("#email", "demo@example.com"); await mp.fill("#password", "correct-horse-1");
  await mp.click(SUBMIT);
  await mp.waitForURL("**/checkout?plan=PRO_MONTHLY", { timeout: 15000 });
  const inv = await mp.locator("main").innerText();
  ok("invoice page shows plan, server price and prepaid term", /monthly/i.test(inv) && inv.includes("$2.99") && /30 days of Premium, prepaid/.test(inv), inv.slice(0, 300));
  ok("invoice page explains the customer picks the coin on the next page", /choose the cryptocurrency/i.test(inv) && /do not renew automatically/i.test(inv));
  ok("Freemius in sandbox: no card checkout for a non-admin (crypto only, unchanged)", (await mp.locator("[data-testid=card-checkout]").count()) === 0 && !/Pay by card|Freemius/.test(inv));
  ok("checkout shows the accepted coins (ETH, USDT BEP20, BNB Smart Chain, USDC Base) with their logos, and keeps the Telegram help while crypto is the only option",
    (await mp.locator("[data-testid=coin-logos] img").count()) === 4 && (await mp.locator("[data-testid=card-brands]").count()) === 0 && /USDT \(BEP20\)/.test(inv) && /USDC \(Base\)/.test(inv) && /USDC on Base/.test(inv) &&
      (await mp.locator("[data-testid=coin-logos] img[alt='USD Coin (USDC) on Base']").count()) === 1 && /Message us on Telegram/.test(inv));
  await mp.click("button:has-text('Continue to payment')");
  await mp.waitForURL("https://nowpayments.io/**", { timeout: 15000 });
  ok("continue -> browser goes to the NOWPayments hosted invoice", mp.url().startsWith("https://nowpayments.io/payment/?iid="), mp.url());
  ok("client sent only the product (no coin, price or amount)", JSON.stringify(checkoutBody) === JSON.stringify({ product: "PRO_MONTHLY" }), JSON.stringify(checkoutBody));

  // provider error on the invoice page
  checkoutReply = { status: 502, json: { error: { code: "provider_error", message: "Could not start crypto checkout. Please try again. (ref: 400)" } } };
  await mp.goto(BASE + "/checkout?plan=PRO_LIFETIME", { waitUntil: "networkidle" });
  { const t = await mp.locator("main").innerText(); ok("lifetime invoice applies the server's early-bird price: $59.99 struck, $29.99 charged", (await mp.locator("main s", { hasText: "$59.99" }).count()) === 1 && /\$29\.99\s*USD/.test(t) && /Early-bird price applied/.test(t) && /one-time payment/i.test(t), t.slice(0, 300)); }
  await mp.click("button:has-text('Continue to payment')");
  ok("provider error is shown with its reference and the button is usable again", await mp.locator("text=(ref: 400)").waitFor({ timeout: 10000 }).then(() => true, () => false) && (await mp.locator("button:has-text('Continue to payment')").isEnabled()));
  await mp.goto(BASE + "/checkout?plan=NOT_A_PLAN");
  ok("unknown plan -> pricing", mp.url().endsWith("/pricing"), mp.url());

  // status page (NOWPayments success_url): only the server's 'fulfilled' shows success
  const statusAt = async (state, path = `/checkout/${ORDER}`) => { orderState = { product: "PRO_MONTHLY", paymentStatus: null, ...state }; await mp.goto(BASE + path, { waitUntil: "networkidle" }); return mp.locator("main"); };
  const seen = async (text) => mp.locator(`text=${text}`).first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  await statusAt({ status: "pending", providerStatus: null });
  ok("status: waiting for payment, no success claim", (await seen("Waiting for your payment")) && !(await mp.locator("text=Payment confirmed").count()));
  await statusAt({ status: "pending", providerStatus: "partially_paid" });
  ok("status: partial payment is NOT active", (await seen("Partial payment received")) && /not active until the full amount/i.test(await mp.locator("main").innerText()));
  await statusAt({ status: "pending", providerStatus: "confirming" });
  ok("status: confirming shown without granting", (await seen("Payment detected")) && !(await mp.locator("text=Payment confirmed").count()));
  orderState = { ...orderState, status: "fulfilled", providerStatus: "finished" };
  ok("status: page updates by itself to 'Payment confirmed' once the server says fulfilled", await seen("Payment confirmed"));
  await statusAt({ status: "expired", providerStatus: "expired" });
  ok("status: expired order explained, with a new-payment link", (await seen("Payment window expired")) && (await mp.locator("a:has-text('Start a new payment')").count()) === 1);
  await statusAt({ status: "pending", providerStatus: null }, `/checkout/${ORDER}?canceled=1`);
  ok("status: canceled invoice explained", await seen("Payment not finished"));
  await statusAt({ status: "refund_required", providerStatus: "finished" });
  ok("status: refund-required explained", await seen("Payment received but not activated"));
  ok("no runtime errors in billing UI", merrs.length === 0, merrs.join(" | ").slice(0, 300));

  // lifetime card: early-bird price + progress bar (server-reported numbers)
  const card = (st) => ({ json: { ...options, crypto: { ...options.crypto, products: ["PRO_MONTHLY", "PRO_YEARLY", "PRO_LIFETIME"] }, earlyBird: st } });
  const life = () => mp.locator("li:has(h3:has-text('Premium Lifetime'))");
  const setBird = async (st) => { await mctx.unroute("**/api/billing/options"); await mctx.route("**/api/billing/options", (r) => r.fulfill(card(st))); await mp.goto(BASE + "/pricing", { waitUntil: "networkidle" }); await mp.waitForTimeout(400); };

  await setBird({ state: "available", total: 100, remaining: 63 });
  let lt = await life().innerText();
  ok("lifetime card: regular $59.99 is struck through and $29.99 is the price", (await life().locator("s", { hasText: "$59.99" }).count()) === 1 && lt.includes("$29.99"), lt.slice(0, 200));
  ok("lifetime card: names the first-100 early bird and the real spots left", /first 100 buyers/i.test(lt) && /63 of 100 spots left/.test(lt) && /then \$59\.99/.test(lt));
  const bar = life().locator('[role=progressbar]');
  ok("lifetime card: progress bar shows 37 of 100 claimed", (await bar.getAttribute("aria-valuenow")) === "37" && (await bar.getAttribute("aria-valuemax")) === "100" && /37%/.test(await bar.locator("div").getAttribute("style")));
  ok("no separate early-adopter section or $0.99 price anywhere", (await mp.locator("h3:has-text('Early Adopter')").count()) === 0 && !(await mp.locator("main").innerText()).includes("$0.99"));

  await setBird({ state: "available", total: 100, remaining: 1 });
  ok("last spot: '1 of 100 spots left'", /1 of 100 spots left/.test(await life().innerText()));
  await setBird({ state: "available", total: 100, remaining: null });
  lt = await life().innerText();
  ok("counter unreadable: price still shown, no invented number or bar", lt.includes("$29.99") && (await life().locator("[role=progressbar]").count()) === 0 && !/spots left/.test(lt));
  await setBird({ state: "temporarily_unavailable", total: 100, remaining: 10 });
  lt = await life().innerText();
  ok("all spots reserved: regular price with an explanation, no strike-through", /\$59\.99/.test(lt) && (await life().locator("s").count()) === 0 && /reserved by people checking out/.test(lt));
  for (const st of [{ state: "sold_out", total: 100, remaining: 0 }, { state: "off", total: 100, remaining: null }]) {
    await setBird(st);
    lt = await life().innerText();
    ok(`early bird '${st.state}': only the regular $59.99 is shown`, lt.includes("$59.99") && !lt.includes("$29.99") && (await life().locator("[role=progressbar]").count()) === 0);
  }
  await mctx.close();
}

// ---------- admin dashboard: access control, Premium gifts, early-bird editor
{
  const signIn = async (ctx, email) => { const pg = await ctx.newPage(); await pg.goto(BASE + "/login"); await pg.fill("#email", email); await pg.fill("#password", "correct-horse-1"); await pg.click(SUBMIT); await pg.waitForURL("**/dashboard", { timeout: 15000 }); return pg; };
  const uctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const up = await signIn(uctx, "demo@example.com");
  ok("non-admin: no Admin link on the dashboard", (await up.locator('a[href="/admin"]').count()) === 0);
  const r404 = await up.goto(BASE + "/admin");
  ok("non-admin: /admin is a 404", r404.status() === 404, String(r404.status()));
  const apiNo = await up.evaluate(async () => [(await fetch("/api/admin/users?email=demo@example.com")).status, (await fetch("/api/admin/users/export")).status, (await fetch("/api/admin/newsletter/export")).status, (await fetch("/api/admin/gifts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId: "00000000-0000-4000-8000-000000000001", duration: "lifetime" }) })).status, (await fetch("/api/admin/early-bird", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ remaining: 100, enabled: true }) })).status]);
  ok("non-admin: every admin API answers 404 (incl. self-granting)", apiNo.every((x) => x === 404), JSON.stringify(apiNo));

  const actx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const ap = await signIn(actx, "admin@example.com");
  const aerrs = []; ap.on("pageerror", (e) => aerrs.push(String(e)));
  ok("admin: Admin link on the dashboard", await ap.locator('a[href="/admin"]').first().waitFor({ timeout: 10000 }).then(() => true, () => false), (await ap.locator("nav").first().innerText()).replace(/\s+/g, " "));
  await ap.goto(BASE + "/checkout?plan=PRO_MONTHLY", { waitUntil: "networkidle" });
  const cardBox = ap.locator("[data-testid=card-checkout]");
  const cardText = (await cardBox.count()) ? await cardBox.innerText() : "";
  ok("Freemius in sandbox: an admin sees card checkout, marked test mode, renewing until canceled",
    /Pay by card/.test(cardText) && /Test mode/.test(cardText) && /Renews automatically every month until you cancel/.test(cardText) && /merchant of record/.test(cardText), cardText.slice(0, 300));
  ok("admin checkout page offers both: card and crypto", (await ap.locator("button:has-text('Pay by card')").count()) === 1 && (await ap.locator("button:has-text('Pay with crypto')").count()) === 1);
  ok("card section shows the card brands Freemius accepts; the crypto section its coins; no Telegram fallback next to card checkout",
    (await ap.locator("[data-testid=card-checkout] [data-testid=card-brands] img").count()) === 6 &&
    (await ap.locator("[data-testid=card-brands] img[alt='Visa logo']").count()) === 1 && (await ap.locator("[data-testid=card-brands] img[alt='Mastercard logo']").count()) === 1 &&
    (await ap.locator("[data-testid=coin-logos] img").count()) === 4 && !/Message us on Telegram/.test(await ap.locator("main").innerText()));
  const logo = await ap.request.get(BASE + "/payment-logos/visa.svg");
  ok("payment logos are served as static SVG files", logo.status() === 200 && /image\/svg\+xml/.test(logo.headers()["content-type"] ?? ""), logo.headers()["content-type"]);
  const csp = (await ap.request.get(BASE + "/")).headers()["content-security-policy"] ?? "";
  ok("CSP allows the Freemius checkout overlay frame and nothing else new", /frame-src [^;]*https:\/\/checkout\.freemius\.com/.test(csp) && !/script-src [^;]*freemius/.test(csp), csp.slice(0, 200));
  const pricing = await (await ap.request.get(BASE + "/pricing")).text();
  ok("public wording stays crypto-only while Freemius is in sandbox", !/Freemius|Pay by card/.test(pricing) && /Premium is paid in crypto via NOWPayments/.test(pricing));
  await ap.goto(BASE + "/admin");
  const at = await ap.locator("main").innerText();
  ok("admin overview: numbers, newest users and actions; gifts, invoices, X accounts and the early bird moved to their own pages",
    /Newest users/.test(at) && !/Gift extra X account slots|Inventory history|Find a user's X accounts|GX-20261018/.test(at) && (await ap.locator("nav[aria-label='Admin sections'] a").count()) === 9, at.replace(/\s+/g, " ").slice(0, 200));
  for (const [path, title] of [["/admin/gifts", "Gifts"], ["/admin/x-accounts", "X accounts"], ["/admin/early-bird", "Early bird"], ["/admin/payments", "Payments"]]) {
    await ap.goto(BASE + "/admin");
    await ap.locator(`nav[aria-label='Admin sections'] a:has-text('${title}')`).click();
    await ap.waitForURL(`**${path}`);
    ok(`admin tab '${title}' opens ${path} and is marked current`, (await ap.locator("nav[aria-label='Admin sections'] a[aria-current=page]").innerText()) === title);
  }
  await ap.goto(BASE + "/admin/early-bird");
  const stats = await ap.locator("[data-testid=early-bird-stats]").innerText();
  ok("early bird stats: $59.99 / $29.99 / allocation 100 / 37 sold / 63 remaining / enabled", ["$59.99", "$29.99"].every((x) => stats.includes(x)) && /allocation\s*100/i.test(stats) && /purchases\s*37/i.test(stats) && /remaining\s*63/i.test(stats) && /enabled/i.test(stats), stats.replace(/\s+/g, " "));

  await ap.goto(BASE + "/admin/gifts");
  ok("gifts page: both grant forms, a summary and the history button", (await ap.locator("[data-testid=gift-history-link]").count()) === 1 && (await ap.locator("[data-testid=gift-summary] li").count()) === 4 && (await ap.locator("#slot-gifts").innerText()).includes("Gift extra X account slots") && (await ap.locator("[data-testid=gift-row]").count()) === 0);
  await ap.fill("#gift_email", "demo@example.com");
  await ap.click("button:has-text('Find user')");
  await ap.locator("text=Recipient: demo@example.com").waitFor({ timeout: 10000 });
  await ap.locator("[data-testid=gift-grant] label", { hasText: "Lifetime" }).click();
  await ap.fill("#gift_reason", "Beta tester thank-you");
  await ap.click("button:has-text('Grant Premium')");
  await ap.click("button:has-text('Confirm grant')");
  await ap.locator("text=Premium gifted to demo@example.com").waitFor({ timeout: 10000 });
  await ap.click("a:has-text('View in gift history')");
  await ap.waitForURL("**/admin/gifts/history?tab=premium");
  await ap.locator("[data-testid=gift-row]", { hasText: "demo@example.com" }).waitFor({ timeout: 10000 });
  const row = await ap.locator("[data-testid=gift-row]").first().innerText();
  ok("gift granted: recipient, lifetime, admin, reason, active", /demo@example\.com/.test(row) && /Lifetime/.test(row) && /admin@example\.com/.test(row) && /Beta tester/.test(row) && /Active/.test(row), row.replace(/\s+/g, " "));
  ok("gift history: the running gift links to the recipient's admin page", (await ap.locator("[data-testid=gift-row] a[href^='/admin/users/']", { hasText: "demo@example.com" }).count()) === 1);
  await ap.goto(BASE + "/admin/gifts/history?tab=activity");
  ok("gift activity log records the grant", /Premium\s*grant\s+Lifetime for demo@example\.com by admin@example\.com/.test(await ap.locator("[aria-label='Gift activity log']").innerText()));
  const entGift = await up.evaluate(async () => (await fetch("/api/entitlement")).json());
  ok("recipient's entitlement API recognises the gift", entGift.plan === "PRO_LIFETIME" && entGift.source === "subscription" && entGift.isPremium === true && entGift.gift?.lifetime === true && entGift.gift?.effective === true, JSON.stringify(entGift).slice(0, 160));

  await ap.goto(BASE + "/admin/gifts/history?tab=premium");
  await ap.locator("[data-testid=gift-row]").first().locator("button:has-text('Revoke')").click();
  await ap.click("button:has-text('Confirm revoke')");
  await ap.locator("[data-testid=gift-row]", { hasText: "demo@example.com" }).waitFor({ state: "detached", timeout: 10000 });
  await ap.goto(BASE + "/admin/gifts/history?tab=revoked");
  const rv = await ap.locator("[aria-label='Revoked gifts']").innerText();
  ok("revoked Premium gift moves to the Revoked tab, with who revoked it", /Premium/.test(rv) && /demo@example\.com/.test(rv) && /Lifetime/.test(rv) && /Revoked .* by admin@example\.com/.test(rv), rv.replace(/\s+/g, " ").slice(0, 200));
  const entAfter = await up.evaluate(async () => (await fetch("/api/entitlement")).json());
  ok("revoking the gift returns the user to their own plan (trial kept)", entAfter.plan === "TRIAL" && entAfter.gift === null, entAfter.plan);

  // Gift extra X account slots (gifts page; the list and the log are on the history page)
  await ap.goto(BASE + "/admin/gifts");
  ok("admin page: slot gift section", (await ap.locator("#slot-gifts").innerText()).includes("Gift extra X account slots"));
  const slotsBefore = await up.evaluate(async () => (await fetch("/api/entitlement")).json());
  await ap.fill("#slot_gift_email", "demo@example.com");
  await ap.click("form:has(#slot_gift_email) button:has-text('Find user')");
  await ap.locator("[data-testid=slot-gift-grant]").waitFor({ timeout: 10000 });
  await ap.locator("[data-testid=slot-gift-grant] button", { hasText: /^3$/ }).click();
  await ap.fill("#slot_gift_reason", "Agency pilot");
  await ap.click("button:has-text('Gift slots')");
  await ap.click("button:has-text('Confirm gift')");
  await ap.locator("text=Gifted 3 extra X account slots to demo@example.com").waitFor({ timeout: 10000 });
  await ap.goto(BASE + "/admin/gifts/history?tab=slots");
  await ap.locator("[data-testid=slot-gift-row]", { hasText: "demo@example.com" }).waitFor({ timeout: 10000 });
  const srow = await ap.locator("[data-testid=slot-gift-row]").first().innerText();
  ok("slot gift granted: recipient, 3 slots, admin, reason, active", /demo@example\.com/.test(srow) && /3 extra X account slots/.test(srow) && /admin@example\.com/.test(srow) && /Agency pilot/.test(srow) && /Active/.test(srow), srow.replace(/\s+/g, " "));
  await ap.goto(BASE + "/admin/gifts/history?tab=activity");
  ok("slot gift log records the grant", /Slots\s*grant\s+3 extra X account slots for demo@example\.com by admin@example\.com/.test(await ap.locator("[aria-label='Gift activity log']").innerText()));
  const slotsAfter = await up.evaluate(async () => (await fetch("/api/entitlement")).json());
  ok("recipient's entitlement counts the gifted slots", slotsAfter.giftedExtraSlots === 3 && slotsAfter.allowedAccountSlots === slotsBefore.allowedAccountSlots + 3, JSON.stringify({ before: slotsBefore.allowedAccountSlots, after: slotsAfter.allowedAccountSlots, gifted: slotsAfter.giftedExtraSlots }));
  await ap.goto(BASE + "/admin/gifts/history?tab=slots");
  await ap.locator("[data-testid=slot-gift-row]").first().locator("button:has-text('Revoke')").click();
  await ap.click("[data-testid=slot-gift-row] button:has-text('Confirm revoke')");
  await ap.locator("[data-testid=slot-gift-row]", { hasText: "demo@example.com" }).waitFor({ state: "detached", timeout: 10000 });
  const slotsRevoked = await up.evaluate(async () => (await fetch("/api/entitlement")).json());
  await ap.goto(BASE + "/admin/gifts/history?tab=revoked&q=DEMO@");
  ok("gift history: the Revoked tab lists both kinds and filters by recipient email", (await ap.locator("[data-testid=revoked-row]").count()) === 2 && (await ap.locator("[data-testid=revoked-row]", { hasText: "3 extra X account slots" }).count()) === 1);
  await ap.goto(BASE + "/admin/gifts/history?tab=revoked&q=nobody-matches");
  ok("gift history: a filter with no match says so", (await ap.locator("[data-testid=revoked-row]").count()) === 0 && /No revoked gifts match/.test(await ap.locator("main").innerText()));
  ok("revoking the slot gift lowers the limit back, linked accounts untouched", slotsRevoked.giftedExtraSlots === 0 && slotsRevoked.allowedAccountSlots === slotsBefore.allowedAccountSlots && slotsRevoked.usedAccountSlots === slotsBefore.usedAccountSlots, JSON.stringify(slotsRevoked).slice(0, 200));

  // X Accounts: change a user's linked username
  await ap.goto(BASE + "/admin/x-accounts");
  await ap.fill("#xadmin_email", "demo@example.com");
  await ap.click("form:has(#xadmin_email) button:has-text('Find user')");
  await ap.locator("[data-testid=admin-binding]", { hasText: "@Demo_User" }).waitFor({ timeout: 10000 });
  await ap.locator("[data-testid=admin-binding]", { hasText: "@Demo_User" }).locator("button:has-text('Change username')").click();
  await ap.fill("[aria-label='New X username']", "@Demo_Fixed");
  ok("x accounts admin: a reason is required before saving", await ap.locator("button:has-text('Confirm: change to @Demo_Fixed')").isDisabled());
  await ap.fill("[data-testid=admin-binding] [aria-label='Reason']", "Ticket 42: spelling fix");
  await ap.click("button:has-text('Confirm: change to @Demo_Fixed')");
  await ap.locator("text=@Demo_User was changed to @Demo_Fixed").waitFor({ timeout: 10000 });
  // The history panel refreshes after the success message: wait for the new row instead of reading it at once.
  await ap.locator("[aria-label='X account history']", { hasText: "linked @Demo_Fixed by support:" }).waitFor({ timeout: 10000 }).catch(() => {});
  const xh =await ap.locator("[aria-label='X account history']").innerText();
  ok("x accounts admin: change saved and audited with the admin and reason", /linked @Demo_Fixed by support:admin@example\.com/.test(xh) && /released @Demo_User by support:admin@example\.com/.test(xh) && /Ticket 42/.test(xh), xh.slice(0, 200));
  const entX = await up.evaluate(async () => (await fetch("/api/entitlement")).json());
  ok("x accounts admin: the user's entitlement shows the corrected username", JSON.stringify(entX.linkedXAccounts).includes("demo_fixed") && !JSON.stringify(entX.linkedXAccounts).includes("\"demo_user\""), JSON.stringify(entX.linkedXAccounts));
  await ap.locator("[data-testid=admin-binding]", { hasText: "@Second_Acct" }).locator("button:has-text('Change username')").click();
  await ap.fill("[aria-label='New X username']", "demo_fixed");
  await ap.fill("[data-testid=admin-binding] [aria-label='Reason']", "Ticket 43: try a taken name");
  await ap.click("button:has-text('Confirm: change to @demo_fixed')");
  await ap.locator("text=This X username is already linked to another GrowX account.").waitFor({ timeout: 10000 });
  ok("x accounts admin: a name already linked is refused", true);

  await ap.goto(BASE + "/admin/early-bird");
  await ap.fill("#eb_remaining", "-1");
  ok("early bird: invalid remaining cannot be submitted", await ap.locator("button:has-text('Review change')").isDisabled());
  await ap.fill("#eb_remaining", "10");
  await ap.fill("#eb_reason", "Slow down the promo");
  await ap.click("button:has-text('Review change')");
  ok("early bird: confirmation shows old and new values", /Remaining 63 → 10/.test(await ap.locator("[data-testid=early-bird-editor]").innerText()));
  await ap.click("button:has-text('Confirm and save')");
  await ap.locator("[aria-label='Inventory history']").waitFor({ timeout: 10000 });
  const hist = await ap.locator("[aria-label='Inventory history']").innerText();
  ok("early bird: saved, audited with admin, previous/new value and reason", /admin@example\.com/.test(hist) && /remaining 63 → 10/.test(hist) && /Slow down the promo/.test(hist), hist.slice(0, 200));
  ok("early bird: stats show the new remaining count", /remaining\s*10/i.test(await ap.locator("[data-testid=early-bird-stats]").innerText()));
  // invoices: listed for the admin, linked from the buyer's dashboard, printable, private to the buyer (and admins)
  await ap.goto(BASE + "/admin/payments");
  ok("admin: invoice history lists confirmed payments (on the payments page)", /GX-20261018-EEEEEEEE/.test(await ap.locator("[aria-label='Invoices']").innerText()));
  await ap.goto(BASE + "/dashboard");
  await ap.locator("[data-testid=invoice-link]").first().waitFor({ timeout: 10000 });
  ok("dashboard: paid payment links its invoice", /Invoice GX-20261018-EEEEEEEE/.test(await ap.locator("[data-testid=invoice-link]").first().innerText()));
  await ap.locator("[data-testid=invoice-link]").first().click();
  await ap.locator("[data-testid=invoice]").waitFor({ timeout: 10000 });
  const inv = await ap.locator("[data-testid=invoice]").innerText();
  await ap.locator("[data-testid=invoice]").screenshot({ path: OUT + "shot-invoice.png" });
  ok("invoice: number, PAID, seller, bill-to, product, amount, dates, method, refund info, terms, logo",
    /GX-20261018-EEEEEEEE/.test(inv) && /PAID/.test(inv) && /Shahriar Ahmed Tushar/.test(inv) && /Founder, GrowX/i.test(inv) && /Unique Labs/.test(inv) && !/Co-founder/i.test(inv) && /GrowX, a Product of Unique Labs\./.test(inv) && /Rajshahi, Bangladesh 6205/i.test(inv) &&
    /admin@example\.com/.test(inv) && /Premium Lifetime \(Early Bird\)/.test(inv) && /29\.99 USD/.test(inv) && /Paid in full/.test(inv) && /Never \(lifetime\)/.test(inv) &&
    /NOWPayments · USD/.test(inv) && !/crypto/i.test(inv) && /support@growxapp\.org/.test(inv) && /Refunds can be requested within 14 days/.test(inv) && /Terms and conditions/i.test(inv) &&
    (await ap.locator("[data-testid=invoice] img[alt='GrowX']").count()) === 1, inv.slice(0, 300).replace(/\s+/g, " "));
  const pdf = await ap.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
  writeFileSync(OUT + "invoice.pdf", pdf);
  const pdfPages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok("invoice: Save as PDF gives exactly one A4 page", pdfPages === 1, `${pdfPages} pages`);
  const other404 = await up.goto(BASE + "/invoices/eeeeeeee-0000-4000-8000-000000000001");
  ok("invoice: another (non-admin) user gets 404", other404.status() === 404, String(other404.status()));
  // ---- admin console: overview, users directory, user page, account controls, payments, audit log
  await ap.goto(BASE + "/admin");
  ok("admin console: overview statistics and section tabs", /users/i.test(await ap.locator("[data-testid=admin-stats]").innerText()) && (await ap.locator("nav[aria-label='Admin sections'] a").count()) === 9);
  const consoleNo = [];
  for (const path of ["/admin/users", "/admin/payments", "/admin/audit", "/admin/gifts", "/admin/gifts/history", "/admin/x-accounts", "/admin/early-bird", "/admin/withdrawals", "/admin/referrals", "/admin/users/00000000-0000-4000-8000-000000000001"]) consoleNo.push((await up.goto(BASE + path)).status());
  consoleNo.push(await up.evaluate(async () => (await fetch("/api/admin/users/00000000-0000-4000-8000-000000000001/actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "suspend", reason: "not an admin" }) })).status));
  ok("non-admin: console pages and the account action API answer 404", consoleNo.every((x) => x === 404), JSON.stringify(consoleNo));
  await ap.goto(BASE + "/admin/users?q=support-target");
  const ut = await ap.locator("[data-testid=user-table]").innerText();
  ok("admin console: search finds the user", (await ap.locator("[data-testid=user-table] tbody tr").count()) === 1 && /support-target@example\.com/.test(ut) && /Unconfirmed/.test(ut), ut.replace(/\s+/g, " ").slice(0, 200));
  ok("admin console: the users table shows the country beside the user", /country/i.test(await ap.locator("[data-testid=user-table] thead").innerText()) && /Bangladesh/.test(await ap.locator("[data-testid=user-table] tbody tr").first().innerText()));
  await ap.goto(BASE + "/admin/users");
  ok("admin console: users without a recorded country say so", /Not recorded/.test(await ap.locator("[data-testid=user-table] tbody").innerText()) && (await ap.locator("[data-testid=user-table] [data-testid=user-country]").count()) === 1);
  const exported = async () => {
    const [file] = await Promise.all([ap.waitForEvent("download"), ap.click("[data-testid=export-emails]")]);
    return { name: file.suggestedFilename(), lines: readFileSync(await file.path(), "utf8").trimEnd().split("\r\n") };
  };
  const everyone = await exported();
  ok("admin console: Export emails downloads a CSV with every user", /^growx-emails-\d{4}-\d\d-\d\d\.csv$/.test(everyone.name) && everyone.lines[0] === "Email,Plan,Confirmed,Joined"
    && everyone.lines.length - 1 === parseInt(await ap.locator("[data-testid=user-count]").innerText()) && everyone.lines.some((l) => /^admin@example\.com,/.test(l)), `${everyone.name}: ${everyone.lines.slice(0, 3).join(" | ")}`);
  await ap.goto(BASE + "/admin/users?q=support-target");
  const found = await exported();
  ok("admin console: after a search, the export has only the users found", found.lines.length === 2 && /^support-target@example\.com,Free,no,\d{4}-\d\d-\d\d$/.test(found.lines[1]), found.lines.join(" | "));

  // The newsletter: the box on the dashboard of someone who sees no coupon banner, and the list of people who ticked it
  const listLine = ap.locator("[data-testid=newsletter-list]");
  const underSearch = await listLine.count();
  await ap.goto(BASE + "/admin/users");
  const before = await listLine.innerText();
  await up.goto(BASE + "/dashboard");
  const box = up.locator("[data-testid=newsletter-box]");
  const tick = up.locator("input[name=marketing_opt_in]");
  const empty = (await tick.count()) === 1 && !(await tick.isChecked()) && !(await box.getByRole("button", { name: "Save" }).isEnabled());
  await tick.check();
  await box.getByRole("button", { name: "Save" }).click();
  await box.getByText("Thanks! We'll send you GrowX tips and offers by email.").waitFor({ timeout: 10000 }).catch(() => {});
  await up.waitForTimeout(800); // the page has refreshed itself by now: the answer must still be there
  const thanks = (await box.count()) ? await box.innerText() : "(no box)";
  await up.reload();
  ok("dashboard: the newsletter box starts empty, says thanks after Save, and is gone on the next visit", empty && /^Thanks!/.test(thanks) && (await box.count()) === 0 && (await tick.count()) === 0, `${empty} | ${thanks}`);
  await ap.goto(BASE + "/admin/users");
  const [list] = await Promise.all([ap.waitForEvent("download"), ap.click("[data-testid=export-newsletter]")]);
  const listed = readFileSync(await list.path(), "utf8");
  ok("admin console: the newsletter list has the person who ticked the box and nobody else", /nobody has ticked/.test(before) && /1 person ticked/.test(await listLine.innerText()) && underSearch === 0
    && /^growx-newsletter-\d{4}-\d\d-\d\d\.csv$/.test(list.suggestedFilename()) && listed === "email\r\ndemo@example.com\r\n", `${before} | ${listed}`);
  await ap.goto(BASE + "/admin/users?q=support-target");
  await ap.click("[data-testid=user-table] a:has-text('support-target@example.com')");
  await ap.waitForURL("**/admin/users/*");
  ok("admin console: the user page shows the country and when it was last seen", /country\s*.*Bangladesh/i.test(await ap.locator("main").innerText()) && /last seen Dec 1, 2026/.test(await ap.locator("main").innerText()));
  const userUrl = ap.url();
  const ud = await ap.locator("main").innerText();
  ok("admin console: user page shows account, plan, gifts, payments, X accounts and history", ["Plan and access", "Premium gifts", "Payments and orders", "Referrals and balance", "X accounts", "Admin history for this user", "Controls"].every((x) => ud.includes(x)));
  const actions = ap.locator("[data-testid=user-actions]");
  const act = async (label, reason, confirm) => {
    await actions.getByRole("button", { name: label, exact: true }).click();
    await actions.getByLabel("Reason").fill(reason);
    await actions.getByRole("button", { name: `${label}…`, exact: true }).click();
    await actions.getByRole("button", { name: `Confirm: ${confirm}` }).click();
    await actions.locator("[role=status]", { hasText: "Recorded in the audit log" }).waitFor({ timeout: 10000 });
  };
  ok("admin console: an action needs a reason before it can be confirmed", await (async () => { await actions.getByRole("button", { name: "Suspend account", exact: true }).click(); const dis = await actions.getByRole("button", { name: "Suspend account…", exact: true }).isDisabled(); await actions.getByRole("button", { name: "Suspend account", exact: true }).click(); return dis; })());
  await act("Confirm email", "Verified by support in a test", "Mark as confirmed");
  await ap.goto(userUrl);
  ok("admin console: email confirmed", !(await ap.locator("main").innerText()).includes("Email not confirmed"));

  const tctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const tp = await signIn(tctx, "support-target@example.com");
  await act("Suspend account", "Spam reports in a test", "Suspend now");
  ok("suspend: the user's open session stops working at once", (await tp.evaluate(async () => (await fetch("/api/entitlement", { cache: "no-store" })).status)) === 401);
  const blocked = await (async () => { const pg = await tctx.newPage(); await pg.goto(BASE + "/login"); await pg.fill("#email", "support-target@example.com"); await pg.fill("#password", "correct-horse-1"); await pg.click(SUBMIT); return pg.waitForURL("**/dashboard", { timeout: 4000 }).then(() => false, () => true); })();
  ok("suspend: the user cannot sign in again", blocked);
  await ap.goto(userUrl);
  await act("Lift suspension", "Appeal accepted in a test", "Lift suspension");
  const tp2 = await signIn(tctx, "support-target@example.com");
  ok("unsuspend: the user can sign in again", tp2.url().includes("/dashboard"));
  await ap.goto(userUrl);
  await act("Sign out everywhere", "Shared password in a test", "Sign out now");
  ok("sign out everywhere: the user's session is revoked", (await tp2.evaluate(async () => (await fetch("/api/entitlement", { cache: "no-store" })).status)) === 401);
  await tctx.close();

  await ap.goto(userUrl);
  const uhist = await ap.locator("[aria-label='User admin history']").innerText();
  ok("admin console: the user's history lists every action with the admin and reason", ["Confirmed email", "Suspended", "Unsuspended", "Signed out everywhere"].every((x) => uhist.includes(x)) && /admin@example\.com/.test(uhist) && /Spam reports in a test/.test(uhist), uhist.replace(/\s+/g, " ").slice(0, 300));
  await ap.goto(BASE + "/admin/audit");
  const audit = await ap.locator("[aria-label='Audit log']").innerText();
  ok("admin console: audit log merges account, gift, slot gift, X-account and early-bird changes", /Suspended/.test(audit) && /support-target@example\.com/.test(audit) && /Gift/.test(audit) && /Slot gift/.test(audit) && /3 extra X account slots/.test(audit) && /X account/.test(audit) && /Early bird/.test(audit), audit.replace(/\s+/g, " ").slice(0, 300));
  await ap.goto(BASE + "/admin/payments");
  ok("admin console: payments page lists payments with buyers", /admin@example\.com/.test(await ap.locator("[data-testid=payments-table]").innerText()));

  // ---- deleting an account for good: the typed email, then what is left of it
  const dctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const dp = await signIn(dctx, "support-target@example.com");
  await ap.goto(userUrl);
  const del = ap.locator("[data-testid=delete-account]");
  await del.getByRole("button", { name: "Delete account…" }).click();
  const forever = del.getByRole("button", { name: "Delete forever" });
  const untyped = await forever.isDisabled();
  await del.getByRole("textbox").fill("admin@example.com");
  const wrong = await forever.isDisabled();
  await del.getByRole("textbox").fill("Support-Target@example.com");
  await forever.click();
  await ap.waitForURL("**/admin/users?deleted=1", { timeout: 10000 });
  ok("delete account: only with the account's email typed, then back to the users list", untyped && wrong && /deleted forever/.test(await ap.locator("main").innerText()), `${untyped} ${wrong}`);
  ok("delete account: the person is signed out at once", (await dp.evaluate(async () => (await fetch("/api/entitlement", { cache: "no-store" })).status)) === 401);
  await dp.goto(BASE + "/login"); await dp.fill("#email", "support-target@example.com"); await dp.fill("#password", "correct-horse-1"); await dp.click(SUBMIT);
  ok("delete account: the person cannot sign in again", await dp.waitForURL("**/dashboard", { timeout: 4000 }).then(() => false, () => true));
  await dctx.close();
  const gone = (await ap.goto(userUrl)).status();
  await ap.goto(BASE + "/admin/users?q=support-target");
  ok("delete account: its admin page is gone and the search finds nobody", gone === 404 && /^0 users/.test(await ap.locator("[data-testid=user-count]").innerText()), String(gone));
  await ap.goto(BASE + "/admin/payments");
  const keptRow = ap.locator("[data-testid=payments-table] tr", { hasText: "(deleted account)" });
  ok("delete account: the payment stays, without its buyer", (await keptRow.count()) === 1 && /4\.99 USD/.test(await keptRow.innerText()) && (await keptRow.locator("a[href*='/admin/users/']").count()) === 0 && !/support-target/.test(await ap.locator("main").innerText()));
  await ap.goto(BASE + "/admin/audit");
  const after = await ap.locator("[aria-label='Audit log']").innerText();
  ok("delete account: the audit log has the deletion and its reason, without what was typed before", /Deleted the account and its data · \(deleted account\)/.test(after) && /The user asked for it/.test(after) && !/Spam reports in a test/.test(after), after.replace(/\s+/g, " ").slice(0, 300));
  await ap.goto(BASE + "/admin/users?q=admin@example.com");
  await ap.click("[data-testid=user-table] a:has-text('admin@example.com')");
  await ap.waitForURL("**/admin/users/*");
  ok("delete account: not offered for the administrator's own account", /This is your own account/.test(await ap.locator("main").innerText()) && (await del.count()) === 0);
  ok("admin pages: no runtime errors", aerrs.length === 0, aerrs.join(" | "));
  await uctx.close(); await actx.close();
}

// ---------- affiliate (referral) program (docs/REFERRALS.md 9.4): capture, sign-up with a code, late entry, panels, payouts, admin
{
  const MOCK = "http://localhost:54321";
  const TRON = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"; // the referrer was paid to this address before (no new-address wait)
  const rerrs = [];
  const contexts = [];
  const fresh = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); contexts.push(c); const pg = await c.newPage(); pg.on("pageerror", (e) => rerrs.push(String(e))); return pg; };
  const signIn = async (email) => { const pg = await fresh(); await pg.goto(BASE + "/login"); await pg.fill("#email", email); await pg.fill("#password", "correct-horse-1"); await pg.click(SUBMIT); await pg.waitForURL("**/dashboard**", { timeout: 15000 }); return pg; };
  const mainText = (pg) => pg.locator("main").innerText();
  const ringDays = async (pg) => Number.parseInt((await pg.locator('[role=img][aria-label*="days of Premium left"]').getAttribute("aria-label")) ?? "", 10);
  const gxRef = async (pg) => (await pg.context().cookies()).find((c) => c.name === "gx_ref");

  // /r/CODE and ?ref: the last code that resolves wins; dead, reserved and malformed codes never replace it
  const r1 = await fetch(BASE + "/r/gx7k2q", { redirect: "manual" });
  const c1 = r1.headers.get("set-cookie") ?? "";
  ok("/r/CODE: 307 to /signup?ref=CODE with gx_ref (60 days, HttpOnly), noindex, no-store",
    r1.status === 307 && (r1.headers.get("location") ?? "").endsWith("/signup?ref=GX7K2Q") && /gx_ref=GX7K2Q/.test(c1) && /HttpOnly/i.test(c1) && /Max-Age=5184000/i.test(c1) && /noindex/.test(r1.headers.get("x-robots-tag") ?? "") && /no-store/.test(r1.headers.get("cache-control") ?? ""),
    `${r1.status} ${r1.headers.get("location")} ${c1}`);
  const r2 = await fetch(BASE + "/r/NOPE22", { redirect: "manual" });
  ok("/r/ with an unknown code: 307 to /signup, no cookie", r2.status === 307 && (r2.headers.get("location") ?? "").endsWith("/signup") && !/gx_ref=/.test(r2.headers.get("set-cookie") ?? ""), `${r2.status} ${r2.headers.get("location")}`);
  const r3 = await fetch(BASE + "/r/producthunt", { redirect: "manual" });
  ok("/r/ with a reserved name: 307 to /signup, no cookie", r3.status === 307 && !/gx_ref=/.test(r3.headers.get("set-cookie") ?? ""), String(r3.status));
  ok("robots.txt keeps /r/ out of the index", /Disallow: \/r\//.test(await (await fetch(BASE + "/robots.txt")).text()));

  const sp = await fresh();
  await sp.goto(BASE + "/r/GX7K2Q");
  await sp.waitForURL("**/signup?ref=GX7K2Q");
  ok("/r/ lands on /signup with the code filled in, the normal trial and who earns from the code",
    (await sp.inputValue("#referral_code")) === "GX7K2Q" && (await sp.locator("[data-testid=referral-signup-note]").count()) === 1 && /14-day Premium trial/.test(await mainText(sp)) && /earns a commission if you buy Premium\. Your trial and your price stay the same\./.test(await mainText(sp)) && /The person who invited you will see that you joined/.test(await mainText(sp)),
    (await mainText(sp)).slice(0, 300).replace(/\s+/g, " "));
  ok("the Google form on /signup carries the same code", (await sp.locator("form:has([data-testid=google-sign-in]) input[type=hidden][name=referral_code]").inputValue().catch(() => "")) === "GX7K2Q");
  // the pre-fill marker: an emptied box deletes gx_ref only when it started with a code (docs/REFERRALS.md 5.4)
  ok("the Google form on /signup also says what the box started with", (await sp.locator("form:has([data-testid=google-sign-in]) input[type=hidden][name=referral_prefill]").inputValue().catch(() => "")) === "GX7K2Q");
  await sp.goto(BASE + "/?ref=producthunt");
  await sp.goto(BASE + "/r/NOPE22");
  await sp.goto(BASE + "/pricing?ref=n0!");
  ok("gx_ref keeps GX7K2Q after ?ref=producthunt, /r/NOPE22 and a malformed ?ref", (await gxRef(sp))?.value === "GX7K2Q", JSON.stringify(await gxRef(sp)));
  await sp.goto(BASE + "/signup?ref=NOPE22");
  ok("/signup?ref=NOPE22 with gx_ref GX7K2Q pre-fills GX7K2Q", (await sp.inputValue("#referral_code")) === "GX7K2Q");
  await sp.goto(BASE + "/signup");
  await sp.fill("#referral_code", "NOPE22");
  await sp.fill("#email", "instant-badcode@example.com"); await sp.fill("#password", "correct-horse-1");
  await sp.click(SUBMIT);
  await sp.waitForSelector("#referral_code-error", { timeout: 15000 });
  ok("sign-up with an unknown code: field error, nothing created, code kept for correction",
    /couldn't find that code/i.test(await sp.textContent("#referral_code-error")) && (await sp.inputValue("#referral_code")) === "NOPE22" && (await (await fetch(`${MOCK}/__users?email=instant-badcode@example.com`)).json()).count === 0);

  // sign-up with an accepted code: the normal trial and the one-time notice
  await sp.fill("#referral_code", "gx7k2q");
  await sp.fill("#email", "instant-ref@example.com"); await sp.fill("#password", "correct-horse-1");
  await sp.click(SUBMIT);
  await sp.waitForURL("**/dashboard**", { timeout: 15000 });
  ok("sign-up with a code: redirected with referral=attached", new URL(sp.url()).searchParams.get("referral") === "attached", sp.url());
  await sp.locator("[data-testid=referral-notice]").waitFor({ timeout: 15000 }).catch(() => {});
  ok("sign-up with a code: notice and the normal 14-day trial", /Your referral code was accepted\./.test(await mainText(sp)) && (await ringDays(sp)) === 14, String(await ringDays(sp).catch(() => NaN)));
  ok("sign-up with a code: gx_ref is cleared once the trial started", !(await gxRef(sp)));
  const spLate = await sp.locator("[data-testid=late-entry]").count();
  ok("dashboard: an Earn summary links to /earn instead of the full referral panels", (await sp.locator("[data-testid=earn-summary]").count()) === 1 && (await sp.locator("[data-testid=refer-friends], [data-testid=referral-balance]").count()) === 0 && (await sp.locator("a[href='/earn']:has-text('Open Earn')").count()) === 1);
  const summary = await sp.locator("[data-testid=earn-summary]").innerText().catch(() => "");
  ok("dashboard: the Earn summary shows commission and no Premium days", /10% of what people pay/.test(summary) && /commission earned/i.test(summary) && !/\bdays?\b/i.test(summary), summary.replace(/\s+/g, " "));
  await sp.goto(BASE + "/earn");
  await sp.locator("[data-testid=refer-friends]").waitFor({ timeout: 15000 });
  ok("referred account: no late-entry box, 'You joined with code' shown on Earn", spLate === 0 && (await sp.locator("[data-testid=late-entry]").count()) === 0 && /You joined with code GX7K2Q/.test(await mainText(sp)));
  ok("Earn: the account tab is current and the main nav links to /earn", (await sp.locator("nav[aria-label=Account] a[href='/earn'][aria-current=page]").count()) === 1 && (await sp.locator("nav[aria-label=Main] a[href='/earn']").count()) === 1);

  // late entry: a new account without a code enters one on its dashboard (it credits the referrer; the trial stays as it is)
  const lp = await fresh();
  await lp.goto(BASE + "/signup");
  await lp.fill("#email", "instant-late@example.com"); await lp.fill("#password", "correct-horse-1");
  await lp.click(SUBMIT);
  await lp.waitForURL("**/dashboard**", { timeout: 15000 });
  await lp.locator("[data-testid=late-entry]").waitFor({ timeout: 15000 });
  ok("late entry: the box shows for a new account, with the deadline line", /Have a referral code\?/.test(await lp.locator("[data-testid=late-entry]").innerText()) && /before you link an X account or press Start in the extension/.test(await lp.locator("[data-testid=late-entry]").innerText()) && (await ringDays(lp)) === 14);
  await lp.fill("[data-testid=late-entry] #referral_code", "NOPE22");
  await lp.click("[data-testid=late-entry] button:has-text('Apply code')");
  await lp.locator("[data-testid=late-entry] [role=alert], [data-testid=late-entry] [role=status]").first().waitFor({ timeout: 15000 });
  ok("late entry: an unknown code is refused and stays in the box", /We couldn't find that code\./.test(await lp.locator("[data-testid=late-entry]").innerText()) && (await lp.inputValue("[data-testid=late-entry] #referral_code")) === "NOPE22");
  await lp.fill("[data-testid=late-entry] #referral_code", "gx7k2q");
  await lp.click("[data-testid=late-entry] button:has-text('Apply code')");
  await lp.locator("text=Code saved. The person who invited you gets the credit.").waitFor({ timeout: 15000 }).catch(() => {});
  ok("late entry: code saved, with who gets the credit", /Code saved\. The person who invited you gets the credit\./.test(await lp.locator("[data-testid=late-entry]").innerText()), (await lp.locator("main").innerText()).slice(0, 300).replace(/\s+/g, " "));
  await lp.reload();
  ok("late entry: the trial still has its 14 days and the box is gone", (await ringDays(lp)) === 14 && (await lp.locator("[data-testid=late-entry] form").count()) === 0, String(await ringDays(lp).catch(() => NaN)));
  // a warning from the first activation (?referral=not_found) is no longer true once a late code was accepted
  await lp.goto(BASE + "/dashboard?referral=not_found");
  await lp.locator("[data-testid=earn-summary]").waitFor({ timeout: 15000 }).catch(() => {});
  ok("late entry: a stale 'couldn't find that code' notice is not shown once referred", (await lp.locator("[data-testid=referral-notice]").count()) === 0 && !/couldn't find that referral code/.test(await mainText(lp)));

  // panels for demo@ (no error banner) and noref@ (migration missing: everything hidden)
  const dp = await signIn("demo@example.com");
  await dp.goto(BASE + "/earn");
  await dp.locator("[data-testid=refer-friends]").waitFor({ timeout: 15000 });
  const link = await dp.locator("[data-testid=referral-link]").innerText();
  const share = await dp.locator("a:has-text('Share on X')").getAttribute("href");
  ok("demo@: affiliate link and Balance panels, link on www.growxapp.org/r/, no load error",
    /^https:\/\/www\.growxapp\.org\/r\/GX[23456789A-HJ-NP-Z]{4}$/.test(link.trim()) && (await dp.locator("[data-testid=referral-balance]").count()) === 1 && !(await mainText(dp)).includes("could not be loaded"), link);
  ok("Share on X is a draft (x.com/intent/post with text and url), never auto-posted", !!share && share.startsWith("https://x.com/intent/post?") && new URL(share).searchParams.get("url") === link.trim() && /I earn a commission if you buy Premium/.test(new URL(share).searchParams.get("text") ?? ""), share ?? "");
  const np = await signIn("noref@example.com");
  await np.locator("h1", { hasText: "Welcome" }).waitFor();
  await np.locator("[data-testid=sign-in-methods]").waitFor({ timeout: 15000 }).catch(() => {});
  const nt = await mainText(np);
  ok("noref@: referral panels and the late-entry box are hidden, no error shown", (await np.locator("[data-testid=refer-friends], [data-testid=referral-balance], [data-testid=late-entry], [data-testid=earn-summary]").count()) === 0 && !/Refer friends|affiliate link|could not be loaded/i.test(nt), nt.slice(0, 200).replace(/\s+/g, " "));
  await np.goto(BASE + "/earn");
  const ne = await mainText(np);
  ok("noref@: Earn says the program is not available yet, with no panels and no error", /not available yet/.test(ne) && (await np.locator("[data-testid=refer-friends], [data-testid=referral-balance]").count()) === 0 && !/could not be loaded/.test(ne), ne.slice(0, 200).replace(/\s+/g, " "));
  const op = await fresh();
  await op.goto(BASE + "/earn");
  const ot = await mainText(op);
  ok("signed out: Earn explains the program with sign-up and log-in links back to /earn", /Earn 10% with the GrowX affiliate program/.test(ot) && /\$1\.99/.test(await op.locator("[data-testid=earn-amounts]").innerText()) && !/days of Premium/.test(ot) && (await op.locator("main a[href='/signup?next=/earn']").count()) === 2 && (await op.locator("main a[href='/login?next=/earn']").count()) === 1 && (await op.locator("[data-testid=refer-friends]").count()) === 0, ot.slice(0, 200).replace(/\s+/g, " "));

  // payouts: request, admin start (user cancel refused), mark paid; request again, admin reject
  const rp = await signIn("referrer@example.com");
  await rp.goto(BASE + "/earn");
  await rp.locator("[data-testid=referral-balance]").waitFor({ timeout: 15000 });
  const refText = await rp.locator("[data-testid=refer-friends]").innerText();
  ok("referrer: commission is shown, and the 7 days from the old program stay visible", /\$35\.00/.test(refText) && /Verified, \+7 Premium days/.test(refText) && /You also earned 7 Premium days .* You keep them\./.test(refText.replace(/\s+/g, " ")), refText.replace(/\s+/g, " ").slice(0, 400));
  ok("referrer: available balance $25.00 and the paid payout in the history", (await rp.locator("[data-testid=balance-available]").innerText()).includes("$25.00") && /Paid/.test(await rp.locator("[data-testid=withdrawal-history]").innerText()));
  const focusedId = () => rp.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || "");
  const requestPayout = async (amount, checkFocus = false) => {
    if (checkFocus) {
      // client checks: announced once, focus on the first invalid control; a decimal comma is accepted
      await rp.fill("#withdraw_amount", "abc");
      await rp.click("button:has-text('Review payout')");
      await rp.waitForTimeout(200);
      const alert = await rp.locator("[data-testid=withdraw-review-errors]").innerText();
      ok("payout review errors: announced in one alert and focus moves to the amount", /Enter an amount like 12\.50\./.test(alert) && /Choose a network\./.test(alert) && (await focusedId()) === "withdraw_amount", `${alert} | ${await focusedId()}`);
      await rp.fill("#withdraw_amount", "12,5");
      await rp.locator("[data-testid=withdraw-form] label", { hasText: "USDT on TRON (TRC20)" }).click();
      await rp.fill("#withdraw_address", TRON);
      await rp.click("button:has-text('Review payout')");
      await rp.locator("[data-testid=withdraw-confirm]").waitFor({ timeout: 10000 });
      await rp.waitForTimeout(200);
      const commaText = await rp.locator("[data-testid=withdraw-confirm]").innerText();
      ok("payout confirm: '12,5' reads as $12.50, the step is a labelled group and its title has focus", /\$12\.50/.test(commaText) && (await rp.locator("[data-testid=withdraw-confirm][role=group]").count()) === 1 && (await focusedId()) === "withdraw-confirm-title", `${await focusedId()}`);
      await rp.click("[data-testid=withdraw-confirm] button:has-text('Go back')");
      await rp.waitForTimeout(200);
      ok("payout confirm: Go back returns focus to Review payout", (await focusedId()) === "withdraw-review", await focusedId());
    }
    await rp.fill("#withdraw_amount", amount);
    await rp.locator("[data-testid=withdraw-form] label", { hasText: "USDT on TRON (TRC20)" }).click();
    await rp.fill("#withdraw_address", TRON);
    await rp.click("button:has-text('Review payout')");
    await rp.locator("[data-testid=withdraw-confirm]").waitFor({ timeout: 10000 });
    const confirmText = await rp.locator("[data-testid=withdraw-confirm]").innerText();
    await rp.click("[data-testid=withdraw-confirm] button:has-text('Request payout')");
    await rp.locator("text=Request sent. We pay requests by hand.").waitFor({ timeout: 15000 });
    await rp.locator("[data-testid=open-withdrawal]").waitFor({ timeout: 15000 });
    if (checkFocus) {
      await rp.waitForTimeout(200);
      ok("payout result: focus moves to the result message, not <body>", (await focusedId()) === "withdraw-result", await focusedId());
    }
    return confirmText;
  };
  const confirmText = await requestPayout("12", true);
  ok("payout confirm step repeats amount, network and the full address; fees on us; no wait for an address paid before",
    /\$12\.00/.test(confirmText) && /USDT on TRON \(TRC20\)/.test(confirmText) && confirmText.includes(TRON) && /Network fees are on us\./.test(confirmText) && /cannot be reversed/.test(confirmText) && !/New addresses wait/.test(confirmText), confirmText.replace(/\s+/g, " "));
  ok("open request: pending with Cancel", /Pending/.test(await rp.locator("[data-testid=open-withdrawal]").innerText()) && (await rp.locator("button:has-text('Cancel request')").count()) === 1);

  const ap = await signIn("admin@example.com");
  await ap.goto(BASE + "/admin/withdrawals");
  ok("admin: the Withdrawals tab shows the open-request badge", (await ap.locator("[data-testid=open-withdrawals-badge]").innerText()).trim().startsWith("1"), await ap.locator("nav[aria-label='Admin sections']").innerText());
  const pendingRow = ap.locator("[data-testid=withdrawal-row][data-status=pending]", { hasText: "referrer@example.com" });
  ok("admin: the pending request is listed without the full address", (await pendingRow.count()) === 1 && !(await pendingRow.innerText()).includes(TRON));
  await pendingRow.getByRole("button", { name: "Start payout", exact: true }).click();
  await pendingRow.getByRole("button", { name: "Start payout…" }).click();
  await pendingRow.getByRole("button", { name: "Confirm: Start payout" }).click();
  const processingRow = ap.locator("[data-testid=withdrawal-row][data-status=processing]", { hasText: "referrer@example.com" });
  await processingRow.waitFor({ timeout: 15000 });
  ok("admin start payout: processing, now with the full address and amount to send", (await processingRow.locator("[data-testid=payout-address]").innerText()).trim() === TRON && /\$12\.00/.test(await processingRow.locator("[data-testid=payout-details]").innerText()));
  await rp.click("button:has-text('Cancel request')");
  await rp.locator("text=Being paid: it can no longer be canceled.").first().waitFor({ timeout: 15000 });
  ok("user cancel refused while processing (Being paid)", true);
  await processingRow.getByRole("button", { name: "Mark paid", exact: true }).click();
  await processingRow.getByLabel("Transaction hash").fill("c".repeat(64));
  await processingRow.getByRole("button", { name: "Mark paid…" }).click();
  await processingRow.getByRole("button", { name: "Confirm: Mark paid" }).click();
  await processingRow.waitFor({ state: "detached", timeout: 15000 });
  await ap.goto(BASE + "/admin/withdrawals?status=paid");
  ok("admin mark paid: listed as paid with the explorer link", (await ap.locator("[data-testid=withdrawal-row][data-status=paid]").count()) === 2 && (await ap.locator(`a[href="https://tronscan.org/#/transaction/${"c".repeat(64)}"]`).count()) >= 1);
  await rp.reload();
  await rp.locator("[data-testid=referral-balance]").waitFor({ timeout: 15000 });
  ok("user: paid payout in the history with its explorer link, balance $13.00", (await rp.locator(`[data-testid=withdrawal-history] a[href="https://tronscan.org/#/transaction/${"c".repeat(64)}"]`).count()) === 1 && (await rp.locator("[data-testid=balance-available]").innerText()).includes("$13.00"));

  await requestPayout("10");
  await ap.goto(BASE + "/admin/withdrawals");
  const rejectRow = ap.locator("[data-testid=withdrawal-row][data-status=pending]", { hasText: "referrer@example.com" });
  await rejectRow.getByRole("button", { name: "Reject", exact: true }).click();
  await rejectRow.getByLabel("Reason").fill("Address check failed in a test");
  await rejectRow.getByRole("button", { name: "Reject…" }).click();
  await rejectRow.getByRole("button", { name: "Confirm: Reject" }).click();
  await rejectRow.waitFor({ state: "detached", timeout: 15000 });
  ok("admin reject: no open requests left, the badge is gone", (await ap.locator("[data-testid=open-withdrawals-badge]").count()) === 0);
  await rp.reload();
  await rp.locator("[data-testid=referral-balance]").waitFor({ timeout: 15000 });
  ok("user: rejected with the reason, the amount is back ($13.00)", /Rejected/.test(await rp.locator("[data-testid=withdrawal-history]").innerText()) && /Address check failed in a test/.test(await rp.locator("[data-testid=withdrawal-history]").innerText()) && (await rp.locator("[data-testid=balance-available]").innerText()).includes("$13.00"));

  // admin referrals: list, cancel (reason required), user page panel, audit log
  await ap.goto(BASE + "/admin/referrals");
  ok("admin referrals: stats and the referrals list (sign-up, late entry, seeded friend)", (await ap.locator("[data-testid=referral-stats]").count()) === 1 && (await ap.locator("[data-testid=referral-row]").count()) === 3, String(await ap.locator("[data-testid=referral-row]").count()));
  const friendRow = ap.locator("[data-testid=referral-row]", { hasText: "ref-friend@example.com" });
  await friendRow.getByRole("button", { name: "Cancel referral", exact: true }).click();
  ok("admin referral cancel: a reason is required", await friendRow.getByRole("button", { name: "Cancel referral…" }).isDisabled());
  await friendRow.getByLabel("Reason").fill("Self-referral ring in a test");
  await friendRow.getByRole("button", { name: "Cancel referral…" }).click();
  await friendRow.getByRole("button", { name: "Confirm: Cancel referral" }).click();
  await ap.locator("[data-testid=referral-row][data-status=canceled]", { hasText: "ref-friend@example.com" }).waitFor({ timeout: 15000 });
  ok("admin referral cancel: the referral is canceled", true);
  await ap.goto(BASE + "/admin/users?q=referrer@");
  await ap.click("[data-testid=user-table] a:has-text('referrer@example.com')");
  await ap.waitForURL("**/admin/users/*");
  await ap.locator("[data-testid=user-referrals]").waitFor({ timeout: 15000 });
  ok("admin user page: Referrals and balance panel with the code and friends", /GX7K2Q/.test(await ap.locator("[data-testid=user-referrals]").innerText()) && /ref-friend@example\.com/.test(await ap.locator("[data-testid=user-referrals]").innerText()));
  await ap.goto(BASE + "/admin/audit");
  const audit = await ap.locator("[aria-label='Audit log']").innerText();
  ok("audit log: payout start, paid, reject and the referral cancellation", ["Started a payout", "Marked a payout as paid", "Rejected a withdrawal", "Canceled a referral"].every((x) => audit.includes(x)), audit.replace(/\s+/g, " ").slice(0, 300));
  const apiNo = await rp.evaluate(async () => [(await fetch("/api/admin/withdrawals/cccccccc-0000-4000-8000-000000000001", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "start" }) })).status, (await fetch("/api/admin/referrals/00000000-0000-4000-8000-000000000001", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "cancel", reason: "not an admin" }) })).status]);
  ok("non-admin: the withdrawal and referral admin APIs answer 404", apiNo.every((x) => x === 404), JSON.stringify(apiNo));

  ok("referral flows: no runtime page errors", rerrs.length === 0, rerrs.join(" | ").slice(0, 300));
  for (const c of contexts) await c.close();
}

// ---------- speed, motion and the running track (first paint, weight, reduced motion, page changes, keyboard menu, hero)
{
  const opacityProbe = () => {
    const h1 = document.querySelector("h1");
    const img = document.querySelector("main img");
    const ops = (el) => (el ? [el, ...el.querySelectorAll("*")].map((n) => getComputedStyle(n).opacity) : []);
    return { h1: !!h1, h1Ops: ops(h1), img: img ? getComputedStyle(img).opacity : null };
  };
  // 1. hero h1 (+ everything inside) and the first image in <main> are opaque at DOMContentLoaded
  {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    for (const path of ["/", "/features/twitter-post-scheduler", "/pricing", "/blog/how-to-schedule-tweets", "/login"]) {
      await p.goto(BASE + path, { waitUntil: "domcontentloaded" });
      const m = await p.evaluate(opacityProbe);
      ok(`motion ${path}: h1 and hero image opaque at first paint`, m.h1 && m.h1Ops.every((o) => o === "1") && (m.img === null || m.img === "1"), JSON.stringify({ h1: m.h1Ops.filter((o) => o !== "1"), img: m.img }));
    }
    await p.close();
  }
  // LCP rule: the home hero h1 is fully opaque within 300 ms of the response (first frames are sampled)
  {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    await p.addInitScript(() => {
      const start = performance.now();
      const tick = () => {
        const h1 = document.querySelector("h1");
        if (h1 && document.styleSheets.length) {
          let o = 1;
          for (let a = h1; a; a = a.parentElement) o *= parseFloat(getComputedStyle(a).opacity);
          const inner = [...h1.querySelectorAll("*")].every((n) => getComputedStyle(n).opacity === "1");
          const w = window;
          w.__h1First ??= { t: performance.now(), opaque: o === 1 && inner };
          if (o === 1 && inner) {
            w.__h1Opaque = performance.now();
            return;
          }
        }
        if (performance.now() - start < 3000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await p.goto(BASE + "/", { waitUntil: "load" });
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      return { first: window.__h1First ?? null, opaqueAt: window.__h1Opaque ?? null, responseStart: nav ? nav.responseStart : 0 };
    });
    ok("motion /: home hero h1 has opacity 1 within 300 ms of navigation", !!r.first && r.first.opaque && r.opaqueAt !== null && r.opaqueAt - r.responseStart <= 300, JSON.stringify(r));
    await p.close();
  }
  // 2. what a first visit downloads: scripts, styles and fonts named in the home page's HTML, compressed
  {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    await p.goto(BASE + "/", { waitUntil: "load" });
    const kb = await p.evaluate(() => {
      const size = new Map(performance.getEntriesByType("resource").map((e) => [e.name, e.encodedBodySize]));
      const sum = (sel, attr) => Math.round([...new Set([...document.querySelectorAll(sel)].map((e) => e[attr]))].reduce((n, u) => n + (size.get(u) ?? NaN), 0) / 1024);
      return { scripts: sum("script[src]:not([nomodule])", "src"), styles: sum("link[rel=stylesheet]", "href"), fonts: sum("link[rel=preload][as=font]", "href") };
    });
    ok("speed /: at most 185 KB of scripts, 22 KB of styles and 40 KB of fonts", kb.scripts > 0 && kb.scripts <= 185 && kb.styles <= 22 && kb.fonts <= 40, JSON.stringify(kb));
    await p.close();
  }
  // Without any script (blocked, or still on its way) every page can be read from top to bottom
  {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, javaScriptEnabled: false });
    const p = await ctx.newPage();
    for (const path of ["/", "/features/twitter-auto-follow", "/how-it-works", "/pricing"]) {
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      await p.evaluate(() => document.querySelectorAll(".cv-auto").forEach((e) => (e.style.contentVisibility = "visible")));
      const invisible = await invisibleText(p);
      ok(`no scripts ${path}: all text is visible`, invisible.length === 0, invisible.slice(0, 4).join(" | "));
    }
    await ctx.close();
  }
  // 3. reduced motion: nothing moves, also not after picking a lane on the home page
  {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    const running = () => p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName ?? a.transitionProperty));
    for (const path of ["/", "/features", "/pricing"]) {
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      const moving = await running();
      ok(`motion reduced: no running animations on ${path}`, moving.length === 0, moving.join(","));
      const invisible = await invisibleText(p);
      ok(`motion reduced ${path}: no text left invisible`, invisible.length === 0, invisible.slice(0, 4).join(" | "));
    }
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.click("fieldset label:nth-of-type(3)");
    await p.waitForTimeout(100);
    const popup = await p.locator("[role=img][aria-label^='The GrowX popup']").getAttribute("aria-label");
    ok("motion reduced /: a picked lane shows its pace at once, with no runner", popup.includes("Turbo pace") && (await running()).length === 0, popup);
    await ctx.close();
  }
  // 3b. smoothness: dense link lists (the footer) prefetch on intent instead of when they scroll into view
  {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    const prefetches = [];
    p.on("request", (r) => {
      const h = r.headers();
      if (h["next-router-prefetch"] || h["rsc"]) prefetches.push(new URL(r.url()).pathname);
    });
    // the footer's links don't prefetch when they come into view, only on hover; the click still navigates
    await p.goto(BASE + "/pricing", { waitUntil: "networkidle" });
    prefetches.length = 0;
    await p.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await p.waitForTimeout(1500);
    const footerOnly = ["/press", "/refund-policy", "/privacy", "/terms", "/featured"];
    ok("smooth /pricing: footer links are not prefetched when the footer scrolls into view", !prefetches.some((u) => footerOnly.includes(u)), prefetches.join(" "));
    await p.hover('footer a[href="/press"]');
    await p.waitForTimeout(1200);
    ok("smooth /pricing: hovering a footer link prefetches its page", prefetches.includes("/press"), prefetches.join(" "));
    await p.click('footer a[href="/press"]');
    await p.waitForURL(/\/press$/, { timeout: 10000 }).catch(() => {});
    ok("smooth /pricing: the footer link still navigates", new URL(p.url()).pathname === "/press", p.url());
    await p.close();
  }
  // 3c. page changes: a new page starts at its top at once, Back returns to the same content, a link inside a page lands on
  // its section, a page that is still on its way says so, and what is pinned beside the text fits the screen
  {
    const p = await b.newPage({ viewport: { width: 1366, height: 700 } });
    const fetched = [];
    let hold = null; // [path, ms]: answers for that page wait this long
    await p.route("**/*", async (r) => {
      const { pathname } = new URL(r.request().url());
      if (r.request().headers()["rsc"]) {
        fetched.push(pathname);
        if (hold?.[0] === pathname) await new Promise((f) => setTimeout(f, hold[1]));
      }
      await r.continue().catch(() => {});
    });
    const jump = (y) => p.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), y);
    /** Clicks through the DOM: no pointer passes over the link first, so nothing is fetched ahead. */
    const click = (sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
    const arrive = (path) => p.waitForFunction((to) => location.pathname === to, path, { timeout: 10000 });
    const line = () => p.evaluate(() => { const l = document.querySelector(".wait-line"); return l ? getComputedStyle(l).visibility : "none"; });

    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await jump(6000);
    await p.waitForTimeout(500);
    await click("header a[href='/pricing']");
    await arrive("/pricing");
    await p.waitForTimeout(60);
    const top = await p.evaluate(() => scrollY);
    ok("page change: the new page starts at its top at once, without sliding there", top === 0, `scrollY ${top}`);

    // Back, on a phone (long pages, sections the browser skipped): the same element at the same height as before
    for (const path of ["/", "/features"]) {
      await p.setViewportSize({ width: 390, height: 844 });
      await p.goto(BASE + path, { waitUntil: "networkidle" });
      for (let y = 0; y < 16000; y += 1600) {
        await jump(y);
        await p.waitForTimeout(40);
      }
      await p.waitForTimeout(400);
      const mark = await p.evaluate(() => {
        const all = [...document.querySelectorAll("main :is(h2, h3, p, li)")];
        const i = all.findIndex((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top > 100 && r.top < innerHeight - 80; });
        return { i, top: all[i].getBoundingClientRect().top };
      });
      await click("footer a[href='/terms']");
      await arrive("/terms");
      await p.waitForTimeout(300);
      await p.goBack();
      await arrive(path);
      await p.waitForTimeout(400);
      const now = await p.evaluate((i) => [...document.querySelectorAll("main :is(h2, h3, p, li)")][i]?.getBoundingClientRect().top ?? null, mark.i);
      ok(`page change ${path}: Back returns to the same place`, now !== null && Math.abs(now - mark.top) <= 2, `off by ${now === null ? "?" : Math.round(now - mark.top)}px`);
    }

    // A long jump inside the page, over sections that were never shown: glides and lands on the section
    await p.setViewportSize({ width: 1366, height: 700 });
    await p.goto(BASE + "/features", { waitUntil: "networkidle" });
    await click("#feature-sections li:last-child a");
    const glide = await p.evaluate(() => new Promise((done) => {
      const seen = new Set();
      let still = 0;
      const f = () => {
        still = seen.has(scrollY) ? still + 1 : 0;
        seen.add(scrollY);
        if (still < 20) return requestAnimationFrame(f);
        const target = document.querySelector(location.hash);
        done({ steps: seen.size, off: Math.round(target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)) });
      };
      requestAnimationFrame(f);
    }));
    ok("page change /features: a link inside the page glides and lands on its section", glide.steps > 5 && Math.abs(glide.off) <= 2, JSON.stringify(glide));

    // Sections skipped while loading are laid out once the browser is idle: a reader of the visible text gets the whole page
    await p.goto(BASE + "/features", { waitUntil: "load" });
    const unread = () => [...document.querySelectorAll(".cv-auto")].filter((e) => !e.innerText.trim()).length;
    await p.waitForFunction(() => [...document.querySelectorAll(".cv-auto")].every((e) => e.innerText.trim()), null, { timeout: 9000 }).catch(() => {}); // looks on every frame, so the browser is never idle for long: the slow case
    const sections = await p.locator(".cv-auto").count();
    ok("page change /features: once loaded, the text of every section can be read", sections > 5 && (await p.evaluate(unread)) === 0, `${sections} sections, ${await p.evaluate(unread)} unread`);
    // Straight to a place far down (a shared link), in a browser that does not make up for changing heights (Safari)
    {
      const q = await b.newPage({ viewport: { width: 1366, height: 700 } });
      await q.addInitScript(() => {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (...args) => args[0] !== "overflow-anchor" && supports(...args);
        addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent = "* { overflow-anchor: none !important }";
          document.head.append(style);
        });
      });
      await q.goto(BASE + "/features#engage", { waitUntil: "networkidle" });
      const off = await q.evaluate(() => { const e = document.querySelector("#engage"); return Math.round(e.getBoundingClientRect().top - parseFloat(getComputedStyle(e).scrollMarginTop)); });
      ok("page change /features#engage: a link to a place far down the page opens exactly there", Math.abs(off) <= 2, `off by ${off}px`);
      await q.close();
    }

    // Pinned columns: their end is on screen once they stop, also on a laptop
    const pinned = await p.evaluate(() => [...document.querySelectorAll("[style*='--col-h']")].map((e) => Math.round(innerHeight - parseFloat(getComputedStyle(e).top) - e.offsetHeight)));
    ok("page change /features: every pinned column shows its end", pinned.length > 0 && pinned.every((left) => left >= 0), pinned.join(","));
    await p.goto(BASE + "/blog/twitter-algorithm-explained", { waitUntil: "networkidle" });
    const aside = await p.evaluate(() => { const e = document.querySelector("aside .sticky"); return Math.round(innerHeight - parseFloat(getComputedStyle(e).top) - e.offsetHeight); });
    ok("page change /blog/...: the pinned contents list and GrowX card fit the screen", aside >= 0, `${aside}px left`);
    fetched.length = 0;

    // The Features menu: pointing at it opens it, the click that follows must not close it again (it did, so a tap never
    // opened it either). Opening it does not fetch the dozens of pages it lists; pointing at one of them does.
    const features = 'nav[aria-label="Main"] button';
    const expanded = () => p.getAttribute(features, "aria-expanded");
    await p.click(features);
    await p.waitForTimeout(700);
    const first = await expanded();
    const opened = fetched.filter((u) => u.startsWith("/features/")).length;
    const items = p.locator("nav[aria-label='Main'] a[href^='/features/']");
    const listed = await items.count();
    const slug = listed > 2 ? await items.nth(2).getAttribute("href") : "";
    if (slug) await items.nth(2).hover();
    await p.waitForTimeout(700);
    ok("header: opening Features fetches none of the pages it lists, pointing at one does", listed > 20 && opened === 0 && fetched.includes(slug), `${listed} listed, ${opened} fetched on open, ${slug} on hover: ${fetched.includes(slug)}`);
    await p.click(features);
    const second = await expanded();
    ok("header: a click on Features opens the menu, the next one closes it", first === "true" && second === "false", `${first} ${second}`);

    // A page that takes a while: the line under the header shows after a moment and goes on arrival; Log in is fetched on hover
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    hold = ["/login", 1200];
    await click("header a[href='/login']");
    const early = await line();
    await p.waitForTimeout(500);
    const waiting = await line();
    await arrive("/login");
    await p.waitForTimeout(100);
    ok("page change: a slow page shows the waiting line until it is there", early !== "visible" && waiting === "visible" && (await line()) === "none", `${early} ${waiting}`);
    hold = null;
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    fetched.length = 0;
    await p.hover("header a[href='/login']");
    await p.waitForTimeout(900);
    const ahead = fetched.filter((u) => u === "/login").length;
    fetched.length = 0;
    await p.click("header a[href='/login']");
    await arrive("/login");
    ok("header: Log in is fetched when pointed at, so the click waits for nothing", ahead > 0 && !fetched.includes("/login"), `${ahead} ahead, ${fetched.length} on click`);

    // The phone menu: Back leaves no menu over the page it returns to, and turning a tablet with it open unlocks the page
    const sheet = () => p.evaluate(() => `${document.querySelector("[data-menu-toggle]").getAttribute("aria-expanded")} ${getComputedStyle(document.documentElement).overflowY}`);
    await p.setViewportSize({ width: 820, height: 1180 });
    await p.goto(BASE + "/terms", { waitUntil: "networkidle" });
    await click("footer a[href='/privacy']");
    await arrive("/privacy");
    await p.click("[data-menu-toggle]");
    const inUse = await sheet();
    await p.goBack();
    await arrive("/terms");
    await p.waitForTimeout(300);
    const back = await sheet();
    await p.click("[data-menu-toggle]");
    await p.setViewportSize({ width: 1180, height: 820 });
    await p.waitForTimeout(300);
    const turned = await sheet();
    ok("phone menu: Back and turning the tablet close it and free the page", inUse === "true hidden" && back === "false visible" && turned === "false visible", [inUse, back, turned].join(" | "));

    // A link to one section of a legal page shows that section's heading, not hidden behind the header
    await p.click("main a[href='/privacy#emails']");
    await arrive("/privacy");
    await p.waitForTimeout(600);
    const heading = await p.evaluate(() => { const h = document.querySelector("#emails"), r = h.getBoundingClientRect(); return { top: Math.round(r.top), seen: h.contains(document.elementFromPoint(r.left + 10, r.bottom - 10)) }; });
    ok("legal pages: a link to a section shows its heading below the header", heading.seen && heading.top < 300, JSON.stringify(heading));

    // The height that stands in for a section while it is skipped is close to its real one: the scrollbar hardly moves
    for (const path of ["/", "/features", "/features/twitter-post-scheduler", "/features/twitter-giveaway-picker"]) for (const [width, name] of [[390, "--far"], [820, "--far-md"], [1366, "--far-lg"]]) {
      await p.setViewportSize({ width, height: 844 });
      await p.goto(BASE + path, { waitUntil: "load" });
      const off = await p.evaluate((v) => [...document.querySelectorAll(".cv-auto")].map((e) => {
        e.style.contentVisibility = "visible";
        const cs = getComputedStyle(e);
        const real = e.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        return Math.round((parseFloat(cs.getPropertyValue(v)) / real - 1) * 100);
      }), name);
      const mean = off.reduce((n, x) => n + Math.abs(x), 0) / off.length;
      ok(`page change ${path} at ${width}px: the heights kept free for skipped sections fit`, off.length > 3 && mean < 15 && off.every((x) => Math.abs(x) < 45), `${off.join(" ")} %`);
    }
    await p.close();
  }
  // 4. keyboard-operable features menu
  {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.focus('nav[aria-label="Main"] button');
    await p.keyboard.press("ArrowDown");
    await p.waitForTimeout(100);
    const first = await p.evaluate(() => {
      const a = document.activeElement;
      return a && a.matches("a[href^='/features/']") && !!a.closest('nav[aria-label="Main"]') ? a.getAttribute("href") : null;
    });
    ok("header: ArrowDown on Features opens the menu and focuses its first link", !!first, String(first));
    await p.keyboard.press("ArrowDown");
    const second = await p.evaluate(() => document.activeElement?.getAttribute("href"));
    ok("header: ArrowDown moves to the next menu link", !!second && second !== first, String(second));
    await p.keyboard.press("Escape");
    await p.waitForTimeout(100);
    const closed = !(await p.locator(`nav[aria-label="Main"] a[href="${first}"]`).isVisible());
    const focused = await p.evaluate(() => document.activeElement === document.querySelector('nav[aria-label="Main"] button'));
    ok("header: Escape closes the menu and returns focus to Features", closed && focused, JSON.stringify({ closed, focused }));
    await p.close();
  }
  // mobile sheet: Escape closes it and returns focus to the toggle
  {
    const p = await b.newPage({ viewport: { width: 375, height: 780 } });
    await p.goto(BASE + "/", { waitUntil: "networkidle" });
    await p.click("button[data-menu-toggle]");
    await p.keyboard.press("Escape");
    await p.waitForTimeout(100);
    const closed = !(await p.locator('nav[aria-label="Mobile"]').isVisible());
    const focused = await p.evaluate(() => document.activeElement?.hasAttribute("data-menu-toggle") ?? false);
    ok("header: Escape closes the mobile menu and returns focus to the toggle", closed && focused, JSON.stringify({ closed, focused }));
    await p.close();
  }
  // 5. the running track on the home page: the runner stays on its lane, ends out of sight and is counted in the popup
  {
    const PACES = [["Slow", 43], ["Balanced", 85], ["Turbo", 121], ["X Premium", 181]]; // three hours of follows at that pace, and the runner
    const popup = "[role=img][aria-label^='The GrowX popup']";
    const ready = (p) => p.waitForFunction(() => Object.keys(document.querySelector("input[name=pace]")).some((k) => k.startsWith("__react")), null, { timeout: 15000 });
    for (const width of [1440, 1024, 820, 390, 320]) {
      const ctx = await b.newContext({ viewport: { width, height: 900 } });
      await ctx.addCookies([{ name: "gx_consent", value: "a0m0", url: BASE }]); // no cookie box over the lanes
      const p = await ctx.newPage();
      await p.goto(BASE + "/", { waitUntil: "load" });
      await ready(p);
      const wrong = [];
      for (const lane of [0, 1, 2, 3]) {
        if (lane) await p.evaluate((i) => document.querySelectorAll("input[name=pace]")[i].click(), lane);
        await p.waitForTimeout(60);
        const r = await p.evaluate((i) => {
          scrollTo({ top: document.querySelector("fieldset").getBoundingClientRect().bottom + scrollY - innerHeight, behavior: "instant" });
          const runner = document.querySelector("[class*=runner]"), path = document.querySelectorAll("[class*=track] path")[i];
          const run = runner.getAnimations()[0];
          if (!run) return { why: "does not run" };
          run.pause();
          const m = path.getScreenCTM();
          const middle = Array.from({ length: 1200 }, (_, k) => { const q = path.getPointAtLength((path.getTotalLength() * k) / 1199); return [q.x * m.a + m.e, q.y * m.d + m.f]; });
          const { delay, duration } = run.effect.getTiming();
          const at = (t) => { run.currentTime = delay + duration * t; const q = runner.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width / 2 - 1]; };
          // Out of sight: every point of its edge is off the screen, or under the lane's name, the popup or the header
          const gone = ([x, y, r]) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dy]) => {
            if (x + dx < 0 || x + dx >= innerWidth || y + dy < 0 || y + dy >= innerHeight) return true;
            return !!document.elementsFromPoint(x + dx, y + dy)[0]?.closest("header, label, [role=img]");
          });
          let off = 0, seen = 0;
          for (let t = 0; t < 1; t += 0.04) {
            const now = at(t);
            if (gone(now)) continue;
            seen++;
            off = Math.max(off, Math.min(...middle.map(([x, y]) => Math.hypot(x - now[0], y - now[1]))));
          }
          const start = gone(at(0)), end = gone(at(0.999));
          run.finish();
          return off > 3 || seen < 4 || !start || !end ? { why: `${Math.round(off)}px off its lane, seen ${seen} times, hidden at the start ${start}, at the end ${end}` } : {};
        }, lane);
        if (r.why) wrong.push(`lane ${lane + 1}: ${r.why}`);
        const [pace, done] = PACES[lane];
        const counted = await p.waitForFunction(([sel, text]) => document.querySelector(sel).getAttribute("aria-label").includes(text), [popup, `with the ${pace} pace running: ${done} of`], { timeout: 3000 }).then(() => true, () => false);
        if (!counted) wrong.push(`lane ${lane + 1}: ${await p.locator(popup).getAttribute("aria-label")}`);
      }
      ok(`track at ${width}px: the runner stays on its lane, disappears and is counted, for all four paces`, wrong.length === 0, wrong.join(" | "));
      // The popup is a picture made of text: nothing sticks out of it, no line breaks
      const fit = await p.evaluate((sel) => {
        const box = document.querySelector(sel), right = box.getBoundingClientRect().right;
        const lines = (e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; };
        return { out: [...box.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > right + 0.5).length, broken: [...box.querySelectorAll("p, small, b")].filter((e) => !e.children.length && lines(e) > 1).map((e) => e.textContent.slice(0, 24)) };
      }, popup);
      ok(`track at ${width}px: the popup's texts fit`, fit.out === 0 && fit.broken.length === 0, JSON.stringify(fit));
      await ctx.close();
    }
    // A lane picked while the page's code is still on its way counts
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    await p.route("**/_next/static/chunks/**/*.js", async (r) => {
      await new Promise((f) => setTimeout(f, 900));
      await r.continue().catch(() => {});
    });
    await p.goto(BASE + "/", { waitUntil: "commit" });
    await p.waitForSelector("input[name=pace]");
    await p.evaluate(() => document.querySelectorAll("input[name=pace]")[2].click());
    await ready(p);
    await p.waitForTimeout(300);
    const early = await p.locator(popup).getAttribute("aria-label");
    ok("track: a lane picked before the page's code is there counts", early.includes("Turbo pace"), early);
    await p.close();
  }
}

await b.close();
console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
