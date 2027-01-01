# SEO and GEO overhaul (branch `seo-geo-overhaul`)

Status: **done** (27 to 28 Nov 2026), not merged. The work is on the `seo-geo-overhaul` branch; nothing went to `main`.

Goal: rank on Google and Bing for the searches that lead to Chrome Web Store installs (SEO), and be the source AI answer
engines quote and link when people ask about growing on X (GEO). The store name "GrowX: The Ultimate X (Twitter) Growth
Tool" and the extension ID `ofiancichfcakbdgekhcahflpoglfgbh` are unchanged everywhere.

Ground rules kept throughout: no indexed URL breaks (11 merged URLs redirect in one permanent hop), the visual design,
components and brand voice are unchanged, no invented testimonials, reviews, ratings, user counts, statistics, press,
awards or profiles (real data lives in typed files with TODO values, and its UI hides while empty), no em or en dashes in
new copy, one commit per task.

## Before and after

Measured on 27 and 28 Nov 2026 on two local production builds with the same settings: `main` at 6f0a93a (before)
and this branch (after).

**Content and structure**

| Measure | Before | After |
|---|---|---|
| Blog posts | 54 | 43 (11 URLs merged, each redirected) |
| URLs in the sitemap | 89 | 83 |
| Comparison pages (/alternatives) | 3 | 4 (Circleboom added) |
| Use-case pages | 0 | 3, plus the /use-cases hub |
| Blog posts opening with a 40 to 70 word answer | 37 of 54 | 43 of 43 |
| Blog posts with at least one question heading | 18 of 54 | 42 of 43 |
| Feature pages with a 40 to 70 word opening | 7 of 8 | 8 of 8 |
| Feature pages with 4 to 6 FAQs | 7 of 8 | 8 of 8 |
| Feature pages with a "by hand" table, a safety section, use-case links and an Updated date | 0 of 8 | 8 of 8 |
| Comparison pages with a 40 to 70 word opening | 1 of 3 | 4 of 4 |
| Tool pages with a 40 to 70 word opening | 0 of 8 | 8 of 8 |
| Store links with UTM tags and a click event | none | all, through one helper |
| Pages with a directory badge strip | every page (footer) | /featured only |
| robots.txt groups for AI crawlers | 0 (only `*`) | 16 |
| SEO audit errors (`scripts/seo-check.mjs`, current rules) | 3 on 89 pages (descriptions under 140 characters) | 0 on 83 pages |
| Internal links: broken, pointing at a redirect, orphan pages | not measured (new script) | 0, 0, 0 on 83 pages |
| Merged URLs answering one permanent hop to a live page | n/a | 11 of 11, from both hosts |
| AI crawlers getting the real HTML (4 pages each) | not measured (new script) | 16 of 16 |

**HTML size** (raw bytes, then gzip -9)

| Page | Before | After | Why it moved |
|---|---|---|---|
| / | 435,206 / 56,296 | 429,375 / 54,645 | Footer badge strip removed; trust strip added |
| /pricing | 302,404 / 31,510 | 306,530 / 31,418 | The plans table added |
| /features/twitter-auto-follow | 215,314 / 34,653 | 258,772 / 42,099 | Three merged posts' content, the "by hand" table and the safety section |
| /blog | 261,743 / 33,347 | 207,740 / 27,769 | 11 fewer post cards |
| /blog/twitter-algorithm-explained | 187,372 / 31,306 | 187,151 / 30,727 | In-article calls to action added; badge strip removed |

**Lighthouse, mobile** (Lighthouse 13.6, default mobile preset with simulated throttling, median of 3 runs, local build)

| Page | Performance | Accessibility | SEO | Best practices | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| / | 99 to 99 | 96 to 100 | 100 to 100 | 100 to 100 | 1.4 s to 1.4 s | 85 to 84 ms | 0 to 0 |
| /features/twitter-auto-follow | 100 to 100 | 96 to 100 | 100 to 100 | 100 to 100 | 1.2 s to 1.4 s | 89 to 58 ms | 0 to 0 |
| /blog/twitter-algorithm-explained | 100 to 100 | 96 to 100 | 100 to 100 | 100 to 100 | 1.2 s to 1.2 s | 91 to 45 ms | 0 to 0 |
| /pricing | 100 to 99 | 96 to 100 | 100 to 100 | 100 to 100 | 1.2 s to 1.2 s | 51 to 119 ms | 0 to 0 |

Accessibility rose from 96 to 100 on every page because the footer badge strip is gone: one directory's badge snippet
had 10px text with too little contrast. Performance was already high and stays within one point; TBT moves by tens of
milliseconds between runs in a shared container, so read those as unchanged. Real-user numbers will show in Search
Console's Core Web Vitals report after deploy.

## What changed, per task

### A1. Store link helper, UTM tags and the install click event
- `src/lib/cws.ts` is the only file with the store URL and extension ID. `cwsUrl({ campaign, content })` adds
  `utm_source=growxapp.org`, `utm_medium=website`, `utm_campaign=<page>` and `utm_content=<placement>`; `campaignFor(path)`
  names the page (home, pricing, feature-<slug>, blog-<slug>, tool-<slug>, alt-<slug>, use-case-<slug>).
- `CwsButton` and `CwsLink` replace every store link (heroes, in-post calls to action, dashboard, about, featured, what's
  new, footer). One delegated listener (`src/components/site-analytics.tsx`) sends `add_to_chrome_click` { campaign,
  content, path } to Vercel Web Analytics, the Google tag and Tag Manager.
- JSON-LD (`sameAs`, `installUrl`, `downloadUrl`) and llms.txt keep the clean listing URL: they identify the entity.
- `tests/cws.test.ts` fails if a store URL or the ID is written anywhere in `src/` outside the helper.

### A2. Directory badges only on /featured, nofollow
- The badge strip left the footer (every page). The footer keeps a text link "Featured on" to /featured.
- On /featured every directory link is `rel="nofollow noopener"`, every badge image is lazy and sized.
- Update, 28 Nov 2026: all directory badges were removed; only the Product Hunt badge remains, on /featured.

### A3. Social proof from real store numbers
- `src/config/social-proof.ts`: 5.0 from 12 ratings, 242 users, copied by hand from the store listing on 27 Nov 2026.
- `TrustStrip` ("Rated 5.0 on the Chrome Web Store · 242 users", linking to the reviews tab) sits under the hero call to
  action on the home page and every feature page, and in the /pricing hero. It hides when there are no ratings.
- `src/data/testimonials.ts` is an empty typed list; the home page section renders only with real entries.
- `aggregateRating` is built from the same config but **off** (`socialProof.markUpRating: false`): see Decisions.

### A4. Keyword cannibalization merges
- Eleven URLs merged into the page that owns their intent, each with a one-hop permanent redirect. The decision and the
  reason for every cluster (A to H) are in the A4 table below; the full redirect map follows it.
- `scripts/check-redirects.ts` checks every merged URL on a running build (one 301 or 308, straight to the final URL,
  which answers 200; the same on the bare domain; none left in the sitemap). `tests/redirects.test.ts` checks the map
  (no chains, old URLs gone, every target in the sitemap); `tests/seo.test.ts` fails on any link to a removed post.

### A5. Feature landing pages
- Titles follow "<primary keyword>: <benefit> | GrowX" in 60 characters or fewer (table in Decisions). The auto follow
  title already ranks and stays; List follow uses a truthful variant (see Decisions).
- Every feature page now has: hero with the store button, trust strip, a screenshot (TODO for three, see manual tasks),
  "How it works" in three steps, **"<Feature> or doing it by hand?"** (a small HTML table, rows stack on phones), **"Is
  <feature> safe to use?"** (pace, caps and limits, each line a fact from that page), the free vs Premium limits, 4 to 6
  FAQs, related features, free tools and guides, **use-case links**, a visible **Updated** date (also `dateModified`),
  and the final call to action. Data: `src/content/feature-extras.ts`. Test: `tests/feature-pages.test.ts`.

### A6. Use-case pages
- `/use-cases` and three pages: crypto-twitter, new-x-account, creators-and-founders (1,150 to 1,250 words of body text
  each, answer-first opening, question headings, a 3 to 5 step plan, FAQs with FAQPage data, Updated date).
- In the sitemap with real dates, linked from the footer, from every feature page they rely on, and from the blog
  posts they cite. Each owns its own intent (see the A4 note).

### A7. In-article calls to action and internal links
- `ExtensionCta` after each post's intro and at its end: the post's main feature, the store button (campaign
  blog-<slug>), the feature page and one free tool. Every post therefore links to at least one feature and one tool.
- Related guides: the post's own picks, then the newest posts in the same category, three in all.
- `scripts/check-internal-links.ts` crawls every sitemap page of a running build and reports broken internal links,
  links that point at a redirect, and orphan pages. Result in Before and after.

### A8. Images and page weight
- Every `<img>` has an alt attribute (`scripts/seo-check.mjs` fails otherwise); decorative ones use `alt=""` on purpose.
- Screenshots use `next/image` with sizes; only hero screenshots are preloaded. The header logo no longer is (it was
  preloaded on every page and competed with the hero image).
