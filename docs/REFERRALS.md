# Referral program

The design and the contract every part of the referral program follows: database, server, dashboard, admin, copy
and tests. Numbers live in one place per side (`public.referral_settings()` in SQL, `REFERRAL` in
`src/config/referrals.ts`); `tests/referrals-db.test.ts` checks the two agree.

Migration: `supabase/migrations/20261204150000_referrals.sql` (additive; needs review and approval before it is
applied to production, like every migration). The app works without it: every referral surface hides itself or falls
back when the functions or tables are missing (PostgREST `PGRST202` / `PGRST205`).

## 1. Rules

### Codes and links
- Every account has an automatic code: `GX` plus 4 characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (no 0, 1, I, L,
  O), for example `GX7K2Q`. It is created the first time the account's referral details are read (dashboard), never
  in the sign-up path.
- A user may add ONE custom code, once: 4 to 16 letters or digits, stored upper case, matched case-insensitively.
  Reserved names (brands, staff words, directories such as PRODUCTHUNT), offensive words and anything shaped like an
  automatic code are refused. The automatic code keeps working after the change (both codes resolve to the user).
- Links: `https://www.growxapp.org/r/CODE` and `?ref=CODE` on any page set the `gx_ref` cookie for 60 days
  (last valid link wins). The sign-up page pre-fills an optional "Referral code" box from `?ref` or the cookie.

### Who can be referred
- Brand-new accounts only: the code is attached at the account's FIRST activation (before its trial exists), or by
  late entry on the dashboard. Both need the account to be at most 7 days old (`profiles.created_at`).
- Late entry: within 7 days of signing up, and only before the account has linked ANY X account (any status).
- One referrer per account, never changed afterwards (`referrals.referred_user_id` is the primary key; no update path
  changes `referrer_id`).
- Refused: your own code, the same mailbox (emails equal after lower-casing, removing a `+tag`, and removing dots for
  gmail.com / googlemail.com), a browser where the code's owner has signed in (the `gx_seen` cookie, below), and a
  direct cycle (the code's owner was referred by you).

### What the friend gets
- Sign-up with a valid code: a 21-day Premium trial instead of 14 (the trial row is created with 21 days).
- Late entry: 7 bonus days of Premium added after the current Premium end (`premium_extensions`, below). The trial
  row itself is never changed.

### Verification (the referrer's 7 days)
A referral is verified when ALL hold:
1. The friend's email is confirmed.
2. The friend's FIRST linked X account (earliest `x_account_bindings` row of any status with `linked_by = 'self'`) is
   new to GrowX: no `x_account_binding_events` 'linked' row for that username with another binding id (any account,
   deleted ones included), and no `trials.x_username_normalized` of another account.
3. The friend used the GrowX extension: verification only runs from extension calls (Bearer token): right after an
   extension link (`POST /api/x-accounts`) and on the extension's plan checks (`GET /api/entitlement`). In practice
   the extension links the X account when the autopilot starts for the first time.

If check 2 fails the referral becomes `rejected` (`x_account_used_before`): no days, and any commission from that
friend is reversed. X account age is not checked (the server has no creation date for X accounts).

### The referrer's reward days
- 7 days of Premium per verified referral, added after the referrer's current Premium end (stacked, see
  `premium_extensions`), up to 90 referral days in total per referrer (the last grant may be partial; later verified
  referrals still count for commission).
- Lifetime Premium (an active lifetime subscription or lifetime gift) earns no days; commission still applies.

### Commission
- 10% of what the friend actually paid, before tax, on every purchase made within 12 months of the friend's sign-up
  (`profiles.created_at`), for referrals that are `pending` or `verified`. Rounded down to the cent.
- Card (Freemius): every Freemius payment of type `payment` (first charge and renewals), base `gross` (pre-tax).
- Crypto (NOWPayments): every succeeded payment, base `payments.amount_minor` (the USD price). Payments whose order
  ends `refund_required` earn nothing.
- Never on gifts, admin grants, Premium bought with balance or sandbox payments. Only USD.
- Pending for 14 days after the charge (the refund window), then available. Refunds reverse it pro rata, chargebacks
  in full, also after it became available (the balance can go negative; later commission pays it back).

