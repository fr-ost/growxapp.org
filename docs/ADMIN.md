# Admin console: users, gifts, payments, X accounts, Early Bird, audit log

## Console (users, account controls, payments, audit log)

Migration: `supabase/migrations/20261121052111_admin_console.sql`. **Applied to production on 2026-11-21** (version `20261121052111`). It is additive: one append-only table (`admin_actions`) and four functions (`admin_list_users`, `admin_stats`, `admin_revoke_sessions`, `admin_log_action`), executable by the website server (service_role) only. No existing table, row or function changed. On a database without it (a fresh project or a new branch), the new pages show "could not be loaded", the account controls refuse with `console_not_installed` (nothing is changed), and `/api/health` lists `admin_actions` as missing.

The referral migration (`20261205072121_referrals.sql`, docs/REFERRALS.md section 3) re-creates `admin_list_users` with a `bonus_active` flag (bonus days in force count as Premium in the directory and its filters; a trial wins) and `admin_log_action` with the withdrawal actions, which are audited even after the account is deleted.

Pages (admins only; everyone else gets a 404). Every page has the same section tabs: Overview, Users, Gifts, Payments, X accounts, Early bird, Referrals, Withdrawals, Audit log (the Referrals and Withdrawals pages are described under "Referrals and withdrawals" below).
* `/admin`: overview (users, new sign-ups, paid Premium, lifetime, gifts, trials, net and 30-day revenue, refunds to make, unconfirmed emails, suspended accounts, linked X accounts, active sessions, 14-day sign-up chart), newest users (with their country) and recent admin actions.
* `/admin/users`: search by email (contains), exact user id or linked X username; filters (premium, trial, free, has paid, gift, unconfirmed, suspended, admins); newest first, 25 per page. A Country column shows each user's country (see "Country" below). **Export emails (CSV)** downloads the users of the current search and filter, from all pages (`GET /api/admin/users/export?q=&filter=`): email, plan, whether the address is confirmed, and the day they joined. It changes nothing, so it is not in the audit log. Do not use the file as a newsletter list: it holds every user, and the newsletter may go only to people who ticked the box for it. **Newsletter list (CSV)**, above the list while no search or filter is on, has just those people; the rules for sending are in [`EMAIL_MARKETING.md`](EMAIL_MARKETING.md); what we promise people is under "Emails from GrowX" on /privacy.
* `/admin/users/:id`: everything about one account: sign-in details, country (and when it was last seen), effective plan (same entitlement logic as the extension), trial, subscriptions, payments (with invoice links), checkout orders, slot grants, gifts (grant, extend, revoke), linked X accounts (change, unlink, history), active sessions, and that user's admin history.
* `/admin/gifts`: give Premium or extra X account slots, side by side, plus a summary (Premium gifts running, slot gifts active, revoked, logged changes) whose cards open the gift history.
* `/admin/gifts/history`: one tab per kind, each with a count: **Premium gifts** (running and expired; extend or revoke), **Slot gifts** (active; revoke), **Revoked** (Premium and slot gifts, newest first, with who revoked and why) and **Activity log** (every grant, extend and revoke). Filter by recipient email. Links: `?tab=premium|slots|revoked|activity` and `&q=<email part>`.
* `/admin/payments`: all payments with a status filter, orders that need a manual refund (`refund_required`), open checkouts, and the invoices GrowX issues for crypto payments (Freemius invoices card payments itself, as merchant of record). Read-only, except **Re-sync from Freemius** on a card payment whose amount is missing: it re-reads that license from Freemius through the normal sync (`POST /api/admin/payments/freemius-sync`, audited as `freemius_resync`) and never takes an amount or status from the admin.
* `/admin/x-accounts`: find a user by email and correct (change) or unlink their linked X usernames, with that user's binding history. Audited.
* `/admin/early-bird`: the Lifetime Early Bird offer (on/off, remaining, campaign allocation), its inventory history and recent early-bird purchases.
* `/admin/audit`: one timeline of every admin change: account controls, deleted accounts, Premium gifts, slot gifts, X-account corrections and early-bird edits.