- Fonts were already `next/font` (Inter and Plus Jakarta Sans, latin subset, `display: swap`), so nothing changed there.
- The 435 KB homepage: 237 KB is the inline React Server Components payload (the page's own copy and component tree),
  28.6 KB is 111 inline SVG icons, 62 KB is class names. It is 57 KB gzipped. An SVG sprite would save about 20 KB raw
  (about 3 KB gzipped); not worth the risk to the design in this change. Numbers in Before and after.

### A9. Metadata, verification, IndexNow, What's new
- Home title "GrowX: Auto Follow & Growth Chrome Extension for X (Twitter)". Every title is 60 characters or fewer,
  every description 140 to 160 (`scripts/seo-check.mjs` and `tests/seo.test.ts` enforce both), one H1 per page.
- Every indexable page has its own Open Graph image. `twitter:creator` is @0x_nation; `twitter:site` appears only once
  GrowX's own handle is filled in.
- Sitemap `lastmod` is each page's real content date (`src/content/page-dates.json` from git, posts' `dateModified`).
- Search Console and Bing verification read `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION`.
- IndexNow: `/<key>.txt` is served from `INDEXNOW_KEY`; `scripts/indexnow.ts` submits changed sitemap URLs.
- /whats-new takes its title, H1 and description from the latest changelog entry (2.5.1), with a dated list of versions.

### B1. robots.txt and AI crawlers
- One group per AI crawler (OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot,
  Perplexity-User, Google-Extended, Applebot, Applebot-Extended, Bingbot, DuckAssistBot, Amazonbot, meta-externalagent,
  MistralAI-User) with `Allow: /` and the same private disallows. The retired anthropic-ai and Claude-Web are not listed.
- No bot protection or user-agent blocking exists in the code; Vercel's firewall is a manual check.
- `scripts/check-ai-bots.ts` fetches four pages as each crawler and checks status 200, the H1 and main content in raw
  HTML, no challenge, and its robots group.

### B2. One entity
- `site.definition`: "GrowX is a Chrome extension for X (Twitter) that grows your account with safe auto follow, a post
  scheduler, on-device AI writing and replies, analytics, and an unfollower tracker. It is free to start." Used on the
  home page, footer, /about, /press, llms.txt and the Organization, WebSite and SoftwareApplication descriptions.
- Organization `alternateName` and `sameAs` (store listing plus only filled profiles); SoftwareApplication name "GrowX"
  with the store name as `alternateName`; Person sameAs for Shahriar Ahmed.
- The disambiguation line is on /about, /press and llms.txt.

### B3. Fact sheet
- /press is "GrowX at a glance": one HTML table of facts from the site's config and copy, a visible "Last updated" that
  is also the page's `dateModified`. A launch date row stays hidden until `site.launchDate` is filled.

### B4. Answer-first openings, question headings, tables
- Every feature, tool, comparison, use-case and blog page opens with a 40 to 70 word direct answer
  (`tests/answer-first.test.ts`, `tests/feature-pages.test.ts`). Blog posts were not rewritten: eight had sentences
  moved or split, two got one opening sentence from facts already in the post.
