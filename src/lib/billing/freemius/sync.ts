import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { productForFreemiusPlan } from "@/config/freemius";
import { getBillable, type BillableId } from "@/lib/billing/catalog";
import { applyBillingEffect } from "@/lib/billing/service";
import { freemiusSandbox, getFreemius } from "./client";

/** What syncing one Freemius license did. Never contains keys or personal data beyond ids. */
export type LicenseSync =
  | { status: "ok"; licenseId: string; orderId: string; userId: string; product: BillableId; results: Record<string, string> }
  | { status: "not_found" | "unmapped_plan" | "sandbox_ignored" | "user_not_found" | "conflict" | "invalid_request"; licenseId: string };

const RECURRING = new Set<BillableId>(["PRO_MONTHLY", "PRO_YEARLY"]);
const REVERSALS: Record<string, "refund" | "chargeback"> = { refund: "refund", chargeback: "chargeback", lost_dispute: "chargeback" };
const toMinor = (amount: number | null | undefined) => (typeof amount === "number" && Number.isFinite(amount) ? Math.max(0, Math.round(Math.abs(amount) * 100)) : 0);
const stateId = (o: unknown) => createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);
const log = (event: string, data: Record<string, unknown>) => console.log(JSON.stringify({ event, ...data }));

/**
 * The one sync path for a Freemius purchase, used by the checkout confirmation, the checkout redirect, the order status
 * poll and every webhook. Freemius is the source of truth: the purchase and the license are re-fetched by license id
 * (never taken from a request body), then applied idempotently through billing_apply():
 *   1. bind the license to the buyer's order (freemius_bind_order: by license, else the email the checkout was locked to);
 *   2. 'payment' once per license (fulfils lifetime, early bird and slots);
 *   3. 'subscription_sync' for monthly and yearly (active until the license expiration, cancel_at_period_end);
 *   4. one 'adjustment' per refund or chargeback Freemius recorded on the license (revokes access).
 * A sandbox license (test card) counts only while the site itself is in sandbox mode; a live purchase always counts.
 */
export async function syncFreemiusLicense(admin: SupabaseClient, licenseIdIn: string | number): Promise<LicenseSync> {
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
  const b = bound as { status: string; code?: string; order_id?: string; user_id?: string };
  if (b.status !== "ok" || !b.order_id || !b.user_id) {
    const code = (b.code ?? "invalid_request") as "user_not_found" | "conflict" | "invalid_request";
    console.error(JSON.stringify({ event: "freemius_bind_failed", license_id: licenseId, code }));
    return { status: code, licenseId };
  }

  const recurring = RECURRING.has(product);
  const providerStatus = `freemius:${sandboxLicense ? "sandbox" : "live"}`;
  const results: Record<string, string> = {};

  results.payment = await applyBillingEffect(admin, "freemius", `fs:${licenseId}:payment`, "freemius.purchase", purchase.created.toISOString(), {
    kind: "payment",
    order_id: b.order_id,
    provider_payment_id: licenseId,
    product,
    price_product: product,
    amount_minor: toMinor(purchase.initialAmount),
    currency: (purchase.currency ?? "usd").toUpperCase(),
    status: "succeeded",
    fulfill: true,
    customer_ref: purchase.userId,
    subscription_ref: recurring ? licenseId : undefined,
    provider_status: providerStatus,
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

  // Refunds and chargebacks recorded at Freemius for this license (refunds may arrive without any license event).
  const payments = await fs.api.user.retrievePayments(purchase.userId);
  const ofLicense = payments.filter((p) => String(p.license_id ?? "") === licenseId);
  for (const p of ofLicense) {
    const action = p.type ? REVERSALS[p.type] : undefined;
    if (!action || !p.id) continue;
    const original = ofLicense.find((o) => String(o.id) === String(p.bound_payment_id ?? ""));
    const amount = toMinor(p.gross);
    const full = !original || amount >= toMinor(original.gross);
    results[`adjustment:${p.id}`] = await applyBillingEffect(admin, "freemius", `fs:${licenseId}:adj:${p.id}`, `freemius.payment.${p.type}`, p.created ? new Date(p.created).toISOString() : null, {
      kind: "adjustment",
      provider_payment_id: licenseId,
      adjustment_id: `fs:${p.id}`,
      subscription_ref: recurring ? licenseId : undefined,
      action,
      adj_type: full ? "full" : "partial",
      status: "approved",
      amount_minor: amount,
    });
  }

  log("freemius_license_synced", { license_id: licenseId, product, order_id: b.order_id, results });
  return { status: "ok", licenseId, orderId: b.order_id, userId: b.user_id, product, results };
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
    await syncFreemiusLicense(admin, order.provider_ref);
    return;
  }
  const since = Date.parse(order.created_at) - 5 * 60_000;
  const purchases = await getFreemius().purchase.retrievePurchasesByEmail(email);
  for (const p of purchases) {
    if (productForFreemiusPlan(p.planId) !== order.product || p.created.getTime() < since) continue;
    await syncFreemiusLicense(admin, p.licenseId);
  }
}
