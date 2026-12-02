import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getFreemius } from "./client";
import { syncFreemiusLicense } from "./sync";

/**
 * Every Freemius event this site acts on. Any of them only triggers a re-sync of the license it names, from Freemius
 * itself: the payload is never trusted beyond the license id. Subscribe to these in the Freemius dashboard (Webhooks).
 */
export const FREEMIUS_WEBHOOK_EVENTS = [
  "license.created",
  "license.updated",
  "license.extended",
  "license.shortened",
  "license.cancelled",
  "license.expired",
  "license.plan.changed",
  "license.quota.changed",
  "license.deleted",
  "subscription.created",
  "subscription.cancelled",
  "subscription.renewal.failed",
  "subscription.renewal.failed.last",
  "payment.created",
  "payment.refund",
  "payment.dispute.created",
  "payment.dispute.lost",
  "payment.dispute.won",
] as const;

type LooseEvent = { id?: string | number; type?: string; data?: Record<string, unknown> | null; objects?: Record<string, { id?: unknown; license_id?: unknown } | false | null> | null };

/** The license an event is about: the license object, else the license of its payment or subscription, else data.license_id. */
export function licenseIdOf(event: LooseEvent): string | null {
  const o = event.objects ?? {};
  const pick = (v: unknown) => (typeof v === "number" || (typeof v === "string" && /^\d{1,20}$/.test(v)) ? String(v) : null);
  const license = o.license || null;
  const payment = o.payment || null;
  const subscription = o.subscription || null;
  return pick(license && license.id) ?? pick(payment && payment.license_id) ?? pick(subscription && subscription.license_id) ?? pick(event.data?.license_id);
}

/**
 * POST /api/webhooks/freemius. The SDK verifies the x-signature HMAC (SHA-256 of the raw body with the secret key) and
 * answers 401 on a bad signature. A failed sync answers 500 so Freemius retries; an event without a license is a 200.
 */
export async function handleFreemiusWebhook(request: Request, admin: SupabaseClient): Promise<Response> {
  const fs = getFreemius();
  const listener = fs.webhook.createListener({
    onError: async (e: unknown) => {
      console.error(JSON.stringify({ event: "freemius_webhook_error", message: e instanceof Error ? e.message.slice(0, 160) : "unknown" }));
    },
  });
  const handle = async (event: LooseEvent) => {
    const licenseId = licenseIdOf(event);
    if (!licenseId) {
      console.log(JSON.stringify({ event: "freemius_webhook_no_license", type: event.type ?? null, id: event.id ?? null }));
      return;
    }
    const r = await syncFreemiusLicense(admin, licenseId);
    if (event.type === "license.deleted" && r.status === "not_found") {
      // Deleted at Freemius: nothing to re-fetch. Access already granted stays until a refund or chargeback is recorded.
      console.error(JSON.stringify({ event: "freemius_license_deleted", license_id: licenseId }));
    }
  };
  // The SDK types only some event names; it dispatches any type string at runtime.
  listener.on(FREEMIUS_WEBHOOK_EVENTS as unknown as Parameters<typeof listener.on>[0], handle as unknown as Parameters<typeof listener.on>[1]);
  return fs.webhook.processFetch(listener, request);
}
