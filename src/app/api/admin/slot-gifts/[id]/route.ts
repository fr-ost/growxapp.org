import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { errorResponse, jsonResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const body = z.object({ action: z.literal("revoke"), reason: z.string().max(500).optional() }).strict();

const MESSAGES: Record<string, [number, string]> = {
  not_found: [404, "Slot gift not found."],
  already_revoked: [409, "This slot gift is already revoked."],
};

/**
 * POST /api/admin/slot-gifts/:id {action:"revoke", reason?}. Admin only; audited. Linked X accounts stay linked; only
 * capacity for new links goes down.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return errorResponse(404, "not_found");
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request");
  const { data, error } = await createAdminClient().rpc("admin_revoke_slot_gift", { p_admin: auth.user.id, p_gift: id, p_reason: parsed.data.reason ?? null });
  if (error) return errorResponse(error.code === "42501" ? 404 : 503, error.code === "42501" ? "not_found" : "unavailable", "The change was not saved.");
  const r = data as { status: string; allowed_slots?: number };
  if (r.status !== "revoked") {
    const [code, message] = MESSAGES[r.status] ?? [400, "The change was not saved."];
    return errorResponse(code, r.status, message);
  }
  return jsonResponse({ status: "revoked", allowedSlots: r.allowed_slots ?? null });
}
