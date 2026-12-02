import type { NextRequest } from "next/server";
import { errorResponse, requireApiUser } from "@/lib/api/guards";
import { freemiusStatus } from "@/lib/billing/config";
import { processPortalRequest } from "@/lib/billing/freemius/portal";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET|POST /api/billing/card/portal?action=... : the Freemius customer portal of the signed-in user (card subscriptions,
 * payments, invoices, cancel renewal). Actions are token-signed by the SDK; the user comes from the session only.
 */
async function handle(request: NextRequest) {
  const auth = await requireApiUser(request, { mutating: request.method !== "GET" });
  if (!auth.ok) return auth.response;
  if (!auth.user.email) return errorResponse(400, "email_required");
  if (!freemiusStatus().available) return errorResponse(503, "card_unavailable");
  try {
    return await processPortalRequest(request, auth.user.email);
  } catch (e) {
    console.error(JSON.stringify({ event: "freemius_portal_failed", message: e instanceof Error ? e.message.slice(0, 160) : "unknown" }));
    return errorResponse(502, "provider_error", "Card billing could not be loaded. Please try again.");
  }
}

export const GET = handle;
export const POST = handle;
