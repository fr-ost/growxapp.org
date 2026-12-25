# SEO and GEO audit fixes (13 Dec 2026)

What changed, and what the owner still has to do. Plain English, no em or en dashes.

## One source of truth for facts

`src/config/site-facts.ts` holds the version (2.6.0), the store name, the minimum Chrome version, the store links, the
browser line, the languages, the prices and the X account slot facts. Prices and plan limits still live in
`src/config/pricing.ts` (billing reads them) and the slot limit in `src/config/x-account-slots.ts` (the database repeats
it); site-facts re-exports them. Pages, the JSON-LD and `/llms.txt` read from it, so a change there reaches every page.

## X account slots: the real facts stay

The audit suggested "$1 per slot, up to 50 accounts". The billing code and the database say $0.99 per extra slot, paid
once, up to 10 extra slots (12 X accounts in total), and support can move a slot to another X account for free if a
linked account is suspended. The owner chose to keep the real facts, so `0.99` and "up to 10" still appear in the
built pages on purpose. To change them, change billing and the database first, then `x-account-slots.ts` and
`pricing.ts`; the copy follows.

## Microsoft Edge

The Edge listing is live since December 2026. Its URL and the version live there are `EDGE_STORE_URL_DEFAULT` and
`EDGE_VERSION` in `src/config/browsers.ts`. **When Microsoft publishes a new version, change `EDGE_VERSION` and
redeploy.** Pages about a newer feature (their `since`, from `FEATURE_VERSIONS` in `src/config/site-facts.ts`) have no
"Add to Edge" button and say "Coming to Microsoft Edge with the next update." until then. With the listing set:

- each visitor sees one store button, the one for their own browser: "Add to Edge" in Microsoft Edge and "Add to Chrome" in
  every other browser, on phones too, with the same UTM pattern. The store links in the footer and on /about follow the same
  rule. Both links are in the HTML; a line of script in `<head>` marks Edge before the page is drawn (`src/lib/edge-store.ts`)
  and the `edge:` classes hide the other one, so Edge visitors never see "Add to Chrome" first. In text, write "Add GrowX to
  your browser", not "to Chrome" (`tests/edge-store.test.ts` checks it);
- the copy, the FAQ "Which browsers does GrowX work on?", the JSON-LD (operatingSystem, sameAs, downloadUrl) and
  `/llms.txt` say "Chrome and Microsoft Edge".

## Comparison pages

All 7 pages (`src/content/alternatives.ts`) now use facts read on each competitor's own site on 13 Dec 2026, with a
visible "<Name> facts checked on 13 Dec 2026" line and a link to the source page. When a site does not say something,
the cell reads "Not listed on <domain>". Each page starts with one plain answer sentence. To recheck, read the
`pricingUrl` of each page, update the cells and set `FACTS_CHECKED`.

## IndexNow

`.github/workflows/indexnow.yml` runs after each successful Vercel Production deployment. It compares the live sitemap
with the one saved by the last successful run (the `indexnow-sitemap` artifact) and submits every URL that is new or
whose `<lastmod>` changed, so pages whose commits are older than the deploy are not missed. Without a saved sitemap it
falls back to the last 7 days. Its log lists the URLs and shows `IndexNow: HTTP <status>`. Run it by hand from the
Actions tab (input "all") to submit every URL.

## Bot access: check Vercel, not the code

Nothing in the code blocks a crawler. `src/app/robots.ts` allows every crawler, `src/proxy.ts` only logs AI crawler
visits, and `node scripts/check-ai-bots.ts` gets real pages for Bingbot, Googlebot, OAI-SearchBot, ChatGPT-User,
GPTBot, ClaudeBot, Claude-SearchBot, PerplexityBot, Applebot, DuckAssistBot and others.

If any of these bots still get a 403 or a challenge page in production, it comes from Vercel. In the Vercel dashboard,
open the project, then Firewall, and check:

- **Bot Protection** (Bot Management): set it to log only, or add a bypass rule for verified bots;
- **Attack Challenge Mode**: keep it off unless the site is under attack;
- **Custom rules and the AI bots managed ruleset**: make sure none of them deny or challenge the bots listed above.

## Checks to run after a build

```
node scripts/seo-check.mjs            # every indexable page (start `next start` first so /earn is checked too)
node scripts/validate-jsonld.mjs      # JSON-LD on the homepage, a feature page and an alternative page
node scripts/check-ai-bots.ts         # needs `next start`
node scripts/page-dates.mjs --check
```
