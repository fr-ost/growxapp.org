# Card payments: Freemius

GrowX takes card payments through **Freemius**, which acts as the reseller and **merchant of record**: Freemius sells
the purchase, charges the card, handles sales tax/VAT and issues the invoice. Crypto (NOWPayments) stays available next
to it. Both providers feed the same billing core, so Premium, the Chrome extension, slots, the early bird and the admin
console work the same whatever the payment method.

| | Card (Freemius) | Crypto (NOWPayments) |
|---|---|---|
| Monthly $2.99 / Yearly $19.99 | Renews automatically until canceled | Prepaid 30 / 365 days, never renews |
| Lifetime $59.99 (early bird $29.99, first 100) | One-time | One-time |
| Extra X account slot $0.99 (max 10 per account) | Not sold by card (Freemius's minimum order is $2.99) | One-time |
| Invoice | Issued by Freemius (Card billing on the dashboard) | Issued by GrowX (`/invoices/...`) |
| Early-bird count | One shared count of 100 across card and crypto | (same) |

## Freemius product and plans

Product **GrowX, id 46819** (SaaS). Plan ids are public identifiers, the same in sandbox and live mode, kept in
[`src/config/freemius.ts`](../src/config/freemius.ts):

| GrowX product | Freemius plan | Plan id | Pricing id | Price |
|---|---|---|---|---|
| `PRO_MONTHLY` | Premium Monthly | 83159 | 125961 | $2.99 / month |
| `PRO_YEARLY` | Premium Yearly | 83154 | 125956 | $19.99 / year |
| `PRO_LIFETIME` | Premium Lifetime | 83158 | 125960 | $59.99 once |
| `PRO_LIFETIME_EARLY` | Premium Lifetime Early Bird | 83174 | 125980 | $29.99 once |
| `X_ACCOUNT_SLOT` | (not sold by card) | | | crypto only: Freemius's minimum order is $2.99 |

A product without a plan id cannot be bought by card (crypto still works). While the early bird runs, Lifetime by card
is the early-bird plan, so card and crypto buyers pay the same $29.99 and share one count of 100. The Freemius plan
"Extra X Account Slot" (83175, $2.99) exists but is deliberately not used: a purchase of it would be logged as
`freemius_unmapped_plan` and grant nothing, so delete or hide it in Freemius. To add a plan later, put its plan and
pricing id in `FREEMIUS_PLANS` (no database change).

## Changing a price

The website shows the prices in [`src/config/pricing.ts`](../src/config/pricing.ts) and charges them for crypto and for
Premium bought with a referral balance. Freemius charges cards at the price set on its own plan, so a price change is
always two steps:

1. **Website:** change the price in `src/config/pricing.ts`, deploy, and check /pricing.
2. **Freemius dashboard** (GrowX, Plans): edit the price of the **existing** plan. Do not make a new plan: a purchase is
   recognised by its plan id, and an unknown plan grants nothing (`freemius_unmapped_plan`).
3. Check the public checkout, `https://checkout.freemius.com/product/46819/plan/<plan id>/`, shows the new price.

For a higher price do the website first, for a lower price do Freemius first: then nobody is charged more than the page
they came from showed. Purchases made in between still work, because card payments are matched by plan, not by amount,
and are stored with what Freemius charged. A crypto order keeps the price it was created with.

People who already pay yearly by card: GrowX's terms at Freemius promise at least 30 days' notice before a renewal price
goes up. Keep their renewals at the old price unless that notice is sent.

## How a card purchase works

1. **Checkout** (`POST /api/billing/card/checkout { product }`): the server creates the order first with
   `create_checkout_order(provider 'freemius')`, so card orders follow the crypto rules (early-bird reservation and its
   shared count, the 10 slot limit and 3 open slot orders, one renewing card subscription, lifetime already owned).
   Then it creates a Freemius checkout for the plan, **locked to the account's email** (`readonly_user`), in USD.
2. **Pay**: the Freemius overlay opens on the page (`@freemius/checkout`, loaded on click; the CSP allows the
   `https://checkout.freemius.com` frame). If the overlay cannot open, the hosted Freemius page is used.
3. **Confirm**: after a purchase, the license id goes to `POST /api/billing/card/confirm`; the hosted page returns to
   `GET /api/billing/card/redirect` (signed by Freemius, checked against the public URL); the order status page polls
   and catches up; and Freemius webhooks arrive at `POST /api/webhooks/freemius`. All four call the same function.
4. **Sync** ([`src/lib/billing/freemius/sync.ts`](../src/lib/billing/freemius/sync.ts)): the purchase and license are
   **re-fetched from Freemius** by license id (a request body is never trusted), then:
   - `freemius_bind_order()` ties the license to the buyer's order: an order already carrying it, else the buyer's
     oldest open card order for that product, else a new order (so a paid purchase is never lost). The buyer is found
     by the license's payment, else by the email the checkout was locked to.
   - `billing_apply('payment')` once per license: fulfils lifetime and the early bird (claims a spot). The amount is the
     subscription's initial amount for monthly and yearly. A lifetime license has no subscription, so the SDK's
     `initialAmount` is null: its amount is the license's first live charge in payments.json (pre-tax `gross`). Until
     21 Dec 2026 lifetime payments were stored as $0 (and the admin revenue left them out); every sync of a lifetime
     license now fills a 0 through `freemius_fill_payment_amount()` (only ever fills a 0, never overwrites). An admin can
     run that sync for one payment with **Re-sync from Freemius** on /admin/payments (audited as `freemius_resync`).
   - `billing_apply('subscription_sync')` for monthly/yearly: active until the license expiration,
     `cancel_at_period_end` from the cancel flag, canceled once expired, monthly/yearly plan changes follow.
   - one `billing_apply('adjustment')` per refund or chargeback Freemius recorded on the license: a full refund or a
     chargeback ends access (the same rule as crypto).
5. **Sandbox safety**: a sandbox license (test card) counts only while the site is in sandbox mode; a live purchase
   always counts.

Database: migration `20261202073931_freemius_provider.sql` (applied to production on 2026-12-02, verified
byte-for-byte), plus `20261221180820_freemius_lifetime_amount.sql` (lifetime amounts, applied 2026-12-21, verified
byte-for-byte; tests in `tests/freemius-db.test.ts` and `tests/billing-concurrency.test.ts`).

## Environment variables (Vercel)

| Variable | Value |
|---|---|
| `FREEMIUS_PRODUCT_ID` | `46819` |
| `FREEMIUS_PUBLIC_KEY` | `pk_...` (Settings, API & Keys) |
| `FREEMIUS_SECRET_KEY` | `sk_...` server only |
| `FREEMIUS_API_KEY` | API token, server only |
| `FREEMIUS_SANDBOX` | `true` while testing; `false` at go-live |
| `BILLING_LIVE_APPROVED` | must be `true` for live card payments (same flag as crypto) |

Never put the secret key or API token in the repository or in a `NEXT_PUBLIC_` variable. If a key is ever exposed and
you decide to rotate it, regenerate it in the Freemius dashboard (Settings, API & Keys) and update Vercel.

## Freemius dashboard setup

1. **Webhooks** (Webhooks, Listeners, Add Webhook): add `https://www.growxapp.org/api/webhooks/freemius` and subscribe to the
   license events (`license.created`, `license.updated`, `license.extended`, `license.shortened`, `license.cancelled`,
   `license.expired`, `license.plan.changed`, `license.quota.changed`, `license.deleted`), the subscription events
   (`subscription.created`, `subscription.cancelled`, `subscription.renewal.failed`, `subscription.renewal.failed.last`)
   and the payment events (`payment.created`, `payment.refund` and the dispute events). Events sent before the URL is
   active are not re-sent: use the dashboard's resend.
2. **Checkout redirect** (Plans, Customization tab): turn on "Redirect Checkout to a custom URL" and enter exactly
   `https://www.growxapp.org/api/billing/card/redirect` (with `www`, no trailing slash). Freemius signs this URL, so a
   URL the server redirects (for example `growxapp.org` to `www`) fails the signature check. It covers the hosted
   Freemius page; the on-page overlay confirms purchases through its own callback.
3. **Plans**: delete or hide the unused "Extra X Account Slot" plan (83175) so nobody can buy it at Freemius. When the
   early bird sells out or is turned off, hide the early-bird plan (83174) as well: a purchase of it after the spots are
   gone is flagged `refund_required` and must be refunded.

## Who sees card checkout

- `FREEMIUS_SANDBOX` not `false`: only **administrators** (the `admins` table) see and can use card checkout; the
  checkout page says "Test mode". Public pages keep their crypto-only wording.
- Live (`FREEMIUS_SANDBOX=false` and `BILLING_LIVE_APPROVED=true`): everyone. The public wording (pricing, plans
  table, FAQ, footer, terms, privacy, refund policy, comparisons, llms.txt) switches to "card or crypto" at the same
  build through `NEXT_PUBLIC_CARD_PAYMENTS`, set by `next.config.ts` from these settings
  ([`src/config/payment-copy.ts`](../src/config/payment-copy.ts)). Env changes need a redeploy on Vercel anyway.

## Go-live checklist

1. Plans: monthly, yearly, lifetime and early bird are in `src/config/freemius.ts`; delete or hide the slot plan (83175).
2. Set all `FREEMIUS_*` variables in Vercel (Production), with the keys from Settings, API & Keys.
3. Set the webhook and checkout-redirect URLs (above). Deploy with `FREEMIUS_SANDBOX=true`.
4. As an administrator, buy each product in sandbox with Freemius's test cards: monthly, yearly, lifetime, early bird.
   Check the order page turns to "Payment confirmed", the dashboard shows Premium, Card billing shows the
   subscription and invoices, cancel renewal works, and a refund in the Freemius dashboard removes access.
5. Set `FREEMIUS_SANDBOX=false` (with `BILLING_LIVE_APPROVED=true`) and redeploy.

## Operations

- Logs: `freemius_license_synced`, `freemius_bind_failed` (`user_not_found`, `conflict`), `freemius_unmapped_plan`,
  `freemius_sandbox_license_ignored`, `freemius_license_deleted`, `freemius_webhook_*`, `freemius_checkout_failed`.
- A `refund_required` order (early bird bought after the spots were gone, or a product/currency mismatch): refund it
  in the Freemius dashboard.
- A deleted license keeps access already granted until a refund or chargeback is recorded.
- A deleted GrowX account (docs/ADMIN.md, "Deleting an account"): its order and payment stay without an account, and the
  sync answers `account_deleted`. Refunds and chargebacks are still recorded and commission is still taken back; nothing is
  granted or credited. `freemius_deleted_account_renews` in the logs means that its card plan is still running: cancel it
  in Freemius, because someone without an account is being charged.

## Where the code lives

| Concern | File |
| --- | --- |
| Freemius SDK client (keys, sandbox flag) | `src/lib/billing/freemius/client.ts` |
| Plan map (product to Freemius plan) | `src/config/freemius.ts` |
| Status and settings (`freemiusStatus`, `cardPaymentsLive`) | `src/lib/billing/config.ts` |
| Who may pay by card (sandbox: administrators only) | `src/lib/billing/freemius/access.ts` |
| Checkout creation | `src/lib/billing/freemius/checkout.ts`, `src/app/api/billing/card/checkout/route.ts` |
| Purchase sync (confirm, redirect, order poll, webhooks) | `src/lib/billing/freemius/sync.ts` |
| Webhook listener | `src/lib/billing/freemius/webhook.ts`, `src/app/api/webhooks/freemius/route.ts` |
| Customer portal (Card billing on the dashboard) | `src/lib/billing/freemius/portal.ts`, `src/components/billing/card-billing.tsx` |
| Pay-by-card button (overlay, hosted fallback) | `src/components/billing/start-card-checkout.tsx` |
| Public payment wording switch | `src/config/card-live.ts`, `src/config/payment-copy.ts`, `next.config.ts` |
| Database (orders, binding, billing_apply) | `supabase/migrations/20261202073931_freemius_provider.sql` |
| Premium resolution (unchanged, provider-neutral) | `src/lib/entitlement/resolve.ts` |

Tests: `tests/freemius-db.test.ts` (real migrations), `tests/freemius-sync.test.ts`, `tests/freemius-routes.test.ts`,
`tests/freemius-copy.test.ts`, the Freemius race in `tests/billing-concurrency.test.ts`.
