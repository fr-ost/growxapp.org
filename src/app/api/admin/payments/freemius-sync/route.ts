import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { errorResponse, jsonResponse } from "@/lib/api/guards";
import { syncFreemiusLicense } from "@/lib/billing/freemius/sync";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const body = z.object({ paymentId: z.string().uuid() }).strict();

const FAILED: Record<string, string> = {
  not_found: "Freemius does not know this license.",
  unmapped_plan: "This license is on a Freemius plan the site does not know. Check src/config/freemius.ts.",
  sandbox_ignored: "This is a sandbox (test) license, and the site is in live mode.",
  user_not_found: "Freemius's buyer could not be matched to a GrowX account.",
  conflict: "This license is bound to a different order.",
  invalid_request: "This payment has no valid Freemius license id.",
};

/**
 * POST /api/admin/payments/freemius-sync {paymentId}: re-reads a card payment's license from Freemius and runs the
 * normal, idempotent sync (the same one the webhook runs). Admin only, audited as 'freemius_resync'. Nothing comes from
 * the request but the payment id: the amount, status and refunds all come from Freemius, so this cannot create a
 * payment or mark anything as paid. Its main use: a lifetime payment recorded with amount 0 before that was fixed.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request", "Choose a payment.");

  const admin = createAdminClient();
  type Row = { id: string; user_id: string | null; provider: string; provider_payment_id: string | null; amount_minor: number; currency: string };
  const read = async () =>
    admin.from("payments").select("id, user_id, provider, provider_payment_id, amount_minor, currency").eq("id", parsed.data.paymentId).maybeSingle<Row>();
  const { data: before, error } = await read();
  if (error) return errorResponse(503, "unavailable", "Payments could not be read. Try again.");
  if (!before || before.provider !== "freemius" || !before.provider_payment_id) return errorResponse(404, "not_found", "That is not a Freemius payment.");
  if (!before.user_id) return errorResponse(409, "account_deleted", "The account behind this payment was deleted. Refunds still arrive by themselves.");

  let sync: Awaited<ReturnType<typeof syncFreemiusLicense>>;
  try {
    sync = await syncFreemiusLicense(admin, before.provider_payment_id);
  } catch {
    return errorResponse(502, "freemius_unavailable", "Freemius or the database did not answer. Nothing was changed; try again in a minute.");
  }
  const { data: after } = await read();

  const { data: logged, error: logError } = await admin.rpc("admin_log_action", {
    p_admin: auth.user.id,
    p_target: before.user_id,
    p_action: "freemius_resync",
    p_reason: "Re-sync from Freemius",
    p_details: {
      payment_id: before.id,
      license_id: before.provider_payment_id,
      sync: sync.status,
      amount_before: before.amount_minor,
      amount_after: after?.amount_minor ?? null,
      currency: before.currency,
      ...(sync.status === "ok" ? { results: sync.results } : {}),
    },
  });
  const auditOk = !logError && (logged as { status?: string } | null)?.status === "ok";

  if (sync.status !== "ok") return errorResponse(409, sync.status, FAILED[sync.status] ?? "The sync did not complete.");
  if (!auditOk) return errorResponse(500, "not_logged", "The sync ran but could not be written to the audit log. Check the database.");
  return jsonResponse({ status: "ok", amountMinor: after?.amount_minor ?? null, currency: after?.currency ?? before.currency });
}