Account controls (`POST /api/admin/users/:id/actions`; reason required, explicit confirmation, logged in `admin_actions` with the admin, time, reason and details):
* **Sign out everywhere**: deletes the user's Supabase Auth sessions (and so their refresh tokens) and active-session slots; the website and the extension are signed out. The user can sign in again. If the database refuses to touch `auth.sessions`, the action reports `auth_sessions_denied`.
* **Suspend / lift suspension**: Supabase Auth ban (`ban_duration`), plus sign-out everywhere. Paid access, payments and all records are kept.
* **Confirm email**, **send password reset** (the same email as "Forgot password"), **change email** (to a confirmed address no other account uses; the old and new address are logged).
  * The reset email sent from here works only with the recommended *Reset password* template in `docs/GO_LIVE.md` (`/auth/confirm?token_hash=…`). The server sends it without a browser, so a link built from Supabase's default template carries its tokens after `#`. The site cannot read those, and the link ends on "That sign-in link is invalid". "Forgot password" on the site works with either template.
* Not on your own account. Against another admin only "lift suspension" and "confirm email" are allowed (remove them from `public.admins` first).

**Delete account** is on the same panel, with its own rules: see "Deleting an account" below.

Deliberately not available: creating payments or marking orders as paid, editing subscriptions or trials, and granting X-account slots without a payment. To give Premium, use a gift.

## Deleting an account
Migration: `supabase/migrations/20261230120000_admin_delete_user.sql`. **Not applied to production yet** (written on
2026-12-30; it needs the owner's go-ahead, see docs/SUPABASE_PRODUCTION.md). Until then the user page says that deleting
accounts "is not switched on yet" and the API answers `503 not_installed`; everything else works as before.

How: `/admin/users/:id`, Controls, **Delete account…**. Pick a reason (the user asked for it, duplicate account, spam or
abuse), type the account's email address, press **Delete forever**. It cannot be undone. When a user asks, check that the
request came from the account's own email address: anyone can write an email that names someone else's account.
API: `POST /api/admin/users/:id/delete` with `{email, reason}`. The work is one database transaction
(`admin_delete_user`): all of it happens, or nothing does. Never delete a user in the Supabase dashboard instead: that
skips the checks and the clean-up below. (For an account with payments or checkouts the database refuses it anyway.)

What must be done first. The page lists what still stands in the way, and the database refuses until it is done:
* **A monthly or yearly card plan that still renews.** Cancel it in the Freemius dashboard, or ask the user to cancel it
  under Card billing on their dashboard. Otherwise the card of someone without an account would be charged again. A plan
  with a failed renewal counts until 30 days after its paid time ended, because Freemius tries again.
* **An open withdrawal request.** Pay or reject it (Withdrawals tab).
* **An open checkout or a crypto payment on its way.** An unused checkout closes after an hour; a stuck payment counts for
  a day.
* Your own account and other administrators can never be deleted here. Remove an administrator from `public.admins` first.

Read before you confirm (the form warns about these, but does not refuse): an order marked as needing a refund (pay it back
first: afterwards the order no longer shows whose it was), a referral balance that would be lost (Terms 7.13: ask the user
to withdraw it first), a paid plan that ends without a refund, and a suspended account (after the deletion the same person
can sign up again; to keep someone out, leave the account suspended).

| Deleted | Kept |
|---|---|
| Sign-in, email address, sessions, Google link, half-finished sign-ins | Payments where money arrived, and their orders, for accounting: without the account and the email |
| Profile, X username, country, newsletter choice | Commission, balance and payout records, for accounting. A payout record keeps its receiving address, transaction hash and what was typed when it was rejected |
| Plan, trial, gifts and gifted or bought X account slots | The X username that used the free trial and its dates, without the account: it cannot start another trial and does not count as a new friend for a referral |
| Linked X accounts and their whole history | The referral code, so nobody else can take it |
| Checkouts and payment attempts that never brought money | Audit and history entries, with the old internal id but without typed reasons and email addresses |

The deletion itself is in the audit log: who did it, when, one of the three reasons, and how many payments and orders were
kept. It never names the person. In the lists, the payments, orders, gifts and requests of the account say "(deleted
account)", and an invoice is billed to "(deleted account)".