### Balance
- USD, in cents, from an append-only ledger. Pending = entries not yet available, Available = the rest.
- Never expires. Not a bank account, no interest, no transfer between accounts.
- Buy Premium with balance: Monthly (30 days) or Yearly (365 days) at the regular price, only when the available
  balance covers the full price. Recorded as a ledger debit plus bonus days (`premium_extensions`); no payment row,
  no invoice, no commission, final. Refused for lifetime accounts and while a card subscription renews
  automatically (the days would overlap the paid period).

### Withdrawals
- Minimum $10, at most the available balance, one open request at a time, amount locked (debited) at request time.
- Networks: USDT on TRON (TRC20), USDT on BNB Smart Chain (BEP20), USDC on Base, USDT on Solana, USDT on Ethereum
  (ERC20). We pay the network fee; the user receives the full amount.
- Addresses are checked per network (EVM checksum when mixed case, TRON base58check, Solana 32-byte base58).
- A request to an address the user has never been paid to waits 24 hours before it can be approved.
- The user can cancel a pending request (the amount returns).
- An admin approves after sending the funds by hand (pasting the transaction hash) or rejects with a reason (the
  amount returns). Admins cannot approve their own request.
- No emails are sent (the site has no email sender): admins see a pending count on the Withdrawals tab and the
  overview; users see the status on the dashboard.

### Abuse
- Admins can cancel a referral (reason required): its reward days are taken back (never into the past) and all of
  its remaining commission is reversed. The Terms allow cancelling rewards and balances for abuse.

## 2. Settings (one source per side)

| Key (`referral_settings()`) | `REFERRAL` (TS) | Value |
| --- | --- | --- |
| `reward_days` | `rewardDays` | 7 |
| `cap_days` | `capDays` | 90 |
| `friend_trial_days` | `friendTrialDays` | 21 |
| `late_bonus_days` | `lateBonusDays` | 7 |
| `commission_bps` | `commissionBps` | 1000 (10%) |
| `commission_months` | `commissionMonths` | 12 |
| `pending_days` | `pendingDays` | 14 |
| `attach_window_days` | `attachWindowDays` | 7 |
| `min_withdrawal_minor` | `minWithdrawalCents` | 1000 |
| `new_address_hold_hours` | `newAddressHoldHours` | 24 |
| `networks` | `PAYOUT_NETWORKS[].id` | tron_usdt, bsc_usdt, base_usdc, sol_usdt, eth_usdt |
| `plans` | `BALANCE_PLANS` + days | PRO_MONTHLY 30, PRO_YEARLY 365 |

TS also has `cookieDays: 60`. The 14-day trial stays `TRIAL_DAYS` in `src/config/pricing.ts`.

## 3. Data model

Conventions: RLS on every table; `revoke all ... from anon, authenticated, service_role`, then `grant select ... to
service_role` (admin pages read with the service role); every write goes through SECURITY DEFINER functions with
`set search_path = ''`. Append-only tables use `premium_gift_events_append_only()`. History tables have no foreign
keys. Money is `bigint` cents. Browser roles read NOTHING here except their own `premium_extensions` row.

