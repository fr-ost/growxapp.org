# Affiliate (referral) program

**Commission only.** The program pays commission on purchases and nothing else. It started on 2026-12-05 with two kinds
of reward: commission, plus Premium days (7 days for the referrer, a 21-day trial for the friend). On 2026-12-24 the
owner asked to remove the days ("Only commission of purchases. Affiliate type"). Since then:
- a new referral brings the referrer commission only, and the friend gets the same trial and prices as everyone else;
- nothing already earned or promised is taken away: Premium days on accounts stay, running trials keep their end date,
  and a referral made before the change still brings its 7 days when it is verified (1.5, `reward_days_promised`);
- the public name is "affiliate program" (/earn, footer, Terms section 7, FAQ, Privacy). Code, tables, functions, routes,
  the FAQ anchor `#referrals` and the words "referral link" and "referral code" keep their names.

Migration for it: `supabase/migrations/20261224032650_affiliate_commission_only.sql` (one new column, four functions
re-created; its header lists them). **Applied to production on 2026-12-24**, right after the website went live: 10
existing referrals (4 verified, 6 pending) keep `reward_days_promised = 7`; trials, bonus days, history and balances were
the same before and after. The website works with both versions of the functions.
`20261230113654_admin_delete_user.sql` (docs/ADMIN.md, "Deleting an account"; applied on 2026-12-30) re-creates
`referral_verify` once more, with one comparison changed: start from that version when you change it again.

The design and the contract every part of the referral program follows: database, server, dashboard, admin, copy
and tests. Five implementers (DB, lib/server, UI, admin, copy) and an E2E agent build from this file in parallel, so
every name, signature, status, column and string below is binding. When something is not written here, ask; do not
invent it.

Numbers live in one place per side (`public.referral_settings()` in SQL, `REFERRAL` in `src/config/referrals.ts`);
`tests/referrals-db.test.ts` checks the two agree.

First migration: `supabase/migrations/20261205072121_referrals.sql` (new tables and functions plus listed changes to
existing objects, see its header). **Applied to production on 2026-12-05** with the owner's approval, through Supabase
MCP `apply_migration` (name `referrals`), recorded as version `20261205072121` (the file was written as
`20261204150000_referrals.sql` and renamed to the recorded version). The SQL stored in
`supabase_migrations.schema_migrations` is byte-identical to the file (same md5), and `supabase/verify.sql` passed
165 of 165 checks on production right after. It takes its locks up front with a 3s lock_timeout; on a database
without it (a fresh project or a new branch), apply it in one transaction (by hand only with
`psql -v ON_ERROR_STOP=1 --single-transaction -f <file>`, never plain `psql -f`; after a lock-timeout (55P03) or
deadlock (40P01) failure, which rolls back cleanly, confirm it is not recorded, then retry); against production
never `supabase db push` (the history has drifted, docs/SUPABASE_PRODUCTION.md "Production migration
history"). The tests and the admin notices find it by its `_referrals.sql` suffix. On a database without the migration
every referral surface hides itself or falls back (PostgREST `PGRST202` / `PGRST205`), and `/api/health` returns 503
listing `premium_extensions` as missing, as docs/ADMIN.md:5 describes for earlier migrations.

Ownership (who builds what): DB = sections 3 and 4 plus `supabase/verify.sql`; lib/server = section 5; UI = section 6;
admin = section 7; copy = section 8; everyone = their tests in section 9; E2E agent = section 9.4.

Contents: 1 Rules, 2 Settings, 3 Data model, 4 Database functions, 5 App flows and TS contracts, 6 Dashboard UI,
7 Admin, 8 Copy and legal, 9 Tests, 10 Open questions for the owner, Appendix A Review resolutions.

## 1. Rules

### 1.1 Codes and links
- Every account has an automatic code: `GX` plus 4 characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (no 0, 1, I, L,
  O), for example `GX7K2Q`. It is created the first time the account's referral details are read (dashboard), never
  in the sign-up path.
- A user may add ONE custom code, once: 4 to 16 letters or digits, stored upper case, matched case-insensitively.
  Blocked: reserved names (brands, staff words, and the source tags of the directories and launch sites GrowX is
  listed on or submitted to: `src/data/badges.ts` plus docs/BACKLINKS.md section 3, such as PRODUCTHUNT, BETALIST,
  SAASHUB, and common referrers such as REDDIT and NEWSLETTER; adding a listing adds its tag to both lists),
  offensive words and anything shaped like an automatic code. The automatic code keeps working after the change.
- Codes are never reused: a deleted account's codes stay taken and stop resolving.
- Links: `https://www.growxapp.org/r/CODE` and `?ref=CODE` on any page set the `gx_ref` cookie for 60 days.
  The last link whose code resolves wins: a value with a bad format, a reserved name or a code that does not resolve
  never replaces a working `gx_ref` (section 5.3).

### 1.2 Who can be referred
- Brand-new accounts only: the code is attached at the account's FIRST activation (before its trial exists), or by
  late entry on the dashboard. Both need the account to be at most 7 days old (`profiles.created_at`).
- Late entry: within 7 days of signing up, and only before the account has linked ANY X account (any status).
- One referrer per account, never changed afterwards (`referrals.referred_user_id` is the primary key; no update path
  changes `referrer_id`; the row survives deletion of the referrer, section 3).
- Refused: your own code; the same mailbox (`referral_email_key`, section 4.3: lower case, `googlemail.com` read as
  `gmail.com`, `+tag` removed, dots removed for gmail.com); a browser where the code's owner has signed in (the
  `gx_seen` cookie, read on EVERY browser attach path, section 5.2); a direct cycle (the code's owner was referred by
  you, checked under a pair lock so two accounts cannot attach to each other at the same moment).
- A code typed at email sign-up is honored only when the sign-up was not repeated (section 5.5); otherwise late entry
  is the remedy.
- Signing up inside the extension never sees the website cookie: those friends use late entry before they link an X
  account or press Start (the late-entry box says so, section 6).

### 1.3 What the friend gets
- The same as every new account: the normal trial (`TRIAL_DAYS`, 14 days) and the regular prices. A code never changes
  the trial or the price, at sign-up or by late entry. (Friends from before the change got a 21-day trial and keep it.)
- Late entry only credits the referrer. It starts and extends nothing, and never writes bonus days. Lifetime accounts can
  enter a code too.
- The sign-up page and the late-entry box say who earns from the code: the person who invited them, if they buy Premium.

### 1.4 Verification
A referral earns commission from the moment the code is attached (1.6). Verification confirms that the person is new to
GrowX and takes the commission back when they are not. A referral is verified when ALL hold:
1. The friend's email is confirmed.
2. The friend's FIRST linked X account (earliest `x_account_bindings` row of any status with `linked_by = 'self'`) is
   new to GrowX: no `x_account_binding_events` row with `action = 'linked'` for that `normalized_username` whose
   `user_id` differs from the friend's (the friend's own release and re-link does NOT count), and no
   `trials.x_username_normalized` row of another account. Deleting an account removes its link history, so of a deleted
   account only the X username that used the free trial still counts here (docs/ADMIN.md, "Deleting an account").
3. Timing rule: verification runs only on calls that carry a Bearer token: right after `POST /api/x-accounts`
   returns linked or already_linked, and on `GET /api/entitlement` when the account has at least one linked X
   account. In practice the extension links the X account when the autopilot starts for the first time.

Honest limits (state them, do not hide them): a Bearer token does not prove the extension was used. The website
session cookie is readable by page JavaScript (@supabase/ssr default `httpOnly: false`), and any script can get a
token through GoTrue's password grant with the public key. The server cannot prove the autopilot ran or that the
friend owns the X username. The controls are check 2, the per-referrer fraud flags on /admin/referrals (section 7) and
admin cancellation.

If check 2 fails the referral becomes `rejected` (`x_account_used_before`): any commission from that friend is reversed
and later purchases earn nothing. X account age is not checked (the server has no creation date for X accounts).

### 1.5 Reward days (old referrals only) and bonus days
- A new referral brings no days: `referrals.reward_days_promised` is 0. Every referral that existed when the
  commission-only migration ran has 7, the promise it was made under.
- Such an old referral still gives the referrer 7 days of Premium when it is verified, up to 90 referral days in total per
  referrer (the last grant may be partial). The cap counts every `referral_reward` grant ever made
  (`premium_extension_events`, append-only), so account deletions and admin cancellations never give cap back. Lifetime
  Premium (an active lifetime subscription or lifetime gift) earns no days.
- The rule is written in `referral_verify`; `OLD_REWARD` in `src/config/referrals.ts` is its copy for Terms 7.4. It can go
  once no pending referral has `reward_days_promised > 0`.
- Bonus days (`premium_extensions`) stay: they hold old reward days and Premium bought with the balance (1.7). They are
  banked time, used only when nothing else covers the account: they start after the current paid plan, trial or gift
  ends, they wait while a card subscription keeps renewing, and if the plan they were waiting behind is refunded,
  charged back or revoked, they move forward to the end of the remaining coverage (another trial, gift or plan), or to
  now when nothing else covers the account (they never inherit the revoked time). Terms 7.4 says the same. Section 4.4
  is the exact model.

### 1.6 Commission
- The program's only reward. 10% of what the friend actually paid, before tax, on every purchase that is (a) made after
  the code was attached (`charged_at >= referrals.created_at`), (b) within 12 months of the friend's sign-up (`profiles.created_at`) and
  (c) made while the referral is `pending` or `verified`. Rounded down to the cent. Purchases made before a late
  entry earn nothing, for card and crypto alike. Every product counts, extra X account slots included. TS shows the
  same numbers through `commissionCents()`.
- Card (Freemius): every Freemius payment of type `payment` (first charge, renewals, upgrades), base `gross`
  (pre-tax), live payments only (`environment !== 1`).
- Crypto (NOWPayments): every payment that turns `succeeded`, base `payments.amount_minor` (the USD price), never a
  sandbox payment (`payments.sandbox`, section 4.8).
- Card and crypto alike: a payment whose order ends `refund_required` (for example an early bird bought after the
  spots were gone) earns nothing. A crypto purchase counts from when its order was opened, so an invoice opened
  before a late entry earns nothing even when it confirms after it (the friend can open a new order).
- Never on gifts, admin grants, Premium bought with balance or sandbox payments. Only USD.
- Pending for 14 days after the charge (the refund window), then available. Refunds reverse it pro rata, chargebacks
  in full, also after it became available (the balance can go negative; later commission pays it back).

### 1.7 Balance
- USD, in cents, from an append-only ledger. Pending = entries whose `available_at` is in the future, Available = the
  rest.
- Credit with GrowX only: not a bank account, no interest, no transfer between accounts, never expires while the
  account exists (deletion, suspension and program end: 1.11).
- Buy Premium with balance: Monthly (30 days) or Yearly (365 days) at the regular price, only when the available
  balance covers the full price. Recorded as a ledger debit plus bonus days (`premium_extensions`); no payment row,
  no invoice, no commission, final ("one-time" in copy). Each purchase carries a request id, so a double submit buys
  once. Refused for lifetime accounts and while a card subscription renews automatically (the days would wait behind
  it indefinitely).

### 1.8 Withdrawals
- Minimum $10, at most the available balance, one open request (pending or processing) at a time, amount debited at
  request time.
- Networks: USDT on TRON (TRC20), USDT on BNB Smart Chain (BEP20), USDC on Base, USDT on Solana, USDT on Ethereum
  (ERC20). We pay the network fee; the user receives the full amount.
- Addresses are validated in TS (EIP-55 checksum when mixed case, TRON base58check, Solana 32-byte base58) and their
  format again in SQL. EVM addresses are stored lower case. One EVM address is the same wallet on all three EVM
  networks (`address_key`).
- A request to an address (on that network) the user has never been paid to waits 24 hours before an admin can start
  it.
