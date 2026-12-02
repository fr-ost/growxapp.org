import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FREEMIUS_PLANS } from "@/config/freemius";
import { errorResponse, jsonResponse } from "@/lib/api/guards";
import type { BillableId } from "@/lib/billing/catalog";
import { ORDER_ERRORS, ORDER_TTL_SECONDS } from "@/lib/billing/invoice";
import { createOrder } from "@/lib/billing/service";
import { requestOrigin } from "@/lib/origin";
import { freemiusSandbox, getFreemius } from "./client";

export interface CardBuyer {
  id: string;
  email: string;
}

/**
 * Card checkout: a server-owned order first (the database applies the same rules as crypto: early-bird reservation,
 * slot limit, one renewing subscription, lifetime already owned), then a Freemius checkout for that plan, pre-filled
 * with the buyer's email and locked to it (so the purchase maps back to this account). Nothing is granted here: only
 * the purchase re-fetched from Freemius (confirm route, redirect or webhook) fulfils the order.
 */
export async function startCardCheckout(admin: SupabaseClient, buyer: CardBuyer, product: BillableId) {
  const plan = FREEMIUS_PLANS[product];
  if (!plan) return errorResponse(503, "card_unavailable", "Card payment is not available for this item yet. You can still pay with crypto.");

  const order = await createOrder(admin, { userId: buyer.id, provider: "freemius", product, ttlSeconds: ORDER_TTL_SECONDS });
  if (!order.ok) {
    const [status, message] = ORDER_ERRORS[order.code] ?? [500, "Could not start checkout."];
    return errorResponse(status, order.code, message);
  }

  try {
    const origin = await requestOrigin();
    const checkout = await getFreemius().checkout.create({ user: { email: buyer.email }, planId: plan.planId, isSandbox: freemiusSandbox() });
    checkout
      .setUser({ email: buyer.email }, true) // read-only: the license must carry this account's email
      .setPricing(plan.pricingId)
      .setCurrency("usd", "usd", false)
      .setCancelButton(`${origin}/checkout/${order.orderId}?canceled=1`);
    const { options, link, baseUrl } = checkout.serialize();
    if (!link.startsWith("https://")) throw new Error("bad_checkout_link");
    await admin.rpc("attach_order_ref", { p_order_id: order.orderId, p_ref: null, p_expires_at: null }); // order -> pending
    return jsonResponse({ orderId: order.orderId, checkout: { options, link, baseUrl } });
  } catch (e) {
    await admin.rpc("close_checkout_order", { p_order_id: order.orderId, p_status: "failed" });
    console.error(JSON.stringify({ event: "freemius_checkout_failed", order_id: order.orderId, product, reason: e instanceof Error ? e.message.slice(0, 160) : "unknown" }));
    return errorResponse(502, "provider_error", "Could not start card checkout. Please try again, or pay with crypto.");
  }
}