| Table | Purpose and key columns |
| --- | --- |
| `referral_codes` | `code text pk` (`^[A-Z0-9]{4,16}$`), `user_id uuid not null` → profiles on delete cascade, `kind` auto/custom, `created_at`. Partial unique indexes: one auto and one custom per user. |
| `referrals` | `referred_user_id uuid pk` → profiles cascade, `referrer_id uuid not null` → profiles cascade, `code`, `source` signup/late, `status` pending/verified/rejected/canceled, `status_reason` (null, `x_account_used_before`, `admin`), `created_at`, `verified_at`, `verified_binding_id`, `verified_username` (admin only), `reward_days int 0..7`, `reward_note` (granted, partial, cap_reached, lifetime), `decided_at`, `decided_by`. Check referrer ≠ referred. Index (referrer_id, created_at desc). |
| `referral_events` | Append-only history: `id`, `referred_user_id`, `referrer_id`, `admin_id` (null for system), `action` attached/verified/rejected/canceled, `detail jsonb`, `created_at`. |
| `referral_commissions` | One row per charge: `id`, `referrer_id`, `referred_user_id`, `provider` nowpayments/freemius, `charge_ref`, `payment_id`, `base_minor > 0`, `commission_minor > 0`, `refunded_base_minor`, `reversed_minor` (0..commission), `charged_at`, `available_at`, `created_at`. Unique (provider, charge_ref). Mutable (reversal counters); the ledger is the money record. |
| `balance_ledger` | Append-only: `id`, `user_id`, `kind` commission (+), commission_reversal (−), withdrawal (−), withdrawal_return (+), plan_purchase (−), `amount_minor <> 0` with the sign checked per kind, `available_at`, `ref text`, `commission_id`, `withdrawal_id`, `created_at`. Unique (kind, ref). Index (user_id, created_at desc). |
| `withdrawal_requests` | `id uuid`, `user_id`, `amount_minor >= 1000`, `network`, `address`, `status` pending/paid/rejected/canceled, `first_address bool`, `hold_until`, `created_at`, `decided_at`, `decided_by`, `tx_hash`, `reject_reason`. Partial unique (user_id) where pending; partial unique (network, lower(tx_hash)). |
| `withdrawal_events` | Append-only: `id`, `withdrawal_id`, `user_id`, `admin_id`, `action` requested/canceled/paid/rejected, `amount_minor`, `network`, `tx_hash`, `reason`, `created_at`. |
| `premium_extensions` | Bonus days: `user_id pk` → profiles cascade, `expires_at`, `updated_at`. Authenticated may select (user_id, expires_at, updated_at) of its own row. |
| `premium_extension_events` | Append-only: `id`, `user_id`, `source` referral_reward/referral_welcome/balance_purchase/clawback, `days` (negative for clawback), `prev_expires_at`, `new_expires_at`, `ref`, `created_at`. |
| `referral_issues` | Append-only error log written by exception handlers (`context`, `ref`, `sqlstate`, `message`, `created_at`), shown on /admin/referrals. Referral code never makes billing, linking or sign-in fail. |

Index `x_account_binding_events (normalized_username)` is added for the "new to GrowX" check.

## 4. Database functions

All return `jsonb` with a `status` unless noted. "API" = `grant execute ... to service_role` only; "internal" =
executable by no API role (called by other definer functions and triggers).

### Locks (one order everywhere)
- `growx.x_accounts:<friend>` → `growx.trial:<friend>` → `growx.referral:<user>`; the global billing lock
  `growx.early_adopter` → `growx.referral:<user>`. Nothing takes an x_accounts, trial or global lock while holding a
  referral lock. `growx.referral:<user>` covers every change to that user's balance, bonus days and reward days.

### Helpers
- `referral_settings()` (sql immutable, API): the settings object of section 2.
- `referral_normalize_code(text) returns text` (immutable): `upper`, whitespace removed; null when empty.
- `referral_code_blocked(text) returns boolean` (immutable): reserved list, offensive substrings, auto pattern.
- `referral_email_key(text) returns text` (immutable): the mailbox key used for the same-email rule.
- `referral_seen_token(uuid) returns text` (immutable): `left(encode(sha256(convert_to('growx-seen:' || id, 'UTF8')), 'hex'), 16)`.
- `premium_coverage_end(uuid) returns timestamptz` (internal): latest end of current Premium (active unexpired
  trial, active non-revoked subscription, started active gift, extension); `infinity` for lifetime; null for none.
- `premium_extend(p_user, p_days, p_source, p_ref) returns timestamptz` (internal): takes the user's referral lock,
  sets `expires_at = greatest(now(), coalesce(premium_coverage_end(user), now())) + days`, writes an event. Returns
  null (no change) for lifetime coverage.
- `referral_ensure_code(uuid) returns text` (internal): the user's automatic code, created when missing (retries on
  collisions; never raises).
- `referral_balance_of(uuid)` (internal): pending and available sums.