By hand, outside GrowX:
* **Resend**: remove the address from the newsletter contacts.
* **Freemius and NOWPayments** keep their own payment records, with the email the buyer gave them.
* **Supabase backups**: the project is on the free plan, which has none. On a paid plan the daily backups still hold a
  deleted account until they expire (7 days on Pro). A backup you restore brings deleted accounts back: delete them again.
* **Supabase's auth audit log** (`auth.audit_log_entries`) is empty in this project. If you ever turn on writing it to the
  database, its rows hold email addresses: add it to the function.
* **Google Analytics** keeps the feature usage people chose to share. It holds a scrambled id, never an email.

Afterwards:
* The website and the extension are signed out: the next request finds no account. The same email can sign up again as a
  new account. It sees nothing of the old one. The X usernames are free to link again.
* A late refund or chargeback is still recorded on the kept payment, and takes back the commission somebody earned from it.
* Two log events need a person: `freemius_deleted_account_renews` (a card plan of a deleted account is still running: cancel
  it in Freemius) and `nowpayments_payment_needs_review` (crypto arrived for an order whose account is gone: send it back).
  `admin_delete_user_failed` holds the database error code of a deletion that did not happen.

## Premium gifts and Early Bird (applied 2026-10-16)

Pages: `/admin/gifts` (give a gift), `/admin/gifts/history` (extend, revoke, history) and `/admin/early-bird` (signed-in administrators only; everyone else gets a 404). Migration: `supabase/migrations/20261016165539_admin_gifts_early_bird.sql`. **Applied to production on 2026-10-16** and verified (RLS on all new tables, admin functions service-role only, early bird unchanged: enabled, 100 remaining, 0 sold). The owner account was added to `public.admins`.

## Who is an administrator
* A user is an admin only if their auth user id is in `public.admins`. No API role can write that table: add or remove admins in the **Supabase SQL Editor**:
  ```sql
  insert into public.admins (user_id, note)
  select id, 'owner' from auth.users where email = 'you@example.com';
  -- remove: delete from public.admins where user_id = '<id>';
  ```
* Every admin page and API (`/api/admin/*`) checks the **verified session** user against `public.admins` on the server, requires an active session (single-login), a confirmed email and, for writes, a same-origin request. Every admin database function checks `public.admins` again (`not_admin`), and those functions are executable by the server's service role only. Client-side flags, hidden controls or ids in request bodies are never trusted (bodies are strict: unknown fields are rejected; the admin id always comes from the session).

## Premium gifts
* Stored in `premium_gifts` (recipient, admin, duration, start, expiry, status, reason) with an append-only audit log `premium_gift_events` (grant / extend / revoke, admin, previous and new expiry, reason, time).
* Durations: 7 days, 30 days, 90 days, 1 year, Lifetime. Expiry is computed by the database (`now()`); lifetime has no expiry.
* One running gift per user (granting again answers "extend it instead"). **Extend** adds time from the later of now and the current expiry (an expired gift restarts from now) or makes it lifetime. **Revoke** ends it at once.
* A gift is **not** a payment: nothing is written to `payments`, `checkout_orders` or `subscriptions`, and no NOWPayments call is made.
* Entitlement (`/api/entitlement`, the dashboard, the extension): paid and trial access is computed exactly as before; a valid gift becomes the effective plan (reported as `PRO_MONTHLY` for 7/30 days, `PRO_YEARLY` for 90 days/1 year, `PRO_LIFETIME` for lifetime, with `source: "subscription"` and `gift.effective: true`, because the extension accepts only those values) only when it keeps Premium **longer** (ties go to the paid plan). So revoking or expiring a gift can never remove purchased access, and a paid lifetime stays `PRO_LIFETIME`.
* Recipients can read their own gift's dates and status (RLS), never the internal reason or the admin.

