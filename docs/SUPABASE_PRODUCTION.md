# Supabase production stabilization (Phase 2, Part 2)

This explains the three production errors, what the code now does about them, and the dashboard settings that only you can change. Nothing here was verified against the live project (no credentials are available to the code authors); use `/api/health` and `supabase/verify.sql` to confirm.

## Root causes

### 1. Verification and password-reset emails contain localhost URLs
- The app sends `emailRedirectTo` / `redirectTo` = `<request origin>/auth/callback?...`. On Vercel the request origin is `https://www.growxapp.org`, so the code does not produce localhost on its own.
- **Supabase Auth only uses that redirect if it matches its Redirect URLs allowlist. Otherwise it silently falls back to the project's Site URL.** A new Supabase project (including one created by the Vercel integration) starts with Site URL `http://localhost:3000` and an empty allowlist, which produces exactly the localhost links you see.
- Any template that uses `{{ .SiteURL }}` (as recommended in `GO_LIVE.md`) also renders localhost until Site URL is changed.
- Code hardening added: in a Vercel production deployment the app never builds a localhost redirect, and ignores a localhost `NEXT_PUBLIC_SITE_URL` (`src/lib/origin.ts`, `src/config/site.ts`). `/api/health` warns if `NEXT_PUBLIC_SITE_URL` is localhost in production.
- **Fix (manual):** Supabase > Authentication > URL Configuration (see below).

### 2. Dashboard: "We couldn't load all of your account data"
- Code path: the banner appeared when the `trials` or `subscriptions` query failed (inside `loadEntitlement`) **or** the `x_profiles` query failed. The underlying database error was discarded and never logged, so the cause was invisible.
- Most likely cause: the connected Supabase project does not have the migrations applied (`PGRST205` "Could not find the table"). If only the first migration was applied, the `subscriptions` query fails instead with `42703` (missing `past_due_since`). If tables exist but grants are missing, the error is `42501`. The Vercel Supabase integration creates a **new** project, so migrations run in a different project would not help.

### 3. Account: "Could not load your plan" / "Could not load payments"
- "Could not load your plan" = the same `loadEntitlement` failure as #2 (trials/subscriptions).
- "Could not load payments" = the `payments` query failed: same class of cause (table missing / no grants).
- Three different tables failing at the same time points to missing migrations (or the wrong project), not to separate bugs.

## What changed in code
- `src/lib/db/errors.ts`: classifies Supabase errors (`table_missing`, `column_missing`, `function_missing`, `permission_denied`, `auth`, `unreachable`) and logs them to Vercel logs as JSON (`event: db_query_failed`) **without** user data (no emails, ids, tokens, details/hints).
- Dashboard and Account load each section independently. A failure shows which query failed and why (e.g. `trials/table_missing (PGRST205)`), the plan is never guessed, and optional data (payments, username) failing no longer hides the plan.
- Empty states unchanged and verified: no subscription → real **Free** plan; no payments → "No payments yet".
- `/api/health` now probes every table/column the app uses and both RPC functions, and reports which are missing (names only, no data).
- Saving an X username repairs a missing profile row for **the caller only** (`ensure_my_profile()`), for accounts created before the signup trigger existed.
- Trial activation reports a reference code when the database or service key is the problem.
- `src/lib/db/queries.ts` is the single list of columns the app reads; a test checks every one exists in the migrations and is readable by `authenticated`.