### Sign-up and codes
- `referral_lookup(p_code text)` API → `ok` (with normalized `code`) | `invalid` | `not_found`. Never reveals the owner.
- `referral_start_trial(p_user uuid, p_days int, p_referral_days int, p_code text, p_device text[] default '{}')` API.
  Takes the trial lock; when the account already has a trial returns `{status:'already_used', referral:'not_new'}`
  without attaching; otherwise tries to attach `p_code` (inner block, errors logged to `referral_issues` →
  `referral:'error'`), then returns `start_account_trial(p_user, 21 if the account has a pending/verified referral
  else 14)` plus `referral`. `referral` ∈ attached, invalid_code, not_found, self, same_email, same_device, cycle,
  not_new, already_referred, skipped (no code), error. `p_days`/`p_referral_days` outside 1..60 raise
  `invalid_trial_days` like `start_account_trial`.
- `referral_apply_code(p_user uuid, p_code text, p_device text[] default '{}')` API (late entry). Locks x_accounts then
  trial of the user. Status: attached (with `expires_at` of the bonus days) | invalid_code | not_found | self |
  same_email | same_device | cycle | too_late | has_x_account | already_referred | no_account. Grants the friend
  `late_bonus_days` through `premium_extend(... 'referral_welcome' ...)`.
- `referral_set_code(p_user uuid, p_code text)` API → changed (`code`) | invalid_code | blocked | taken | same_code |
  already_changed | no_account.

### Verification
- `referral_verify(p_user uuid)` API, called only from extension (Bearer) contexts. Fast path without locks when the
  user has no pending referral. Locks x_accounts of the friend, then the referrer's referral lock for the reward.
  Status: no_referral | already_verified | rejected | canceled | waiting (no qualifying X account yet) |
  email_not_verified | verified (`reward_days`, `reward_note`).

### Commission (internal)
- `referral_accrue(p_provider, p_charge_ref, p_payer uuid, p_payment_id uuid, p_base_minor bigint, p_currency text,
  p_charged_at timestamptz)`: accrued | duplicate | no_referral | not_eligible | outside_window | zero | currency.
  `available_at = greatest(least(charged_at, now()) + pending_days, now())`.
- `referral_reverse(p_provider, p_reversal_ref, p_charge_ref, p_amount_minor bigint, p_kind text)`: reversed (`amount_minor`) |
  duplicate | no_commission | nothing_left. Refund: cumulative pro rata on `refunded_base_minor` (exact, never more
  than the commission; the remainder once refunds reach the base). Chargeback: everything left. The ledger row's
  `available_at` is the commission's when the commission is still pending, else now().
- `referral_reverse_friend(p_referred uuid, p_ref text)`: reverses everything left for one friend (rejection, cancel).
- Trigger `payments_referral_commission`: CONSTRAINT trigger, `after insert or update of status on payments`,
  `deferrable initially deferred`, `when (new.provider = 'nowpayments' and new.status = 'succeeded')`. At commit it
  re-reads the payment and its order; skips `refund_required` orders; calls `referral_accrue('nowpayments',
  provider_payment_id, user_id, id, amount_minor, currency, now())`. Any error is caught and logged.
- Trigger `payment_adjustments_referral_reversal`: `after insert on payment_adjustments` for provider nowpayments:
  `referral_reverse('nowpayments', adjustment_id, <payment's provider_payment_id>, amount_minor, action)`. Caught.
- `referral_freemius_charge(p_license text, p_charge_ref text, p_base_minor bigint, p_currency text, p_charged_at
  timestamptz)` API: payer = `payments` row (provider freemius, provider_payment_id = license); unlinked when none;
  then `referral_accrue('freemius', ...)`.
- `referral_freemius_reversal(p_license text, p_reversal_ref text, p_charge_ref text, p_amount_minor bigint, p_kind
  text)` API: `referral_reverse('freemius', ...)`.
- `grant_crypto_period` is re-created with the same signature and body except the base: new crypto days start after
  both the crypto row's end and the bonus days' end (`greatest(row end or now, premium_extensions.expires_at or now)`),
  so bonus days and balance purchases are never swallowed by a later crypto purchase. Card subscriptions are set by
  Freemius and can overlap bonus days (documented in the FAQ).

