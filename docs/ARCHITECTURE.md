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
src/lib            env, supabase clients, entitlement, trial, validation, api helpers
supabase/migrations  SQL schema + RLS
tests              vitest (unit, API, and real-Postgres migration/RLS tests via PGlite)
docs               this documentation
```

## Testing approach
- Entitlement/trial/validation/API route: vitest with mocks.
- Migration and RLS: the real SQL runs in PGlite with stand-ins for Supabase's `auth` schema and roles. This verifies grants, policies and constraints but is **not** a replacement for testing against a real Supabase project (see SECURITY.md).

## Performance and motion
All motion JS is one module, `src/components/motion/runtime.ts` (mounted by `MotionRuntime`); the CSS is in `src/app/globals.css`. Rules that keep scrolling and idle pages smooth (each one fixed a measured stutter):
- **Ambient loops start off.** `[data-ambient]` boxes (aurora, light beams, looping border beam, marquee, word roll, privacy map) animate only while the runtime marks them `data-live` (on screen, 120px margin). Endless loops have `animation: none` otherwise. A loop that started before it could be paused, inside a far-away `content-visibility: auto` section, kept running unseen and made the main thread produce a frame on every vsync.
- **Hover effects wait while the page scrolls.** With a fine pointer the runtime sets `html[data-scrolling]` during a scroll (cleared 150ms after it stops). The `fx:` variant and the card hover rules (lift, spotlight, `.nudge`) require it to be absent, so cards sliding under a resting pointer don't each start their transitions.
- **Selector shape for those conditions:** put the `html` condition in front of the element, `:where(html:not([data-scrolling])) .card`, never inside it, `.card:where(html:not([data-scrolling]) *)`. Chrome restyles the whole document for the second form every time the attribute flips.
- **Reveals are one-shot transitions, not scroll-linked animations.** Use `.reveal*` or a one-shot class from `ONE_SHOTS` (`.fill-up`, `.marker-sweep`, `.draw-x`, ...). Scroll-linked `view()` timelines only for compositor properties (opacity, transforms) on a few elements; never `clip-path` or `background-position`, which repaint on every scroll frame. No per-card reveals in long lists (the blog index).
- **Take positions from observers, not from the page.** Reveals, one-shots, count-ups and demos get theirs from IntersectionObserver entries. Reading `scrollY`, `innerHeight` or a rect after a class was written forces a style and layout pass, so code that must read (the pointer effects) reads everything first, then writes.
- **A decoration that starts as nothing is watched through its box.** An observer may never see a line clipped or scaled to 0, so it would stay hidden: list such a class in `FROM_NOTHING` as well as in `ONE_SHOTS`. End a clip at `inset(-1px)`, not `none`; a browser cannot animate between the two and the line pops in. The footer plays at the edge of the screen, not 6% above it: its last strip never gets that far up.
- **Demos can arrive late.** They are their own chunks and appear after the runtime has started; a MutationObserver picks them up. Before that, most demos on the home page never played.
- **Far-away sections are skipped, with their real height as a stand-in.** `<Section far={[phone, tablet, desktop]}>` (or `cv-auto` with `farHeight(...)`) sets `content-visibility: auto` and the height in px the section really has at each width; a wrong height makes the scrollbar jump. The browser clips such a section to its own box: give it the full page width and put the gap inside it as padding, or shadows get cut off. Not for the blog list (it caused a layout shift) or the footer (no gain). `motion/far-sections.ts` keeps the real heights for when the visitor comes Back (without it, Back on the home page landed several screens away), and lays the sections out one by one once the browser is idle: the text of a skipped section is missing from `innerText`, which is what browser assistants and reading tools read. An address with a place in it (`/features#engage`) skips nothing (`main:has(:target)` in globals.css), or Safari would open it up to 130px off.
- **No page-wide `scroll-behavior: smooth`.** Next.js does not switch it off during a page change, so every link and every Back slid through the page for over a second. The runtime turns it on only for a click on a link inside the page.
- **Prefetch on intent in dense link lists.** Plain `<Link>` prefetches every route that scrolls into view; the footer alone fetched about 40 routes per page, the open Features menu 79. Use `IntentLink` (`src/components/ui/intent-link.tsx`: prefetch on hover, focus, touch or press, not while the page scrolls) for the footer, the header's menus, blog cards, feature and tool grids and rich text. Keep `<Link>` for the few links in the header bar and the main calls to action.
- **Pages made on request need `IntentLink full`.** `/login`, `/signup` and `/earn` are rendered per visitor, so a plain prefetch gets nothing useful; `full` fetches the whole page on hover or touch. `LinkButton` does this by itself for `/login` and `/signup`. If a page still takes longer than 150ms, `PageWait` shows a line under the header until it is there. No `loading.tsx` on pages that redirect or answer 404: it turns those statuses into 200.
- **A pinned column must fit the screen.** Put it in `StickyColumn` (`src/components/ui/sticky-column.tsx`): one that is taller than the window sticks by its end instead of hiding it.
- **The spotlight only follows the pointer on nearby cards.** Cards in a `[data-spotlight-group]` farther than the glow's reach are parked once, not restyled and repainted on every pointer move.
