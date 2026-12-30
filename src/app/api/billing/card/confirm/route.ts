import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, jsonResponse, requireApiUser } from "@/lib/api/guards";
import { freemiusStatus } from "@/lib/billing/config";
import { syncFreemiusLicense } from "@/lib/billing/freemius/sync";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const body = z.object({ licenseId: z.union([z.string().regex(/^\d{1,20}$/), z.number().int().positive()]) }).strict();

/**
 * POST /api/billing/card/confirm  { licenseId }
 * Called by the checkout overlay after a purchase. The license id is only a pointer: the purchase is re-fetched from
 * Freemius and bound by the email the checkout was locked to, so a caller can never claim someone else's purchase.
 * Answers the order id only when the purchase belongs to the caller.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request");
  if (!freemiusStatus().available) return errorResponse(503, "card_unavailable");
  try {
    const r = await syncFreemiusLicense(createAdminClient(), parsed.data.licenseId, { strictPayments: false });
    if (r.status === "ok" && r.userId === auth.user.id) return jsonResponse({ status: "ok", orderId: r.orderId });
    // Someone else's purchase, or a deleted account's: say nothing about it.
    return jsonResponse({ status: r.status === "ok" || r.status === "account_deleted" ? "pending" : r.status }, 202);
  } catch (e) {
    console.error(JSON.stringify({ event: "freemius_confirm_failed", message: e instanceof Error ? e.message.slice(0, 160) : "unknown" }));
    return errorResponse(502, "provider_error", "Your payment is being confirmed. Check your dashboard in a minute.");
  }
}