### Dashboard
- `referral_overview(p_user uuid)` API (creates the automatic code when missing). `no_account` for unknown users.
  Shape (snake_case, mapped to camelCase in `src/lib/referrals/service.ts`):
  ```json
  { "status": "ok", "code": "GX7K2Q", "auto_code": "GX7K2Q", "custom_code": null, "can_change_code": true,
    "referred": { "code": "ABCD", "created_at": "…", "status": "pending" },
    "late_entry": { "open": true, "until": "…", "reason": null },
    "lifetime": false, "extension_expires_at": null,
    "stats": { "signed_up": 3, "pending": 1, "verified": 2, "not_counted": 0, "days_earned": 14, "days_cap": 90,
               "commission_total_minor": 1234 },
    "friends": [ { "label": "j•••@g•••.com", "joined_at": "…", "status": "verified", "status_reason": null,
                   "verified_at": "…", "reward_days": 7, "commission_minor": 449 } ],
    "balance": { "pending_minor": 149, "available_minor": 1500 },
    "ledger": [ { "id": 1, "kind": "commission", "amount_minor": 149, "available_at": "…", "created_at": "…" } ],
    "withdrawals": [ { "id": "…", "amount_minor": 1000, "network": "tron_usdt", "address": "T…", "status": "pending",
                       "first_address": true, "hold_until": "…", "created_at": "…", "decided_at": null,
                       "tx_hash": null, "reject_reason": null } ],
    "open_withdrawal_id": null, "settings": { } }
  ```
  `late_entry.reason` when closed: too_late | has_x_account | already_referred. Friends: latest 50; ledger: latest 30;
  withdrawals: latest 20. Friend labels are masked emails; the friend's X handle is never returned.
- `referral_request_withdrawal(p_user uuid, p_amount_minor bigint, p_network text, p_address text)` API → requested
  (`id`, `hold_until`) | invalid_amount | below_minimum | invalid_network | invalid_address | insufficient_balance |
  already_open | no_account.
- `referral_cancel_withdrawal(p_user uuid, p_id uuid)` API → canceled | not_found | not_pending.
- `referral_buy_plan(p_user uuid, p_product text, p_price_minor bigint)` API (price from `getBillable()`) → purchased
  (`expires_at`, `days`) | invalid_product | insufficient_balance | lifetime | card_subscription_active | no_account.

### Admin (p_admin first, `_is_admin` check, `not_admin` 42501)
- `admin_list_withdrawals(p_admin, p_status text, p_limit int, p_offset int)` → `{status:'ok', total, counts:{pending,
  paid, rejected, canceled}, rows:[{id, user_id, email, amount_minor, network, address, status, first_address,
  hold_until, created_at, decided_at, decided_by_email, tx_hash, reject_reason, available_minor, flags:[{code,
  detail}]}]}`. Flags: `new_account` (account under 30 days old), `new_address` (first payout to this address),
  `shared_address` (another account used the same address), `burst` (5 or more referrals attached on one UTC day),
  `inactive_friends` (3 or more verified friends, at least half of them not seen for more than 2 days after
  verifying, verified over 7 days ago; activity = `user_countries.last_seen_at` or `auth.users.last_sign_in_at`).
- `admin_approve_withdrawal(p_admin, p_id uuid, p_tx_hash text)` → paid | not_found | not_pending | on_hold
  (`hold_until`) | self | invalid_tx_hash | tx_hash_used.
- `admin_reject_withdrawal(p_admin, p_id uuid, p_reason text)` → rejected | not_found | not_pending | reason_required
  (3 to 500 characters).
- `admin_cancel_referral(p_admin, p_referred uuid, p_reason text)` → canceled (`days_removed`, `reversed_minor`) |
  not_found | already_canceled | self | reason_required.