- States: `pending` -> `processing` (an admin clicked Start payout; only then does the admin page show the address and
  amount to send) -> `paid` (admin pasted the transaction hash). From `pending` the user can cancel; from `processing`
  the user can NOT cancel ("Being paid"). An admin can reject from `pending` or `processing` with a reason (the amount
  returns), or release a `processing` request back to `pending` when no funds were sent. If funds were sent for a
  request that was then rejected, or released and then canceled by the user, by mistake, an admin records it as paid
  (`admin_correct_withdrawal`, any request that was ever started), which debits the amount again (the balance may go
  negative). Admins cannot start, release, approve, reject or correct their own request (an admin's own pending
  request is canceled from the dashboard like any user's).
- No emails are sent (the site has no email sender): admins see an open-request badge on the Withdrawals tab and the
  overview; users see the status on the dashboard.

### 1.9 Abuse
- Admins can cancel a referral (reason required): all of its remaining commission is reversed, and reward days it brought
  under the old program are taken back from the referrer's remaining bonus (never into the past). Terms section 7 allows
  this and cancelling balances for abuse (section 8.1).

### 1.10 Privacy (what a referrer sees)
- Per friend: a masked label (`j•••@g•••`), the join date and verification date (day only), a status (signed up,
  verified, not counted, canceled) and, for a friend from the old program, the Premium days they brought. Never the
  friend's purchases, products, amounts per purchase, refunds, per-friend commission, X handle or exact times.
- Money: the referrer's own totals and own ledger lines (amounts and dates), never linked to a friend.
- Disclosed to friends in the Privacy Policy, Terms section 7 and one line under the sign-up code box (section 8).
  With one paying friend the referrer can still infer that a purchase happened; the disclosure says so.

### 1.11 Account deletion, suspension, program end (defaults; owner to confirm, section 10)
- Deletion (by an administrator, on request: docs/ADMIN.md, "Deleting an account"): ledger, commission, reversal and
  withdrawal rows have no foreign keys and are kept for accounting. A balance left on a deleted account is forfeited;
  support asks the user to withdraw an available balance of at least $10 first. An open request blocks the deletion until
  it is paid or rejected. A deleted referrer's friends keep their referral row (status unchanged) but nobody earns from it
  any more. A deleted friend's referral row goes with the account; commission already earned from that friend stays.
- Suspension (admin suspend, `auth.users.banned_until`): the user cannot sign in, so no requests or purchases; admins
  see a `suspended` flag and do not start payouts. A balance canceled for abuse is not paid.
- Program end: announced at least 30 days ahead on the Terms page; pending commission still becomes available and
  payouts of at least the minimum stay possible during the notice period.

## 2. Settings (one source per side)

| Key (`referral_settings()`) | `REFERRAL` (TS) | Value |
| --- | --- | --- |
| `commission_bps` | `commissionBps` | 1000 (10%) |
| `commission_months` | `commissionMonths` | 12 |
| `pending_days` | `pendingDays` | 14 |
| `attach_window_days` | `attachWindowDays` | 7 |
| `min_withdrawal_minor` | `minWithdrawalCents` | 1000 |
| `new_address_hold_hours` | `newAddressHoldHours` | 24 |
| `networks` | `PAYOUT_NETWORKS[].id` | tron_usdt, bsc_usdt, base_usdc, sol_usdt, eth_usdt |
| `plans` | `BALANCE_PLANS` + days | `{"PRO_MONTHLY": 30, "PRO_YEARLY": 365}` |

`reward_days`, `cap_days` and `friend_trial_days` are gone since the program is commission only; the test checks that
the object has exactly the keys above.

TS only: `cookieDays: 60` (gx_ref), `seenCookieDays: 365`, `seenMax: 5` (gx_seen), `metadataWindowSeconds: 120`
(section 5.5). The 14-day trial stays `TRIAL_DAYS` in `src/config/pricing.ts`. Prices come from `getBillable()` only.

`src/config/referrals.ts` also exports:
- `commissionCents(paidCents)`: the commission on one payment, rounded down to the cent like `referral_accrue`. Every
  example amount in copy uses it.
- `OLD_REWARD = { days: 7, capDays: 90 }`: the old rule (1.5), for Terms 7.4 and the tests only.
- `PAYOUT_NETWORKS`: `{ id, label, asset, family: 'evm' | 'tron' | 'solana', explorerTx }[]` with labels exactly
  "USDT on TRON (TRC20)", "USDT on BNB Smart Chain (BEP20)", "USDC on Base", "USDT on Solana", "USDT on Ethereum
  (ERC20)" and explorer prefixes `https://tronscan.org/#/transaction/`, `https://bscscan.com/tx/`,
  `https://basescan.org/tx/`, `https://solscan.io/tx/`, `https://etherscan.io/tx/`. Every transaction link (user
  dashboard, admin withdrawals, admin user page) comes from `txExplorerUrl(network, txHash)`: prefix plus the
  URL-encoded hash, with a leading `0x`/`0X` dropped for the tron family only (the stored `tx_hash` keeps what the admin
  entered; Tronscan ids are bare hex). EVM hashes keep their `0x`.
- `BALANCE_PLANS = ["PRO_MONTHLY", "PRO_YEARLY"] as const`.
- `RESERVED_REFERRAL_NAMES` (exact names) and `RESERVED_REFERRAL_SUBSTRINGS` (`GROWX`, `XFOLLOW`): the TS mirror of
  the SQL reserved lists (not the offensive list, not the auto-code pattern). The test pins both directions.
- `REFERRAL_SHARE_TEXT` (section 6).

## 3. Data model

Conventions: RLS on every table; `revoke all on public.<t> from anon, authenticated, service_role`, then `grant select
on public.<t> to service_role` (admin pages read with the service role); every write goes through SECURITY DEFINER
functions with `set search_path = ''`. Append-only tables use `premium_gift_events_append_only()`. Money is `bigint`
cents. Browser roles read NOTHING here except their own `premium_extensions` row. Tables that hold money or history
have NO foreign keys to `profiles`, so deleting an account never deletes financial records.

| Table | Columns, checks, keys |
| --- | --- |
| `referral_codes` | `code text pk check (code ~ '^[A-Z0-9]{4,16}$')`, `user_id uuid not null` (no FK), `kind text not null check (kind in ('auto','custom'))`, `created_at timestamptz not null default now()`. Unique partial indexes `(user_id) where kind = 'auto'` and `(user_id) where kind = 'custom'`. Index `(user_id)`. |
| `referrals` | `referred_user_id uuid pk references public.profiles(id) on delete cascade`, `referrer_id uuid not null` (no FK), `code text not null`, `source text not null check (source in ('signup','late'))`, `status text not null default 'pending' check (status in ('pending','verified','rejected','canceled'))`, `status_reason text` with check `(status = 'rejected' and status_reason = 'x_account_used_before') or (status = 'canceled' and status_reason = 'admin') or (status in ('pending','verified') and status_reason is null)`, `created_at timestamptz not null default now()`, `verified_at`, `verified_binding_id uuid`, `verified_username text` (admin only), `reward_days_promised int not null default 0 check (reward_days_promised between 0 and 7)` (added by the commission-only migration: 7 on every row that existed then, 0 on later ones), `reward_days int not null default 0 check (reward_days between 0 and 7)` (days actually granted at verification), `reward_note text check (reward_note in ('granted','partial','cap_reached','lifetime','referrer_deleted'))` (null for a referral without promised days), `decided_at`, `decided_by uuid`, `decision_reason text check (char_length(decision_reason) <= 500)`. Check `referrer_id <> referred_user_id`. Index `(referrer_id, created_at desc)`. |
| `referral_events` | Append-only: `id bigint generated always as identity pk`, `referred_user_id uuid`, `referrer_id uuid`, `admin_id uuid` (null for system), `action text check (action in ('attached','verified','rejected','canceled'))`, `detail jsonb not null default '{}'`, `created_at`. |
| `referral_commissions` | One row per charge: `id bigint identity pk`, `referrer_id uuid not null`, `referred_user_id uuid not null`, `provider text check (provider in ('nowpayments','freemius'))`, `charge_ref text not null`, `payment_id uuid` (no FK), `base_minor bigint not null check (base_minor > 0)`, `commission_minor bigint not null check (commission_minor > 0)`, `refunded_base_minor bigint not null default 0 check (refunded_base_minor between 0 and base_minor)`, `reversed_minor bigint not null default 0 check (reversed_minor between 0 and commission_minor)`, `charged_at`, `available_at`, `created_at`. Unique `(provider, charge_ref)`. Indexes `(referrer_id, created_at desc)`, `(referred_user_id)`. Mutable counters only; the ledger is the money record. |
| `referral_reversals` | Append-only, the idempotency record of every processed reversal, 0-cent ones included: `id bigint identity pk`, `provider text`, `reversal_ref text not null`, `commission_id bigint not null` (no FK), `kind text check (kind in ('refund','chargeback','void'))`, `refund_base_minor bigint not null default 0 check (>= 0)` (base added to `refunded_base_minor` by this refund), `amount_minor bigint not null check (amount_minor >= 0)`, `outcome text check (outcome in ('reversed','nothing_left'))`, `created_at`. Unique `(provider, reversal_ref, commission_id)`. |
| `balance_ledger` | Append-only: `id bigint identity pk`, `user_id uuid not null`, `kind text check (kind in ('commission','commission_reversal','withdrawal','withdrawal_return','withdrawal_correction','plan_purchase'))`, `amount_minor bigint not null check (amount_minor <> 0)`, sign check: `(kind in ('commission','withdrawal_return')) = (amount_minor > 0)`, `available_at timestamptz not null`, `ref text not null`, `commission_id bigint`, `reversal_id bigint`, `withdrawal_id uuid`, `created_at`. Unique `(kind, ref)`. Indexes `(user_id, created_at desc)`, `(user_id, available_at)`. |
| `withdrawal_requests` | `id uuid pk default gen_random_uuid()`, `user_id uuid not null` (no FK), `amount_minor bigint not null check (amount_minor >= 1000)`, `network text not null check (network in ('tron_usdt','bsc_usdt','base_usdc','sol_usdt','eth_usdt'))`, `address text not null` (canonical: EVM lower case, TRON and Solana as entered, trimmed), `address_key text not null` (`'evm:' \|\| lower(address)` for the three EVM networks, `network \|\| ':' \|\| address` otherwise), `hold_key text not null` (`network \|\| ':' \|\| address`), `status text not null default 'pending' check (status in ('pending','processing','paid','rejected','canceled'))`, `first_address boolean not null`, `hold_until timestamptz not null`, `created_at`, `started_at`, `started_by uuid`, `decided_at`, `decided_by uuid`, `tx_hash text`, `tx_key text`, `reject_reason text check (char_length(reject_reason) <= 500)`. Checks: `(status = 'paid') = (tx_hash is not null and tx_key is not null)`; `status <> 'processing' or started_at is not null`; `status <> 'rejected' or reject_reason is not null`. Indexes: unique `(user_id) where status in ('pending','processing')`; unique `(tx_key) where tx_key is not null`; `(address_key)`; `(hold_key) where status = 'paid'`; `(status, created_at)`. |
| `withdrawal_events` | Append-only: `id bigint identity pk`, `withdrawal_id uuid`, `user_id uuid`, `admin_id uuid`, `action text check (action in ('requested','canceled','started','released','paid','rejected','corrected'))`, `amount_minor bigint`, `network text`, `tx_hash text`, `reason text`, `created_at`. |
| `premium_extensions` | Bonus days, one row per user: `user_id uuid pk references public.profiles(id) on delete cascade`, `starts_at timestamptz not null`, `expires_at timestamptz not null`, `paused_unused interval` (the unused length banked while a lifetime covers the account, null otherwise; check `>= 0`; not granted to authenticated), `updated_at timestamptz not null default now()`, check `expires_at >= starts_at`. `grant select (user_id, starts_at, expires_at, updated_at) on public.premium_extensions to authenticated` plus policy `premium_extensions_select_own ... using (user_id = (select auth.uid()))`. The bonus counts only while `starts_at <= now() < expires_at`. |
| `premium_extension_events` | Append-only: `id bigint identity pk`, `user_id uuid`, `source text check (source in ('referral_reward','balance_purchase','clawback','rebase'))`, `days int` (grants positive, clawback negative requested days, rebase null), `prev_starts_at`, `prev_expires_at` (null for a new row), `new_starts_at`, `new_expires_at`, `base_end timestamptz` (the coverage end without bonus at that moment; `infinity` for lifetime), `cause text` (rebase only: `'<table>:<TG_OP>'`), `ref text`, `created_at`. Unique `(source, ref) where ref is not null and source <> 'rebase'`. Index `(user_id, created_at desc)`. |
| `referral_issues` | Append-only error log written only by `referral_log_issue`: `id bigint identity pk`, `context text`, `ref text`, `sqlstate text`, `message text` (truncated to 500), `created_at`. Shown on /admin/referrals. Referral code never makes billing, linking or sign-in fail. |

Also in the migration:
- `alter table public.payments add column if not exists sandbox boolean not null default false;` then
  `update public.payments set sandbox = true where provider_status = 'freemius:sandbox';`. Existing NOWPayments rows
  stay `false`: no NOWPayments payment has reached `finished` in production, and the commission trigger only fires on
  new transitions to `succeeded` (section 4.7), so no legacy row can accrue.
- Index `x_account_binding_events (normalized_username)` for check 2.
- `admin_actions_action_check` and `admin_log_action`'s allowlist (re-created with the same signature, body from
  20261121052111_admin_console.sql) gain `withdrawal_start`, `withdrawal_release`, `withdrawal_paid`,
  `withdrawal_reject`, `withdrawal_correct`, `referral_cancel`. For the five `withdrawal_*` actions it skips the
  profile-exists check (only a non-null target is required): withdrawal requests and `admin_actions.target_user_id`
  have no FK, so an action on a deleted account's request is still audited. Every other action keeps `not_found`.
- `admin_list_users` (re-created with the same signature, body from 20261121052111_admin_console.sql) gains
  `bonus_active` (a `premium_extensions` segment in force now: `starts_at <= now() < expires_at`, so parked, paused
  and expired segments do not count). Filters follow resolveEntitlement, where a trial wins over bonus days: premium =
  paid or gift or (bonus and not trial); free = none of trial, paid, gift, bonus; trial unchanged.
- `start_account_trial` (re-created with the same signature and body from 20261127185031_auto_trial.sql) takes the
  account's `growx.x_accounts:<u>` lock before `growx.trial:<u>` (section 4.2). It runs on every new account's first
  activation.
- Section 0 of the migration takes every lock it needs on existing tables up front:
  `select set_config('lock_timeout', '3s', true)`, then inside one DO block: EXCLUSIVE on payments (waits for an
  in-flight billing_apply, which always locks or writes its payments row first), SHARE ROW EXCLUSIVE on
  payment_adjustments, payments, subscriptions, trials, premium_gifts, profiles, x_account_binding_events and
  admin_actions, then ACCESS EXCLUSIVE on payments and admin_actions. It uses a DO block and set_config instead of
  top-level LOCK TABLE / SET LOCAL so the file also applies through the Supabase CLI's single-Sync batch
  (`db push` / `migration up` / `db reset`) on PostgreSQL 15-17. tests/referrals-concurrency.test.ts checks that no
  later statement needs more, that an in-flight refund makes the apply wait instead of deadlocking, and that the file
  applies as one extended-protocol batch.

Ledger `ref` per kind (unique `(kind, ref)`):

| kind | sign | ref | available_at |
| --- | --- | --- | --- |
| commission | + | `com:<commission id>` | the commission's `available_at` |
| commission_reversal | - | `rev:<referral_reversals id>` | the commission's `available_at` if still in the future, else `now()` |
| withdrawal | - | `wd:<withdrawal id>` | `now()` |
| withdrawal_return | + | `wdr:<withdrawal id>` | `now()` |
| withdrawal_correction | - | `wdc:<withdrawal id>` | `now()` |
| plan_purchase | - | `plan:<user id>:<request id>` | `now()` |

## 4. Database functions

All return `jsonb` with a `status` unless noted. Expected outcomes are statuses; only invalid arguments raise
(`not_admin` 42501, `invalid_kind` / `invalid_filter` 22023, `invalid_trial_days` P0001).

### 4.1 Privileges (one rule for every function this feature creates)
- Every function, helpers and trigger functions included, is followed by `revoke all on function public.<f>(<argtypes>)
  from public, anon, authenticated;` and has `set search_path = ''` with fully qualified names (as in
  x_account_bindings.sql:695-697). This project's default privileges grant EXECUTE on new public functions to anon and
  authenticated (advisor_followups.sql:3-5), so revoking from `public` alone is NOT enough.
- "API" functions then get `grant execute ... to service_role`. Every function not marked API is "internal": also
  `revoke ... from service_role`. Trigger functions are internal.
- `supabase/verify.sql` gains rows (exact signatures in section 9.2): anon and authenticated cannot execute any
  referral function; service_role can execute exactly the API ones; RLS on every new table; no anon access; the only
  authenticated access is SELECT on `premium_extensions` (user_id, starts_at, expires_at, updated_at); the five
  triggers of section 9.2 exist; the new indexes exist. Only `auth.users(id, email)` may be touched by verify.sql (db.test.ts stub).
- Any function that reads `auth.users` columns other than id and email (email_confirmed_at, last_sign_in_at,
  banned_until) is plpgsql, never `language sql` (db.test.ts builds the schema with a minimal auth.users stub).

### 4.2 Locks and the re-check rule
Advisory locks are `pg_advisory_xact_lock(hashtextextended(<key>, 0))`. One order everywhere:

1. `growx.early_adopter` (global billing lock)
2. `growx.x_accounts:<user>`
3. `growx.trial:<user>`
4. `growx.gift:<user>` (existing; gift writes now fire the rebase trigger)
5. `growx.referral_pair:<least(friend, owner)>:<greatest(friend, owner)>` (attach only)
6. `growx.referral:<user>` (always last)

Rules:
- A transaction that holds `growx.referral:<u>` never takes any lock above it. A function that takes the referral
  lock itself (not through the rebase trigger) only READS `subscriptions`, `trials` and `premium_gifts`. Rows of those
  tables are written only by transactions that already hold the lock that serializes their writers (the global lock
  for `subscriptions`, `growx.trial:<u>` or `growx.x_accounts:<u>` for `trials`, `growx.gift:<u>` for `premium_gifts`),
  taken BEFORE the referral lock; the rebase trigger then takes `growx.referral:<u>` after the row lock. So
  `billing_apply` may keep writing subscription rows after its first write fired the trigger.
- Snapshot rule: the advisory lock is taken in its own statement (`perform pg_advisory_xact_lock(...)`) and every read
  that decides something comes in a later statement of a plpgsql (volatile) function, so under READ COMMITTED it sees
  what the previous lock holder committed. `premium_base_end` (stable) is therefore always called after the lock.
