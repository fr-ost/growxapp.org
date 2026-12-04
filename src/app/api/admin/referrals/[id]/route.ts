import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { adminActionResponse, adminRpcErrorResponse } from "@/lib/admin/referral-http";
import { adminCancelReferral } from "@/lib/admin/referrals";
import { errorResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const body = z.object({ action: z.literal("cancel"), reason: z.string().max(1000) }).strict();

/**
 * POST /api/admin/referrals/:id {action:"cancel", reason} (id = the referred friend's user id). Takes back the
 * referral's reward days from the referrer's remaining bonus and reverses its remaining commission. Admin only; audited.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return errorResponse(404, "not_found");
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request");
  try {
    return adminActionResponse(await adminCancelReferral(createAdminClient(), auth.user.id, id, parsed.data.reason), ["canceled"]);
  } catch (e) {
    return adminRpcErrorResponse(e);
  }
}
