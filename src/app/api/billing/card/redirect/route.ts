import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { freemiusStatus } from "@/lib/billing/config";
import { getFreemius } from "@/lib/billing/freemius/client";
import { syncFreemiusLicense } from "@/lib/billing/freemius/sync";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const to = (path: string) => NextResponse.redirect(new URL(path, site.url), 303);

/**
 * GET /api/billing/card/redirect : where Freemius sends the buyer after the hosted checkout (set this URL in the
 * Freemius dashboard: Plans, Customization, "Redirect Checkout to a custom URL"). The query is signed by Freemius
 * (HMAC with the secret key, checked against the public site URL); only a valid signature leads to a sync, and the
 * browser then lands on the order status page, which shows the server's state.
 */
export async function GET(request: NextRequest) {
  if (!freemiusStatus().available) return to("/dashboard");
  try {
    const info = await getFreemius().checkout.processRedirect(request.url, site.url);
    if (!info?.license_id) return to("/dashboard?card=unverified");
    const r = await syncFreemiusLicense(createAdminClient(), info.license_id, { strictPayments: false });
    return to(r.status === "ok" ? `/checkout/${r.orderId}` : "/dashboard");
  } catch (e) {
    console.error(JSON.stringify({ event: "freemius_redirect_failed", message: e instanceof Error ? e.message.slice(0, 160) : "unknown" }));
    return to("/dashboard");
  }
}
