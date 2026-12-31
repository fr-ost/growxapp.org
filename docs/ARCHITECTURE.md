# Architecture

```
Browser ──> Next.js 16 (Vercel)
              ├─ Public pages (static): /, /features, /pricing, /contact, /privacy, /terms
              ├─ Auth pages: /login, /signup  (Server Actions -> Supabase Auth)
              ├─ Protected page (dynamic): /dashboard (one page: plan + trial, X accounts, payments, account; /account redirects here)
              ├─ src/proxy.ts  (refreshes Supabase session cookies; redirects signed-out users)
              └─ Route handlers: /api/entitlement, /api/health, /auth/callback (OAuth/PKCE), /auth/confirm (email token links), /auth/signout
Extension (later) ──Bearer token──> /api/entitlement
Next.js server ──> Supabase (Postgres + Auth). Service role key only on the server.
```

## Key decisions
- **Supabase `@supabase/ssr` cookie sessions** for the website. Server code authorises with `auth.getUser()` (validated by the Auth server), not `getSession()`. The proxy uses `getClaims()` only for redirects/refresh; each protected page re-checks with `requireUser()`.
- **No browser Supabase client.** All auth mutations are Server Actions, so the browser never needs the key beyond cookies, and fewer secrets/paths are exposed.
- **RLS is the primary data defence.** Users can `select` their own rows, and write only their own `x_profiles` row (column-restricted; `x_username_normalized` is a generated column). Trials, subscriptions, payments and webhook events are written only by the service role. `anon` has no table privileges.
- **The service role stays on the server** (`src/lib/supabase/admin.ts`, `server-only`): starting trials (`start_account_trial`, run automatically for new accounts by `src/lib/trial/auto.ts`, and the dashboard's Start button), billing checkout and webhooks, X-account linking, the session registry, invoices and the admin console. The trial functions are executable only by `service_role`. Entitlement reads use the *user's* token under RLS, so no service role is needed.
- **Trial integrity in the database:** `unique(user_id)` and `unique(x_username_normalized)` on `trials`; time from the DB clock; username snapshot kept on the trial row and in `x_profile_history`, so renames never erase history. `x_profiles` is not unique across users so nobody can squat another person's handle and block their profile; the trial uniqueness is best-effort abuse reduction, not identity proof.
- **Entitlement is a pure function** (`src/lib/entitlement/resolve.ts`) over trial and subscription rows: provider-neutral, fully unit-tested, fails closed.
- **Pricing and features are data** in `src/config/`, used by UI, docs and tests.
- **Public pages are static.** The header has no per-request auth lookup.

## Layout
```
src/app            routes (App Router)
src/components     UI primitives + feature components
src/config         site, pricing, features
src/fonts          the two fonts (and plain copies for the share pictures)
src/lib            env, supabase clients, entitlement, trial, validation, api helpers
supabase/migrations  SQL schema + RLS
tests              vitest (unit, API, and real-Postgres migration/RLS tests via PGlite)
docs               this documentation
```

## Testing approach
- Entitlement/trial/validation/API route: vitest with mocks.
- Migration and RLS: the real SQL runs in PGlite with stand-ins for Supabase's `auth` schema and roles. This verifies grants, policies and constraints but is **not** a replacement for testing against a real Supabase project (see SECURITY.md).

## The look
One bold thing per page: the running track. Its four lanes are the four follow paces of GrowX and every dot is one follow, so it is not decoration. Everything around it is quiet: white, a light tint, flat cards with a thin border.
- **The track** on the home page is one SVG and one CSS animation (`src/components/home/track.ts`, `hero.tsx`, `hero.module.css`). Lanes, dots and the popup's numbers all come from `src/config/paces.ts`. Other pages use it small: `.track-edge` (top of a page), `.lap` (the closing call to action), `.lanes-table` (pace and price tables). The share pictures (`src/lib/og.tsx`) draw the same track.
- **Colours and sizes** are tokens at the top of `src/app/globals.css`. Dark and red panels get the class `on-ink`: links, bold words, code and the focus ring then switch to their light versions.
- **Fonts** are the site's own two files, about 39 KB together (`src/fonts/README.md`): Plus Jakarta Sans for headings and prices, Inter for text. The owner likes this heading font and asked for it back after a wide one was tried, so keep it. `h1`, `h2` and `h3` use it by default; that default stands in `@layer base`, so a title can ask for `font-sans`.
- **Avoid**: capital-letter labels above headings, one coloured word in a headline, numbers in front of things that are not steps, soft shadows and gradients as decoration, arrows on links.
- **Product pictures** go through `Screenshot` with their size in `PRODUCT_PICTURES`. It is a plain `<img>` with the sizes of the image service: `next/image` does the same with 6 KB of code on every page.

## Performance and motion
`tests/look.test.ts` and the last part of `tests/e2e/flows.mjs` guard this: at most 185 KB of scripts, 22 KB of styles and 40 KB of fonts on the home page, enough contrast for all text, no animation without an end on any public page.
- **Nothing moves by itself for long.** One runner crosses the home page once; other motion answers a click or a hover. The old site had endless loops and text that faded in on scroll; removing them and their code made the home page show 40% sooner on a slow phone and halved the work for its processor (measured in December 2026).
- **All text is there at once**, also with scripts off. No reveals on scroll, no count-ups.
- **Reduced motion** (a setting of the visitor's device) turns off what is left; the runner does not run and the popup shows the picked pace at once.
- **Far-away sections are skipped, with their usual height as a stand-in.** `<Section far={[phone, tablet, desktop]}>` (or `cv-auto` with `farHeight(...)`) sets `content-visibility: auto` and the height in px the section's content usually has at each width; a wrong height makes the scrollbar jump (the browser tests allow 15% on average). Feature pages work it out from how much a section holds (`heights()` in `feature-body.tsx`). The browser clips such a section to its own box: give it the full page width and put the gap inside it as padding. Not for the blog list (it caused a layout shift) or the footer (no gain). `src/components/far-sections.ts` keeps the real heights for when the visitor comes Back (without it, Back on the home page landed several screens away), and lays the sections out one by one once the browser is idle: the text of a skipped section is missing from `innerText`, which is what browser assistants and reading tools read. An address with a place in it (`/features#engage`) skips nothing (`main:has(:target)` in globals.css), or Safari would open it up to 130px off.
- **No page-wide `scroll-behavior: smooth`.** Next.js does not switch it off during a page change, so every link and every Back slid through the page for over a second. `src/components/page-runtime.tsx` turns it on only for a click on a link inside the page.
- **Prefetch on intent in dense link lists.** Plain `<Link>` prefetches every route that scrolls into view; the footer alone fetched about 40 routes per page, the open Features menu 79. Use `IntentLink` (`src/components/ui/intent-link.tsx`: prefetch on hover, focus, touch or press, not while the page scrolls) for the footer, the header's menus, blog cards, feature and tool grids and rich text. Keep `<Link>` for the few links in the header bar and the main calls to action.
- **Pages made on request need `IntentLink full`.** `/login`, `/signup` and `/earn` are rendered per visitor, so a plain prefetch gets nothing useful; `full` fetches the whole page on hover or touch. `LinkButton` does this by itself for `/login` and `/signup`. If a page still takes longer than 150ms, `PageWait` shows a line under the header until it is there. No `loading.tsx` on pages that redirect or answer 404: it turns those statuses into 200.
- **Google's two tag scripts weigh more than the page** (350 KB against 306 KB on the home page, 31 December 2026) and exist only on the live site, so local measurements look better than what visitors get: Lighthouse for phones gave 99 without them and 83 to 87 with them. They load after the page, first `gtag.js` with the Ads ID, then Tag Manager (`src/components/consent/consented-scripts.tsx`); the other way round Tag Manager fetches the Ads script a second time. To measure our own part of the live site, block `googletagmanager.com`.
- **A pinned column must fit the screen.** Put it in `StickyColumn` (`src/components/ui/sticky-column.tsx`): one that is taller than the window sticks by its end instead of hiding it.
- **Radios and boxes can be used before the code is there.** The browser marks them, React does not hear of it: read what is marked when the component starts (see the lanes in `hero.tsx`).
