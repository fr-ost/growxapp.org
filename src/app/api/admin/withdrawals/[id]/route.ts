import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { adminActionResponse, adminRpcErrorResponse } from "@/lib/admin/referral-http";
import { adminApproveWithdrawal, adminCorrectWithdrawal, adminRejectWithdrawal, adminReleaseWithdrawal, adminStartWithdrawal } from "@/lib/admin/referrals";
import { errorResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Reasons and hashes are checked (trimmed, length, format per network) by the database, which answers reason_required
// or invalid_tx_hash; the limits here only refuse absurd bodies.
const reason = z.string().max(1000);
const txHash = z.string().max(200);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }).strict(),
  z.object({ action: z.literal("release"), reason }).strict(),
  z.object({ action: z.literal("approve"), txHash }).strict(),
  // expected: the status the admin acted on. 'processing' is sent only with the "No funds were sent" tick, so a reject
  // from a stale 'pending' view of a request another admin has started is refused (state_changed), never applied.
  z.object({ action: z.literal("reject"), reason, expected: z.enum(["pending", "processing"]) }).strict(),
  z.object({ action: z.literal("correct"), txHash, reason }).strict(),
]);

const SUCCESS = ["started", "released", "paid", "rejected", "corrected"] as const;

/**
 * POST /api/admin/withdrawals/:id
 *   {action:"start"} | {action:"release", reason} | {action:"approve", txHash} | {action:"reject", reason, expected} |
 *   {action:"correct", txHash, reason}
 * Admin only (same origin, verified email); the admin id comes from the session. Audited in the database.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return errorResponse(404, "not_found");
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request");
  const admin = createAdminClient();
  const b = parsed.data;
  try {
    const r =
      b.action === "start"
        ? await adminStartWithdrawal(admin, auth.user.id, id)
        : b.action === "release"
          ? await adminReleaseWithdrawal(admin, auth.user.id, id, b.reason)
          : b.action === "approve"
            ? await adminApproveWithdrawal(admin, auth.user.id, id, b.txHash)
            : b.action === "reject"
              ? await adminRejectWithdrawal(admin, auth.user.id, id, b.reason, b.expected)
              : await adminCorrectWithdrawal(admin, auth.user.id, id, b.txHash, b.reason);
    return adminActionResponse(r, SUCCESS);
  } catch (e) {
    return adminRpcErrorResponse(e);
  }
}
