# API contract

All endpoints return JSON, `Cache-Control: no-store`. Errors: `{ "error": { "code": string, "message": string } }`.

## GET /api/entitlement

Returns the effective plan of the **authenticated caller**. There is no user-id parameter; query-string ids are ignored.

**Auth (one of):**
- `Authorization: Bearer <Supabase access token>` (extension; validated with `auth.getUser(token)` against Supabase Auth, then queried under that user's RLS).
- Website session cookie (browser).

**200**
```json
{
  "plan": "TRIAL",
  "isPremium": true,
  "expiresAt": "2026-10-23T12:00:00.000Z",
  "source": "trial",
  "paymentWarning": null,
  "trial": { "used": true, "active": true, "startedAt": "2026-10-09T12:00:00.000Z", "expiresAt": "2026-10-23T12:00:00.000Z" },
  "checkedAt": "2026-10-09T12:05:00.000Z",
  "linkedXAccounts": [{ "username": "MyMain", "normalizedUsername": "mymain" }],
  "baseAccountSlots": 2,
  "purchasedExtraSlots": 0,
  "giftedExtraSlots": 0,
  "allowedAccountSlots": 2,
  "usedAccountSlots": 1,
  "availableAccountSlots": 1
}
```
- `plan`: `FREE | TRIAL | PRO_MONTHLY | PRO_YEARLY | PRO_LIFETIME`. These are the only values the extension accepts; never add one without shipping the extension first (`tests/entitlement-contract.test.ts` mirrors its validator). An administrator gift is reported with one of them: lifetime → `PRO_LIFETIME`, 90 days / 1 year → `PRO_YEARLY`, 7 / 30 days → `PRO_MONTHLY`.
- `expiresAt`: `null` for `FREE` and `PRO_LIFETIME`.
- `source`: `none | trial | subscription` (a gift reports `subscription`; `gift.effective` tells them apart).
- `gift`: `null`, or `{ "lifetime": boolean, "expiresAt": ISO | null, "effective": boolean }` for the best currently valid gift (also when a paid plan is the effective source; `effective` is true when the gift is what `plan`/`expiresAt` describe). Overlap rule: paid/trial access is decided first exactly as before; a gift becomes the effective plan only when it keeps Premium longer (ties go to the paid plan). Revoking or expiring a gift never changes paid access. If gifts cannot be read, they grant nothing and the paid/trial answer is still returned.
- `paymentWarning`: `null`, or `{ "type": "past_due", "graceEndsAt": ISO }` while Premium is retained only because of the grace period (default 3 days for card subscriptions; `expiresAt` equals `graceEndsAt` then). After it passes the plan becomes `FREE`.
- `bonus` (referral program, docs/REFERRALS.md section 5.9): `null`, or `{ "startsAt": ISO, "expiresAt": ISO, "effective": boolean }` when the account has bonus days (Premium bought with the affiliate balance, or reward days from before the program became commission only) ending after now. Bonus days are used only when nothing else covers the account: while a plan, trial or gift is active they only move `expiresAt` to the bonus end (plan and source unchanged, `effective: false`); on an otherwise free account they report `PRO_YEARLY` (90 days or more left) or `PRO_MONTHLY`, source `subscription`, `effective: true`. A bonus segment that has not started yet grants nothing. The extension ignores unknown fields.
- `checkedAt` is server time; clients must not use their own clock to decide expiry.
- X account fields (added; every field above is unchanged). See [`X_ACCOUNTS.md`](X_ACCOUNTS.md).
  - `linkedXAccounts`: the X usernames this GrowX account has **permanently** linked (active bindings, oldest first). `username` keeps the case the user typed (without `@`); `normalizedUsername` is lower case, for comparisons.
  - `allowedAccountSlots = baseAccountSlots (2) + purchasedExtraSlots + giftedExtraSlots`, computed on the server. `purchasedExtraSlots` counts paid slots (not refunded or charged back); `giftedExtraSlots` counts slots an administrator gifted (not revoked). `giftedExtraSlots` was added on 28 Nov 2026; it is 0 when gifted slots cannot be read.
  - `usedAccountSlots` = number of linked usernames. It can exceed `allowedAccountSlots` after a slot was refunded or a gifted slot revoked: nothing is unlinked automatically.
  - `availableAccountSlots = max(0, allowed - used)`.
  - All seven are `null` when they could not be read right now (the plan is still returned). Treat `null` as "unknown", never as permission.
  - **Not a proof of identity:** these list usernames the user declared and confirmed. They do not prove which X account is signed in on x.com, and nothing here verifies ownership of the X account.

**Errors:** `401 unauthenticated`, `401 session_revoked` (signed in elsewhere; definitive), `503 session_check_unavailable`, `503 unavailable` (database error: *never* treated as Premium; clients should keep a cached value), `503 not_configured`.

**Rules implemented** (`src/lib/entitlement/resolve.ts`, covered by tests)
- Trial grants Premium only if `status='active'` and `started_at <= now < expires_at`.
- `past_due` grants only for recurring plans with a known `past_due_since`, within the provider's grace window (card 3 days by default, crypto 0). Lifetime is never affected.
- Subscription grants if `status='active'`; monthly/yearly additionally need a future `current_period_end` (missing/invalid fails closed); lifetime needs no end date and never expires.
- `canceled`, `expired`, `refunded`, unknown statuses/plans never grant.
- Highest valid plan wins: lifetime > yearly > monthly > trial.
- No rows (new user, missing profile) => `FREE`.

**Referral verification:** a Bearer call (only) of an account with at least one linked X account schedules the referral check after the response (`scheduleReferralVerify`); it never changes or delays the answer. This is a timing rule, not proof that the extension made the call (docs/REFERRALS.md section 1.4).

**CORS:** only exact origins in `ALLOWED_EXTENSION_ORIGINS` (`chrome-extension://<id>`) get `Access-Control-Allow-Origin`; no wildcard, no credentials. `OPTIONS` returns 204 for allowed origins and 403 otherwise.

**Not implemented:** rate limiting (use Vercel Firewall / WAF rules before launch).

## Trial activation (not an HTTP endpoint)
`startTrialAction` is a Next.js Server Action on `/dashboard`. It requires a verified session and a confirmed email, uses the session user id (never form input), and calls `public.start_trial` with the service role. The trial is tied to the account's first permanently linked X account (the server copies it into `x_profiles`, which `start_trial` reads, only while the account has never had a trial). Database constraints guarantee at most one trial per account and one per X username. It is intentionally **not** exposed to the extension yet.

## Billing endpoints (NOWPayments, live; see `BILLING.md`)
| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/billing/options` | public | availability only (crypto products, early-adopter state: `unavailable|available|temporarily_unavailable|sold_out`); no keys, ids or counts |
| `POST /api/billing/crypto/checkout` `{product}` | session, verified email, same-origin | creates an order + NOWPayments hosted invoice, returns `{orderId, invoiceUrl}`; the customer picks the coin on the invoice page |
| `GET /api/billing/orders/{id}` | session (own orders only) | status polling; never grants anything |
| `POST /api/webhooks/nowpayments` | `x-nowpayments-sig` | verified IPN only |

Errors never include provider payloads or secrets. These endpoints answer 503 `checkout_unavailable` while the provider is not configured.

## X accounts (see `X_ACCOUNTS.md`)
| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/x-accounts` | session cookie or extension Bearer token; active session | the caller's linked usernames, slot counts (same fields as entitlement, plus `linkedAt`), `extraSlotPrice` and `maxPurchasedExtraSlots` (10: the most extra slots one account can buy) |
| `POST /api/x-accounts` `{username, confirm: true}` | same; cookie calls must be same-origin | permanently links one username. `201 {status:"linked"}`, `200 {status:"already_linked"}` (idempotent), `400 confirmation_required`, `400 invalid_username`, `409 x_username_taken` ("This X username is already linked to another GrowX account."), `409 no_slot_available` (its message offers an extra slot, or says the account has bought the maximum of 10) |
| `PUT` / `PATCH` / `DELETE /api/x-accounts` | any | always `405 x_account_immutable`: there is no self-service change or removal |
| `POST /api/billing/card/checkout` `{product}` | session, verified email, same-origin | card payment through Freemius for `PRO_MONTHLY`, `PRO_YEARLY`, `PRO_LIFETIME` (the server applies the early bird) or `X_ACCOUNT_SLOT`: server-owned order, then a Freemius checkout locked to the account email. Returns `{orderId, checkout: {options, link, baseUrl}}`. `503 card_unavailable` when not configured, in sandbox for non-admins, or when the plan is not in Freemius; `409` order refusals (`already_subscribed`, `slot_limit_reached`, early-bird codes). See [`FREEMIUS.md`](FREEMIUS.md) |
| `POST /api/billing/card/confirm` `{licenseId}` | session, same-origin | re-syncs that license from Freemius; returns `{status:"ok", orderId}` only to the buyer, `202` otherwise |
| `GET /api/billing/card/redirect` | none (Freemius signature) | hosted-checkout return: verifies the signed query against the public URL, syncs, redirects to `/checkout/{order}` |
| `GET\|POST /api/billing/card/portal?action=...` | session (POST: same-origin) | Freemius customer portal of the signed-in user: `portal_data` (card subscriptions, payments, signed action URLs), cancel renewal, invoice PDF |
| `POST /api/webhooks/freemius` | Freemius `x-signature` (HMAC-SHA256) | license, subscription and payment events: each re-syncs the license it names; `500` makes Freemius retry |
| `POST /api/x-accounts/slots/checkout` `{}` | session, verified email, same-origin | one extra slot ($0.99, one-time): server-owned order + NOWPayments hosted invoice, returns `{orderId, invoiceUrl}`. The body must be empty. The slot is added only by a verified IPN. `409 slot_limit_reached` (no order) when the account has 10 paid slots, or paid slots plus open slot payments reach 10 (checked by the route, and by `create_checkout_order` in the database) |
