import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { productForFreemiusPlan } from "@/config/freemius";
import { getBillable, type BillableId } from "@/lib/billing/catalog";
import { applyBillingEffect } from "@/lib/billing/service";
import { recordFreemiusCharge, recordFreemiusReversal } from "@/lib/referrals/freemius";
import { freemiusSandbox, getFreemius } from "./client";
import { fetchFreemiusPayments, freemiusTime, type FreemiusPayment } from "./payments";

/** What syncing one Freemius license did. Never contains keys or personal data beyond ids. */
export type LicenseSync =
  | { status: "ok"; licenseId: string; orderId: string; userId: string; product: BillableId; results: Record<string, string> }
  | { status: "not_found" | "unmapped_plan" | "sandbox_ignored" | "user_not_found" | "conflict" | "invalid_request" | "account_deleted"; licenseId: string };

const RECURRING = new Set<BillableId>(["PRO_MONTHLY", "PRO_YEARLY"]);
const REVERSALS: Record<string, "refund" | "chargeback"> = { refund: "refund", chargeback: "chargeback", lost_dispute: "chargeback" };
const toMinor = (amount: number | null | undefined) => (typeof amount === "number" && Number.isFinite(amount) ? Math.max(0, Math.round(Math.abs(amount) * 100)) : 0);
const stateId = (o: unknown) => createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);
const log = (event: string, data: Record<string, unknown>) => console.log(JSON.stringify({ event, ...data }));

/**
 * The purchase itself: the earliest charge (type payment, gross above 0) Freemius recorded for this license, in the
 * order's currency. Live charges only, unless the license itself is a sandbox one. Null when there is none.
 */
export function firstLicenseCharge(payments: FreemiusPayment[], licenseId: string, opts: { sandbox: boolean; currency: string }): FreemiusPayment | null {
  const at = (p: FreemiusPayment) => freemiusTime(p.created)?.getTime() ?? Number.POSITIVE_INFINITY;
  const charges = payments.filter(
    (p) =>
      String(p.license_id ?? "") === licenseId &&
      p.type === "payment" &&
      typeof p.gross === "number" &&
      p.gross > 0 &&
      (opts.sandbox || p.environment !== 1) &&
      String(p.currency ?? opts.currency).toUpperCase() === opts.currency,
  );
  return charges.sort((a, b) => at(a) - at(b))[0] ?? null;
}

/**
 * The one sync path for a Freemius purchase, used by the checkout confirmation, the checkout redirect, the order status
 * poll and every webhook. Freemius is the source of truth: the purchase and the license are re-fetched by license id
 * (never taken from a request body), then applied idempotently through billing_apply():
 *   1. bind the license to the buyer's order (freemius_bind_order: by license, else the email the checkout was locked to);
 *   2. 'payment' once per license (fulfils lifetime, early bird and slots). Its amount is the subscription's initial
 *      amount for monthly and yearly; a lifetime license has no subscription (the SDK's initialAmount is null), so its
 *      amount is the license's first charge in payments.json. A lifetime payment recorded as 0 before that (or while
 *      payments.json was unavailable) is filled in by freemius_fill_payment_amount on the next sync;
 *   3. 'subscription_sync' for monthly and yearly (active until the license expiration, cancel_at_period_end);
 *   4. one 'adjustment' per refund or chargeback Freemius recorded on the license (revokes access);
 *   5. referral commission: every live charge (type payment) and every refund or chargeback of one is recorded
 *      (referral_freemius_charge / referral_freemius_reversal; idempotent, never fails the sync).
 * A license whose account was deleted (docs/ADMIN.md) keeps its order without an account: only step 4 and the referral
 * reversals still run, so the books stay right; nothing is granted or credited, and the answer is 'account_deleted'.
 * A sandbox license (test card) counts only while the site itself is in sandbox mode; a live purchase always counts.
 * Fetching the license's payments from Freemius fails the sync when Freemius does not answer properly (the webhook then
 * answers 500 and Freemius retries), so a refund that revokes access is never silently skipped. That is the default
 * (strictPayments true, the webhook). The buyer-facing callers (card confirm, card redirect, order poll) pass
 * strictPayments false: the payment and subscription effects are already applied by then, so a payments.json hiccup is
 * logged, results.payments is 'unavailable' and the sync still answers ok (the webhook retry records refunds and
 * commission later).
 */
export interface SyncOptions {
  /** true (default, webhooks): a failed payments fetch throws. false: logged and reported as results.payments = 'unavailable'. */
  strictPayments?: boolean;
}