- `admin_referral_overview(p_admin, p_status text, p_query text, p_limit int, p_offset int)` → `{status:'ok', stats:{codes,
  referrals, pending, verified, rejected, canceled, days_granted, commission_minor, reversed_minor, pending_minor,
  available_minor, paid_out_minor, open_withdrawals, open_withdrawals_minor, issues}, total, rows:[{referred_user_id,
  referred_email, referrer_id, referrer_email, code, source, status, status_reason, created_at, verified_at,
  reward_days, commission_minor}], top_referrers:[{user_id, email, referrals, verified, commission_minor}],
  issues:[{id, context, ref, sqlstate, message, created_at}]}`. `p_status` all|pending|verified|rejected|canceled;
  `p_query` matches referrer or friend email or code.
- `admin_user_referrals(p_admin, p_user uuid)` → `{status:'ok', codes:[{code, kind}], referred_by:{referrer_id, email,
  code, status, created_at, verified_at, reward_days} | null, friends:[…with emails…], balance:{pending_minor,
  available_minor}, ledger:[latest 50], withdrawals:[latest 20], extension_expires_at}` | `user_not_found`.

## 5. App flows

### Capture
- `src/app/r/[code]/route.ts` (GET): valid format → `gx_ref` cookie (60 days, httpOnly, sameSite lax, secure on
  https) and a 307 to `/signup?ref=CODE`; invalid → 307 to `/signup`. `/r/` is added to robots `PRIVATE_PATHS`.
- `src/proxy.ts`: one more matcher object AFTER the AI-crawler one (tests/ai-crawlers.test.ts reads the first):
  `{ source: "/((?!_next/|api/|.*\\.[a-zA-Z0-9]{2,5}$).*)", has: [{ type: "query", key: "ref" }] }`. A valid `ref`
  sets `gx_ref` on the response (session pages keep `updateSession`). Public pages stay static otherwise.
- `gx_seen` (httpOnly, 1 year): up to 5 `referral_seen_token(user id)` values of accounts signed in on this browser,
  added in `updateSession` (every session page) from the verified claims. Read at attach time and passed as
  `p_device`.

### Sign-up
- `/signup` reads `?ref` or `gx_ref`, checks it with `referral_lookup` (only when `referralsAvailable()`), and passes
  a valid code to the form. With a valid code the subtitle names the 21-day trial (constants only, no digit literal
  before "-day Premium trial": tests/trial-length.test.ts).
- `AuthForm` (signup mode, only when referrals are available): optional `<Field id="referral_code">` labelled
  "Referral code (optional)", value echoed through `AuthState.referralCode` (React 19 form reset), error in
  `fieldErrors.referral_code`. A client `ReferralCodeProvider` (src/components/auth/referral-code.tsx) shares the
  value with the Google form, which posts it as a hidden `referral_code` input (only on /signup).
- `signupAction`: a non-empty code must pass `normalizeReferralCode` and `lookupReferralCode` (`not_found` → field
  error "We couldn't find that code. Check it, or leave the box empty."; `unavailable` → ignored). The code goes to
  `signUp({ options: { data: { growx_referral_code: code } } })`. It is attached later, at the first activation.
- `googleAction`: when the form has a `referral_code` field: a valid code sets `gx_ref`; an empty one deletes it.
  Without the field (the /login page) the cookie is left alone.

### First activation (`ensureAutoTrial(user, { referralCode?, device? })`)
- Code source: `user.user_metadata.growx_referral_code` when the user has an `email` identity (a Google takeover of
  an unconfirmed account drops that identity, so a planted code is ignored), else `opts.referralCode`.
- With a code: `referral_start_trial(user, TRIAL_DAYS, REFERRAL.friendTrialDays, code, device)`; `not_installed` →
  plain `start_account_trial`. Without: unchanged.
- `/auth/callback`: Google flow passes `gx_ref` only when `isNewOAuthUser`; every route that sees `started` deletes
  `gx_ref`. `/auth/confirm`, `loginAction` and `signupAction` pass `device` from `gx_seen`.

### Late entry
Dashboard form (shown when `late_entry.open`), pre-filled from `gx_ref`, server action `applyReferralCodeAction` →
`referral_apply_code`. Messages per status; success deletes `gx_ref`.

