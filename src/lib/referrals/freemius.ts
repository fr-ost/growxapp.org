import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isNotInstalled } from "./errors";

/**
 * Card (Freemius) commission bookkeeping, called by the license sync (docs/REFERRALS.md sections 4.7 and 5.8). The
 * database finds the payer from the license, skips sandbox licenses, and is idempotent per charge and per reversal, so
 * every sync may call these again. Both return the SQL status, or "unavailable" on a database error, which is logged
 * and never thrown: referral bookkeeping must never fail a billing sync.
 */

async function rpcStatus(admin: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<string> {
  try {
    const { data, error } = await admin.rpc(fn, args);
    if (error) {
      if (!isNotInstalled(error)) console.error(JSON.stringify({ event: `${fn}_failed`, code: error.code ?? "unknown" }));
      return "unavailable";
    }
    const r = (Array.isArray(data) ? data[0] : data) as { status?: unknown } | null;
    return typeof r?.status === "string" ? r.status : "unavailable";
  } catch (e) {
    console.error(JSON.stringify({ event: `${fn}_failed`, code: e instanceof Error ? e.name : "unknown" }));
    return "unavailable";
  }
}

/**
 * One Freemius charge (type payment): commission base = pre-tax gross. Charge ref `fs:<payment id>`. Statuses:
 * accrued | duplicate | unlinked | sandbox | refund_required (the license's order must be refunded: no commission) |
 * referral_accrue's not-eligible statuses | unavailable. None of them fails the sync.
 */
export function recordFreemiusCharge(
  admin: SupabaseClient,
  c: { licenseId: string; paymentId: string; baseMinor: number; currency: string; chargedAt: string },
): Promise<string> {
  return rpcStatus(admin, "referral_freemius_charge", {
    p_license: c.licenseId,
    p_charge_ref: `fs:${c.paymentId}`,
    p_base_minor: c.baseMinor,
    p_currency: c.currency.toUpperCase(),
    p_charged_at: c.chargedAt,
  });
}

/** One Freemius refund or chargeback of the charge `boundPaymentId`. Reversal ref `fs:<payment id>`. */
export function recordFreemiusReversal(
  admin: SupabaseClient,
  r: { licenseId: string; paymentId: string; boundPaymentId: string; amountMinor: number; kind: "refund" | "chargeback" },
): Promise<string> {
  return rpcStatus(admin, "referral_freemius_reversal", {
    p_license: r.licenseId,
    p_reversal_ref: `fs:${r.paymentId}`,
    p_charge_ref: `fs:${r.boundPaymentId}`,
    p_amount_minor: r.amountMinor,
    p_kind: r.kind,
  });
}