export async function syncFreemiusLicense(admin: SupabaseClient, licenseIdIn: string | number, opts: SyncOptions = {}): Promise<LicenseSync> {
  const strictPayments = opts.strictPayments !== false;
  const licenseId = String(licenseIdIn).trim();
  if (!/^\d{1,20}$/.test(licenseId)) return { status: "invalid_request", licenseId };
  const fs = getFreemius();

  const [purchase, license] = await Promise.all([fs.purchase.retrievePurchase(licenseId), fs.api.license.retrieve(licenseId)]);
  if (!purchase || !license) return { status: "not_found", licenseId };
  const sandboxLicense = license.environment === 1;
  if (sandboxLicense && !freemiusSandbox()) {
    log("freemius_sandbox_license_ignored", { license_id: licenseId });
    return { status: "sandbox_ignored", licenseId };
  }

  const product = productForFreemiusPlan(purchase.planId);
  if (!product) {
    // A paid plan this site does not know: never silently drop it. Check src/config/freemius.ts against the dashboard.
    console.error(JSON.stringify({ event: "freemius_unmapped_plan", license_id: licenseId, plan_id: String(purchase.planId) }));
    return { status: "unmapped_plan", licenseId };
  }
  const billable = getBillable(product);

  const { data: bound, error } = await admin.rpc("freemius_bind_order", {
    p_license: licenseId,
    p_email: purchase.email,
    p_product: product,
    p_amount_minor: billable.amountMinor,
    p_currency: "USD",
  });
  if (error) throw new Error(`freemius_bind_order failed: ${error.code ?? "unknown"}`);
  const b = bound as { status: string; code?: string; order_id?: string; user_id?: string | null };
  if (b.status !== "ok" || !b.order_id) {
    const code = (b.code ?? "invalid_request") as "user_not_found" | "conflict" | "invalid_request";
    console.error(JSON.stringify({ event: "freemius_bind_failed", license_id: licenseId, code }));
    return { status: code, licenseId };
  }

  const recurring = RECURRING.has(product);
  const providerStatus = `freemius:${sandboxLicense ? "sandbox" : "live"}`;
  const currency = (purchase.currency ?? "usd").toUpperCase();
  const results: Record<string, string> = {};

  // Every payment Freemius recorded for this license's buyer: one fetch (paged; throws on a bad answer), used for the
  // lifetime amount, commission and reversals. A failure is handled after the payment is applied, as before.
  let payments: FreemiusPayment[] | null = null;
  let paymentsError: unknown = null;
  try {
    payments = await fetchFreemiusPayments(purchase.userId);
  } catch (e) {
    paymentsError = e;
  }
  const ofLicense = (payments ?? []).filter((p) => String(p.license_id ?? "") === licenseId);

  if (!b.user_id) {
    // An administrator can only delete an account whose card plan no longer renews. If one runs on after all, someone
    // without an account is being charged: cancel it in Freemius.
    if (recurring && !purchase.canceled && (purchase.expiration?.getTime() ?? 0) > Date.now()) console.error(JSON.stringify({ event: "freemius_deleted_account_renews", license_id: licenseId }));
    if (!payments && strictPayments) throw paymentsError;
    await recordReversals(admin, licenseId, recurring, ofLicense, results);
    log("freemius_license_synced", { license_id: licenseId, product, order_id: b.order_id, account_deleted: true, results });
    return { status: "account_deleted", licenseId };
  }

  const charge = !recurring && payments ? firstLicenseCharge(payments, licenseId, { sandbox: sandboxLicense, currency }) : null;
  const amountMinor = charge ? toMinor(charge.gross) : toMinor(purchase.initialAmount);

  results.payment = await applyBillingEffect(admin, "freemius", `fs:${licenseId}:payment`, "freemius.purchase", purchase.created.toISOString(), {
    kind: "payment",
    order_id: b.order_id,
    provider_payment_id: licenseId,
    product,
    price_product: product,
    amount_minor: amountMinor,
    currency,
    status: "succeeded",
    fulfill: true,
    customer_ref: purchase.userId,
    subscription_ref: recurring ? licenseId : undefined,
    provider_status: providerStatus,
    sandbox: sandboxLicense,
  });

  if (recurring) {
    if (!purchase.expiration) {
      console.error(JSON.stringify({ event: "freemius_subscription_without_expiration", license_id: licenseId }));
    } else {
      const state = {
        plan: billable.plan as string,
        status: purchase.expiration.getTime() > Date.now() ? "active" : "canceled",
        period_end: purchase.expiration.toISOString(),
        cancel_at_period_end: purchase.canceled,
      };
      // Each distinct state is applied once; a newer sync carries a newer timestamp, so an older one never wins.
      results.subscription = await applyBillingEffect(admin, "freemius", `fs:${licenseId}:sub:${stateId(state)}`, "freemius.license", new Date().toISOString(), {
        kind: "subscription_sync",
        provider_subscription_id: licenseId,
        order_id: b.order_id,
        customer_ref: purchase.userId,
        ...state,
      });
    }
  }

  if (!payments) {
    if (strictPayments) throw paymentsError;
    // The purchase is applied; refunds and commission wait for the webhook retry. Only the license id is logged.
    log("freemius_payments_unavailable", { license_id: licenseId });
    results.payments = "unavailable";
    return { status: "ok", licenseId, orderId: b.order_id, userId: b.user_id, product, results };
  }

  // A lifetime payment recorded as 0 (before this was fixed, or while payments.json was down) gets its real amount.
  // Only fills a 0: never lowers or overwrites an amount. Never fails the sync.
  if (charge) results.amount = await fillPaymentAmount(admin, licenseId, toMinor(charge.gross), currency);

  // Referral commission on every live charge (first payment, renewals, upgrades). Charges before reversals.
  for (const p of ofLicense) {
    const chargedAt = freemiusTime(p.created);
    if (p.type !== "payment" || !p.id || !(typeof p.gross === "number" && p.gross > 0) || p.environment === 1 || !chargedAt) continue;
    results[`referral:charge:${p.id}`] = await recordFreemiusCharge(admin, {
      licenseId,
      paymentId: String(p.id),
      baseMinor: toMinor(p.gross),
      currency: String(p.currency ?? purchase.currency ?? "usd"),
      chargedAt: chargedAt.toISOString(),
    });
  }

  await recordReversals(admin, licenseId, recurring, ofLicense, results);

  log("freemius_license_synced", { license_id: licenseId, product, order_id: b.order_id, results });
  return { status: "ok", licenseId, orderId: b.order_id, userId: b.user_id, product, results };
}