## Migrations (applied to production on 2026-10-09)
Production project: `growx`, ref `zyzfufifzitjmwxfqbqx` (confirmed: the site's Supabase API traffic, including the earlier 404s, comes from this project). Applied through the Supabase MCP `apply_migration` tool, which records them in `supabase_migrations.schema_migrations`. The five files below have the versions production recorded. The later history has drifted (next section), so do not use `supabase db push` on production.

## Production migration history (checked 2026-12-30, read-only)
Production records 20 versions (the newest, `20261230113654 admin_delete_user`, added on 2026-12-30). They match `supabase/migrations/` file for file except:
- `20261014000100_active_sessions.sql` is **not recorded**: the owner ran it in the SQL Editor on 2026-10-16 (docs/X_ACCOUNTS.md).
- `20261110101224 device_limit_by_slots` and `20261122130818 session_devices` are recorded in production but have **no file in this repo** (their statements say they come from the extension repo, fr-ost/XFOLLOW). They replaced the single-login session logic with "as many logins as the account has X account slots": `active_sessions` has 5 columns in production (4 in the repo file), plus `session_revocations`, `_revoke_session`, `_trim_active_sessions`, `my_devices`, `sign_out_my_device` and `session_device_limit`, and different bodies for `register_active_session`, `check_active_session` and `release_active_session`.

Consequences:
- `supabase db push` refuses on production, with or without `--include-all`, while production has remote-only versions (`20261110101224`, `20261122130818`): the CLI checks for remote versions missing locally before it looks at `--include-all`. It then suggests `supabase migration repair --status reverted 20261110101224 20261122130818` and `supabase db pull`. **Do not run either**: the repair deletes production's record of the device migrations, and the pull overwrites local migrations and is not the reconcile route below. Once those two versions are no longer remote-only (because they were reverted, or because their files were added in reconcile step (a) without step (b)), `db push --include-all` would run `20261014000100_active_sessions.sql` first and stop on `create table public.active_sessions` (relation exists), before any later file. **Never run `20261014000100_active_sessions.sql` on production, and never make it idempotent to get a push through**: its `create or replace` of the three session functions would bring back single-login sign-outs over the slot-based device limit.
- Production route until the history is reconciled: Supabase MCP `apply_migration` (or the SQL Editor), one reviewed and owner-approved file at a time, then `supabase/verify.sql`. `apply_migration` records the time of the call as the version, so rename the repo file to the recorded version afterwards (`git mv`) and note it here. In the same commit, update the literal references that `grep -rn <old version> docs src supabase tests` finds (docs, comments, the E2E mock); the tests and admin notices find the referral migration by its `_referrals.sql` suffix, so they need no change. Run `npm test` before pushing.
- Reconcile before anyone uses the CLI on production again: (a) add `20261110101224_device_limit_by_slots.sql` and `20261122130818_session_devices.sql` to `supabase/migrations/` with the exact statements from `supabase_migrations.schema_migrations` and a header naming fr-ost/XFOLLOW as the owner (without them, a project built from this repo lacks the device logic production runs); (b) `supabase migration repair --status applied 20261014000100`; (c) `supabase migration list` shows no local-only or remote-only entries. Do (b) right after (a), in the same sitting and before any `db push`. Never use `--status reverted` for `20261110101224` or `20261122130818`.
- `20261230113654_admin_delete_user.sql` (deleting an account from the admin console: docs/ADMIN.md, "Deleting an account"; new: `admin_delete_check`, `admin_delete_user` and a trigger function; re-created: `referral_verify` and two log guards) touches none of the drifted objects; the production-only table `session_revocations` goes with the account by itself (foreign key to `auth.users`, ON DELETE CASCADE). It was applied by the production route above on 2026-12-30, after the website that goes with it was live, and recorded as `20261230113654` (written as `20261230120000_...`, renamed to the recorded version); the stored SQL is byte-identical to the file, no existing payment, order, trial or audit row changed, and `supabase/verify.sql` passed 177 of 177 checks right after. A trial run on a made-up account (signed in, with a trial, a gift, an X account and a paid order), undone in the same transaction, left only what docs/ADMIN.md lists.
- `20261224032650_affiliate_commission_only.sql` (affiliate program: commission only; one new column on `referrals`, four referral functions re-created) touches none of the drifted objects. It was applied by the production route above on 2026-12-24, right after the website that goes with it was live, and recorded as `20261224032650` (written as `20261224120000_...`, renamed to the recorded version); the stored SQL is byte-identical to the file and `supabase/verify.sql` passed 168 of 168 checks right after (docs/REFERRALS.md).
- `20261221180820_freemius_lifetime_amount.sql` (new `freemius_fill_payment_amount`, and `freemius_resync` added to `admin_log_action` and the `admin_actions` check) touches none of the drifted objects. It was applied by the production route above on 2026-12-21 and recorded as `20261221180820` (written as `20261221180000_...`, renamed to the recorded version); the stored SQL is byte-identical to the file and `supabase/verify.sql` passed 167 of 167 checks right after (docs/FREEMIUS.md).
- The referral migration (`20261205072121_referrals.sql`) touches none of the drifted objects. It was applied by the production route above on 2026-12-05 and recorded as `20261205072121` (written as `20261204150000_referrals.sql`, renamed to the recorded version); the stored SQL is byte-identical to the file and `supabase/verify.sql` passed 165 of 165 checks right after (docs/REFERRALS.md).

| File | Purpose |
|---|---|
| `20261009192945_init.sql` | tables, FKs, indexes, RLS + policies, `start_trial()`, signup trigger |
| `20261009193003_billing_grace_and_early_adopter.sql` | `subscriptions.past_due_since`, `early_adopter_slots`, slot functions |
| `20261009193016_production_hardening.sql` | profile backfill, explicit grants, `ensure_my_profile()` (idempotent) |
| `20261009193347_advisor_followups.sql` | revoke API EXECUTE on trigger functions; index `subscriptions.source_payment_id` (idempotent) |
| `20261010050903_billing_core.sql` | Phase 3 billing: `checkout_orders`, `payment_adjustments`, new payment/subscription/webhook columns, order/webhook functions (applied 2026-10-10 after dry run + approval; see `BILLING.md`) |

Verification run on production after applying: `supabase/verify.sql` 34/34 ok; a rolled-back role test (16/16): users see only their own rows, cannot write trials/subscriptions/payments or call `start_trial`, anon has no access, repeat trials are refused, the signup trigger creates profiles.

For a fresh project (e.g. staging), run every file in `supabase/migrations/` in order (and, until they are in the repo, the two device migrations listed above), then `supabase/verify.sql`. Do not use `db reset` or `db push` on production.

## Manual Supabase Dashboard changes
1. **Authentication > URL Configuration**
   - Site URL: `https://www.growxapp.org`
   - Redirect URLs: `https://www.growxapp.org/**`, `https://growxapp.org/**`, `http://localhost:3000/**` (local development). Remove `growxapp.net` and other stale entries.
2. **Authentication > Email Templates** (recommended, works across devices):
   - Confirm signup: link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
   - Reset password: link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
   - Or keep the default `{{ .ConfirmationURL }}` templates: they work once step 1 is done, but only in the browser that requested the email.
3. **Authentication > Providers > Email**: Confirm email ON.
4. **Authentication > SMTP**: configure a real sender (the built-in mailer allows only a few emails per hour and may be rejected by inboxes).
5. **Authentication > Attack protection**: enable leaked-password protection (Supabase security advisor warning).
6. Confirm this is the **same project** as Vercel's `NEXT_PUBLIC_SUPABASE_URL` (Project Settings > API > Project URL).

## Manual Vercel changes
- `NEXT_PUBLIC_SITE_URL=https://www.growxapp.org` for Production (not localhost, not growxapp.net).
- Supabase variables present for Production: URL, anon/publishable key, `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`).
- Redeploy after changing any `NEXT_PUBLIC_*` variable.

## How to verify after the changes
1. `https://www.growxapp.org/api/health` → `"ok": true`, every entry in `tables` and `functions` is `"ok"`, `warnings` is empty.
2. Sign up with a new address: the email link must start with your Supabase URL and contain `redirect_to=https://www.growxapp.org/...` (default template) or start with `https://www.growxapp.org/auth/confirm` (custom template). Never localhost.
3. Log in: dashboard shows **Free** and no red banner; Account shows "No payments yet".
4. Save X username, start trial: plan becomes "Premium trial", 14 days. Starting again is refused.
5. Forgot password → link → new password → dashboard.
6. If anything fails, the red message shows a reference such as `trials/table_missing (PGRST205)`; Vercel > Logs shows the matching `db_query_failed` line.