- A transaction holds at most ONE `growx.referral:*` lock, except inside `billing_apply` (which holds the global lock):
  there the rebase trigger may take the payer's lock and the commission or reversal trigger the referrer's lock, in
  either order. This is safe only because the global lock serializes every such transaction and every other path
  holds a single referral lock. New functions must not break this invariant.
- `growx.referral:<user>` covers every change to that user's ledger, withdrawals, `premium_extensions`, and every
  status or reward change of the `referrals` rows where the user is the referrer. For withdrawals the key is the
  request owner. Inserting a `referrals` row (attach) happens under the pair lock instead; it changes no money.
- Re-check rule (the existing `admin_revoke_slot_gift` pattern): every function that changes a `referrals`,
  `withdrawal_requests` or `referral_commissions` row (1) reads the owner id without a lock, (2) takes its advisory
  locks in the order above, (3) re-selects the row `for update` and (4) decides on that re-selected row, returning the
  existing status (`not_pending`, `not_processing`, `already_*`, `canceled`, `not_eligible`) when it no longer
  applies. Guarded updates (`update ... where status = '<expected>'`) are allowed as an extra, never instead.
- Who takes what: `referral_start_trial` x_accounts -> trial -> pair -> (trial insert fires rebase: referral:friend).
  `start_account_trial` (re-created by this migration with the same body) x_accounts -> trial, so starting a trial
  and `register_x_account` always wait for each other (re-entrant for callers that already hold x_accounts).
  `referral_apply_code` x_accounts -> pair (it no longer writes the trial, so it needs no trial lock). `referral_verify` and `admin_cancel_referral`
  x_accounts:friend -> referral:referrer. `referral_buy_plan` early_adopter -> referral:user. Withdrawal functions
  referral:owner. `referral_accrue` / `referral_reverse` referral:referrer (inside billing_apply or the Freemius RPCs).
  Rebase triggers referral:user after the writer's own locks.

### 4.3 Helpers
- `referral_settings() returns jsonb` (sql immutable, API): the object of section 2.
- `referral_normalize_code(p_code text) returns text` (immutable, internal): `upper`, all whitespace removed; null when
  empty or not `^[A-Z0-9]{4,16}$`.
- `referral_reserved_names() returns jsonb` (immutable, internal): `{"exact": [...], "substrings": [...]}`; the single
  SQL source of the reserved lists (the test compares it with the TS lists).
- `referral_code_blocked(p_code text) returns boolean` (immutable, internal): exact reserved name, reserved
  substring, offensive substring, or the auto pattern `^GX[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$`.
- `referral_email_key(p_email text) returns text` (immutable, internal): `lower(btrim(email))`; split at the last `@`;
  domain `googlemail.com` becomes `gmail.com`; the local part loses everything from the first `+`; for `gmail.com`
  the local part also loses every `.`; returns `local || '@' || domain`; null for null or no `@`.
- `referral_seen_token(p_user uuid) returns text` (immutable, internal):
  `left(encode(sha256(convert_to('growx-seen:' || p_user::text, 'UTF8')), 'hex'), 16)`. TS `seenToken()` must match.
- `referral_log_issue(p_context text, p_ref text, p_sqlstate text, p_message text) returns void` (internal).
- `referral_ensure_code(p_user uuid) returns text` (internal): the user's automatic code, created when missing (retries
  on collisions with `random()`; never raises).
- `referral_balance_of(p_user uuid) returns jsonb` (internal): `{pending_minor, available_minor, next_available_at}`.
- `referral_referrer_flags(p_user uuid) returns jsonb` (plpgsql, internal): array of `{code, detail}` used by both
  admin lists: `new_account` (account under 30 days old), `burst` (5 or more referrals attached on one UTC day),
  `inactive_friends` (3 or more verified friends verified over 7 days ago, at least half not seen for more than 2 days
  after verifying; activity = `user_countries.last_seen_at` or `auth.users.last_sign_in_at`), `negative_balance`
  (available below 0), `suspended` (`auth.users.banned_until > now()`).

### 4.4 Bonus days (`premium_extensions`)
Model: the row holds one bonus segment `[starts_at, expires_at)`. `starts_at` is the coverage end WITHOUT bonus at the
last change, so the bonus is used only when nothing else covers. Every grant, rebase and clawback writes a
`premium_extension_events` row with before/after values and `base_end`, so every change is auditable.

- `premium_base_end(p_user uuid) returns timestamptz` (plpgsql stable, internal): `'infinity'` when an active lifetime
  exists (subscription `plan = 'PRO_LIFETIME' and status = 'active' and access_revoked_at is null`, or gift `status =
  'active' and expires_at is null and starts_at <= now()`); else the latest of: active trial (`status = 'active' and
  started_at <= now() < expires_at`), active subscription (`status = 'active' and access_revoked_at is null and plan
  in ('PRO_MONTHLY','PRO_YEARLY') and current_period_end > now()`), started active gift (`starts_at <= now() <
  expires_at`); null when none. It never reads `premium_extensions`.
- `premium_extend(p_user uuid, p_days int, p_source text, p_ref text) returns timestamptz` (internal). Under
  `growx.referral:<user>`: if `p_ref` is not null and an event `(p_source, p_ref)` exists, return its
  `new_expires_at` (idempotent replay). `v_base := premium_base_end(p_user)`; `'infinity'` returns null (no change, no
  event). `v_unused := coalesce(paused_unused, greatest(expires_at - greatest(starts_at, now()), 0))` of the existing
  row (0 when none; a pause whose restore failed counts in full and is cleared);
  `starts_at := greatest(now(), coalesce(v_base, now()))`; `expires_at := starts_at + v_unused + p_days days`; upsert;
  event; return `expires_at`.
- `premium_extension_rebase(p_user uuid, p_cause text) returns void` (internal). Under `growx.referral:<user>`, row
  `for update`; return when no row. When `v_base = 'infinity'` (a lifetime plan or lifetime gift covers the account)
  the unused length is paused once: `paused_unused := v_unused`, `starts_at = expires_at = now()` (an empty segment,
  so wall-clock time under the lifetime never uses it up), event `rebase` with cause `<cause>:paused`; nothing when
  already paused or `v_unused = 0`. When the base is finite again and `paused_unused` is set, the banked length is
  placed at `[greatest(now(), v_base), +paused_unused)`, the column is cleared (also when 0) and a `rebase` event with
  cause `<cause>:resumed` is written; so a lifetime refund, chargeback or gift revocation brings every unused day back
  however long the lifetime lasted. Known limit: a lifetime gift scheduled with a future `starts_at` causes no write
  when it begins, so no pause happens for it. Otherwise return when `v_unused = 0`. Else `v_start := greatest(now(), coalesce(v_base, now()))`, `v_end := v_start +
  v_unused`; when `v_end = expires_at and v_start = greatest(starts_at, now())` do nothing (no write, no event);
  otherwise update and write a `rebase` event with `cause`.
- `premium_clawback(p_user uuid, p_days int, p_ref text) returns numeric` (internal; days removed, 2 decimals). Under
  the referral lock: `v_remove := least(v_unused, p_days days)`; `expires_at := expires_at - v_remove` (never below
  `greatest(starts_at, now())`); event `clawback` with `days = -p_days`. Days are fungible: the clawback removes up to
  that referral's days from whatever bonus remains. While paused it takes from `paused_unused` (never below 0) and its
  event records the banked length as if placed at the pause point, so a replay returns the same number. Never
  implemented as `premium_extend` with negative days.
- Trigger function `premium_extension_rebase_trigger()` (internal) calls `premium_extension_rebase(new.user_id,
  TG_TABLE_NAME || ':' || TG_OP)` inside `begin ... exception when others then perform referral_log_issue(...) end`.
  It always takes the referral lock (cheap) so it cannot race a concurrent grant. Triggers:
  - `subscriptions_premium_rebase` AFTER INSERT OR UPDATE OF status, plan, current_period_end, access_revoked_at ON
    public.subscriptions FOR EACH ROW.
  - `trials_premium_rebase` AFTER INSERT OR UPDATE OF status, expires_at ON public.trials FOR EACH ROW.
  - `premium_gifts_premium_rebase` AFTER INSERT OR UPDATE OF status, starts_at, expires_at ON public.premium_gifts FOR
    EACH ROW.
  These cover refunds and chargebacks (`billing_apply` sets `access_revoked_at`), card renewals (subscription_sync
  moves `current_period_end`), new crypto periods (`grant_crypto_period`), trial revocation (`bind_trial_to_x_account`),
  and gift grants and revocations, without re-creating any of those functions. Natural
  expiry needs no write: a segment whose `starts_at` was the old end simply becomes active.
- `grant_crypto_period` is NOT re-created: it keeps its own base (`greatest(row end, now())`), and the subscriptions
  trigger then parks the bonus after the new crypto end. Bonus and balance days therefore always stay in
  `premium_extensions`, where clawback and rebase reach them, and a concurrent grant cannot swallow them (the trigger
  waits for the referral lock and then reads the committed extension).

Worked examples (each is a required PGlite test, section 9.1; a "verified referral" with days is one from before the
commission-only program):
1. Yearly bought day 0 (crypto or card), one verified referral day 1 (bonus 365..372), full refund day 5: the 7
   days move to after the remaining coverage (day 14..21 when the referrer's own trial runs to day 14; day 5..12 with
   no other coverage). Never day 372.
2. Reward days granted while a crypto Monthly runs (bonus parked after the Monthly), then the Monthly is refunded:
   bonus now..now+7.
3. Late entry, then the friend links an X account that already had a trial: the trial is revoked, the referral is
   rejected and nothing remains (no trial days, no commission).
4. Negative: bonus active (now..now+7), then crypto Monthly bought: crypto row ends now+30, bonus parked at
   now+30..now+37; refund of that crypto period: bonus back to now..now+7 (length unchanged).
5. Negative: bonus active day 0..7, card Yearly bought day 1 (bonus parked behind it with 6 unused days), card
   refunded day 3: bonus day 3..9, exactly the 6 unused days; no refunded paid time becomes bonus.
6. Bonus then crypto then admin cancel: coverage ends at purchase + 30. Crypto then bonus then cancel: coverage ends at
   the crypto end.
7. Balance Monthly stacked on a crypto Yearly, Yearly refunded: 30 days from now.
8. Lifetime bought while bonus exists: the unused length is paused (empty segment, `paused_unused` set); lifetime
   refunded, charged back or the lifetime gift revoked, however much later: the full banked length comes back from
   now (or after the remaining coverage). Variants tested: bonus running when the lifetime is bought, balance days
   parked past their end under the lifetime, a lifetime gift revoked, a clawback while paused.
9. A card renewal moves parked bonus by one period.