/** Refunds and chargebacks recorded at Freemius for this license (refunds may arrive without any license event). */
async function recordReversals(admin: SupabaseClient, licenseId: string, recurring: boolean, ofLicense: FreemiusPayment[], results: Record<string, string>): Promise<void> {
  for (const p of ofLicense) {
    const action = p.type ? REVERSALS[p.type] : undefined;
    if (!action || !p.id) continue;
    const original = ofLicense.find((o) => String(o.id) === String(p.bound_payment_id ?? ""));
    const amount = toMinor(p.gross);
    const full = !original || amount >= toMinor(original.gross);
    results[`adjustment:${p.id}`] = await applyBillingEffect(admin, "freemius", `fs:${licenseId}:adj:${p.id}`, `freemius.payment.${p.type}`, freemiusTime(p.created)?.toISOString() ?? null, {
      kind: "adjustment",
      provider_payment_id: licenseId,
      adjustment_id: `fs:${p.id}`,
      subscription_ref: recurring ? licenseId : undefined,
      action,
      adj_type: full ? "full" : "partial",
      status: "approved",
      amount_minor: amount,
    });
    if (!p.bound_payment_id) {
      log("freemius_reversal_unbound", { license_id: licenseId, payment_id: String(p.id) });
      continue;
    }
    results[`referral:reversal:${p.id}`] = await recordFreemiusReversal(admin, {
      licenseId,
      paymentId: String(p.id),
      boundPaymentId: String(p.bound_payment_id),
      amountMinor: amount,
      kind: action,
    });
  }
}

async function fillPaymentAmount(admin: SupabaseClient, licenseId: string, amountMinor: number, currency: string): Promise<string> {
  const { data, error } = await admin.rpc("freemius_fill_payment_amount", { p_license: licenseId, p_amount_minor: amountMinor, p_currency: currency });
  if (error) {
    console.error(JSON.stringify({ event: "freemius_fill_amount_failed", license_id: licenseId, code: error.code ?? "unknown" }));
    return "unavailable";
  }
  return String((data as { status?: string } | null)?.status ?? "unknown");
}

/**
 * Catches up an open card order without waiting for webhooks (the order status page polls this): a bound order is
 * re-synced by its license; an unbound one looks for the buyer's purchases of that product made after the order.
 */
export async function reconcileFreemiusOrder(
  admin: SupabaseClient,
  order: { product: string; provider_ref: string | null; created_at: string },
  email: string,
): Promise<void> {
  if (order.provider_ref) {
    await syncFreemiusLicense(admin, order.provider_ref, { strictPayments: false });
    return;
  }
  const since = Date.parse(order.created_at) - 5 * 60_000;
  const purchases = await getFreemius().purchase.retrievePurchasesByEmail(email);
  for (const p of purchases) {
    if (productForFreemiusPlan(p.planId) !== order.product || p.created.getTime() < since) continue;
    await syncFreemiusLicense(admin, p.licenseId, { strictPayments: false });
  }
}
