import type { NextRequest } from "next/server";
import { errorResponse, requireApiUser } from "@/lib/api/guards";
import { cardCheckoutBodySchema, type BillableId } from "@/lib/billing/catalog";
import { getEarlyBird } from "@/lib/billing/early-bird";
import { CARD_UNAVAILABLE_MESSAGE, cardAccess } from "@/lib/billing/freemius/access";
import { startCardCheckout } from "@/lib/billing/freemius/checkout";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkSlotPurchase, slotLimitResponse } from "@/lib/x-accounts/purchase-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/billing/card/checkout  { product: PRO_MONTHLY | PRO_YEARLY | PRO_LIFETIME | X_ACCOUNT_SLOT }
 * Card payment through Freemius (merchant of record). Creates a server-owned order, then a Freemius checkout locked to
 * the signed-in user's email; returns { orderId, checkout: { options, link, baseUrl } } for the overlay (or the hosted
 * page as a fallback). Monthly and yearly renew automatically until canceled. Nothing is granted here.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, { mutating: true, verifiedEmail: true });
  if (!auth.ok) return auth.response;
  const parsed = cardCheckoutBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request");
  if (!auth.user.email) return errorResponse(400, "email_required", "Your account needs an email address to pay by card.");
  if ((await cardAccess(auth.user.id)) !== "allowed") return errorResponse(503, "card_unavailable", CARD_UNAVAILABLE_MESSAGE);

  const admin = createAdminClient();
  let product: BillableId = parsed.data.product;
  // The SERVER decides the price: lifetime buyers get the early-bird order while spots remain (shared with crypto).
  if (product === "PRO_LIFETIME" && (await getEarlyBird(admin)).state === "available") product = "PRO_LIFETIME_EARLY";
  if (product === "X_ACCOUNT_SLOT") {
    const refused = slotLimitResponse(await checkSlotPurchase(admin, auth.user.id));
    if (refused) return refused;
  }
  return startCardCheckout(admin, { id: auth.user.id, email: auth.user.email }, product);
}