### 4.5 Sign-up and codes
- `referral_attach(p_user uuid, p_code text, p_device text[], p_source text) returns text` (internal; returns the
  status). Normalizes and looks up the code (`invalid_code`, `not_found`: unknown code or owner profile gone), then
  `self`, `not_new` (profile older than `attach_window_days`), `already_referred`, `same_email`, `same_device`
  (`referral_seen_token(owner) = any(p_device)`), takes the pair lock, re-checks `already_referred` and `cycle` (the
  owner's own referral row has `referrer_id = p_user`), inserts the referral and an `attached` event. Returns
  `attached`.
- `referral_lookup(p_code text)` API -> `ok` (with normalized `code`) | `invalid` | `not_found`. Never reveals the
  owner. `not_found` also for blocked names and codes whose owner profile is gone.
- `referral_start_trial(p_user uuid, p_days int, p_referral_days int, p_code text, p_device text[] default '{}')` API.
  Raises `invalid_trial_days` when either day count is outside 1..60. Takes the x_accounts lock, then the trial lock
  (so a concurrent `register_x_account` is either seen by the pre-check or binds the trial in its trigger); when the account already
  has a trial returns `{status:'already_used', referral:'not_new'}` without attaching. It then repeats
  `start_account_trial`'s other refusals BEFORE attaching, so a code is never attached to an account whose trial does
  not start: unknown profile -> `{status:'no_account', referral:'skipped'}`, email not confirmed ->
  `{status:'email_not_verified', referral:'skipped'}`, first active X binding whose username already had a trial ->
  `{status:'x_account_trial_used', referral:'skipped'}`. Otherwise it runs
  `referral_attach(..., 'signup')` in an inner block (errors logged with `referral_log_issue`, `referral:'error'`), then
  returns `start_account_trial(p_user, p_referral_days when attached else p_days)` plus `referral`. An account that
  already has a `pending` or `verified` referral row of its own (attached earlier by late entry while its trial could
  not start) is treated as `attached`: it gets `p_referral_days` and `referral:'attached'`. The website passes
  `TRIAL_DAYS` for both day counts, so a code never changes the trial; the second argument is left from the old program. `referral` in: attached,
  invalid_code, not_found, self, same_email, same_device, cycle, not_new, already_referred, skipped (null or empty
  code, or one of the trial refusals above), error.
- `referral_apply_code(p_user uuid, p_code text, p_device text[] default '{}')` API (late entry). Takes the x_accounts
  lock of the user, then only attaches the code. Returns `{status}` and nothing else: attached | invalid_code |
  not_found | self | same_email | same_device | cycle | too_late (account older than `attach_window_days`;
  `referral_attach`'s `not_new` is reported as `too_late`) | has_x_account (any `x_account_bindings` row or `linked`
  event of the user) | already_referred | no_account. It never reads or writes the trial or bonus days.
- `referral_set_code(p_user uuid, p_code text)` API -> changed (`code`) | invalid_code | blocked | taken | same_code |
  already_changed | no_account.

### 4.6 Verification
- `referral_verify(p_user uuid)` API, called only from Bearer contexts (section 5.7). Fast path without locks:
  no_referral | already_verified | rejected | canceled. Then takes `growx.x_accounts:<friend>`; `email_not_verified`
  (`auth.users.email_confirmed_at` null); `waiting` (no self binding yet); computes check 2 (section 1.4); takes
  `growx.referral:<referrer>`; re-selects the referral `for update` and returns its status when no longer `pending`.
  - Used before: status `rejected`, `x_account_used_before`, `decided_at`, event, then
    `referral_reverse_friend(p_user, 'reject:' || p_user)`. Returns `rejected`.
  - Otherwise: sets `verified`, `verified_at`, `verified_binding_id`, `verified_username`, `reward_days`, `reward_note`,
    event. Returns `verified` (`reward_days`, `reward_note`): 0 and null for a referral with `reward_days_promised = 0`.
  - Only when `reward_days_promised > 0` (an old referral) days come first. Referrer profile gone: 0 days, note
    `referrer_deleted`. Lifetime (`premium_base_end = 'infinity'`): 0, `lifetime`. Else `v_left := 90 - sum(days) of the
    referrer's `referral_reward` events`; `v_left <= 0`: 0, `cap_reached`; else `premium_extend(referrer,
    least(reward_days_promised, v_left), 'referral_reward', 'reward:' || p_user)` (null result: 0, `lifetime`), note
    `granted` or `partial`.

### 4.7 Commission (internal unless noted)
- `referral_accrue(p_provider text, p_charge_ref text, p_payer uuid, p_payment_id uuid, p_base_minor bigint,
  p_currency text, p_charged_at timestamptz, p_available_from timestamptz default null)`: `currency` (not USD) | `zero` (base <= 0 or commission rounds to 0) |
  `no_referral` | then under `growx.referral:<referrer>` with the referral re-selected `for update`: `not_eligible`
  (status not pending/verified, or referrer profile gone) | `before_referral` (`p_charged_at <
  referrals.created_at`) | `outside_window` (`p_charged_at >= profiles.created_at + commission_months`) | `duplicate`
  (`(provider, charge_ref)` exists) | `accrued` (`commission_id`, `commission_minor`). Commission =
  `floor(base * commission_bps / 10000)`; `available_at = greatest(coalesce(p_available_from, least(p_charged_at,
  now())) + pending_days, now())`; ledger `com:<id>`. `p_charged_at` is the purchase time (before_referral and the
  window are judged on it); `p_available_from` lets the pending days run from a later confirmation.
- `referral_reverse(p_provider text, p_reversal_ref text, p_charge_ref text, p_amount_minor bigint, p_kind text)`:
  `p_kind` in `refund`, `chargeback`, `void` (else raise `invalid_kind`). `no_commission` when no commission has that
  charge ref (nothing recorded). Otherwise under the referrer lock with the commission `for update`: `duplicate` when
  `referral_reversals (provider, reversal_ref, commission_id)` exists (checked before anything changes). Compute:
  refund: `v_refunded := least(base, refunded_base_minor + p_amount_minor)`, target = commission when `v_refunded >=
  base` else `floor(commission * v_refunded / base)`, `v_delta := greatest(target - reversed_minor, 0)`; chargeback
  and void: `v_delta := commission - reversed_minor`. Insert the `referral_reversals` row (also when `v_delta = 0`,
  outcome `nothing_left`), update the counters, and when `v_delta > 0` write ledger `rev:<reversal id>`. Returns
  `reversed` (`amount_minor`) | `nothing_left` | `duplicate` | `no_commission`. "duplicate" always means a
  `referral_reversals` conflict, so replays (Freemius syncs every refund on every sync) never add to
  `refunded_base_minor` twice.
- `referral_reverse_friend(p_referred uuid, p_ref text) returns bigint` (total reversed): for each of the friend's
  commissions calls `referral_reverse(provider, p_ref || ':' || commission_id, charge_ref, 0, 'void')`. All of a
  friend's commissions belong to one referrer, whose lock the caller already holds.
- Trigger `payments_referral_commission`: `create constraint trigger ... after insert or update of status on
  public.payments deferrable initially deferred for each row when (new.provider = 'nowpayments' and new.status =
  'succeeded' and not new.sandbox) execute function public.referral_payment_commission()`. The body first returns when
  `TG_OP = 'UPDATE' and old.status is not distinct from 'succeeded'` (billing_apply sets `status` on every upsert and
  on partial refunds; this guard makes it fire once, on the transition). At commit it re-reads the payment and its
  order, returns when the payment is no longer succeeded, is sandbox, or the order is `refund_required`, then calls
  `referral_accrue('nowpayments', provider_payment_id, user_id, id, amount_minor, currency, coalesce(least(order
  created_at, payment created_at), now()), now())`: the purchase time is when the order was opened (or the payment
  first seen), so an invoice opened before a late-entry attach is `before_referral` even when it confirms after it
  (1.6), while the 14 pending days still run from the confirmation. Errors are caught and logged; billing never fails.
- Trigger `payment_adjustments_referral_reversal`: `after insert on public.payment_adjustments for each row when
  (new.provider = 'nowpayments') execute function public.referral_adjustment_reversal()` (a plain AFTER trigger, not
  deferred: the commission was accrued in an earlier transaction) -> `referral_reverse('nowpayments', 'np:' ||
  new.adjustment_id, <payment's provider_payment_id>, new.amount_minor, new.action)`. `payment_adjustments.action` is
  already limited to refund and chargeback by its check. Caught and logged.
- `referral_freemius_charge(p_license text, p_charge_ref text, p_base_minor bigint, p_currency text, p_charged_at
  timestamptz)` API: payer = `payments` row with `provider = 'freemius' and provider_payment_id = p_license`;
  `unlinked` when none; `sandbox` when that row is sandbox; `refund_required` when its order (`payments.order_id`)
  is `refund_required` (an early bird bought after the spots were gone: billing_apply keeps the payment row but grants
  nothing); else `referral_accrue('freemius', ...)`. The payment effect runs before the charge loop in the same sync,
  so the order status is final when this runs; an order fulfilled later by an admin accrues on the next sync.
- `referral_freemius_reversal(p_license text, p_reversal_ref text, p_charge_ref text, p_amount_minor bigint, p_kind
  text)` API: `p_kind` in refund, chargeback; `referral_reverse('freemius', ...)`.
- Refs: Freemius charge `fs:<payment id>`, Freemius reversal `fs:<payment id>` with charge `fs:<bound_payment_id>`;
  NOWPayments charge = `provider_payment_id`, reversal `np:<adjustment_id>`; friend voids `reject:<friend>:<commission
  id>` and `cancel:<friend>:<commission id>`.

### 4.8 Sandbox marker (`billing_apply`)
NOWPayments rows carry no environment today (`provider_status` is the raw status, read by order-status.tsx:93/97, so it
must not be prefixed). The marker is the new `payments.sandbox` column:
- `billing_apply(text, text, text, timestamptz, jsonb)` is re-created with the SAME signature and the full body of
  20261202073931_freemius_provider.sql:127-431, changed only in the payments upsert: insert `sandbox =
  coalesce((p_effect->>'sandbox')::boolean, false)`; on conflict `sandbox = public.payments.sandbox or
  excluded.sandbox` (sticky: a later effect without the field never clears it). Revoke and grant restated (verify.sql
  row for `billing_apply(text,text,text,timestamptz,jsonb)` keeps passing).
- Also fixed in the same re-creation (an existing billing bug, owner-approved 2026-12-05): the crypto lifetime
  fulfilment. `subscriptions_crypto_user_plan_key` allows one NOWPayments PRO_LIFETIME row per user, and the old
  insert failed on it for a second paid lifetime order (two open orders both paid, or a re-buy after a refund): the
  whole call rolled back, the payment was never recorded and every IPN retry failed. Now, like
  `grant_crypto_period`, the payment is always recorded; no row: insert; the same payment (replay): fulfilled; a
  chargeback block: order `refund_required`, result `refund_required:chargeback_block`; an active lifetime already
  owned: order `refund_required`, result `refund_required:already_owned` (refund by hand, nothing granted twice);
  a refunded or revoked row: re-activated by the new payment and the order fulfilled. Card lifetime is unchanged.
- The effect field: `mapNowPayment` sets `sandbox: environment === 'sandbox'` (section 5.8); the Freemius payment
  effect sets `sandbox: sandboxLicense`. `BillingEffect` in src/lib/billing/effects.ts gains optional `sandbox?:
  boolean` on the payment kind. billing_apply ignores unknown keys, so code may ship before the migration.
- The trigger's WHEN clause and its body both skip sandbox rows; `referral_freemius_charge` skips sandbox license rows;
  the Freemius sync never sends `environment === 1` payments.
- `referralsAvailable()` is NOT tied to `NOWPAYMENTS_ENV`: the stored marker is the guard, and the live site may test
  crypto in sandbox mode, which must not hide the whole program. /admin/referrals shows a notice instead (section 7).
- An IPN is marked with the environment of the deployment that receives it. NOWPayments sandbox and live accounts
  normally have separate IPN secrets, so a sandbox IPN should fail the signature check on a live deployment; the
  implementer confirms this when the env is switched (docs/BILLING.md).

### 4.9 Dashboard functions
- `referral_overview(p_user uuid)` API (creates the automatic code when missing). `no_account` for unknown users.
  Shape (snake_case; mapped to camelCase in `src/lib/referrals/service.ts`):
  ```json
  { "status": "ok", "code": "GX7K2Q", "auto_code": "GX7K2Q", "custom_code": null, "can_change_code": true,
    "referred": { "code": "ABCD", "joined_on": "2026-12-01", "status": "pending" },
    "late_entry": { "open": true, "until": "2026-12-08T10:00:00Z", "reason": null },
    "lifetime": false,
    "bonus": { "starts_at": "2026-12-15T10:00:00Z", "expires_at": "2026-12-22T10:00:00Z" },
    "bonus_paused_days": null,
    "stats": { "signed_up": 3, "pending": 1, "verified": 2, "not_counted": 0, "canceled": 0,
               "days_earned": 7, "commission_total_minor": 1234 },
    "friends": [ { "label": "j•••@g•••", "joined_on": "2026-12-01", "status": "verified",
                   "verified_on": "2026-12-02", "reward_days": 7, "reward_note": "granted" },
                 { "label": "a•••@e•••", "joined_on": "2026-12-25", "status": "verified",
                   "verified_on": "2026-12-26", "reward_days": 0, "reward_note": null } ],
    "balance": { "pending_minor": 149, "available_minor": 1500, "next_available_at": "2026-12-15T00:00:00Z" },
    "ledger": [ { "id": 1, "kind": "commission", "amount_minor": 149, "created_on": "2026-12-01",
                  "available_on": "2026-12-15", "pending": true } ],
    "withdrawals": [ { "id": "…", "amount_minor": 1000, "network": "tron_usdt", "address": "T…",
                       "status": "pending", "first_address": true, "hold_until": "…", "created_at": "…",
                       "decided_at": null, "tx_hash": null, "reject_reason": null } ],
    "open_withdrawal_id": null,
    "settings": { "...": "referral_settings() verbatim" } }
  ```
  - `referred`: null when the user was not referred. `late_entry.reason` when closed: too_late | has_x_account |
    already_referred. `bonus`: null unless a row exists with `expires_at > now()` (so null while paused).
    `bonus_paused_days`: the length banked while a lifetime covers the account (2 decimals), null when not paused;
    the panel shows "N bonus days are paused while your lifetime plan is active. If the lifetime plan ends, they come
    back in full." (N rounded up).
  - `friends`: latest 50; `status` in pending | verified | rejected | canceled (no reason field; rejected always means
    the X account was used before); `label` = first character of the local part + `•••@` + first character of the
    domain + `•••` (`Friend` when the email is unknown); dates are `YYYY-MM-DD` (UTC); no per-friend commission, no
    times, no X handle.
  - `stats.days_earned` = sum of `referral_reward` event days (old program); `commission_total_minor` = sum of
    `commission_minor - reversed_minor` over the referrer's commissions.
  - `ledger`: latest 30, no friend id, dates only; `pending` = `available_at > clock_timestamp()`, the Pending total's
    own comparison (no time is exposed). `withdrawals`: latest 20; `address` canonical (TS shows EVM in
    checksum form).
- `referral_request_withdrawal(p_user uuid, p_amount_minor bigint, p_network text, p_address text)` API -> requested
  (`id`, `hold_until`, `first_address`) | invalid_amount | below_minimum | invalid_network | invalid_address (format
  regex per network, section 5.1) | insufficient_balance | already_open | no_account. Under the user's referral lock:
  computes `address`, `address_key`, `hold_key` itself (lower case for EVM); `first_address = not exists` a `paid`
  request of this user with the same `hold_key`; `hold_until = now() + 24h` when first, else `now()`; ledger
  `wd:<id>`; event `requested`.
- `referral_cancel_withdrawal(p_user uuid, p_id uuid)` API -> canceled | not_found | processing (an admin started it)
  | not_pending. Ledger `wdr:<id>`, event `canceled`.
- `referral_buy_plan(p_user uuid, p_product text, p_price_minor bigint, p_request_id uuid)` API (price from
  `getBillable()`). Takes `growx.early_adopter` then `growx.referral:<user>` (so a concurrent lifetime fulfilment or card
  sync is seen exactly). Order: (1) replay: when ledger `plan:<p_user>:<p_request_id>` exists return
  `already_purchased` with the stored `expires_at` and `days` (read from the `balance_purchase` event with the same
  ref); (2) `invalid_product` (not in `plans`) or `p_price_minor <= 0`; (3) `lifetime`; (4)
  `card_subscription_active` (a freemius or paddle subscription `status = 'active'`, not revoked, not
  `cancel_at_period_end`); (5) `insufficient_balance`; (6) `premium_extend(p_user, days, 'balance_purchase', ref)`;
  a null result returns `lifetime` and writes nothing; (7) the debit (`plan_purchase`, ref above). Returns `purchased`
  (`expires_at`, `days`). `no_account` for unknown users.

### 4.10 Admin functions
All take `p_admin` first and raise `not_admin` (42501) unless `_is_admin(p_admin)`. Reasons are trimmed, 3 to 500
characters (`reason_required` otherwise). Each successful action also calls `admin_log_action` with the matching
action of section 3.

- `admin_list_withdrawals(p_admin uuid, p_status text, p_limit int, p_offset int)`: `p_status` in all | open |
  pending | processing | paid | rejected | canceled (`invalid_filter` otherwise; open = pending + processing) ->
  `{status:'ok', total, counts:{pending, processing, paid, rejected, canceled}, rows:[{id, user_id, email,
  amount_minor, network, address, status, first_address, hold_until, created_at, started_at, started_by_email,
  decided_at, decided_by_email, tx_hash, reject_reason, correctable, available_minor, account_deleted,
  flags:[{code, detail}]}]}` (`correctable`: admin_correct_withdrawal's rule below; `account_deleted`: the requester
  has no profile any more). Flags: `account_deleted` first when the account is gone, then
  `referral_referrer_flags(user)` plus `new_address` (first_address) and `shared_address` (another user has a request
  with the same `address_key`). Counts and the open badge still include a deleted account's open request: it needs
  closing by reject.
- `admin_start_withdrawal(p_admin uuid, p_id uuid)` -> started (`network`, `address`, `amount_minor`,
  `available_minor`) | not_found | not_pending | account_deleted | on_hold (`hold_until`) | self. Sets `processing`,
  `started_at`, `started_by`; event `started`. `account_deleted` (checked after the lock, before the hold): the
  requester's profile is gone, the balance is forfeited (1.11), nothing changes. Release, approve, reject and correct
  stay allowed on a deleted account (approve and correct book funds already sent) and are audited.
- `admin_release_withdrawal(p_admin uuid, p_id uuid, p_reason text)` -> released | not_found | self | not_processing |
  reason_required. Back to `pending` (clears `started_*`); event `released`. Only when no funds were sent (UI
  confirm).
- `admin_approve_withdrawal(p_admin uuid, p_id uuid, p_tx_hash text)` -> paid | not_found | not_processing | self |
  invalid_tx_hash | tx_hash_used. Only from `processing`. Sets `tx_hash` (trimmed), `tx_key`, `decided_*`; event
  `paid`.
- `admin_reject_withdrawal(p_admin uuid, p_id uuid, p_reason text, p_expected_status text)` -> rejected | not_found |
  self | not_pending (already paid, rejected or canceled) | state_changed (`current`: the row's status) |
  reason_required. From `pending` or `processing`, and only when the row (re-read under the lock) is still in
  `p_expected_status`, the status the admin acted on; otherwise `state_changed` and nothing is written. Ledger
  `wdr:<id>`; event `rejected` (reason = the admin's reason). The UI requires "No funds were sent" for a processing
  request and sends `expected: 'processing'` only with that tick, so a reject from a stale 'pending' view of a request
  another admin has started is refused (409 state_changed; the UI reloads and shows the processing controls with the
  checkbox). The UI reloads the same way on every 409 that means its view is stale (not_pending, not_processing,
  not_correctable, account_deleted, on_hold, state_changed) and keeps the message above the list, since the reload can
  take the row off a filtered tab. A Mark paid refused with not_processing adds: if the funds were already sent and the
  request is now rejected or canceled, record them with Record as paid on that request (All tab). The old 3-argument function is dropped.
- `admin_correct_withdrawal(p_admin uuid, p_id uuid, p_tx_hash text, p_reason text)` -> corrected | not_found |
  not_correctable | self | invalid_tx_hash | tx_hash_used | reason_required. Accepts a `rejected` or `canceled`
  request that was ever started (`started_at` not null, or a `started` row in the append-only `withdrawal_events`,
  since release clears `started_*`): a mistaken reject, or a mistaken release followed by a user cancel, can still be
  booked. Sets `paid` with the hash; ledger `wdc:<id>` (debit, offsetting the `wdr:` return); event `corrected`.
  Known limit: a released request that is started again and paid with a second hash leaves the first transfer
  unbooked (it shows in `withdrawal_events` and the admin log).
- `admin_cancel_referral(p_admin uuid, p_referred uuid, p_reason text)` -> canceled (`days_removed`,
  `reversed_minor`) | not_found | already_canceled | already_rejected | self (admin is the friend or the referrer) |
  reason_required. Locks x_accounts:friend then referral:referrer, re-selects `for update`. Verified with reward days:
  `premium_clawback(referrer, reward_days, 'clawback:' || p_referred)`. Then `referral_reverse_friend(p_referred,
  'cancel:' || p_referred)`, status `canceled`, `admin`, `decided_*`, `decision_reason`, event with `admin_id`. Cap
  is not given back.
- `admin_referral_overview(p_admin uuid, p_status text, p_query text, p_limit int, p_offset int)` ->
  `{status:'ok', stats:{codes, referrals, pending, verified, rejected, canceled, days_granted, commission_minor,
  reversed_minor, pending_minor, available_minor, paid_out_minor, open_withdrawals, open_withdrawals_minor,
  processing_withdrawals, issues}, total, rows:[{referred_user_id, referred_email, referrer_id, referrer_email, code,
  source, status, status_reason, created_at, verified_at, reward_days, reward_note, commission_minor,
  referrer_flags:[{code, detail}]}], top_referrers:[{user_id, email, referrals, verified, commission_minor,
  flags:[{code, detail}]}], issues:[{id, context, ref, sqlstate, message, created_at}]}`. `p_status` all | pending |
  verified | rejected | canceled; `p_query` matches referrer or friend email or code.
- `admin_user_referrals(p_admin uuid, p_user uuid)` -> `{status:'ok', codes:[{code, kind}], referred_by:{referrer_id,
  email, code, status, created_at, verified_at, reward_days} | null, friends:[{user_id, email, status, created_at,
  verified_at, reward_days, reward_note, commission_minor}], balance:{pending_minor, available_minor}, ledger:[latest
  50], withdrawals:[latest 20], bonus:{starts_at, expires_at, paused_days} | null, bonus_events:[latest 20], flags:[...]}` |
  `user_not_found`. Admins see full detail; this never reaches a referrer.

## 5. App flows and TS contracts

### 5.1 TS contracts (files, signatures, status unions)
All server modules start with `import "server-only"` except the three the proxy imports: `src/config/referrals.ts`,
`src/lib/referrals/code.ts` and `src/lib/referrals/lookup.ts`. `lookup.ts` must not import `createAdminClient`
(src/lib/supabase/admin.ts imports `server-only`); it builds its own client with `createClient` from
`@supabase/supabase-js`, `getSupabasePublicConfig()` and `getSupabaseServiceKey()` from `@/lib/env`, and
`{ auth: { persistSession: false, autoRefreshToken: false } }`. The service key is not a `NEXT_PUBLIC_` variable, so an
accidental client import gets no key and returns `unavailable`. Service functions use `createAdminClient()` internally, never throw, and map PostgREST
`PGRST202` (and a missing service key) to `not_installed` / `unavailable` as stated. Logs are single-line JSON with
ids and statuses only (no emails, codes, addresses or hashes).

```ts
// src/lib/referrals/code.ts (pure)
export function normalizeReferralCode(raw: string | null | undefined): string | null; // upper, no spaces, ^[A-Z0-9]{4,16}$
export function isReservedReferralName(code: string): boolean;     // exact reserved list or reserved substring (no auto pattern)

// src/lib/referrals/address.ts (pure; keccak_256 and sha256 from @noble/hashes)
export type PayoutNetwork = "tron_usdt" | "bsc_usdt" | "base_usdc" | "sol_usdt" | "eth_usdt";
export function validatePayoutAddress(network: PayoutNetwork, raw: string):
  { ok: true; address: string; display: string } | { ok: false }; // address = canonical (EVM lower), display = EIP-55 for EVM
export function validateTxHash(network: PayoutNetwork, raw: string): { ok: true; txHash: string } | { ok: false };
export function checksumEvmAddress(lower: string): string;
// Formats (SQL repeats the regexes): EVM ^0x[0-9a-fA-F]{40}$ (mixed case must pass EIP-55); TRON ^T[1-9A-HJ-NP-Za-km-z]{33}$
// (base58check, version 0x41); Solana ^[1-9A-HJ-NP-Za-km-z]{32,44}$ (decodes to 32 bytes). Tx: EVM ^0x[0-9a-fA-F]{64}$
// (tx_key lower), TRON ^(0x)?[0-9a-fA-F]{64}$ (tx_key lower without 0x), Solana ^[1-9A-HJ-NP-Za-km-z]{64,88}$ (tx_key exact).

// src/lib/referrals/device.ts
export function seenToken(userId: string): string;               // must equal SQL referral_seen_token
export async function readSeenTokens(): Promise<string[]>;      // cookies() in try/catch; [] when no cookie store (Bearer)
export function withSeenToken(current: string | undefined, userId: string): string; // newest first, deduped, max 5

// src/lib/referrals/lookup.ts (no "server-only"; used by the proxy, /r/, /signup and signupAction)
export async function lookupReferralCode(code: string): Promise<{ status: "ok"; code: string } | { status: "invalid" | "not_found" | "unavailable" }>;
// rpc referral_lookup; missing URL or key, PGRST202, any error or a 1500 ms timeout -> "unavailable"; never throws.

// src/lib/referrals/service.ts (re-exports lookupReferralCode)
export async function referralsAvailable(): Promise<boolean>;   // false without Supabase URL or service key, on PGRST202,
                                                                // on any error; probes referral_settings(); caches true 5 min,
                                                                // false 60 s; never throws (google-sign-in tests keep passing)
export async function getReferralOverview(userId: string): Promise<{ status: "ok"; overview: ReferralOverview } | { status: "no_account" | "not_installed" | "unavailable" }>;
export async function applyReferralCode(userId: string, code: string, opts?: { device?: string[] }): Promise<ApplyCodeResult>; // reads gx_seen itself
export async function setReferralCode(userId: string, code: string): Promise<{ status: SetCodeStatus; code?: string }>;
export async function requestWithdrawal(userId: string, input: { amountCents: number; network: PayoutNetwork; address: string }): Promise<{ status: WithdrawStatus; id?: string; holdUntil?: string }>;
export async function cancelWithdrawal(userId: string, id: string): Promise<{ status: "canceled" | "not_found" | "processing" | "not_pending" | "not_installed" | "unavailable" }>;
export async function buyPlanWithBalance(userId: string, product: "PRO_MONTHLY" | "PRO_YEARLY", requestId: string): Promise<{ status: BuyPlanStatus; expiresAt?: string; days?: number }>;

export type ReferralAttachStatus = "attached" | "invalid_code" | "not_found" | "self" | "same_email" | "same_device" | "cycle" | "not_new" | "already_referred" | "skipped" | "error";
export type ApplyCodeResult = { status: "attached" | "invalid_code" | "not_found" | "self" | "same_email" | "same_device" | "cycle" | "too_late" | "has_x_account" | "already_referred" | "no_account" | "not_installed" | "unavailable" };
export type SetCodeStatus = "changed" | "invalid_code" | "blocked" | "taken" | "same_code" | "already_changed" | "no_account" | "not_installed" | "unavailable";
export type WithdrawStatus = "requested" | "invalid_amount" | "below_minimum" | "invalid_network" | "invalid_address" | "insufficient_balance" | "already_open" | "no_account" | "not_installed" | "unavailable";
export type BuyPlanStatus = "purchased" | "already_purchased" | "invalid_product" | "insufficient_balance" | "lifetime" | "card_subscription_active" | "no_account" | "not_installed" | "unavailable";
// ReferralOverview = the camelCase mapping of the section 4.9 JSON, plus prices: { PRO_MONTHLY: number; PRO_YEARLY: number } from getBillable().

// src/lib/referrals/verify.ts
export type VerifyStatus = "no_referral" | "already_verified" | "rejected" | "canceled" | "waiting" | "email_not_verified" | "verified" | "not_installed" | "unavailable";
export async function verifyReferral(userId: string): Promise<VerifyStatus>;   // never throws
export function scheduleReferralVerify(userId: string): void;                   // section 5.7

// src/lib/referrals/freemius.ts
export async function recordFreemiusCharge(admin: SupabaseClient, c: { licenseId: string; paymentId: string; baseMinor: number; currency: string; chargedAt: string }): Promise<string>;
export async function recordFreemiusReversal(admin: SupabaseClient, r: { licenseId: string; paymentId: string; boundPaymentId: string; amountMinor: number; kind: "refund" | "chargeback" }): Promise<string>;
// Both return the SQL status or "unavailable"; DB/RPC errors are logged and never thrown.

// src/lib/billing/freemius/payments.ts
export async function fetchFreemiusPayments(userId: string | number): Promise<FreemiusPayment[]>; // section 5.8; THROWS on fetch errors

// src/lib/trial/auto.ts (extended)
export interface AutoTrialOptions { referralCode?: string | null; device?: string[]; attach?: boolean } // attach default true
export async function activateAccount(user: UserLike | null | undefined, opts?: AutoTrialOptions): Promise<{ trial: AccountTrialStatus | "skipped"; referral: ReferralAttachStatus | null }>;
export async function ensureAutoTrial(user: UserLike | null | undefined, opts?: AutoTrialOptions): Promise<AccountTrialStatus | "skipped">; // unchanged return type
// UserLike gains: identities?: { provider: string }[]; user_metadata?: Record<string, unknown>; confirmation_sent_at?: string | null; recovery_sent_at?: string | null.

// src/lib/admin/referrals.ts: thin wrappers over the section 4.10 RPCs, same names in camelCase, throwing on DB error
// like the other console loaders (callers catch, see section 7).
```

### 5.2 Cookies
- `gx_ref`: the normalized code; `path=/`, httpOnly, sameSite lax, secure on https, max-age 60 days.
- `gx_seen`: up to 5 `seenToken(userId)` values joined by `.`, newest first; `path=/`, httpOnly, sameSite lax, secure
  on https, max-age 365 days. Written by `updateSession` (every session page, from the verified claims) AND at every
  sign-in: the `/auth/callback` and `/auth/confirm` redirect responses and `loginAction` / `signupAction` (when a
  session exists). Read only through `readSeenTokens()`.
- Device rule: `activateAccount`/`ensureAutoTrial` and `applyReferralCode` call `readSeenTokens()` whenever
  `opts.device` is undefined. That covers /auth/callback (Google and email links), /auth/confirm, loginAction,
  signupAction, the dashboard safety net and late entry, and any future caller, without per-call-site wiring.
  `GET /api/entitlement` has no cookie store and passes `{ attach: false }` (no code is attached there; late entry is
  the remedy), so the device rule is never skipped on an attach.
- Who writes or deletes cookies: only Route Handlers and Server Actions. Server Components (the dashboard page) and
  `/api/entitlement` never write cookies; a leftover `gx_ref` only pre-fills the late-entry box. `gx_ref` is deleted
  by: /auth/callback and /auth/confirm on the redirect response when the trial status is `started`; loginAction and
  signupAction (`cookies().delete`) when their activation returns `started`; googleAction when the field was emptied
  after a pre-fill or the code is invalid; applyReferralCodeAction on `attached`. googleAction sets it to the typed code
  when the code is accepted or its check is unavailable (section 5.4).

### 5.3 Capture
- `src/app/r/[code]/route.ts` (GET, dynamic, `Cache-Control: no-store`, `X-Robots-Tag: noindex`): `code =
  normalizeReferralCode(param)`; null or `isReservedReferralName` -> 307 to `/signup`, cookie untouched. Else
  `lookupReferralCode`: `ok` -> set `gx_ref`, 307 to `/signup?ref=CODE`; `not_found`/`invalid` -> 307 to `/signup`,
  cookie untouched; `unavailable` -> set `gx_ref` only when none exists, 307 to `/signup?ref=CODE`. `/r/` is added to
  robots `PRIVATE_PATHS`.
- `src/proxy.ts`: one more matcher object AFTER the AI-crawler one (tests/ai-crawlers.test.ts reads the first):
  `{ source: "/((?!_next/|api/|r/|.*\\.[a-zA-Z0-9]{2,5}$).*)", has: [{ type: "query", key: "ref" }] }`. Logic: `code =
  normalizeReferralCode(ref)`; drop when null or reserved (covers `?ref=producthunt`, `?ref=betalist` and the other
  reserved directory and source tags; an unreserved tag is stored unchecked and, if it never resolves, only costs a
  failed attach with no notice, section 5.5). No
  existing `gx_ref`, or the same value: set it. A different existing value: `lookupReferralCode(code)` and overwrite
  only on `ok` (rare, so the cost is small). Session pages keep `updateSession` and get the cookie on its response.
  Public pages stay static otherwise.

### 5.4 Sign-up
- `/signup` (only when `referralsAvailable()`): candidates `?ref`, then `gx_ref`; the first that `lookupReferralCode`
  accepts pre-fills the form. The subtitle is the same with and without a code (`TRIAL_DAYS`, no digit literal before
  "-day Premium trial": tests/trial-length.test.ts). With an accepted code a notice names the code and says who earns
  from it (section 8.4).
- `AuthForm` (signup mode, only when referrals are available): optional `<Field id="referral_code">` labelled
  "Referral code (optional)", value echoed through `AuthState.referralCode` (React 19 form reset), error in
  `fieldErrors.referral_code`, help line (section 8.4). A client `ReferralCodeProvider`
  (src/components/auth/referral-code.tsx) shares the value with the Google form, which posts it as a hidden
  `referral_code` input (only on /signup), plus a hidden `referral_prefill` holding the server's pre-fill ("" when
  none).
- `signupAction`: a non-empty code: `normalizeReferralCode` null -> field error "Check the code: 4 to 16 letters or
  digits."; `lookupReferralCode` `not_found` or `invalid` -> "We couldn't find that code. Check it, or leave the box
  empty."; `unavailable` -> sign up with the normalized code anyway (`referral_start_trial` checks it again at the first
  activation; a code that fails then gets the "couldn't find that code" notice, which points to late entry). The code goes to `signUp({ options: { data: {
  growx_referral_code: code, growx_referral_at: new Date().toISOString() } } })`. It is attached later, at the first
  activation.
- `googleAction`, when the form has a `referral_code` field: empty after a pre-fill (`referral_prefill` non-empty,
  the person cleared the code) -> delete `gx_ref`; empty with no pre-fill (none resolved, or the pre-fill check was
  `unavailable`) -> leave the cookie (the callback attaches it and `referral_start_trial` checks it again; an
  unresolved tag only costs a failed attach with no notice, section 5.3); accepted -> set `gx_ref`;
  `not_found`/`invalid`/bad format -> delete `gx_ref` and return the field error without starting OAuth;
  `unavailable` -> set `gx_ref` to the normalized typed code (overwriting an older cookie the person replaced, so its
  owner never gets the referral) and continue. A typed code (accepted or unavailable) also goes on the callback URL as
  `typed_ref=<code>`; /auth/callback passes `referralCodeTyped: true` to `activateAccount` when it equals the `gx_ref`
  it reads, so a typed code that fails at activation gets the same notice as on the email form. `typed_ref` only
  changes that notice, never what is attached. Without the field (/login) the cookie is left alone.

### 5.5 First activation (`activateAccount` / `ensureAutoTrial`)
- `attach === false` -> plain `start_account_trial` (no code).
- Code source: `user.user_metadata.growx_referral_code` when the user has an `email` identity AND the metadata is
  trusted, else `opts.referralCode` (the callback passes `gx_ref` only for `isNewOAuthUser`). Trusted means:
  `growx_referral_at` exists and is within `metadataWindowSeconds` (120) of `user.created_at`, and
  `user.confirmation_sent_at` is null (auto-confirm) or within 120 seconds of `user.created_at`. GoTrue keeps the
  FIRST sign-up's metadata and bumps `confirmation_sent_at` when an unconfirmed address signs up again, so a code
  planted by pre-registering someone's address is ignored (log `referral_metadata_ignored`, no user data). A password
  reset (recovery link) also confirms an unconfirmed address and leaves `confirmation_sent_at` alone, so the metadata
  is also untrusted when `user.recovery_sent_at` is set and is not more than 5 seconds after `user.email_confirmed_at`
  (or the address is still unconfirmed): the reset confirmed the address, not the sign-up link. An administrator
  confirmation or email change (admin console `confirm_email` / `change_email`, src/app/api/admin/users/[id]/actions)
  voids the sign-up code: the same `updateUserById` call sets `app_metadata.growx_referral_untrusted = true` (only
  the service role can write app_metadata; GoTrue merges it), and the metadata is then never trusted, whatever comes
  next (a reset, a password sign-in by whoever pre-registered the address, a Google link). The check lives in
  `metadataTrusted`, so every caller gets it. There is no rule on how long after `confirmation_sent_at` the address
  is confirmed (real users confirm hours later). Accepted costs: a real user who submits the sign-up form twice,
  whose first sign-in is a password reset, or whose address support confirmed, loses the typed code and uses late
  entry. Honest limit: a victim who clicks
  the sign-up confirmation email the attacker triggered cannot be told apart from a real sign-up (the attacker then
  also knows that account's password, a GoTrue pre-registration risk larger than the referral). A Google takeover of
  an unconfirmed account drops the email identity, so its metadata is ignored too.
- With a code: `referral_start_trial(user, TRIAL_DAYS, TRIAL_DAYS, code, device)`; `not_installed` ->
  plain `start_account_trial`. Without: unchanged.
- Outcome notice: /auth/callback, /auth/confirm, loginAction and signupAction append `referral=<status>` to the redirect
  only when the trial status is `started` (this activation created the trial; loginAction activates on EVERY
  password sign-in and returns `already_used` after the first, so no notice then), the target path is `/dashboard`,
  and the status is attached, self, same_email, same_device, cycle, not_new, already_referred, invalid_code,
  not_found or error. A code nobody typed (`opts.referralCode` without `referralCodeTyped`, the `gx_ref` cookie, which may hold an unchecked
  directory or campaign `?ref` tag) that comes back `not_found` or `invalid_code` gives referral null, so no notice:
  the trial starts as usual and `gx_ref` is still deleted. The dashboard shows the matching one-time notice (section 6);
  nothing is stored. A warning notice (anything but `attached`) is not shown once the overview has `referred` set (for
  example after a code was accepted in the late-entry box at the same URL), since it is out of date then. The dashboard safety net (below) shows the same notice from its own activation result when the
  URL has no `referral=` and it started the trial.
- `ensureAutoTrial(user, opts)` = `(await activateAccount(user, opts)).trial`, so its callers and
  tests/auto-trial.test.ts keep their types. Callers: /auth/callback, /auth/confirm, loginAction, signupAction use
  `activateAccount`; the dashboard page uses `activateAccount(user)` through `dashboardSafetyNet`
  (src/app/dashboard/safety-net.ts) and, when it started the trial, reloads the entitlement AND the referral overview
  before rendering (so the late-entry box never shows for a code it just attached); the dashboard Start button (`startTrialAction`, shown to a new account only when both of those failed)
  uses `activateAccount(user)` for a `qualifiesForAutoTrial` account: the success message names `TRIAL_DAYS`, adds the
  `activationNotice` text for a refused code, deletes `gx_ref` once started, and `unavailable` is an error with reference `activate_account` (plain
  `start_account_trial` and the legacy flow stay for accounts created before AUTO_TRIAL_FROM and for `not_installed`);
  `/api/entitlement` uses `ensureAutoTrial(user, { attach: false })`.

### 5.6 Late entry
Dashboard form (shown while `late_entry.open`, near the top of the dashboard, section 6), pre-filled from `gx_ref`,
server action `applyReferralCodeAction` -> `applyReferralCode` (reads `gx_seen`). Messages per status (section 6).
`attached` deletes `gx_ref`. `revalidatePath('/dashboard')`.

### 5.7 Verification
`scheduleReferralVerify(userId)` in src/lib/referrals/verify.ts mirrors `rememberCountry`
(src/lib/geo/record-country.ts:27-47): `try { after(() => verifyReferral(userId).then(log, log)) } catch { /* outside a
request scope (tests, static generation): skip */ }`. It never throws and never runs the task inline, so
tests/api-entitlement.test.ts and tests/x-accounts-api.test.ts pass unchanged without mocking next/server. Call sites:
- `POST /api/x-accounts`: only when `caller.bearer` is set and the result is linked or already_linked, right before
  the success `return`.
- `GET /api/entitlement`: only when `caller.bearer` is set and the account has at least one linked X account, right
  before the success `return` (may sit inside the existing try, because it cannot throw).

### 5.8 Commission (app side)
- NOWPayments: `mapNowPayment(p, productHint, opts?: { sandbox?: boolean })` adds `sandbox` to payment effects;
  `handleNowPaymentsIpn` (service.ts:89) and `reconcileCryptoOrder` (service.ts:186) pass `{ sandbox:
  getNowPaymentsConfig(env).environment === 'sandbox' }`. `provider_status` stays raw. Everything else is the trigger.
- Freemius: `syncFreemiusLicense` sets `sandbox: sandboxLicense` on the payment effect and replaces the single
  `fs.api.user.retrievePayments(purchase.userId)` call with `fetchFreemiusPayments(purchase.userId)`:
  - It pages `fs.api.__unstable_ApiClient.GET('/products/{product_id}/users/{user_id}/payments.json', { params: {
    path: { product_id, user_id }, query: { count: 50, offset } } })` (the same client and call shape as
    `retrievePayments`, node_modules/@freemius/sdk/dist/index.js:474-487). It THROWS when `response.response.status
    !== 200` or `data.payments` is not an array (the SDK's `retrievePayments` returns `[]` then, which today reads as
    "no refunds").
  - Timestamps: payments.json sends `created` as zoneless UTC (`YYYY-MM-DD HH:MM:SS`). `freemiusTime` (payments.ts)
    parses it with the SDK's `parseDateTime` (UTC), accepts a string with an explicit zone as is, and returns null for
    anything else, so `p_charged_at` and the adjustment time never depend on the host's TZ.
  - Stop rule: stop when a page has fewer than 50 rows, as the SDK's `iterateAll` does; at most 10 pages; dedupe by
    id. Reaching 10 full pages logs `freemius_payments_page_cap` and continues with what it has (everything
    downstream is idempotent).
  - The thrown error fails the sync, so the webhook answers 500 and Freemius retries. This also fixes the existing
    silent skip of access-revoking refunds. The fetch runs after the payment and subscription effects are applied, so
    the buyer-facing callers (card confirm, card redirect, and the order poll via `reconcileFreemiusOrder`) call
    `syncFreemiusLicense(admin, id, { strictPayments: false })`: a failed fetch logs `freemius_payments_unavailable`
    (license id only), sets `results.payments = 'unavailable'` and still returns status ok with the order id (the
    redirect lands on /checkout/<orderId>, not /dashboard). The webhook keeps the default (strict), so its retry
    records the refunds and commission.
  - The fetched list is used once for both loops, filtered by `license_id`: (1) charges: type `payment`, `gross > 0`,
    `environment !== 1` -> `recordFreemiusCharge({ paymentId: p.id, baseMinor: toMinor(p.gross), currency, chargedAt:
    p.created })`; (2) the existing adjustment loop (REVERSALS map unchanged: refund, chargeback, lost_dispute;
    `disputed` and `won_dispute` ignored) plus `recordFreemiusReversal({ paymentId: p.id, boundPaymentId:
    p.bound_payment_id, amountMinor: toMinor(p.gross), kind })` (skipped and logged without `bound_payment_id`).
    Charges run before reversals.
  - "Never fails the sync" applies ONLY to referral RPC errors (logged); fetch errors must fail it (strict mode, the
    webhook).

### 5.9 Entitlement
- `loadEntitlement` also reads `premium_extensions` as an array read like gifts:
  `.from("premium_extensions").select(COLUMNS.premium_extensions).eq("user_id", userId)` (no `maybeSingle`), with
  `COLUMNS.premium_extensions = "starts_at, expires_at"`. A read error grants nothing and is logged, like gifts.
- `resolveEntitlement(input)` gains `extensions?: { starts_at: string; expires_at: string }[]` and `Entitlement` gains
  `bonus: { startsAt: string; expiresAt: string; effective: boolean } | null` (present when a row ends after now; the
  extension's validator ignores unknown fields). Rule, applied after gifts:
  - Current answer not FREE: keep plan, source, trial, graceEndsAt (so `paymentWarning` survives) and gift; when
    `expiresAt` is finite and the bonus ends later, set `expiresAt` to the bonus end (the bonus starts at the latest
    coverage end, so coverage is continuous); `bonus.effective = false`. Bonus days never relabel a trial or a
    yearly plan, and lifetime stays lifetime.
  - Current answer FREE and `starts_at <= now < expires_at`: plan PRO_YEARLY when 90 days or more remain, else
    PRO_MONTHLY; source `subscription`; `expiresAt` = bonus end; no paymentWarning; `bonus.effective = true`.
  - Otherwise the bonus grants nothing (fail closed).

### 5.10 Health
`TABLE_PROBES` spreads `COLUMNS`, so `premium_extensions` is probed automatically; tests/health.test.ts adds it to its
`REAL` set. No function probe is added (the table probe already detects the migration), so the `functions` map in
that test is unchanged.

## 6. Dashboard UI

Two panels between Payments/Card billing and Account (Account stays last), plus the late-entry box near the top while
it is open. All numbers come from `REFERRAL` / `settings` / `getBillable()`, never literals. Server actions in
`src/app/dashboard/referral-actions.ts` return `FormState` and call `revalidatePath('/dashboard')`. `not_installed`
hides both panels and the box; other errors show "Referral details could not be loaded right now." inside the panel.

**Late-entry box** (top of the dashboard and /earn while `late_entry.open`): title "Have a referral code?"; field
pre-filled from `gx_ref`; line "If someone invited you, enter their code by {late_entry.until, date} and before you link
an X account or press Start in the extension. They earn a commission if you buy Premium. Your price stays the same."
Nothing else on the dashboard asks for a code (the hints beside the autopilot step and above the X accounts form went
with the longer trial). Results: attached: "Code saved. The person who invited you gets the credit."; invalid_code /
not_found: "We couldn't find that code."; self: "That is your own code."; same_email, same_device, cycle: "This code
can't be used for this account."; too_late: "Codes can be entered within {attachWindowDays} days of signing up."; has_x_account: "Codes must
be entered before an X account is linked."; already_referred: "Your account already has a referral code.".

**Activation notice** (from `?referral=`): attached: "Your referral code was accepted."; self, same_email, same_device,
cycle, not_new, already_referred: "Your referral code could not be used for this account. Your trial is not affected.";
invalid_code, not_found: "We couldn't find that referral code. You can enter a code below until {date}."; error: "We
couldn't apply the referral code right now. You can enter it below until {date}.". Every text but attached is hidden
once the overview has `referred` set (a late-entry code accepted after the notice, or a reload of the same URL
afterwards).

**Where the panels live** (owner request, 2026-12-05): the **Your affiliate link** and **Balance** panels, and a copy of
the late-entry box, are on the **Earn** page (`/earn`, `src/app/earn/page.tsx`), linked from the main site nav beside
Blog, the footer ("Affiliate program") and the account tabs (Dashboard, Earn, Admin). Signed out, `/earn` is the public
page of the affiliate program: the numbers from `src/config/referrals.ts`, a table "What one sale earns you" (real prices
from `src/config/pricing.ts`, commission through `commissionCents()`), the rules, the first six FAQ entries, and links to
sign-up and log-in with `next=/earn`. Without the migration it shows "not available yet". The dashboard keeps the
activation notice and the late-entry box (they belong to onboarding) and shows a short **Earn** summary (code, signed up,
commission earned, available balance) with an Open Earn button. Every referral action revalidates both `/dashboard` and
`/earn`.

**Your affiliate link** (panel id and test id `refer-friends`): explainer (section 8.4); link `site.url/r/CODE` with Copy
link and Share on X (an `https://x.com/intent/post?text=<REFERRAL_SHARE_TEXT>&url=<link>` draft, never auto-posted) and
the reminder to say that you earn a commission; the code with Copy and "Change code" (once, confirm step); stats (signed
up, verified, commission earned) with one line on what "verified" means; the list of people (label, joined date, status)
with these labels:
- pending: "Signed up"
- verified: "Verified"; with days from the old program: "Verified, +{n} Premium days"
- rejected: "Not counted: this X account was already used with GrowX"
- canceled: "Canceled"

No per-person commission. "You joined with code X" when referred. Only when the account has days from the old program:
"You also earned {n} Premium days from people who joined before the program became commission only. You keep them."

**Bonus days**: in the plan summary, "+{n} bonus days" under "Premium until"; while a trial runs and the segment starts when it
ends (`starts_at` within a minute of the trial end): "Your trial ends {trial end}. Your bonus days follow: Premium until
{bonus end}."; otherwise (a paid plan or gift outlasts the trial, or no trial) a parked segment shows "Bonus days start
on {starts_at}". Note line: "Bonus days are used after your current paid plan, trial or gift ends." With an active
renewing card subscription (through `byCard()`): "Your bonus days wait until your card subscription ends."

**Balance**: Pending and Available (a negative amount reads "-$2.99", minus sign first), and when the next commission
becomes available. A ledger line shows "available {date}" while its `pending` flag (the server's `available_at >
now()`, the Pending total's comparison; dates only, no times) is true; without the flag, while it was written pending
and its availability day has not ended. Buy Monthly / Buy Yearly with
balance: enabled only when Available covers the price; confirm step "Buy Premium {plan} for ${price} from your
balance? This is a one-time purchase and final. The days are added after your current plan or trial ends."; a hidden
`request_id` (uuid generated when the confirm step renders, kept across an error re-render, new after success); the
button is disabled while pending (`useFormStatus`); `already_purchased` shows "Already purchased." Lifetime accounts
see "You already have Premium for life, so there is nothing to buy. You can withdraw your balance below." instead of the
Buy buttons.

**Withdrawal form**: amount, network pills with the `PAYOUT_NETWORKS` labels, address; confirm step repeats amount,
network label and the FULL address, with "Send only to an address on this network. Blockchain transfers cannot be
reversed, and funds sent to a wrong address or network are lost." and "Network fees are on us."; first address:
"New addresses wait {newAddressHoldHours} hours before the payout can be sent." Client check before the confirm step:
a single decimal comma reads as a point ("25,50" is $25.50; "1,000" stays invalid); an amount that does not parse
shows "Enter an amount like 12.50." (the server's invalid_amount keeps the minimum line below); the errors are
announced once (`role="alert"`) and focus moves to the first invalid control. Confirm steps (withdraw, buy, change
code) are inline groups labelled by their title (not modal dialogs); the title takes focus when the step opens, Go
back returns focus to the button that opened it, and a server result moves focus to the result message. A refusal
shows only with the code or purchase (request id) it was about; actions echo it as `subject`. A refusal that closes
the editor (already_changed from another tab) shows above the panel, never hidden with the form. Open request: pending with Cancel;
processing: "Being paid: it can no longer be canceled." History: Pending, Being paid, Paid (explorer link from
`txExplorerUrl`), Rejected (reason), Canceled; recent ledger lines (kind, amount, date).

**Action messages** (every status a referral action can return has one string; `not_installed` hides the panel,
`unavailable`, `no_account` and anything unexpected show "That did not work right now. Please try again."):
- Change code: changed "Your code is now {code}."; invalid_code "Use 4 to 16 letters or digits."; blocked "That code
  is not available. Try another one."; taken "That code is already taken."; same_code "That is already your code.";
  already_changed "You have already changed your code once.".
- Buy with balance: purchased "Done: Premium until {expiresAt, date}."; already_purchased "Already purchased.";
  insufficient_balance "Your available balance does not cover this plan."; lifetime "Your account already has Premium
  for life."; card_subscription_active "Not available while a subscription renews automatically."; invalid_product uses
  the generic line.
- Withdraw: requested "Request sent. We pay requests by hand." plus, when `first_address`, the hold line above;
  invalid_amount and below_minimum "The minimum is ${minWithdrawalCents / 100}."; invalid_network "Choose a network.";
  invalid_address "Check the address: it is not a valid address for this network."; insufficient_balance "That is
  more than your available balance."; already_open "You already have an open request.".
- Cancel request: canceled "Request canceled. The amount is back in your balance."; processing "Being paid: it can no
  longer be canceled."; not_pending and not_found "This request can no longer be changed.".

## 7. Admin

- Tabs: Referrals and Withdrawals (9 tabs). The Withdrawals tab shows the open count (pending + processing) as a badge.
- `/admin/withdrawals`: status tabs All, Open, Pending, Processing, Paid, Rejected, Canceled with counts; table with
  user (link to the user page), amount, network, shortened address, requested, hold, started by, flags (warning badge
  for `negative_balance`, `suspended`, `shared_address`, `account_deleted`). Actions:
  - pending: "Start payout" (refused during the hold; confirm "You will send {amount} on {network} by hand. The user can
    no longer cancel.") and Reject (reason).
  - processing: only now the full address (EIP-55 display for EVM) and the amount appear with Copy buttons; "Mark
    paid" (transaction hash validated per network, explicit confirm); "Release" (reason, confirm "No funds were
    sent"); Reject (reason, confirm checkbox "No funds were sent").
  - rejected or canceled after a start (`correctable`): "Record as paid" (hash and reason) for funds that were sent
    after all.
  - an admin's own request: no action buttons at all, and the notice "This is your own request. Another administrator
    must handle it. While it is pending you can cancel it from your dashboard."
- User page bonus: a paused bonus shows "Paused while lifetime is active (N days banked)" instead of its empty dates.
- `/admin/referrals`: stats (the "Premium days given" card counts the old program only), top referrers with flags,
  searchable referrals list with referrer flags, an "Old days" column and Cancel (reason), latest issues, and a notice
  "Crypto is in sandbox mode: sandbox payments never earn commission." while `NOWPAYMENTS_ENV=sandbox`.
- Overview: an open-withdrawals card and a warning notice when any wait.
- User directory (`/admin/users`): a user whose only Premium is bonus days (reward days or Premium bought with
  balance) shows "Premium (bonus days)" and is listed under the Premium filter ("Premium (paid, gift or bonus days)"),
  not Free; a trial wins over bonus days, as in resolveEntitlement.
- User page: "Referrals and balance" panel from `admin_user_referrals`, loaded OUTSIDE `loadUserDetail`'s
  `Promise.all` (or wrapped with `.catch(() => null)`), so a failure shows an error inside the panel and never turns
  the page into `notFound()` (src/app/admin/users/[id]/page.tsx:44-45). Plan source shows "Bonus days" when
  `entitlement.bonus.effective`.
- Audit log: withdrawal start/release/paid/reject/correct and referral cancellations through `admin_log_action`.
- API (zod `.strict()` bodies, `requireAdmin(request, { mutating: true })`):
  `POST /api/admin/withdrawals/[id]` `{action:'start'}` | `{action:'release', reason}` | `{action:'approve', txHash}` |
  `{action:'reject', reason, expected: 'pending' | 'processing'}` | `{action:'correct', txHash, reason}`; `POST /api/admin/referrals/[id]`
  `{action:'cancel', reason}` (id = the friend's user id). HTTP: 200 for success statuses; 404 not_found; 403 self; 400
  invalid_tx_hash, reason_required; 409 not_pending, not_processing, state_changed, account_deleted, on_hold, tx_hash_used,
  not_correctable, already_canceled, already_rejected. Body `{ status, ...fields }`.

## 8. Copy and legal

### 8.1 Terms
- Section 5 says nothing about referral codes: they do not change the trial. Its "14-day" phrase is built from
  `TRIAL_DAYS`.
- Both section 6 variants (card off at :42, card on at :45) keep "network fees are your responsibility" for purchases
  and add "Referral payouts: see section 7."
- "7. Affiliate program" states, in plain words, with numbers from constants:
  1. Link and code: the program pays a commission, is free and open to every account; the code can be changed once;
     offensive, misleading or brand codes may be refused or removed.
  2. Who counts: a brand-new account that enters your code at sign-up, or on its dashboard within
     {attachWindowDays} days and before linking an X account; one referrer per account, never changed; no self,
     same-email or same-browser referrals.
  3. What the person you refer gets: the same free plan, trial and prices as every new account.
  4. Verified referral: the person confirmed their email and the first X account they link was never used with GrowX;
     no statement that anyone owns an X username (section 4 says a username proves nothing). A second paragraph covers
     the old program ("Until December 2026 ..."): earned days stay, referrals made before the change still bring
     {OLD_REWARD.days} days, up to {OLD_REWARD.capDays} in total, none for lifetime accounts, and when such days are used.
  5. Commission: {commissionBps/100}% of what the person pays before tax, on purchases and renewals after your code was
     attached and within {commissionMonths} months of their sign-up, while the referral counts; none on gifts,
     administrator grants, test (sandbox) payments or Premium bought with balance; pending {pendingDays} days;
     refunds reverse it in proportion and chargebacks fully, also after it became available; the balance can go
     below zero and later commission repays it.
  6. Balance: US dollars of credit with GrowX only; not a bank account; no interest; not transferable; does not expire
     while the account exists; can buy Premium Monthly or Yearly at the regular price; such purchases are final.
  7. Payouts: minimum ${min}, one open request, the listed networks; you are responsible for the address and network;
     blockchain transfers cannot be reversed and funds sent to a wrong address or network are lost; reviewed and paid
     by hand; {newAddressHoldHours}-hour wait for a new address; we pay the network fee; a payout being processed can
     no longer be canceled; we may reject a request with a reason and the amount returns.
  8. Sharing: say that you earn a commission when you share your link; no spam; no promises of followers, growth or
     income; do not suggest GrowX is X (Twitter) or affiliated with it; no ads on GrowX brand terms.
  9. Abuse (self-referral, multiple or fake accounts, scripted sign-ups, spam, breaking item 8): we may cancel
     referrals, reverse commission, take back Premium days earned from them, cancel balances, refuse payouts and close
     the account.
  10. What the person who referred you sees (section 1.10 wording).
  11. Taxes on commission are yours (required).
  12. Rates and limits may change for future purchases and referrals, with notice on this page;
      commission already earned is not reduced (required). Program end: at least 30 days notice; pending commission
      still becomes available and payouts of at least the minimum stay possible during the notice.
  13. Deletion and suspension: withdraw before deletion; a balance left on a deleted account is forfeited; ledger and
      payout records are kept for accounting; no payouts or balance purchases while suspended.

### 8.2 Privacy
An "Affiliate program" paragraph, plus one bullet under "Why we use data" ("To run the affiliate program, pay commission
and prevent referral abuse.") and an extended Retention sentence:
- "If you sign up with someone's referral link or code, the person who invited you can see a masked version of your
  email address, the dates you joined and were verified, your referral status and the total commission they earned.
  They never see what you bought, amounts per purchase, refunds or your X account. If they referred few people, that
  total can reveal that you made a purchase."
- Abuse prevention uses referral records, the `gx_seen` cookie (short one-way tokens of the accounts signed in on this
  browser, kept one year), normalized email comparison and whether referred accounts are active later.
- Cookies list: `gx_ref` (the referral code from a link, 60 days) and `gx_seen`.
- Payouts: we store the receiving address, network and transaction hash (the existing "blockchain transactions are
  public" line covers publicity). The old "wallet details are never requested or stored" line becomes "We never ask
  for private keys or seed phrases; for referral payouts we store only the receiving address you enter."
- Retention: balance ledger and payout records are kept for accounting after account deletion.

### 8.3 Refund policy
"A refund or chargeback reverses the affiliate commission earned on that purchase. Premium bought with an affiliate
balance is a one-time purchase and final."

### 8.4 UI strings and FAQ
- Explainer: "Share your link. When someone signs up with it, you earn {pct}% of every payment they make in their first
  {commissionMonths} months, renewals included. For example, Premium Yearly ({price}) earns you {commissionCents(price)}.
  They get the same trial and the same prices as everyone else."
- `REFERRAL_SHARE_TEXT`: "I use GrowX, a Chrome extension for X (Twitter). Try it with my link. I earn a commission if
  you buy Premium." (the link goes in the `url` parameter). It must always say that the sharer earns from it.
- /signup with an accepted code (where every /r/CODE link lands): a notice titled "Referral code {code}": "The person who
  invited you earns a commission if you buy Premium. Your trial and your price stay the same." Under the code field:
  "The person who invited you will see that you joined. See our Privacy Policy."
- FAQ group "Affiliate program" (id `referrals`; the first six are also on /earn, signed out): how it works; how much
  commission and when it can be used; what someone gets who signs up with a link (the same as everyone); when a referral
  counts (timing rule wording, no ownership claim); purchases made before entering a code earn nothing; how payouts work
  (networks, minimum, fees on us, 24-hour new-address wait, "being paid" cannot be canceled); "I signed up in the
  extension" (enter the code on the dashboard within {attachWindowDays} days, before linking an X account or pressing
  Start); what the person who invited you sees; and whether GrowX still gives free Premium days (no, commission only).

### 8.5 Copy rules (tests enforce these)
- No em or en dashes; honesty lines unchanged; no promises of growth or income; "X (Twitter)" naming per
  docs/PRODUCT_FACTS.md.
- No copy promises Premium days, a longer trial or a discount for a referral (tests/referrals-ui.test.ts, "commission
  only, everywhere it is described"). Wherever the link is shared, the copy asks to say that a commission is earned.
- Trial lengths everywhere in src (Terms, FAQ, subtitles) are built from `TRIAL_DAYS`; no digit literal before "-day
  Premium trial" (tests/trial-length.test.ts:31-36).
- Every mention of card subscriptions goes through `byCard()` (src/config/payment-copy.ts:10) and appears only when
  card payments are live (tests/freemius-copy.test.ts:47-61 bans "card subscriptions do" in card-off mode).
- Balance purchases are "one-time" or "final"; never "does not renew" unless the same sentence says crypto
  (tests/freemius-copy.test.ts:63-70, 83-91).
- FAQ entries: unique questions, answers over 40 characters, `more` links only to static routes (/dashboard, /terms,
  /privacy, /refund-policy), never /r/CODE (tests/seo.test.ts:181-191).

### 8.6 Internal docs the copy implementer fixes
- docs/EXTENSION_INTEGRATION.md:24: the website session cookies are readable by JS (@supabase/ssr default
  `httpOnly: false`), not HttpOnly.
- docs/SECURITY.md:12: no card data, private keys or seed phrases are stored; referral receiving addresses are.
- docs/GOOGLE_SIGN_IN.md:173: replace "GrowX has no referral programme" with the gx_ref / isNewOAuthUser flow.
- docs/X_ACCOUNTS.md: verification is a timing rule on Bearer calls, not proof of the extension.

## 9. Tests

### 9.1 New DB tests (tests/referrals-db.test.ts, PGlite)
- Build the database with `alter default privileges in schema public grant execute on functions to anon,
  authenticated` BEFORE the migrations (add an optional `beforeMigrations` SQL argument to `freshDb()` in
  tests/helpers/pg.ts), then assert by exact signature that anon and authenticated cannot execute any referral
  function and that service_role can execute exactly the API ones. One asRole check on `referral_code_blocked` as anon.
- Settings agree with `REFERRAL` and have no day settings; `OLD_REWARD` agrees with `referral_verify`;
  `referral_reserved_names()` equals the TS lists both ways; every TS reserved name is blocked; GX codes are not reserved in TS; `referral_seen_token` equals TS `seenToken`; `referral_email_key` pairs
  (`a.b+x@googlemail.com` and `ab@gmail.com` refused as same_email).
- Bonus days: the nine worked examples of section 4.4.
- Late entry: only attaches the code (an active trial keeps its dates, no trial starts, no `premium_extensions` or
  `premium_extension_events` row); trial revoked by a reused X account leaves nothing; `referral_attach`'s `not_new` comes
  back as `too_late`.
- Commission only: a new referral is verified with 0 days and no note; a referral with `reward_days_promised = 7` still
  brings its days, once, under the old cap. `*_affiliate_commission_only.sql` runs on a database that already has
  referrals: no trial, bonus, history or ledger row changes, existing referrals get 7, later ones 0, privileges stay, a
  second run changes nothing.
- Sign-up attach: an account whose email is not confirmed, or whose first X binding already had a trial, returns that
  trial status with `referral:'skipped'` and has no `referrals` row afterwards.
- Verification: friend's own release and re-link is not "used before"; another account's link is; the old cap counted from
  events survives deletion of a verified friend; cancel does not give cap back; second referrer impossible after the
  referrer's deletion (row survives).
- Commission: card charge before the late-entry attach -> before_referral, a renewal after it accrues, a replay of the
  old charge stays before_referral; a crypto order opened before the late-entry attach and confirmed after it ->
  before_referral (an order opened after it accrues, its pending days running from the confirmation); a card payment
  whose order ended `refund_required` (early bird after sell-out) -> refund_required, no commission; a sandbox NOWPayments payment (insert as succeeded, and update to succeeded)
  creates no commission; replayed IPN upserts and partial-refund updates fire the trigger once; a friend with three
  commissions canceled reverses all three (refs `cancel:<friend>:<id>`); a 10-cent partial refund on a 299-cent charge
  replayed 50 times records one `nothing_left` reversal and reverses nothing more; chargeback after available makes
  the balance negative.
- Withdrawals: cancel works only from pending; processing returns `processing`; approve only from processing; reject
  from both; release back to pending; release and reject of an admin's own request -> self; correct any rejected or
  canceled request that was ever started (also released then canceled), never one that was not; a checksum address and its lower-case form
  are one address (no second hold, `shared_address` flagged across EVM networks); first payout on another EVM network
  still waits 24 hours (hold key is per network).
- Buy plan: request id replay returns `already_purchased` with no second debit; a request id of another user does
  not match; lifetime returns `lifetime` with no debit.
- `billing_apply` stores `sandbox` and keeps it sticky; existing billing tests still pass.

### 9.2 verify.sql rows (exact signatures)
API (service_role yes, anon/authenticated no): `referral_settings()`, `referral_lookup(text)`,
`referral_start_trial(uuid,integer,integer,text,text[])`, `referral_apply_code(uuid,text,text[])`,
`referral_set_code(uuid,text)`, `referral_verify(uuid)`,
`referral_freemius_charge(text,text,bigint,text,timestamptz)`, `referral_freemius_reversal(text,text,text,bigint,text)`,
`referral_overview(uuid)`, `referral_request_withdrawal(uuid,bigint,text,text)`, `referral_cancel_withdrawal(uuid,uuid)`,
`referral_buy_plan(uuid,text,bigint,uuid)`, `admin_list_withdrawals(uuid,text,integer,integer)`,
`admin_start_withdrawal(uuid,uuid)`, `admin_release_withdrawal(uuid,uuid,text)`,
`admin_approve_withdrawal(uuid,uuid,text)`, `admin_reject_withdrawal(uuid,uuid,text,text)`,
`admin_correct_withdrawal(uuid,uuid,text,text)`, `admin_cancel_referral(uuid,uuid,text)`,
`admin_referral_overview(uuid,text,text,integer,integer)`, `admin_user_referrals(uuid,uuid)`.
Internal (nobody): `referral_normalize_code(text)`, `referral_reserved_names()`, `referral_code_blocked(text)`,
`referral_email_key(text)`, `referral_seen_token(uuid)`, `referral_log_issue(text,text,text,text)`,
`referral_ensure_code(uuid)`, `referral_balance_of(uuid)`, `referral_referrer_flags(uuid)`,
`referral_attach(uuid,text,text[],text)`, `premium_base_end(uuid)`, `premium_extend(uuid,integer,text,text)`,
`premium_extension_rebase(uuid,text)`, `premium_clawback(uuid,integer,text)`,
`referral_accrue(text,text,uuid,uuid,bigint,text,timestamptz,timestamptz)`, `referral_reverse(text,text,text,bigint,text)`,
`referral_reverse_friend(uuid,text)`, `referral_payment_commission()`, `referral_adjustment_reversal()`,
`premium_extension_rebase_trigger()`. Tables of section 3: RLS on, no anon SELECT, no authenticated access except
SELECT on the four `premium_extensions` columns. Triggers `payments_referral_commission`,
`payment_adjustments_referral_reversal`, `subscriptions_premium_rebase`, `trials_premium_rebase`,
`premium_gifts_premium_rebase` exist. Index on `x_account_binding_events(normalized_username)` exists. Commission only:
`referrals.reward_days_promised` defaults to 0, `referral_settings()` has no day settings and `referral_verify` reads the
column.

### 9.3 Concurrency and unit tests
- tests/referrals-concurrency.test.ts (`startRealPg`, `describe.skipIf(!findPostgresBin())`): cancel vs verify;
  cancel vs accrue; admin start vs user cancel (exactly one wins); approve vs cancel; two mutual late entries (one
  attaches, the other returns `cycle`); crypto IPN vs balance purchase (final coverage end now + 60); lifetime
  fulfilment vs `referral_buy_plan` (both take the global lock; when the lifetime commits first the purchase returns
  `lifetime` and writes no debit).
- Unit (new files): tests/referrals.test.ts (code helpers, `isReservedReferralName`, address and tx validation with
  EIP-55, base58check and Solana vectors, `withSeenToken`, trusted-metadata rule including the repeated sign-up
  case), tests/referrals-routes.test.ts (/r/ and proxy: after `/r/GX7K2Q`, `/?ref=producthunt` and `/r/NOPE22` leave
  GX7K2Q in place; /signup with `?ref=NOPE22` and cookie GX7K2Q pre-fills GX7K2Q; a callback whose gx_seen holds the
  owner's token returns `same_device` and a 14-day trial; late entry returns `same_device`; /api/entitlement passes
  `attach: false`; a second loginAction for an account whose trial exists redirects without `referral=`; the proxy
  imports nothing that imports `server-only`), entitlement rules (trial + bonus stays TRIAL with expiresAt at the bonus end; yearly 60 days + 7
  stays PRO_YEARLY; FREE + bonus is PRO_MONTHLY; past_due + bonus keeps paymentWarning; parked bonus grants nothing
  while FREE).

### 9.4 Existing tests, mocks and E2E to update (by file)
- tests/health.test.ts: add `premium_extensions` to `REAL`.
- tests/entitlement.test.ts and tests/entitlement-contract.test.ts: new bonus cases; every answer still passes
  `extensionAccepts`.
- tests/api-entitlement.test.ts: mock the `premium_extensions` select as an array read (the mock has no
  `maybeSingle`); optionally `vi.mock` `scheduleReferralVerify` and assert it runs only for Bearer callers with
  links.
- tests/x-accounts-api.test.ts: optionally assert `scheduleReferralVerify` for Bearer linked/already_linked only; no
  rpc mock change is needed.
- tests/freemius-sync.test.ts: the fake SDK gains `api.__unstable_ApiClient.GET` returning `{ response: { status: 200
  }, data: { payments } }` (the existing six rows form one short page, so the 3-adjustment assertion holds); add a
  non-200 case (sync rejects), a two-page case, and charge/reversal recording calls.
- tests/billing-providers.test.ts: `mapNowPayment` sets `sandbox` from the option.
- tests/billing-db.test.ts / tests/freemius-db.test.ts: `billing_apply` re-creation keeps every existing case green.
- tests/google-sign-in.test.ts: the `next/headers` cookies mock gains `delete`; `referralsAvailable()` returns false
  there (no service key), so SignupPage renders as today.
- tests/auto-trial.test.ts: `ensureAutoTrial` return type unchanged; add `activateAccount` cases.
- tests/ai-crawlers.test.ts: unchanged; the AI matcher stays first.
- tests/trial-length.test.ts, tests/freemius-copy.test.ts, tests/seo.test.ts: unchanged rules; new copy must pass.
- tests/db.test.ts: `COLUMNS.premium_extensions` readable by authenticated (owner column `user_id`); the new
  verify.sql rows; no `language sql` function may reference auth.users columns beyond id and email.
- tests/e2e/mock-supabase.mjs:
  - any unknown `/rest/v1/rpc/*` name returns 404 `{code:"PGRST202"}` BEFORE the PostgREST auth fallthrough (today it
    answers 401 PGRST301 at :407, which would show "could not be loaded" and fail flows.mjs:323);
  - in-memory referral state (codes, referrals, ledger, withdrawals, extensions) with handlers for every section 4 API
    function used by pages; the admin ones go in `adminRpc`;
  - a dedicated `noref@` user for whom every referral RPC returns PGRST202 (panels hidden);
  - signup copies `body.data` into `user_metadata` and sets `confirmation_sent_at` (bumped on a repeat sign-up of an
    unconfirmed address) (:303-307);
  - `registerX` pushes `linked` events (:362-366);
  - user GETs of `premium_extensions` return the user's rows (or `[]`).
- tests/e2e/flows.mjs: admin tab count 7 -> 9 (:912, :1042); the non-admin 404 list adds `/admin/withdrawals` and
  `/admin/referrals` (:1044); new flows: /r/ capture, sign-up with a code (normal trial), late entry, the panels for
  demo@ (no error banner), `noref@` hides the panels, withdrawal request then admin start, approve and reject, user
  cancel refused while processing, admin referral cancel.

## 10. Open questions for the owner

Defaults are written into the spec so implementation can proceed; each needs a yes or a change.
1. Balance on account deletion is forfeited after support asks the user to withdraw (1.11). Alternative: pay it out
   on request even below $10.
2. Program end: 30 days notice; payouts of at least the minimum during the notice (1.11, Terms 7.12).
3. Suspension freezes payouts and balance purchases (1.11).
4. The server cannot prove the friend started the autopilot or owns the X username; verification is the timing rule
   of 1.4. Accept, or add a delay (for example a later plan check some hours after the link).
5. Recommended, outside the referral contract: limit sandbox crypto checkout to admins (like Freemius `cardAccess`),
   which also stops free Premium from test coins. It changes existing billing behavior and tests/billing-routes.test.ts
   (sandbox env), so it needs a yes.
6. Security, separate from referrals: GoTrue keeps the first sign-up's password for an unconfirmed address, so someone
   who pre-registers a victim's email keeps a password to the account the victim later confirms. Possible fix: force a
   password reset in /auth/confirm when `confirmation_sent_at` is far from `created_at`. Needs its own task.
7. Optional extension release: one line on the extension's sign-in screen or first Start telling referred users to
   enter their code on the dashboard before pressing Start (website copy cannot reach them).

## Appendix A. Review resolutions

Each confirmed finding of the adversarial review (index 0 to 43) and where it is resolved.

| # | Finding (short) | Resolved in |
| --- | --- | --- |
| 0 | Bonus days keep a revoked source's time | 4.4 (segment with start, rebase triggers, negative tests), 1.3 and 4.5 (late entry never touches the trial or bonus days, so a reused X account's trial revocation takes everything) |
| 1 | User cancels after the admin sent funds | 1.8, 3 (`processing`), 4.9 cancel, 4.10 start/release/approve/reject/correct, 7 |
| 2 | Bearer call does not prove the extension | 1.4 honest limits, 4.3 `referral_referrer_flags`, 4.10/7 flags on /admin/referrals, 8.6 docs |
| 3 | Crypto after bonus absorbs farmed days | 4.4 (`grant_crypto_period` unchanged, bonus parked by trigger), worked example 6 |
| 4 | Planted code survives a repeated email sign-up | 5.5 trusted metadata, 9.3, 9.4 mock; 10 item 6 |
| 5 | Same-browser rule skipped on several paths | 5.2 device rule, 5.5, 9.3 |
| 6 | Sandbox crypto earns commission | 3 `payments.sandbox`, 4.7 trigger, 4.8, 5.8; 10 item 5 |
| 7 | Referrer learns friends' purchases | 1.10, 4.9 overview shape, 6 (no per-friend commission), 8.1 item 10, 8.2 |
| 8 | No re-check under the referrer lock | 4.2 re-check rule, 4.6, 4.10 cancel locks, 9.3 |
| 9 | Card commission on pre-referral purchases | 1.6, 4.7 `before_referral`, 9.1 |
| 10 | googlemail alias and EVM case | 4.3 `referral_email_key`, 3 `address_key`/`hold_key`, 9.1 |
| 11 | Helpers without grant rules | 4.1, 9.1, 9.2 |
| 12 | Single end date keeps Premium after revocation | 4.4, 1.5 |
| 13 | Double payout, no way to book it | 1.8, 4.10 (`processing`, `admin_correct_withdrawal` for any request ever started, incl. released then canceled; self refused on every admin action; `negative_balance` flag) |
| 14 | Reversal idempotency broken | 3 `referral_reversals` and ledger refs, 4.7, 9.1 |
| 15 | Sandbox crypto earns commission | 4.8, 5.8 |
| 16 | Freemius fetch errors read as no refunds; paging | 5.8, 9.4 freemius-sync |
| 17 | grant_crypto_period and buy_plan races | 4.2, 4.4 (trigger under referral lock), 4.9 buy plan takes the global lock, 9.3 |
| 18 | Buy with balance has no idempotency key | 4.9 `p_request_id`, 3 ref `plan:<user>:<request>`, 6, 9.1 |
| 19 | Status checks not under the lock | 4.2 re-check rule, 4.9, 4.10, 9.3 |
| 20 | Trigger fires on non-transitions; provider mismatch | 4.7 body guard, 1.6 / 4.7 `before_referral` |
| 21 | Addresses not canonicalized | 3 `address`, `address_key`, `hold_key`; 4.9; 5.1 |
| 22 | No start date on bonus days | 4.4, 5.9 (resolver honors `starts_at`), 6 "starts on" |
| 23 | Same-browser rule skipped on /auth/callback | 5.2 (read in the wrapper; recorded at every sign-in), 9.3 |
| 24 | Sandbox crypto earns commission | 3, 4.8 |
| 25 | Health test, 503 note, no grant checks | intro (503 note), 4.1, 5.10, 9.1, 9.2, 9.4 health |
| 26 | after() outside a request scope | 5.7 `scheduleReferralVerify` |
| 27 | E2E mock and flows missing | 9.4 mock-supabase and flows, 7 user page isolation |
| 28 | Contracts missing for parallel implementers | 5.1, 2 (settings and exports), 4.9 settings verbatim |
| 29 | Mutual late entry; swallowed bonus days | 4.2 pair lock, 4.5, 4.4 trigger, 9.3 |
| 30 | Directory ?ref overwrites gx_ref | 5.3, 2 reserved lists, 9.1 |
| 31 | Cookie writes in a Server Component | 5.2 cookie writers, 9.4 google-sign-in mock |
| 32 | Fixed bonus date on changing coverage | 4.4 (rebase on renewals and revocations), 6 copy, 8.4 FAQ |
| 33 | Purchases before late entry | 1.6, 4.7 `before_referral` (card: the Freemius payment time; crypto: the order creation time), 8.4 FAQ |
| 34 | Same-browser rule not applied | 5.2, 5.5 |
| 35 | Sandbox crypto earns commission | 4.8, 7 sandbox notice; 10 item 5 |
| 36 | ?ref and /r/ overwrite with dead codes | 1.1, 5.3, 5.4 (signup tries ?ref then cookie), 5.1 (`lookup.ts` is proxy-safe), 9.3 |
| 37 | Extension sign-ups lose the referral | 1.2, 6 late-entry box and warnings, 8.4; 10 item 7 |
| 38 | Bonus days relabel the plan | 5.9, 6 plan summary, 7 admin source |
| 39 | Privacy not disclosed | 1.10, 8.2, 8.4 code-box line, 8.6 docs |
| 40 | Terms section 7 has no content | 8.1, 1.11; 10 items 1 to 3 |
| 41 | Panel and copy fail existing tests | 8.5, 9.4 mock fails closed with PGRST202 |
| 42 | Deletion and re-links reset the cap | 1.5 cap from events, 3 (no FKs, referrer_id plain uuid), 1.4 check 2 by user_id, 9.1 |
| 43 | UI plan gaps | 6 (labels, notices, lifetime, withdrawal warnings, action messages), 4.9 `reward_note`, 5.4 googleAction, 5.5 outcome flag (only when the trial started), 8.4 share text |
