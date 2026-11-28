import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { MAX_SLOT_GIFT } from "@/lib/admin/durations";
import { errorResponse, jsonResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const body = z
  .object({
    userId: z.string().uuid(),
    slots: z.number().int().min(1).max(MAX_SLOT_GIFT),
    reason: z.string().max(500).optional(),
  })
  .strict();

const MESSAGES: Record<string, [number, string]> = {
  user_not_found: [404, "That account no longer exists."],
  invalid_slots: [400, `Choose 1 to ${MAX_SLOT_GIFT} slots.`],
};

/**
 * POST /api/admin/slot-gifts {userId, slots, reason?} : gift extra X account slots now. Admin only; audited in the
 * database. Never touches payments or paid slots.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request", `Choose 1 to ${MAX_SLOT_GIFT} slots.`);
  const { data, error } = await createAdminClient().rpc("admin_grant_slot_gift", {
    p_admin: auth.user.id,
    p_user: parsed.data.userId,
    p_slots: parsed.data.slots,
    p_reason: parsed.data.reason ?? null,
  });
  if (error) return errorResponse(error.code === "42501" ? 404 : 503, error.code === "42501" ? "not_found" : "unavailable", "Could not gift the slots.");
  const r = data as { status: string; gift_id?: string; allowed_slots?: number };
  if (r.status !== "granted") {
    const [code, message] = MESSAGES[r.status] ?? [400, "Could not gift the slots."];
    return errorResponse(code, r.status, message);
  }
  return jsonResponse({ status: "granted", giftId: r.gift_id, allowedSlots: r.allowed_slots ?? null }, 201);
}