## Gifted X account slots (applied 2026-11-28)
* Page: `/admin/gifts` ("Gift extra X account slots"). Find a user by email, pick 1 to 20 slots
  (quick picks 1, 2, 3, 5, 10), add an optional internal reason, confirm. Revoke from the Slot gifts tab of
  `/admin/gifts/history`. API:
  `POST /api/admin/slot-gifts` and `POST /api/admin/slot-gifts/:id` (`{action: "revoke"}`), admin only, audited.
* Migration: `supabase/migrations/20261128191234_admin_slot_gifts.sql`. **Applied to production on 2026-11-28** (recorded as
  version 20261128191234) and verified: RLS on both tables, no browser-role access, admin functions service-role only,
  allowed slots unchanged for everyone (no gifts yet). If the tables were ever missing, the section shows a notice and
  gifted slots read as 0.
* Gifted slots also raise the device limit, because `session_device_limit()` is the X account slot count (2 devices
  plus 1 per extra slot, purchased or gifted).
* Stored in `account_slot_gifts` (recipient, admin, slots, status, reason) with an append-only log
  `account_slot_gift_events` (grant / revoke, admin, slots, reason, time). Several gifts per user can be active; they add up.
* Capacity: `x_account_allowed_slots()` = 2 included + active purchased slots + active gifted slots. `register_x_account`
  uses it under the same per-user lock, so a gift takes effect for the very next link.
* A slot gift is **not** a payment and is kept apart from purchased slots (`account_slot_grants`): nothing is written to
  `payments` or `checkout_orders`, revoking a gift never touches a purchased slot, and a refund never touches a gift.
* Revoking lowers the limit for **new** links only. X accounts already linked stay linked (bindings are permanent;
  only an audited support release ends one), as after a refunded purchased slot.
* Recipients see their gifted slots on the account page ("Extra gifted") and in `/api/entitlement`
  (`giftedExtraSlots`), never the internal reason or the admin.

## Lifetime Early Bird
* Prices (fixed in `src/config/pricing.ts`): regular Lifetime **$59.99**, Early Bird **$29.99**, one-time. Initial campaign allocation: **100** successful Early Bird purchases. ($0.99 is not a lifetime price; it is only the X-account slot add-on.)
* Settings (`early_bird_settings`, one row): `enabled`, `sales_cap`, `campaign_allocation`. **Remaining = sales_cap - successful sales.** Successful sales are the rows of `early_adopter_slots`, created only by `billing_apply` for a verified, finished NOWPayments payment of a `PRO_LIFETIME_EARLY` order, once per payment.
* Editing "remaining" sets `sales_cap = sales + remaining` (0 is allowed). It never resets or edits sales, orders or entitlements. It cannot exceed the campaign allocation; raising the allocation is a separate, explicit action that requires a reason. Every change is audited in `early_bird_events` (admin, time, previous/new remaining, enabled, allocation, sales at the time, reason). Stale edits (someone changed it meanwhile) are refused.
* Checkout (server decides): while enabled and spots remain after open reservations, a Lifetime checkout becomes a $29.99 `PRO_LIFETIME_EARLY` order holding a 1-hour reservation; otherwise it is a regular $59.99 `PRO_LIFETIME` order. The browser can only ask for `PRO_LIFETIME`; the database refuses discounted orders when disabled (`early_disabled`) or sold out.
* Reservations and payments: an **unexpired** reservation keeps its $29.99 price and spot even if an admin then lowers the count or disables the offer. A **late** payment (reservation expired) is honoured only while the offer is enabled and spots remain; otherwise the order becomes `refund_required` (refund it manually). Pending, confirming, partially paid, failed and expired payments never use a spot; failed/expired orders release their reservation. Duplicate callbacks are ignored (idempotent events, one slot per payment). A refunded Early Bird sale revokes that buyer's access but still counts as a sale (spots are not recycled automatically; raise "remaining" if you want to offer it again).
* All inventory decisions (reservations, payment fulfilment, admin edits) run under one database lock, so concurrent checkouts cannot oversell (tested with simultaneous connections).
* The public pricing page shows the database's numbers only: "N of T spots left" where N = remaining (set by an admin) and T = the campaign allocation (100). When disabled or at 0 it shows the regular price.