- 42 of 43 posts have at least one question heading (24 headings converted, ids unchanged).
- Tables are real HTML: feature "by hand" tables, comparison tables, the pricing table, the fact sheet, and a new post
  table block (used for the follow-limit post's pace presets).

### B5. Comparison pages
- Every /alternatives page has the same eight-row table (free plan, starting price, platform, auto follow, scheduler,
  AI writing, analytics, unfollower tracking). A detail our copy never confirmed reads "Check" with a TODO naming the
  page to verify it on. Each links the competitor's pricing page (nofollow) and has "When to choose <tool> instead".
- GrowX prices come from `src/config/pricing.ts`. The page says when GrowX's prices were checked; "Prices checked on
  <date>" for the competitor appears only once someone fills `theirPricesChecked` after reading their pricing page.
- Both best-of posts open with "We make GrowX. This list includes it, and we explain the trade-offs."

### B6. Pricing table and offers
- /pricing "Every plan at a glance" is one HTML table, and the JSON-LD `offers` and llms.txt read the same config
  (`PLAN_SUMMARY`, `planSummary`, `PLAN_LENGTH`), so they cannot drift (`tests/pricing-table.test.ts`).

### B7. Freshness
- A visible "Updated <date>" that matches `dateModified` on every post, feature page, use-case page and the fact sheet
  ("Last updated"). /whats-new lists every version with its date. Dates moved only where content materially changed.

### B8. llms.txt
- A short markdown summary (definition, disambiguation, features, Free vs Premium, safety, key pages, top 10 guides),
  sent with `X-Robots-Tag: noindex`.

### B9. AI visibility
- Visits referred by ChatGPT, Perplexity, Gemini, Copilot or Claude (or `utm_source=chatgpt.com`) send
  `ai_search_visit` { channel: "AI search", ai_source, path }. AI crawler visits are logged as `{ event: "ai_crawler" }`.
- `docs/ai-visibility-prompts.md`: 20 prompts to run monthly, with a results table.

### B10. Spam guard and content plan
- `docs/content-plan.md`: rules (one intent per page, facts only, no bulk near-duplicate pages), 25 long-tail topics,
  intents already owned, and thin or overlapping posts with a recommendation each. Nothing applied.

## Decisions where the brief meets an existing rule or a policy

- **aggregateRating (A3).** Google's review snippet guidelines say not to mark up ratings collected on other websites.
  The 5.0 rating is collected on the Chrome Web Store, so the markup ships switched off (`socialProof.markUpRating`).
- **Badges (A2).** `src/data/badges.ts` notes that some directories ask for a dofollow badge, ideally in the footer.
  The brief removes and nofollows them; done as asked, with the risk in the manual tasks.
- **Current version.** The brief says 2.5.0; the changelog's latest is 2.5.1, so titles say 2.5.1 and follow releases.
- **Feature titles (A5).** Rendered titles, all 60 characters or fewer:

  | Page | Title |
  |---|---|
  | twitter-auto-follow | Twitter Auto Follow Tool: Smart X Auto Follow Extension (kept: it already ranks, and the pattern would drop "tool" and "X auto follow"; not clearly better) |
  | twitter-unfollower-tracker | Who Unfollowed Me on Twitter (X): Free Daily Tracker \| GrowX |
  | twitter-unfollow-tool | Twitter Unfollow Tool: Unfollow Non-Followers Safely \| GrowX (already matched) |
  | twitter-post-scheduler | Free Tweet Scheduler Extension: Posts & Threads on X \| GrowX |
  | twitter-analytics | Twitter Analytics Chrome Extension: Free Post Stats \| GrowX |
  | ai-tweet-writer | AI Tweet Writer, On-Device: Private, No API Key \| GrowX |
  | twitter-reply-targets | AI Reply Assistant for X: Reply Early, Approve All \| GrowX |
  | twitter-list-follow | Follow a List of Twitter Accounts: Paste or Upload \| GrowX |

- **List follow keyword.** The brief's keyword is "Follow Twitter List Members". List follow cannot read X Lists: the
  extension's `shared/lists.js` skips List links, and an X List's members can only be added as an auto follow source
  (Premium). A title promising it would describe a feature the page does not have, so the title says what List follow
  does, and a new FAQ ("Can I follow all members of an X (Twitter) List?") explains the auto follow route.
- **Unfollower tracker vs the blog post.** The brief gives the tracker "Who Unfollowed Me on Twitter (X)", which
  /blog/who-unfollowed-me-on-twitter also targets. Done as asked; watch both in Search Console (manual tasks).
- **Analytics FAQs.** It had 7 (the brief asks for 4 to 6); two about data access and storage became one, no answer
  text dropped.
- **Competitor prices (B5).** Nobody has checked competitor pricing pages yet (they were not reachable from the build
  machine), so no competitor price is shown and the page never says their prices were checked.
- **Clean store URL in structured data.** Every clickable store link has UTM tags; JSON-LD and llms.txt keep the clean
  listing URL.

## A4 decisions: keyword cannibalization

Every page in each cluster was read before deciding. The default decision was applied unless the content clearly served
a different search intent. A merge moved the unique, still-true content into the winner, removed the loser from the
posts data (so it leaves the sitemap, RSS feed, blog index and llms.txt), added a one-hop permanent redirect
(`src/content/redirects.ts`, used by `next.config.ts`) and rewrote every internal link to the winner.

| Cluster | Decision | Why |
|---|---|---|
| A. Circleboom | /blog/circleboom-alternatives, /blog/circleboom-vs-growx and /blog/growx-vs-circleboom-cost merged into the new /alternatives/circleboom (same template as /alternatives/hypefury), listed on /alternatives | Three posts answered one question ("Circleboom alternative / vs GrowX"). The page keeps their sections, table, pick lists and FAQs. The "$20 a month" example and "Is GrowX cheaper? Yes" were dropped: our copy never verified Circleboom's price. |
| B. Hypefury | /blog/hypefury-alternatives merged into /alternatives/hypefury | Same intent. Its unique sections (growth, other alternatives by job, evergreen tips, move steps) moved over. |
| C. Typefully vs Tweet Hunter | Kept; cross-linked with /alternatives/typefully and /alternatives/tweet-hunter (and the two other comparison pages) | A head-to-head between two competitors is a different query from "<tool> alternative". |
| D. Growth pillar | /blog/how-to-grow-on-twitter-x merged into /blog/how-to-get-more-followers-on-twitter. /blog/first-1000-followers-on-x retitled "First 1,000 Followers on Twitter (X): New Account Guide"; /blog/twitter-growth-plan retitled "Twitter Growth Plan: 30 Days on X, Week by Week". Both link to the pillar | The two "how to grow" posts competed for the same head term. The child posts now own narrower intents (a new account's first milestone; a dated 30-day plan). |
| E. Follow limits | /blog/bulk-follow-twitter-safely merged into /blog/mass-follow-twitter-limits, retitled "Twitter (X) Follow Limit Per Day: How Many Is Safe?". /blog/follow-for-follow-twitter kept | Same intent (how many follows a day is safe). Follow for follow is a different question. |
| F. Product docs | /blog/how-growx-auto-follow-works, /blog/twitter-follow-back-score-growx and the scoring part of /blog/growx-features-guide-scoring-filters-cleanup moved into /features/twitter-auto-follow; /blog/ai-tweet-writer-growx-ai into /features/ai-tweet-writer; the rest of the features guide into /features and the feature pages; /blog/growx-potential-best-practices-roadmap into /how-it-works ("Nine habits for growing safely") | Product documentation belongs on the feature pages, which own the commercial keywords. The roadmap's old 2.4.4 tour, its future promises ("What comes next") and an unbacked claim were dropped rather than moved. |
| G. Blog and tool pairs | Kept both, linked both ways: twitter-shadowban and the shadowban checker, twitter-follower-ratio and the ratio calculator, how-to-write-a-twitter-thread and the thread maker, twitter-bio-ideas and the bio generator, tweet-ideas and tweet templates. The bio generator's title no longer says "bio ideas" ("Twitter Bio Generator: Free X Bio Maker") | Tools own "checker / calculator / generator / maker", posts own "what is / ideas / how to". The two missing post-to-tool links were added as one sentence each. |
| H. Unfollow and analytics | Kept /blog/unfollow-non-followers-twitter, /blog/unfollow-inactive-accounts-twitter, /blog/twitter-analytics-guide and /blog/twitter-analytics-tools; each already links to its feature page | The feature pages own the commercial keywords ("twitter unfollow tool", "twitter analytics chrome extension"); the posts answer how-to and tool-choice questions. |

Use-case pages (A6) were checked against the same rule: the new-account page targets growing a new account safely (the
first-1,000 post owns that milestone), and the founders page targets growing on X as a founder or creator (the
build-in-public post owns "build in public").

Outreach templates in `docs/BACKLINKS.md` and `docs/backlinks/` now point at the final URLs, so new backlinks skip the
redirect.

## Full redirect map

All rules live in `next.config.ts` `redirects()`, `permanent: true` (HTTP 308). Merged URLs go to the absolute canonical
URL, so a request on either host reaches the final page in one hop. No target redirects again.

| From | To | Why |
|---|---|---|
| /blog/circleboom-alternatives | https://www.growxapp.org/alternatives/circleboom | A4 cluster A. Removed on 1 January 2027: the page is back as a list of options (round 5) |
| /blog/circleboom-vs-growx | https://www.growxapp.org/alternatives/circleboom | A4 cluster A |
| /blog/growx-vs-circleboom-cost | https://www.growxapp.org/alternatives/circleboom | A4 cluster A |
| /blog/hypefury-alternatives | https://www.growxapp.org/alternatives/hypefury | A4 cluster B |
| /blog/how-to-grow-on-twitter-x | https://www.growxapp.org/blog/how-to-get-more-followers-on-twitter | A4 cluster D |
| /blog/bulk-follow-twitter-safely | https://www.growxapp.org/blog/mass-follow-twitter-limits | A4 cluster E |
| /blog/how-growx-auto-follow-works | https://www.growxapp.org/features/twitter-auto-follow | A4 cluster F |
| /blog/twitter-follow-back-score-growx | https://www.growxapp.org/features/twitter-auto-follow | A4 cluster F |
| /blog/ai-tweet-writer-growx-ai | https://www.growxapp.org/features/ai-tweet-writer | A4 cluster F |
| /blog/growx-features-guide-scoring-filters-cleanup | https://www.growxapp.org/features | A4 cluster F |
| /blog/growx-potential-best-practices-roadmap | https://www.growxapp.org/how-it-works | A4 cluster F |
| /blog/:slug/opengraph-image | /blog/:slug/opengraph-image/card | Existing: old social card URLs |
| any path on growxapp.org | https://www.growxapp.org/:path* | Existing: bare domain to the canonical host |

Rewrite (not a redirect): `/<key>.txt` (8 to 128 letters, digits or dashes) serves the IndexNow key from `INDEXNOW_KEY`.

## Checks and how to run them

| Check | Command | Result on the final build |
|---|---|---|
| Lint | `npm run lint` | Pass, no problems |
| Typecheck | `npm run typecheck` | Pass |
| Unit tests | `npm test` | 753 passed in 50 files |
| Production build | `npm run build` | Pass (also green in GitHub CI on the pushed branch) |
| Browser flows | `npm run test:e2e` | 1652 passed, 0 failed (desktop and phone crawl of 48 public pages, SEO audit of rendered HTML, merged URL redirects, sign-in, billing and dashboard flows against a mock backend) |
| SEO audit of built HTML | `node scripts/seo-check.mjs` | 83 indexable pages, 0 errors, 0 warnings |
| Redirects | `node scripts/check-redirects.ts` (with `npm run start`) | 11 of 11: one 308 to a live page, from www and the bare domain |
| AI crawlers | `node scripts/check-ai-bots.ts` | 16 crawlers by 4 pages: 200, H1 and content in raw HTML, own robots group |
| Internal links | `node scripts/check-internal-links.ts` | 83 pages: 0 broken, 0 to a redirect, 0 orphans |

## Files touched

124 files: 47 added, 76 changed, 1 deleted (`git diff --stat 6f0a93a..seo-geo-overhaul`). Unmarked files were changed.

**Config and routing** (6): `next.config.ts`, `src/config/pricing.ts`, `src/config/site.ts`, `src/config/social-proof.ts` (added), `src/proxy.ts`, `tsconfig.json`.

**Content data** (22): `src/content/alternatives.ts`, `src/content/faq.ts`, `src/content/feature-extras.ts` (added), `src/content/feature-pages.ts`, `src/content/page-dates.json`, `src/content/post-features.ts`, `src/content/posts-brand.ts`, `src/content/posts-compare.ts`, `src/content/posts-create.ts`, `src/content/posts-growth.ts`, `src/content/posts-insights.ts`, `src/content/posts-marketing.ts`, `src/content/posts-profile.ts`, `src/content/posts-round4.ts`, `src/content/posts-round5.ts`, `src/content/posts-strategy.ts`, `src/content/posts.ts`, `src/content/redirects.ts` (added), `src/content/releases.ts`, `src/content/use-cases.ts` (added), `src/data/badges.ts`, `src/data/testimonials.ts` (added).

**Pages and routes** (48): `src/app/about/opengraph-image.tsx` (added), `src/app/about/page.tsx`, `src/app/alternatives/[slug]/page.tsx`, `src/app/alternatives/opengraph-image.tsx`, `src/app/alternatives/page.tsx`, `src/app/api/indexnow-key/[key]/route.ts` (added), `src/app/blog/[slug]/page.tsx`, `src/app/blog/page.tsx`, `src/app/contact/opengraph-image.tsx` (added), `src/app/contact/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/faq/opengraph-image.tsx` (added), `src/app/faq/page.tsx`, `src/app/featured/opengraph-image.tsx` (added), `src/app/featured/page.tsx`, `src/app/features/[slug]/page.tsx`, `src/app/features/page.tsx`, `src/app/how-it-works/opengraph-image.tsx` (added), `src/app/how-it-works/page.tsx`, `src/app/layout.tsx`, `src/app/llms.txt/route.ts`, `src/app/page.tsx`, `src/app/press/opengraph-image.tsx` (added), `src/app/press/page.tsx`, `src/app/pricing/page.tsx`, `src/app/privacy/opengraph-image.tsx` (added), `src/app/privacy/page.tsx`, `src/app/refund-policy/opengraph-image.tsx` (added), `src/app/refund-policy/page.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/terms/opengraph-image.tsx` (added), `src/app/terms/page.tsx`, `src/app/tools/page.tsx`, `src/app/tools/tweet-character-counter/page.tsx`, `src/app/tools/tweet-templates/page.tsx`, `src/app/tools/twitter-bio-generator/page.tsx`, `src/app/tools/twitter-bold-text-generator/page.tsx`, `src/app/tools/twitter-engagement-rate-calculator/page.tsx`, `src/app/tools/twitter-follower-ratio-calculator/page.tsx`, `src/app/tools/twitter-shadowban-checker/page.tsx`, `src/app/tools/twitter-thread-maker/page.tsx`, `src/app/use-cases/[slug]/opengraph-image.tsx` (added), `src/app/use-cases/[slug]/page.tsx` (added), `src/app/use-cases/opengraph-image.tsx` (added), `src/app/use-cases/page.tsx` (added), `src/app/whats-new/opengraph-image.tsx` (added), `src/app/whats-new/page.tsx`.

**Components and libraries** (20): `src/components/alternatives/comparison-table.tsx`, `src/components/blog.tsx`, `src/components/blog/extension-cta.tsx` (added), `src/components/blog/post-cover.tsx`, `src/components/cws-link.tsx` (added), `src/components/featured-on.tsx`, `src/components/footer-store-link.tsx` (added), `src/components/home/cta-band.tsx`, `src/components/json-ld.tsx`, `src/components/logo.tsx`, `src/components/plans-table.tsx` (added), `src/components/site-analytics.tsx` (added), `src/components/site-footer.tsx`, `src/components/testimonials.tsx` (added), `src/components/tools/tool-page.tsx`, `src/components/trust-strip.tsx` (added), `src/components/use-case-links.tsx` (added), `src/lib/ai-crawlers.ts` (added), `src/lib/cws.ts` (added), `src/lib/seo.ts`.

**Scripts** (6): `scripts/check-ai-bots.ts` (added), `scripts/check-internal-links.ts` (added), `scripts/check-redirects.ts` (added), `scripts/indexnow.mjs` (deleted), `scripts/indexnow.ts` (added), `scripts/seo-check.mjs`.

**Tests** (13): `tests/ai-crawlers.test.ts` (added), `tests/answer-first.test.ts` (added), `tests/cws.test.ts` (added), `tests/e2e/flows.mjs`, `tests/entity.test.ts` (added), `tests/feature-pages.test.ts` (added), `tests/featured-on.test.ts`, `tests/llms.test.ts` (added), `tests/pricing-table.test.ts` (added), `tests/redirects.test.ts` (added), `tests/seo.test.ts`, `tests/site-analytics.test.ts` (added), `tests/social-proof.test.ts` (added).

**Docs** (9): `SEO_CHANGES.md` (added), `docs/BACKLINKS.md`, `docs/SEO.md`, `docs/ai-visibility-prompts.md` (added), `docs/backlinks/answer-bank.md`, `docs/backlinks/guest-posts.md`, `docs/backlinks/round-4.md`, `docs/backlinks/round-5.md`, `docs/content-plan.md` (added).

## Manual tasks for Shahriar

Do these after the branch is merged and deployed. Each one needs your accounts or your judgment, so none was done here.

1. **Google Search Console.** Add the `www.growxapp.org` property (put the token in `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`
   in Vercel, Production, then redeploy, or verify by DNS). Submit `https://www.growxapp.org/sitemap.xml`. Use URL
   Inspection on two merged URLs (for example /blog/circleboom-vs-growx) to see the 308 to the new page, and request
   indexing for /use-cases, /alternatives/circleboom and the eight feature pages.
2. **Bing Webmaster Tools.** Import the site from Search Console (or set `NEXT_PUBLIC_BING_SITE_VERIFICATION`), then
   submit the same sitemap. Copilot answers draw on Bing's index.
3. **IndexNow.** Make a key of 8 to 128 letters, digits or dashes, set `INDEXNOW_KEY` in Vercel (Production) and
   redeploy. Check that `https://www.growxapp.org/<key>.txt` shows the key. Then run `node scripts/indexnow.ts --all`
   once, and `node scripts/indexnow.ts` after later deploys (it sends pages changed in the last 3 days).
4. **Vercel Firewall and bot protection.** In the Vercel dashboard (Firewall), make sure no rule, "Bot Protection" or
   "AI bots" managed ruleset blocks the crawlers listed in robots.txt (OAI-SearchBot, ChatGPT-User, GPTBot,
   Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Applebot, Bingbot and the rest). The code
   blocks none of them. In Vercel's logs, search for `"event":"ai_crawler"` to see them arrive.
5. **Analytics.** `add_to_chrome_click` and `ai_search_visit` go to Vercel Web Analytics as custom events (these need a
   Vercel plan with custom events) and to GA4 through the Google tag. In GA4, add a custom channel group "AI search"
   (Admin, Data display, Channel groups) for sources matching chatgpt.com, chat.openai.com, perplexity.ai,
   gemini.google.com, copilot.microsoft.com and claude.ai, and mark `add_to_chrome_click` as a key event.
6. **Social profiles.** Fill GrowX's own profiles in `src/config/site.ts` (`profiles`: X, Product Hunt, YouTube,
   Crunchbase, F6S) and `launchDate`, only with real values. They feed the Organization `sameAs`, `twitter:site` and the
   fact sheet. Empty values stay out of the page.
7. **Testimonials.** `src/data/testimonials.ts` is empty, so the section is hidden. Add only real quotes you have
   permission to use (name, handle, text, source, link, date).
8. **Fact sheet.** Check every row on /press. The launch date row appears once `site.launchDate` is filled.
9. **Social proof numbers.** Update `src/config/social-proof.ts` (rating, rating count, users, `updatedAt`) from the
   Chrome Web Store listing once a month. They show in the trust strip on the home page, /pricing and feature pages.
10. **Rating markup.** Read Google's review snippet guidelines, then decide on `socialProof.markUpRating`. It is off
    because the ratings are collected on the Chrome Web Store, not on growxapp.org.
11. **Directory badges.** On 28 Nov 2026 every directory badge was removed; only the Product Hunt badge remains, on
    /featured (nofollow). Directories that asked for a badge on the site may drop their listing; check the ones that
    matter to you.
12. **Competitor prices.** On each /alternatives page, open the competitor's pricing page, fill the Free plan and
    Starting price cells marked "Check" (and any other "Check" you can confirm) in `src/content/alternatives.ts`, then
    set `theirPricesChecked` to that day. Confirm Circleboom's pricing page path (now its homepage).
13. **Screenshots.** Capture the Cleanup, AI Reply Assistant and List follow pages with demo data and use them on those
    three feature pages (TODO comments in `src/content/feature-pages.ts`). The store images are dark marketing
    composites with their own headlines, so they do not fit the site's screenshot style as they are.
14. **List follow keyword.** If you want the List follow page to target "follow Twitter List members", List follow
    first needs to accept X List links (a product change in the extension). The page explains the auto follow route
    for now.
15. **Search Console watch list.** After four to six weeks, check for two pages ranking for the same queries:
    /features/twitter-unfollower-tracker and /blog/who-unfollowed-me-on-twitter; /blog/first-1000-followers-on-x and
    /blog/twitter-growth-plan. Merge with a redirect if they compete. `docs/content-plan.md` lists more candidates.
16. **AI visibility, monthly.** Run the 20 prompts in `docs/ai-visibility-prompts.md` in ChatGPT, Perplexity, Gemini,
    Claude, Copilot and Google AI Mode, and log whether GrowX is mentioned and cited.
17. **Backlinks already placed.** Links to the eleven old URLs still work through the redirects. Where you can edit a
    placed link, point it at the new URL (the redirect map above).

---

# SEO gap fix: GrowX vs Circleboom (branch `seo-gap-fix`)

Started 28 Nov 2026 (audit dated 29 Nov 2026). Work is on the `seo-gap-fix` branch only; nothing goes to `main`.
It builds on the overhaul above and keeps all of it (UTM helper, trust strip, AI crawler rules, use cases, comparison
pages, llms.txt, redirects).

## Plan (written before any edit)

Product claims come only from `docs/PRODUCT_FACTS.md` (taken from the extension source), the site copy and the
changelog (`src/content/releases.ts`). Anything else is skipped and listed as "skipped: not confirmed".

1. **Auto follow back as the primary keyword.** Revert the temporary "smart follow" wording (commit 48e7b0b) so the copy
   that ranked returns, then set the requested titles: home "GrowX: Auto Follow & Growth Chrome Extension for X
   (Twitter)", /features "GrowX Features: Auto Follow, Scheduler, AI & Analytics", /features/twitter-auto-follow
   "Twitter Auto Follow Extension: Smart, Safe Follows" with the H1 "Twitter auto follow that targets people likely to
   follow back". Home description starts with the store description. "Smart follow" stays as a secondary phrase.
2. **Job pages.** Thirteen pages, one job each, on the feature page template (same route, same components), each with a
   40 to 70 word answer, steps, safety and limits, 4 to 6 FAQs (FAQPage), a link to its parent feature page, two posts,
   one tool and the `cwsUrl` CTA. All thirteen candidates are backed by PRODUCT_FACTS.md (checked one by one), so none is
   skipped. Where a post already owns the how-to keyword, the job page takes the tool intent and both link to each
   other. /features becomes a hub grouped by job (Follow, Unfollow and cleanup, Write and schedule, Analytics); the
   header menu, footer, sitemap, parent pages and related posts link the new pages.
3. **Three free tools** on the tool template, all client-side: growth calculator, username generator, profile checker.
4. **Three comparison pages** on the Circleboom template: PhantomBuster, Fedica, SocialDog. Competitor facts only from
   their own public pages read on the day; otherwise "Check" with a TODO.
5. **Brand and trust.** `sameAs` from config with TODO slots (X, Product Hunt, G2, Capterra, AlternativeTo, Crunchbase,
   YouTube), `twitter:site` from config, `aggregateRating` from `config/social-proof.ts` on every page that shows the
   trust strip (the brief asks for it; the Google guideline risk is noted below), a config-driven trust line on feature
   pages, the exact disambiguation line on /about and /press, and a "Find GrowX on" block on /press.
6. **Page weight.** Measure, then cut the RSC payload and repeated markup: decorative demos load on the client, one
   SVG sprite for repeated icons, no duplicate hero demo. Before and after sizes recorded here.
7. **Freshness.** Only posts that get a real content change (links to the new pages and tools, facts checked against
   the changelog) get a new `dateModified`.
8. **Checks.** Internal links, redirects, JSON-LD parse, rating and offers matching the visible text, new page metadata;
   then lint, typecheck, tests and a production build.

Baseline sizes (local production build of `main` at 48e7b0b): home 430 KB, /features 332 KB, feature pages 192 to
275 KB (/features/twitter-auto-follow 259 KB). About 55% of each page is the inline RSC payload.

## Status

Done on 28 Nov 2026, on `seo-gap-fix` only (not merged, nothing pushed to `main`). One commit per task. Lint, typecheck,
812 unit tests, the production build, `scripts/seo-check.mjs` (102 indexable pages, 0 errors),
`scripts/check-internal-links.ts`, `scripts/check-redirects.ts` and `scripts/check-ai-bots.ts` all pass.

## Pages added

**Job pages** (Task 2). Same route and components as the feature pages; each has the primary keyword in its title, H1
and first paragraph, a 40 to 70 word answer, three steps, safety and limits, 4 to 6 FAQs (FAQPage), a link to its
parent feature page, two posts, one or two free tools and the store CTA. Body words exclude menus, cards and footer.

| URL | Primary keyword | Title (plus " \| GrowX") | Parent feature page | Body words |
|---|---|---|---|---|
| /features/follow-followers-of-any-account | followers of any X account | Follow the Followers of Any X Account | twitter-auto-follow | 977 |
| /features/follow-from-post-likes-and-replies | follow people who liked | Follow People Who Liked or Replied to a Post on X | twitter-auto-follow | 930 |
| /features/follow-from-hashtags-and-search | follow Twitter users by hashtag | Follow Twitter Users by Hashtag or Keyword | twitter-auto-follow | 945 |
| /features/bulk-follow-twitter | bulk follow on Twitter | Bulk Follow on Twitter, Safely: A List Tool for X | twitter-list-follow | 928 |
| /features/auto-unfollow-non-followers | auto unfollow | Auto Unfollow People Who Don't Follow Back on X | twitter-unfollow-tool | 929 |
| /features/unfollow-inactive-twitter-accounts | unfollow inactive Twitter accounts | Unfollow Inactive Twitter Accounts: Cleanup Tool | twitter-unfollow-tool | 904 |
| /features/twitter-follower-tracker | track new followers on Twitter | Track New Followers on Twitter (X) Every Day | twitter-unfollower-tracker | 913 |
| /features/twitter-thread-scheduler | schedule Twitter threads | Schedule Twitter Threads: Thread Scheduler for X | twitter-post-scheduler | 927 |
| /features/best-time-to-post-on-twitter | best time to post on X | Find Your Best Time to Post on X: Heat Map Tool | twitter-post-scheduler | 902 |
| /features/x-reply-buttons | one-click AI replies | One-Click AI Replies in X's Reply Box | twitter-reply-targets | 939 |
| /features/twitter-audience-quality | how real your Twitter audience is | Check How Real Your Twitter Audience Is | twitter-analytics | 906 |
| /features/twitter-top-fans | top fans on X | See Your Top Fans on X (Twitter) | twitter-analytics | 926 |
| /features/manage-multiple-x-accounts | manage multiple X accounts | Manage Multiple X Accounts in One Extension | twitter-post-scheduler | 921 |

**Free tools** (Task 3), client-side only, on the tool template (WebApplication, FAQPage, CTA):

| URL | Primary keyword | What it does |
|---|---|---|
| /tools/twitter-growth-calculator | Twitter growth calculator | Days and follows to a follower goal from followers, goal, daily follows and the user's own follow-back rate; formula on the page; labeled an estimate |
| /tools/twitter-username-generator | Twitter username generator | Handle ideas from a name and niche words, checked only for 4 to 15 characters and letters, numbers, underscores; says availability is checked on X |
| /tools/x-profile-checker | X profile checker | Six-question self-check (photo, header, bio, pinned post, link, posting) with a score out of 100 and fixes; nothing is fetched |

**Comparison pages** (Task 4), on the Circleboom template: /alternatives/phantombuster (PhantomBuster alternative),
/alternatives/fedica (Fedica alternative), /alternatives/socialdog (SocialDog alternative). Listed on /alternatives.

Sitemap: 83 URLs before this branch, 102 after. Every new page has a unique title of 60 characters or fewer, a 140 to 160
character description, one H1, a canonical, an OG image and a real `lastmod` (src/content/page-dates.json).

## Pages skipped

None was skipped as "not confirmed": all thirteen job pages are backed by docs/PRODUCT_FACTS.md. Three titles differ
from the brief so they stay true or avoid cannibalization:

- **x-reply-buttons**: "One-Click AI Replies in X's Reply Box" instead of "Under Every X Post". The buttons sit beside X's
  reply box (under a post and in X's reply dialog), not under every post in the timeline.
- **best-time-to-post-on-twitter**: the post at /blog/best-time-to-post-on-twitter owns the how-to keyword, so the job
  page takes the tool intent ("Heat Map Tool").
- **unfollow-inactive-twitter-accounts**: the post /blog/unfollow-inactive-accounts-twitter owns the how-to, so the job
  page title ends in "Cleanup Tool".

## Overlaps (job page vs. existing page) and how they are split

| Job page (tool intent) | Existing page (keeps its intent) | Links |
|---|---|---|
| /features/best-time-to-post-on-twitter | /blog/best-time-to-post-on-twitter (how-to) | both ways |
| /features/unfollow-inactive-twitter-accounts | /blog/unfollow-inactive-accounts-twitter (how-to) | both ways |
| /features/auto-unfollow-non-followers | /blog/unfollow-non-followers-twitter (how-to), /features/twitter-unfollow-tool ("unfollow tool") | both ways |
| /features/bulk-follow-twitter | /blog/mass-follow-twitter-limits (follow limit per day), /blog/how-to-build-a-twitter-follow-list, /features/twitter-list-follow ("follow a list") | both ways |
| /features/twitter-thread-scheduler | /blog/how-to-write-a-twitter-thread, /features/twitter-post-scheduler | both ways |
| /features/twitter-follower-tracker | /features/twitter-unfollower-tracker ("who unfollowed me"), /blog/who-unfollowed-me-on-twitter | both ways |
| /features/follow-from-hashtags-and-search | /blog/twitter-hashtags-guide (using hashtags in posts) | both ways |

Watch these pairs in Search Console for four to six weeks (manual task 6).

## Title and keyword changes

| Page | Before (live on 28 Nov) | After |
|---|---|---|
| / | GrowX: Auto Follow & Growth Chrome Extension for X (temporary "smart follow" version) | GrowX: Auto Follow & Growth Chrome Extension for X (Twitter) |
| / description | "...smart follow, post scheduler..." | "Auto follow, unfollow tool, tweet scheduler, unfollower tracker and AI replies for X (Twitter). Safe pacing, no password. GrowX is free to start." |
| /features | GrowX Features: Smart Follow, Scheduler, AI & Analytics | GrowX Features: Auto Follow, Scheduler, AI & Analytics |
| /features/twitter-auto-follow | Twitter Follow Tool: Smart Follow for X Growth | Twitter Auto Follow Extension: Smart, Safe Follows \| GrowX |

The temporary "smart follow" wording (48e7b0b) was reverted everywhere, so "auto follow" is back in every title, H1, nav
label and description that had it; "smart follow" stays as a secondary keyword and one sentence on the auto follow page.
The lead of /features/twitter-auto-follow now starts "GrowX is a Twitter auto follow extension...". Note: if the
payment provider review is still open, this puts "auto follow" back on the live site once the branch is merged.

## Competitor sources (Task 4)

Read on 28 Nov 2026 on each product's own site. A session environment that allows these hosts was created and approved
for this ("GrowX research (web)").

- PhantomBuster: phantombuster.com/pricing (14-day trial, no card; cloud runs; billing), support.phantombuster.com
  "What Each PhantomBuster Plan Includes" (updated 23 Oct 2026: Start $69 or $56 yearly, Grow $159, Scale $439; Free plan
  after the trial), "How to Make the Most of Your PhantomBuster Free Trial" (18 May 2026) and "How to Use the Twitter/X
  Auto Follow" (3 Jun 2026: profile URLs in, 50 to 80 actions a day recommended, unfollow if they don't follow you).
  Not confirmed: unfollower tracking (table says "Check", TODO in src/content/alternatives.ts).
- Fedica: fedica.com/signup/ (where fedica.com/pricing redirects: Free, Publish $10 or $15, Grow $19 or $29, Research $79
  or $129), fedica.com/twitter/who-unfollowed (Grow plan or higher), fedica.com/twitter/tweet-scheduler (free on every plan).
- SocialDog: social-dog.net/en/pricing/ (Free; Personal $9 yearly or $14 monthly; 7-day trial; prices exclude tax),
  help.social-dog.net Free Plan overview (25 follows and 100 unfollows a day), plan features and security pages.

The comparison tables say "Prices checked on 28 Nov 2026" and link each pricing page. tests/seo.test.ts allows a
competitor price only in the price rows and only with that checked date; ratings and review language stay banned.

## Brand and trust (Task 5) decisions

- **aggregateRating is on**, as briefed, on the SoftwareApplication node of every page that shows the trust strip (home,
  /pricing, feature, job and use-case pages). Risk: Google's review snippet guidelines ask sites not to mark up ratings
  collected elsewhere (these come from the Chrome Web Store), so Google may ignore it or, at worst, take manual action.
  One switch turns it off everywhere: `socialProof.markUpRating` in src/config/social-proof.ts.
- So that every marked-up value is visible, the trust strip now shows the count: "Rated 5.0 (12 ratings) on the Chrome
  Web Store". The feature page line reads "Rated 5.0 (12 ratings) on the Chrome Web Store · No X password · Your data
  stays in your browser", all from config. scripts/seo-check.mjs fails a page whose rating or offer prices are not shown.
- `sameAs` and the new "Find GrowX on" block on /press read the same list: the store listing plus every filled slot in
  `site.profiles`. Product Hunt is filled with the listing behind the /featured badge; X, G2, Capterra, AlternativeTo,
  Crunchbase, YouTube and F6S are empty TODO slots and stay hidden. `twitter:site` appears once `profiles.x` is filled.
- The disambiguation line on /about and /press is now word for word: "GrowX (growxapp.org) is the Chrome extension for X
  made by Shahriar Ahmed. It is not connected to other products or companies named GrowX."

## Page weight (Task 6), before and after

HTML of a local production build, including the inline RSC payload.

| Page | Before (main at 48e7b0b) | After | Target met (under 150 KB) |
|---|---|---|---|
| / (home) | 430 KB | 303 KB | no |
| /features | 332 KB | 246 KB | (not in scope) |
| /features/twitter-auto-follow | 259 KB | 204 KB | no |
| /features/twitter-analytics | 275 KB | 182 KB | no |
| /features/ai-tweet-writer | 245 KB | 184 KB | no |
| /features/twitter-post-scheduler | 228 KB | 178 KB | no |
| /features/twitter-reply-targets | 234 KB | 180 KB | no |
| /features/twitter-unfollow-tool | 227 KB | 170 KB | no |
| /features/twitter-unfollower-tracker | 217 KB | 166 KB | no |
| /features/twitter-list-follow | 192 KB | 161 KB | no |
| 13 job pages | (new; 188 to 223 KB on the first build) | 137 to 144 KB | yes |
| /pricing | 309 KB (measured after Tasks 1 to 5) | 240 KB | (not in scope) |

What changed: decorative demos render in the browser (`LazyDemo`, next/dynamic with ssr off, fixed placeholder heights,
no layout shift); the feature hero demo renders once instead of twice; icon styles moved into one `.ic` class and the
five most repeated icons share a sprite; buttons, FAQ rows, feature and post cards, footer links and section headings
use short component classes; feature pages show three related guides instead of six; job and use-case pages carry a
lean SoftwareApplication node; next/image widths trimmed.

Why the home and feature pages are still above 150 KB: App Router pages carry every server-rendered element twice (once
as HTML, once in the inline RSC payload), so a page weighs about twice its markup. The feature pages have 2,000 to 4,400
words of real content, and the home page has eleven sections. Getting under 150 KB would mean cutting content or whole
sections (for example the showcase chapters, the tools grid or the long FAQ on the home page), which this brief said to
keep. Options for later, each a product decision: fewer home sections, the long feature copy split into job pages, or
lighter post cards without cover art.

## Freshness (Task 7)

All 28 posts last updated 29 to 31 Oct already opened with a 40 to 70 word answer and matched the 2.5.1 facts (paces,
plan and area names), so no answer or fact needed changing. Fifteen of them gained a paragraph linking the new job pages
or tools; four newer posts that own a job page's how-to keyword link back to it. Only those 19 posts (plus the
Typefully vs Tweet Hunter guide, which now links the three new comparisons) have dateModified 28 Nov 2026; the other 13
keep their dates.

## Checks (Task 8)

- `node scripts/seo-check.mjs`: 102 indexable pages, 0 errors (titles, descriptions, H1, canonical, OG image, JSON-LD
  parse, FAQ visibility, offer prices and aggregateRating against the visible text, sitemap vs. pages).
- `npx tsx scripts/check-internal-links.ts`: 102 sitemap pages linked, 0 orphans, every internal link 200.
- `npx tsx scripts/check-redirects.ts`: all 11 merged URLs, 308 in one hop.
- `npx tsx scripts/check-ai-bots.ts`: all 16 AI crawlers get the real pages.
- `npm run lint`, `npm run typecheck`, `npm test` (812 tests), `npx next build`.

## Manual tasks for Shahriar

1. **Review sites and Product Hunt.** Create listings on G2, Capterra and AlternativeTo, then put the URLs in
   `site.profiles` (src/config/site.ts). Product Hunt is already filled with the listing behind your /featured badge;
   check it is the listing you want in `sameAs`.
2. **GrowX's own X account.** Create it and set `site.profiles.x` (with @). That also turns on `twitter:site`.
3. **Search Console and Bing.** After merging and deploying: request re-indexing for /, /features and
   /features/twitter-auto-follow (it ranks #5 and Google still shows the old title), submit
   https://www.growxapp.org/sitemap.xml, and do the same in Bing Webmaster Tools.
4. **Store reviews.** Ask happy users for Chrome Web Store reviews, and update src/config/social-proof.ts (rating,
   count, users, `updatedAt`) whenever the numbers change; the trust strip and the rating markup follow it.
5. **Content.** Publish 2 to 3 genuinely useful long-tail posts a week from docs/content-plan.md. Do not mass-produce posts.
6. **Watch the overlaps.** In four to six weeks, check the page pairs in "Overlaps" above in Search Console; merge with a
   redirect only if two pages compete for the same queries.
7. **Rating markup.** Decide whether to keep `socialProof.markUpRating` on, given the guideline risk above.
8. **Competitor facts.** Re-check the three new comparison pages monthly (prices move), fill PhantomBuster's unfollower
   tracking cell if you can confirm it, and update `theirPricesChecked` and `detailsChecked` when you do.
9. **Screenshots.** Job pages that borrow a nearby screen carry a TODO in src/content/job-pages.ts (post and search
   sources, List follow, Cleanup, the reply buttons on X, the X accounts section). Capture them with demo data.
10. **Payment review.** "Auto follow" is back on the site once this branch is merged; if the payment provider review is
    still open, merge after it, or tell me and I will hold that commit back.

# Keyword map implementation (branch `seo-keywords`)

Brief of 29 Nov 2026: give each of 25 keywords one owner page, remove the remaining conflicts, add two feature pages
and one pillar post, link with keyword anchors, cut page weight, and check it all with a script. The map is
docs/keyword-map.md. Mid-way the owner also asked for a different cover image on every blog post, with alt text on all
images; that is part of this branch too.

## Plan (29 Nov 2026, written before any edit)

Baseline: local production build of `main` at eca5745 (102 indexable URLs; home 304 KB, feature pages 135 to 204 KB).

1. **Conflicts (Task 1).** Retitle /blog/who-unfollowed-me-on-twitter (keyword 3, "4 ways"), /blog/unfollow-inactive-
   accounts-twitter (keyword 11) and /blog/twitter-reply-strategy (keyword 25, plus a helpful reply guy section and
   links to /features/twitter-reply-targets and /features/x-reply-buttons). Merge /blog/unfollow-non-followers-twitter
   into /features/twitter-unfollow-tool ("How to unfollow non-followers on X safely"), 308 in one hop, out of the
   sitemap, RSS and llms.txt, every internal link moved. Other title or H1 conflicts found while exploring: /how-it-works
   (H1 "How to grow on X with GrowX") and /blog/grow-on-twitter-in-your-language ("How to Grow on X (Twitter) in Your
   Own Language") both contain keyword 24; both get new wording. The checker in Task 7 confirms nothing else is left.
2. **Owner pages (Task 2).** Every Optimize or Retitle row: title of 60 characters or fewer starting with the keyword
   and ending "| GrowX", a 140 to 160 character description, the keyword in the H1 and in a 40 to 70 word first
   paragraph, one H2 per secondary keyword where it reads naturally, one FAQ per question-style secondary keyword
   (FAQPage JSON-LD comes from the same list), screenshot alt text with the keyword once. Feature and job pages keep
   their 4 to 6 FAQs (tests), so new questions replace weaker ones rather than pile up. /blog/how-to-get-more-followers-
   on-twitter gains "on X" and "for free" variants; /features/best-time-to-post-on-twitter moves to "best time to post on
   x tool".
3. **New pages (Task 3).** /features/mass-unfollow-twitter and /features/twitter-follow-back-checker as job pages on the
   feature template (parent: the unfollow tool), 1,000 to 1,500 words, 5 FAQs. Both features are confirmed by
   docs/PRODUCT_FACTS.md (Cleanup: not following back, 200 per run free, bulk select all up to 5,000 per run on
   Premium, Safe 30 an hour and 200 a day, Balanced 45 and 320; Analytics: Who followed back, free). Hub (Unfollow and
   cleanup group), menus, footer, sitemap, and links from at least three posts.
4. **Pillar post (Task 4).** /blog/how-to-grow-on-x, 2,000 to 2,800 words, linked from the growth plan and the
   followers pillar, linking them, the follow limit post and four feature pages. It does not target "how to get more
   followers".
5. **Links (Task 5).** A "Popular tools" block above the footer on the home page (owners of keywords 1, 4, 6, 9, 12, 14,
   16, 19, keyword anchors); first natural mention of a mapped keyword in each post linked to its owner (one link per
   target per post, never to itself); hub cards carry their page's primary keyword once.
6. **Page weight (Task 6).** The home page is 304 KB: 165 KB inline RSC payload, 130 KB markup of which 66 KB is class
   names. The plan: render the long static parts of the home page and the feature template through client components
   that receive plain data, so the payload carries the copy once instead of the whole rendered tree; shorter class
   lists; decorative repeats rendered in the browser. Target: home and every /features/<slug> page under 150 KB.
7. **Checks (Task 7).** scripts/check-keywords.ts (title, H1, first paragraph, description, no other owner), JSON-LD and
   FAQ checks (scripts/seo-check.mjs), lastmod only for pages that changed, IndexNow if it can run here, redirect
   checker.
8. **Blog covers (owner request).** One illustration per post instead of one per category, and a unique, descriptive
   alt text for every cover image.

X's own limits: the brief allows only what X's Help Center says. help.x.com could not be read from this environment
(a bot check page, and the fetch tool cannot reach it), so copy about X's daily follow limit and following cap says "X
does not publish an exact number" instead of quoting figures; GrowX's own caps and estimates stay, labelled as GrowX's.
(Corrected on 1 January 2027: X does publish them, 400 follows a day and a ratio rule after 5,000. See round 5.)

## Status (29 Nov 2026)

All eight tasks are done, plus the cover request. `node scripts/check-keywords.ts` passes all 25 rows on the 104 sitemap
pages. Commits, in order: plan, Task 1, Task 2, Task 3 (+ page dates), the X limits wording, Task 5, blog covers,
Task 4, Task 6, Task 7.

## Final keyword map (old title, new title)

The table with secondary keywords and a rank log is docs/keyword-map.md. Titles as rendered (60 characters or fewer).

| # | Primary keyword | Owner page | Old title | New title |
|---|---|---|---|---|
| 1 | who unfollowed me on twitter | /features/twitter-unfollower-tracker | Who Unfollowed Me on Twitter (X): Free Daily Tracker \| GrowX | Who Unfollowed Me on Twitter? Free Unfollow Tracker \| GrowX |
| 2 | twitter unfollow tracker | same page | (title variant and H2) | "Unfollow Tracker" in the title; H2 "Twitter unfollow tracker vs. checking by hand" |
| 3 | how to see who unfollowed you on x | /blog/who-unfollowed-me-on-twitter | Who Unfollowed Me on Twitter? How to See It on X \| GrowX | How to See Who Unfollowed You on X (Twitter): 4 Ways \| GrowX |
| 4 | twitter unfollow tool | /features/twitter-unfollow-tool | Twitter Unfollow Tool: Unfollow Non-Followers Safely \| GrowX | kept; new H1 "A Twitter unfollow tool for non-followers and inactive accounts" |
| 5 | unfollow non followers twitter | same page | (merge) | H2 "How to unfollow non-followers on Twitter (X) safely" |
| 6 | mass unfollow twitter | /features/mass-unfollow-twitter | (new) | Mass Unfollow on Twitter (X): Bulk and Safe \| GrowX |
| 7 | unfollow everyone on twitter at once | same page | (new) | H2 and FAQ "Can I unfollow everyone on Twitter at once?" |
| 8 | twitter auto unfollow non followers | /features/auto-unfollow-non-followers | Auto Unfollow People Who Don't Follow Back on X \| GrowX | Twitter Auto Unfollow Non-Followers: Safe Cleanup \| GrowX |
| 9 | twitter follow back checker | /features/twitter-follow-back-checker | (new) | Twitter Follow Back Checker: Find Non-Followers \| GrowX |
| 10 | unfollow inactive twitter accounts | /features/unfollow-inactive-twitter-accounts | Unfollow Inactive Twitter Accounts: Cleanup Tool \| GrowX | kept (description, H2 and FAQ changes) |
| 11 | inactive twitter accounts i follow | /blog/unfollow-inactive-accounts-twitter | How to Unfollow Inactive Accounts on Twitter (X) \| GrowX | Inactive Twitter Accounts I Follow: How to Find Them \| GrowX |
| 12 | twitter auto follow extension | /features/twitter-auto-follow | Twitter Auto Follow Extension: Smart, Safe Follows \| GrowX | kept; new H1 "The Twitter auto follow extension that finds people likely to follow back" |
| 13 | twitter auto follow unfollow | same page | (new section) | H2 "Twitter auto follow, unfollow and cleanup in one place", FAQ "Is GrowX a bot?" |
| 14 | twitter follower tracker | /features/twitter-follower-tracker | Track New Followers on Twitter (X) Every Day \| GrowX | Twitter Follower Tracker: Daily Growth Over Time \| GrowX |
| 15 | fake follower check twitter | /features/twitter-audience-quality | Check How Real Your Twitter Audience Is \| GrowX | Fake Follower Check for Twitter: Audience Quality \| GrowX |
| 16 | ai twitter reply generator | /features/twitter-reply-targets | AI Reply Assistant for X: Reply Early, Approve All \| GrowX | AI Twitter Reply Generator: Draft, Review, Post \| GrowX |
| 17 | reply guy extension | /features/x-reply-buttons | One-Click AI Replies in X's Reply Box \| GrowX | Reply Guy Extension for X: One-Click AI Replies \| GrowX |
| 18 | ai tweet generator | /features/ai-tweet-writer | AI Tweet Writer, On-Device: Private, No API Key \| GrowX | AI Tweet Generator for X: On-Device, No API Key \| GrowX |
| 19 | twitter scheduler extension | /features/twitter-post-scheduler | Free Tweet Scheduler Extension: Posts & Threads on X \| GrowX | Twitter Scheduler Extension: Free Tweets & Threads \| GrowX |
| 20 | twitter thread scheduler | /features/twitter-thread-scheduler | Schedule Twitter Threads: Thread Scheduler for X \| GrowX | Twitter Thread Scheduler: Schedule Threads on X \| GrowX |
| 21 | x analytics free | /features/twitter-analytics | Twitter Analytics Chrome Extension: Free Post Stats \| GrowX | X Analytics Free: Twitter Analytics Extension \| GrowX |
| 22 | twitter shadowban checker | /tools/twitter-shadowban-checker | Free Twitter Shadowban Checker: Test Your X Account \| GrowX | Twitter Shadowban Checker: Free Test for X Accounts \| GrowX |
| 23 | twitter follow limit per day | /blog/mass-follow-twitter-limits | Twitter (X) Follow Limit Per Day: How Many Is Safe? \| GrowX | Twitter Follow Limit Per Day: How Many Is Safe? \| GrowX |
| 24 | how to grow on x | /blog/how-to-grow-on-x | (new) | How to Grow on X in 2026: A Simple, Safe Plan \| GrowX |
| 25 | reply guy strategy | /blog/twitter-reply-strategy | Twitter Reply Strategy: Get Followers by Replying \| GrowX | Reply Guy Strategy on X: Get Followers by Replying \| GrowX |

Also changed: /features/best-time-to-post-on-twitter now owns "best time to post on x tool" (title "Best Time to Post on X
Tool: Your Own Heat Map | GrowX", H1 "A best time to post on X tool that reads your own numbers"); the followers pillar gained
"on X" and "for free" variants in its intro and a new FAQ ("How do I get more followers on X for free?").

Other title or H1 conflicts removed (found while exploring, confirmed by the checker): /how-it-works H1 "How to grow on X
with GrowX, step by step." became "Grow on X with GrowX, step by step."; /blog/grow-on-twitter-in-your-language "How to
Grow on X (Twitter) in Your Own Language" became "Growing on X (Twitter) in Your Own Language". No other page uses a
mapped primary keyword in its title or H1.

How rows are checked: a page that owns two rows carries the first row's keyword in the title, H1, first paragraph and
description, and the second row's keyword in an H2 (plus the title variant for row 2 and the FAQ for rows 7 and 13).
Matching ignores case and punctuation and allows "on", "for" or "in" between keyword words, so natural phrasing such as
"Mass unfollow on Twitter" or "Fake follower check for Twitter" counts (src/lib/keywords.ts, used by the script and the
tests). Every touched page keeps a 40 to 70 word first paragraph and a 140 to 160 character description.

## Merges and redirects

| Old URL | Now | Status |
|---|---|---|
| /blog/unfollow-non-followers-twitter | /features/twitter-unfollow-tool | 308, one hop, out of the sitemap, RSS and llms.txt |

What moved: the review advice (narrow the list, who to keep), the pace rules (one at a time, the run stops on a rate limit,
warning, sign-out or lock), the "what not to do" list, the routine and how often to clean up, and why the ratio matters.
Every internal link to the old URL points at the feature page now (7 posts and pages, plus related-guide lists).
scripts/check-redirects.ts: all 12 merged URLs redirect in one permanent hop from both hosts.

## New pages

- /features/mass-unfollow-twitter (job page, 5 FAQs): rows 6 and 7. One honest limit is spelled out: Cleanup lists accounts
  that do not follow you back and accounts that went quiet, so "unfollow everyone" means clearing those lists in safe
  batches by running it more than once; mutual, active follows are not on either list.
- /features/twitter-follow-back-checker (job page, 5 FAQs): row 9, built from the Cleanup "not following back" list and the
  Analytics "Who followed back" page.
- /blog/how-to-grow-on-x (2,568 words, 6 FAQs): row 24. Linked from the growth plan, the followers pillar and the first
  1,000 followers guide.

Both feature pages are in the hub's Unfollow and cleanup group, the header menu, the footer and the sitemap, and each is
linked from three posts. Nothing was skipped as unconfirmed: both features are in docs/PRODUCT_FACTS.md.

## Links (Task 5)

- Home page: "Popular tools" above the footer, the owners of rows 1, 4, 6, 9, 12, 14, 16 and 19 with keyword anchors.
- Posts: src/content/keyword-links.ts links the first natural mention of a mapped keyword (or a close variant the copy
  uses, such as "bulk unfollow" or "unfollower tracker") to its owner when the post renders. One link per target per post,
  never to itself, never in a heading, bold text, code or an existing link, only to live pages, and not when the post
  already links that page. It adds 34 links today; tests/keyword-links.test.ts holds the rules.
- /features hub: each card's text carries its page's primary keyword once (tests check feature and job pages).
- scripts/check-internal-links.ts: 104 sitemap pages linked, 0 broken links, 0 links to redirects, 0 orphans.

## Blog covers (owner request, 29 Nov 2026)

Covers used one motif per category, so the 23 Guides posts showed the same stepped arrow. Every post now has its own
text-free illustration of its topic (src/components/blog/cover-motifs.tsx, shared shapes in cover-kit.tsx), and every
cover image has a unique, descriptive alt text: "Cover illustration for "<title>": <what it shows>" on the front layer
(cover-alts.ts), with the decorative back layer still hidden from screen readers. Each layer file stays under 3 KB.
tests/post-cover.test.ts checks one motif and one alt per post, unique fronts and alts, no text in the art and no dashes.
All other images already had descriptive alt text (866 images checked).

## X's own limits (brief rule 5)

help.x.com could not be read from this environment: the network proxy blocked it at first (help.x.com was then added to
the environment), the site answered with a bot check, and the fetch tool could not reach it either. So no X figure is
quoted anywhere touched: the follow limit post, the auto follow page, the inactive and unfollow pages, the ratio and
growth calculators, the follower ratio, follow for follow, follow list and lists guides and the FAQ say "X does not
publish an exact number". GrowX's own guard (5,000 following, or about 10% above your follower count) stays, labelled as
GrowX's estimate. Manual task 5 below asks you to check the Help Center and send me its wording.

## Page weight (Task 6), before and after

HTML of a local production build, including the inline RSC payload. Before: `main` at eca5745.

| Page | Before | After | Under 150 KB |
|---|---|---|---|
| / (home) | 303.5 KB | 138.7 KB | yes |
| /features (hub) | 246.3 KB | 138.2 KB | yes |
| /features/twitter-auto-follow | 203.9 KB | 138.1 KB | yes |
| /features/ai-tweet-writer | 184.1 KB | 121.3 KB | yes |
| /features/twitter-analytics | 182.3 KB | 120.7 KB | yes |
| /features/twitter-reply-targets | 180.0 KB | 118.8 KB | yes |
| /features/twitter-post-scheduler | 177.6 KB | 117.5 KB | yes |
| /features/twitter-unfollow-tool | 170.0 KB | 122.7 KB | yes |
| /features/twitter-unfollower-tracker | 166.0 KB | 111.4 KB | yes |
| /features/twitter-list-follow | 161.2 KB | 109.0 KB | yes |
| 15 job pages (13 old + 2 new) | 135 to 140 KB | 95.7 to 104.2 KB | yes |

Where the weight was: App Router pages carry every server-rendered element twice, once as HTML and once in the inline RSC
payload, so a page weighed about twice its markup (home: 130 KB of markup plus a 165 KB payload). The page bodies now render
through client components with plain-data props, as PostCardView already did: FeatureBody (feature and job pages below
the hero), HomeView (home) and FeaturesHubView (/features). The HTML is the same; the payload carries the copy once, as
data (home payload 165 KB to 21 KB). Decorative repeats are created in the browser after hydration (the marquee's hidden
second list and the sticky showcase stage's copy of each screenshot; readers and crawlers still get every item once), and
the longest repeated class lists became short component classes in globals.css (same utilities). Blog posts were not in
scope and still weigh 130 to 205 KB; the same change would roughly halve their payload if you want it later.

## Checks (Task 7 and finish)

- `node scripts/check-keywords.ts`: all 25 rows pass on 104 pages.
- `node scripts/seo-check.mjs`: 104 indexable pages, 0 errors (titles, descriptions, one H1, canonical, OG, JSON-LD
  parses, FAQPage questions match the visible FAQs, offers and rating against visible text).
- `node scripts/check-internal-links.ts`, `node scripts/check-redirects.ts`, `node scripts/check-ai-bots.ts`: all pass.
- `node scripts/page-dates.mjs --check`: lastmod moved only for pages whose own content changed (card text edits no
  longer count; the /tools and /features dates follow their own part of src/config/nav.ts).
- IndexNow: not sent from here (it needs the production key and the network). A dry run lists the 54 URLs changed on
  29 Nov 2026; see manual task 6.
- `npm run lint`, `npm run typecheck`, `npm test` (57 files, 867 tests), `next build`.

## Manual tasks for Shahriar (keyword map)

1. **Search volumes.** Check all 25 keywords in Google Ads Keyword Planner and reorder priorities in docs/keyword-map.md if
   the numbers say so.
2. **Indexing.** In Google Search Console, request indexing for the 10 most important owner pages
   (/features/twitter-unfollower-tracker, /features/twitter-unfollow-tool, /features/twitter-auto-follow,
   /features/twitter-follower-tracker, /features/twitter-reply-targets, /features/twitter-post-scheduler,
   /features/ai-tweet-writer, /features/twitter-analytics, /blog/who-unfollowed-me-on-twitter,
   /blog/mass-follow-twitter-limits) and the 3 new pages (/features/mass-unfollow-twitter,
   /features/twitter-follow-back-checker, /blog/how-to-grow-on-x), then submit https://www.growxapp.org/sitemap.xml. Do the
   same in Bing Webmaster Tools.
3. **Rankings.** Every two weeks, check the 25 keywords in Search Console (Performance > Queries) and note the average
   position in the rank log in docs/keyword-map.md.
4. **X account.** Create GrowX's own X account and set `site.profiles.x` in src/config/site.ts (with @); that turns on
   `twitter:site`.
5. **X Help Center.** Open https://help.x.com/en/rules-and-policies/x-limits. If it states a daily follow limit or the
   5,000 following rule, send me the wording and the date, and I will quote it with a link in place of "X does not
   publish an exact number". (Done on 1 January 2027, see round 5.)
6. **IndexNow.** After the deploy, run `INDEXNOW_KEY=<key> node scripts/indexnow.ts --since 2026-11-29` (the same key as
   in Vercel) to send the changed URLs to Bing and the other IndexNow engines.

# Blog covers and dates (owner request, 22 Dec 2026)

**Why some posts still seemed to share a picture.** Two reasons. Every cover used the same red background and the same
white and pink shapes, so at card size they looked alike. And until 29 Nov 2026 the posts of one category really did share
one picture: the new files kept the old addresses, which browsers may keep for a week and show for up to a month more.

**Covers.** All 47 posts have a new illustration, one scene per post with its own subject and background colour
(src/components/blog/covers/). Neighbouring cards on /blog never share a background colour. A cover is one file instead of
two, and its address carries a fingerprint of the drawing, so a redrawn cover shows up at once. A post without a drawing
stops the build. The old image addresses redirect to the new ones. A post's social card shows its cover too.

**Dates.** Checked against the production deployments:

- `datePublished` was one day late on 20 posts. Ten went live on 29 Oct (not 30 Oct) and ten on 30 Oct (not 31 Oct).
- `dateModified` was older than the last real edit on 5 posts: twitter-marketing-strategy (20 Dec), twitter-engagement-groups
  and best-chrome-extensions-for-twitter (17 Dec), mass-follow-twitter-limits and twitter-follower-ratio (3 Dec).
- The dates are still close together because the posts went live in batches: 25 Oct (3), 29 Oct (17), 30 Oct (10), 7 Nov (6),
  18 Nov (6), 29 Nov (1) and 20 Dec (4). They were not spread out by hand: readers and Google take them as fact. Cards no
  longer show a date; the newest guide on /blog, every post page, the RSS feed, the sitemap and the structured data do.
- To get a natural spread from now on, publish new posts on different days.

# SEO and GEO round 5 (1 January 2027)

Goal: be the page that Google and AI answers name when someone looks for a Circleboom alternative or a Tweet Hunter
replacement. The facts about other tools were read on their own sites on 1 January 2027.

## What changed

1. **/blog/circleboom-alternatives is back** as a list by job (seven tools in one table, prices checked on each site). It
   was merged into /alternatives/circleboom on 27 November, but Google and Bing still showed the old address. Two
   questions, two pages: the list answers "what are my options?", the comparison answers "GrowX or Circleboom?". The other
   two merged Circleboom addresses still redirect. All three Circleboom pages read one file,
   `src/content/circleboom-facts.ts`, so their prices and dates cannot disagree again.
2. **Tweet Hunter closes on 31 January 2027.** /alternatives/tweet-hunter, /blog/typefully-vs-tweet-hunter and every other
   mention say so, with the steps to take before. The dates live in `src/content/tweet-hunter-facts.ts`; its comment says
   what to change after the closing day.
3. **What X allows, in X's own words.** `src/config/site-facts.ts` holds X's rule on automated following, the answer to
   "Does X allow auto follow tools?" and X's published follow limits (400 a day, a ratio rule after 5,000). About 30
   sentences that said "X does not publish an exact number" were wrong and now quote X. "Safe" next to following and
   unfollowing became "careful" or "paced"; page titles that rank were left alone.
4. **Links.** Twelve tools on the home page, a pricing sentence, new keyword links, and links by hand until each weak page
   had at least six. `scripts/check-internal-links.ts` now fails when one of them drops below its minimum.
5. **2027.** Seven guides were read from start to end, corrected and only then dated 2027
   (`tests/guides-2027.test.ts` holds the year of a title to the year of its last check). Five guides no longer send
   readers into X Communities, which X closed on 30 May 2026.
6. **AI answers.** /llms.txt has a Comparisons section, /alternatives names all seven tools and says that we make GrowX,
   /faq answers whether this is the same GrowX as other apps with that name, GoodFirms joined the profiles, and
   `docs/ai-visibility-prompts.md` holds the results of 1 January 2027. The founder's X account is @shahriar_bmb now
   (was @0x_nation), in its own commit.
7. **/pricing: 310 KB to 206 KB of HTML.** Two thirds of the hidden data was the Free vs Premium table, sent twice. It is
   now drawn by a client component from plain data (`src/components/plan-comparison.tsx`), the same fix as the home page.
8. **Posts with the computer off.** Three guides, the CSV page and a use case still said no; since 2.7.0 X's own scheduler
   sends single posts on Premium. One shared answer, and a test that reads every paragraph, comparison pages included.
9. **After a fresh review of all of the above.** Every page about a tool that follows or unfollows for you quotes X's rule
   under its safety question, every comparison page says under its table that X does not allow automated following, and every
   text that offers about 800 follows a day also names X's own limit of 400. Five comparison pages no longer open with "the
   best ... alternative is GrowX". The Circleboom page tells one story about its post planner. The follow for follow guide
   now says that agreeing to swap follows is against X's Authenticity policy.

## Links to the pages that earn visitors

Number of pages that link to each page from inside `<main>`:

| Page | Before | After |
|---|---|---|
| /blog/circleboom-alternatives | 0 (redirect) | 12 |
| /alternatives/circleboom | 9 | 11 |
| /alternatives/tweet-hunter | 8 | 11 |
| /blog/circleboom-pricing | 4 | 6 |
| /blog/how-to-get-verified-on-twitter | 1 | 6 |
| /blog/how-to-get-more-views-on-twitter | 2 | 7 |
| /blog/how-to-go-viral-on-twitter | 4 | 6 |
| /blog/grow-on-twitter-in-your-language | 2 | 6 |
| /use-cases | 3 | 6 |
| /features/manage-multiple-x-accounts | 4 | 6 |
| /features/bulk-schedule-tweets | 4 | 6 |
| /features/twitter-bookmarks-manager | 4 | 6 |
| /features/twitter-giveaway-picker | 10 | 11 |
| /features/export-twitter-followers | 17 | 18 |

## Look again later

- **1 February 2027:** "closes" becomes "closed" on the Tweet Hunter pages, and the steps under "What to do before Tweet Hunter
  closes" change (see the comment in `tweet-hunter-facts.ts`; `tests/tweet-hunter.test.ts` holds some of the wording).
- **When Edge gets version 2.8.0:** change `EDGE_VERSION`; the small "comes with the next update" notes then go away.
- **X's rules and limits:** read both Help Center pages again before changing a word of the quotes.
