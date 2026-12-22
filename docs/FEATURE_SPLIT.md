# Free / Premium split

**Product decision (owner):** freemium with a 14-day Premium trial. Useful core functionality stays free indefinitely (including basic scanning, basic account insights and reasonable manual account selection). Premium focuses on advanced automation, higher-volume bulk operations, advanced filtering and future premium tools. No grandfathering: after the extension update every user gets the same experience.

**Enforcement status:** this website does not enforce anything inside the extension yet. The split below is the specification for the extension update (see `EXTENSION_INTEGRATION.md`). The same data feeds the site in `src/config/features.ts`. The extension repository was not modified.

## Principles
1. Free must stay genuinely useful for daily use.
2. Premium = advanced automation, higher volume, bulk operations, advanced filters, future tools.
3. Safety features are never paywalled (emergency stop, adaptive slow-down, verification, active hours, warm-up, health check).
4. Manual, user-driven actions stay free at a reasonable volume; Premium gates volume and automation, not access to your own data.
5. Never delete or silently discard a user's saved settings when they lose Premium; preserve them and clamp at runtime.

## Inventory (from extension v2.3.0 source, updated for 2.6.4) and placement

| Area | Feature | Source | Tier |
|---|---|---|---|
| Autopilot | Slow pace (~100/day; Safe ~150/day up to 2.5.0) | `PRESETS.slow`, `FREE_PACE` in `shared/config.js` / `shared/plan.js` | Free |
| Autopilot | Balanced (~280/day), Turbo (~390/day) and X Premium pace (~800/day) | `PRESETS`, `FAST_PACES` (Balanced was free up to 2.5.0) | Premium (and the trial) |
| Autopilot | Custom delays/caps faster than Slow | `LIMITS`, `effectiveSettings` | Premium |
| Autopilot | Active hours, warm-up, adaptive slow-down, follow verification, auto-resume, emergency stop | settings + `background.js` | Free |
| Sources/queue | Source profiles, scored queue, never-follow list, manual queue review | `addSources`, `poolCmd` | Free |
| Targeting | Score, audience size, follow ratio, posts, avatar, protected, boost keywords | `rejectReason`, `scoreUser` | Free |
| Targeting | Include/exclude/location keywords, verified filters, account age, last-active window | `rejectReason` | Premium |
| Targeting | Bulk "Import a list to follow" | dashboard modal | Premium |
| List follow | Follow exactly the accounts on your own list (paste, CSV, TXT) | List follow page | Free: 50 at a time; Premium: up to 5,000 |
| Analytics | Who followed back, Growth Score 2.0, growth dashboard, AI Growth Coach (list) | Analytics pages, `shared/growth.js` | Free |
| Analytics | Audience (2.6.0): countries, scripts, account age, follower sizes, quality, bio words; 1 saved segment and CSV export | `shared/segments.js`, `shared/geo.js` | Free (reads 10,000 followers; Premium 50,000) |
| Analytics | Unlimited saved segments and bulk actions on a segment | `GX.limits` segments | Premium |
| Analytics | "Ask GrowX AI for this week's plan" (AI Growth Coach) | `data-premium="aiStudio"` | Premium |
| Insight | History, growth chart, source stats, monthly goal planner, backup/restore | analytics, history, settings pages | Free |
| Cleanup | Account scan and review (inactive / not following back) with filters, search, sort | `startScan`, `shared/cleanup.js` | Free |
| Cleanup | Manual selection and unfollow at a safe pace, up to a reasonable daily amount | `unfStart` | Free (limit TBD) |
| Cleanup | Select-all bulk unfollow, Balanced pace (320/day), large batches (up to 5,000 selected) | `UNF_PACES.balanced`, `UNF_MAX_ITEMS` | Premium |
| AI Creator Studio | Polls (2.6.0) | `shared/studio.js` | Free (counts toward the 10 waiting posts); Premium uncounted |
| AI Creator Studio | CSV bulk scheduling (2.6.0) | Queue & calendar, `shared/studio.js` | Free: 10 rows per import; Premium: 1,000 |
| AI Creator Studio | Hashtag ideas from your best posts; GrowX AI ideas | `shared/studio.js` | Free; AI ideas Premium |
| All Tools (2.6.0) | Audience exporter (any public account's followers or following, CSV up to 50,000 rows) | `shared/audience.js` | Premium |
| All Tools (2.6.0) | Giveaway picker (all rules free) | `shared/giveaway.js` | Free: 2,000 entries; Premium: 20,000 |
| All Tools (2.6.0) | My X Circle image | `shared/circle.js` | Free (small growxapp.org mark); Premium can hide the mark |
| All Tools (2.6.0) | Export center (any people list as CSV) | `dashboard-exports.js` | Free: first 500 rows; Premium: all rows |
| All Tools (2.6.0) | Followers cleanup (remove, block, mute, unblock, unmute) | `shared/fcleanup.js` | Free: 50 per run; Premium: 1,000 |
| All Tools (2.6.0) | Delete and clean history, from your profile | `shared/history.js` | Free: 100 per run; Premium: 5,000 |
| All Tools (2.6.0) | Delete with archive | `shared/archive.js` | Free: 200 per run; Premium: 10,000 |
| All Tools (2.6.0) | Auto-delete | `shared/autodel.js` | Premium |
| All Tools (2.6.0) | Account watcher | `shared/watcher.js` | Free: 3 accounts every 24 h; Premium: 50 every 6 h + Smart follows |
| All Tools (2.6.0) | Mention and keyword monitor | `shared/monitor.js` | Free: 2 monitors hourly, 7 days; Premium: 25 every 15 min, 90 days, charts |
| All Tools (2.6.0) | X List manager | `shared/xlists.js` | Free: 2 lists, 100 adds per run; Premium: any number, 1,000 per run |
| All Tools (2.6.0) | Bookmarks manager | `shared/bookmarks.js` | Free: reads 200; Premium: 20,000, bulk remove, folders |
| All Tools (2.6.0) | Safety engine for every write, background jobs page, pause all | `shared/safety.js`, `shared/jobs.js` | Free (safety is never paywalled) |
| Grow (2.6.3) | Auto follow back (new followers only, inside the daily follow limit) | `shared/dm.js`, `background-followback.js` | Free (50 a day by default, up to 200, 15 an hour) |
| Grow (2.6.2) | New follower DM (your welcome message to new followers) | `shared/dm.js`, `background-newdm.js` | Free (20 a day by default, up to 50, 6 an hour) |
| GrowX AI (2.6.1) | AI engine: on-device (default) or OpenAI with your own API key | `background-aiengine.js`, `ui/aiengine.js` | The AI features stay Premium with either engine |
| GrowX AI (2.6.4) | 54 languages for posts and replies, Write like me | `shared/lang.js`, `shared/writer.js` | Premium (part of the AI features) |
| AI Creator Studio (2.6.4) | The 52 post templates in 22 languages | `shared/templates.js`, `i18n/templates/*.json` | Free |

## Open numbers (need your decision, not invented here)
- Free daily manual-unfollow allowance (suggested: keep it near the Safe unfollow pace's hourly cap so it feels usable; Safe is 200/day in the extension, so a lower free cap such as 50-100/day is one option).
- Whether Free limits the number of source profiles (currently proposed: no limit).

## Naming collision
The extension's speed preset named **"premium"** means *X Premium accounts*, not GrowX Premium. Website copy says "X Premium pace"; consider renaming the preset in the extension.

## Enforcement reality
Extension code runs on the user's machine and can be modified. The server decides who is entitled; the extension honours it. Do not describe client-side restrictions as tamper-proof.