## Referrals and withdrawals
* Migration: `supabase/migrations/20261205072121_referrals.sql` (new tables and functions plus the changes to existing objects its header lists, among them `admin_list_users` and `admin_log_action`). **Applied to production on 2026-12-05** (version `20261205072121`, through the route in docs/REFERRALS.md section 1). On a database without it, every referral surface hides itself (PostgREST `PGRST202` / `PGRST205`) and `/api/health` answers 503 listing `premium_extensions` as missing, as described above for earlier migrations. Full design: docs/REFERRALS.md. A second migration, `20261224032650_affiliate_commission_only.sql` (applied to production on 2026-12-24), makes the program commission only (no Premium days for new referrals); it changes no admin function.
* Tabs: **Referrals** and **Withdrawals** join the section tabs (9 in total). The Withdrawals tab and the overview show the number of open requests (pending plus processing); the site sends no emails.
* `/admin/withdrawals`: status tabs (All, Open, Pending, Processing, Paid, Rejected, Canceled). **Start payout** (refused during the 24-hour hold on a new address) moves a request to processing; only then does the page show the full address and amount to send by hand, and the user can no longer cancel. **Mark paid** needs the transaction hash (validated per network). **Release** returns a processing request to pending when no funds were sent. **Reject** (reason; for a processing request confirm "No funds were sent") returns the amount to the user's balance. **Record as paid** books a rejected-after-start request whose funds were sent after all (debits the amount again; the balance may go negative). Admins cannot start, approve or correct their own request. Flags: negative balance, suspended, shared address, new address, new account, burst, inactive friends.
* `/admin/referrals`: stats ("Premium days given" counts the old program only), top referrers with fraud flags, a searchable referrals list with **Cancel** (reason required: reverses all of that friend's commission and takes back Premium days the referral brought under the old program from the referrer's remaining bonus), and the latest referral issues. Shows a notice while crypto runs in sandbox mode (sandbox payments never earn commission).
* User page: a "Referrals and balance" panel (codes, referred by, friends, balance, ledger, withdrawals, bonus days and their history). The plan source reads "Bonus days" when bonus days are what keeps the account on Premium.
* Audit log: withdrawal start, release, paid, reject and correct, and referral cancellations (`admin_log_action`).
* Deletion: ledger, commission and payout records are kept. Ask the user to withdraw an available balance of at least $10 first: a balance left on a deleted account is forfeited (Terms 7.13). An open request blocks the deletion until it is paid or rejected ("Deleting an account" above). Do not start payouts for suspended accounts.

## Country (applied 2026-12-02)
* Shown next to every user: the Users table, the overview's newest users, and the user page (with when it was last
  seen). A flag and the English country name, or "Not recorded" until the user's next signed-in visit or extension
  check-in. Nothing was backfilled: accounts fill in as people come back.
* Source: Vercel's `x-vercel-ip-country` request header (the country of the connection, which Vercel looks up from the
  IP address). Trusted only on Vercel (`VERCEL=1`), which sets the header itself; unknown values (`XX`, and `T1` for
  Tor) are ignored.
* Recorded for signed-in users from protected pages and server actions (`requireUser`) and from `/api/entitlement`
  (the extension's check-in), after the response (`after()`), so it never slows down or fails a request. An unchanged
  country is written at most once every 6 hours per user (in memory per server instance, and again in the database);
  a new country is written right away.
* Stored: the two-letter code with first and last seen times, one row per user in `public.user_countries`, deleted with
  the account. Never the IP address, region or city. No browser role can read or write it: the server writes through
  `record_user_country()` (service role only) and the admin pages read it with the service role.
* Migration: `supabase/migrations/20261202214641_user_countries.sql`. **Applied to production on 2026-12-02** (version
  20261202214641) and verified: RLS on, only the service role can read the table or run the function, a call without a
  user is ignored and an unknown user gets `no_account`. `/api/health` checks the table and the function. If it were
  missing, every user would read "Not recorded" and `/api/health` would report it; nothing else breaks.
* The privacy policy lists it under "What the website collects".