### Verification
`POST /api/x-accounts` (Bearer caller, linked or already_linked) and `GET /api/entitlement` (Bearer caller with at
least one linked X account) call `verifyReferral()` inside `after()` so responses are not delayed. Errors are logged
and ignored.

### Commission
- NOWPayments: the database triggers; no app change.
- Freemius: `syncFreemiusLicense` pages through `retrievePayments` (50 per page, up to 10 pages) and, for this
  license and live payments (`environment !== 1`), calls `recordFreemiusCharge` for type `payment` with gross > 0
  (`charge_ref = fs:<payment id>`, `charged_at = created`) BEFORE the reversals, then `recordFreemiusReversal` for
  refunds/chargebacks (`reversal_ref = fs:<id>`, `charge_ref = fs:<bound_payment_id>`). Never fails the sync.

### Entitlement
`loadEntitlement` also reads `premium_extensions` (user-scoped, `COLUMNS.premium_extensions = "expires_at"`; a read
error grants nothing and is logged, like gifts). `resolveEntitlement(input.extension)`: after gifts, bonus days win
when they end later than the current answer (or the answer is FREE); reported as PRO_YEARLY when 90 days or more
remain, else PRO_MONTHLY, source `subscription`, and `bonus: { expiresAt, effective }` (new field, ignored by the
extension's validator). Plan summary labels it "(bonus days)".

## 6. Dashboard UI

Two panels between Payments/Card billing and Account (Account stays last):
- **Refer friends**: one-line explainer; link `site.url/r/CODE` with Copy link and Share on X (an
  `https://x.com/intent/post?text=…&url=…` draft, never auto-posted); the code with Copy and "Change code" (once,
  confirm dialog); stats (signed up, verified, days earned of 90, commission earned); friends list with statuses
  (Signed up: waiting for the X link and the first autopilot run / Verified, +N days / Not counted: X account used
  before / Canceled) and commission per friend; "You joined with code X" when referred; the late-entry box; a
  lifetime note.
- **Balance**: Pending and Available; when commission becomes available; Buy Monthly / Buy Yearly with balance
  (enabled only when Available covers the price; confirm step); the withdrawal form (amount, network pills, address,
  confirm; "Network fees are on us"; new addresses wait 24 hours); the open request with Cancel; history (Pending,
  Paid with an explorer link, Rejected with the reason, Canceled) and recent ledger lines.

Server actions in `src/app/dashboard/referral-actions.ts` return `FormState` and call `revalidatePath('/dashboard')`.
Missing migration (`not_installed`) hides both panels; other errors show "Referral details could not be loaded right
now." inside the panel.

## 7. Admin

- Tabs: Referrals and Withdrawals (9 tabs). The Withdrawals tab shows the pending count.
- `/admin/withdrawals`: status tabs with counts, table with user, amount, network, address (copy), requested, hold,
  flags; Approve (transaction hash, checked per network) and Reject (reason), each with an explicit confirm.
- `/admin/referrals`: stats, top referrers, searchable referrals list with Cancel (reason), and the latest issues.
- Overview: a pending-withdrawals card and a warning notice when any wait.
- User page: "Referrals and balance" panel (`admin_user_referrals`).
- Audit log: withdrawal decisions and referral cancellations.
- API: `POST /api/admin/withdrawals/[id]` `{action:'approve', txHash}` | `{action:'reject', reason}`;
  `POST /api/admin/referrals/[id]` `{action:'cancel', reason}` (id = the friend's user id).

## 8. Copy and legal
- Terms: new "7. Referral program" (later sections renumbered); §6 keeps "network fees are your responsibility" for
  purchases and points to §7 for payouts.
- Privacy: referral records, balance ledger, payout requests (receiving address and transaction), the `gx_ref` and
  `gx_seen` cookies; the old "wallet details are never requested or stored" line is replaced (private keys and seed
  phrases are still never requested).
- Refund policy: refunds reverse referral commission; Premium bought with balance is final.
- FAQ: a "Referral program" group.
- No em or en dashes; honesty lines unchanged; no promises of growth or income.
