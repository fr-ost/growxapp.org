import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { DELETE_REASON_IDS, blockText } from "@/lib/admin/deletion";
import { errorResponse, jsonResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const body = z.object({ email: z.string().trim().min(1).max(320), reason: z.enum(DELETE_REASON_IDS) }).strict();

/**
 * POST /api/admin/users/:userId/delete : deletes the account and its data for good (docs/ADMIN.md, "Deleting an account").
 * `email` is the account's address as the administrator typed it. The database function checks everything again, deletes
 * in one transaction (all or nothing) and writes the audit entry.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request, { mutating: true });
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return errorResponse(404, "user_not_found");
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse(400, "invalid_request", "Type the account's email address and choose a reason.");

  const { data, error } = await createAdminClient().rpc("admin_delete_user", { p_admin: auth.user.id, p_user: id, p_email: parsed.data.email, p_reason: parsed.data.reason });
  if (error?.code === "PGRST202") return errorResponse(503, "not_installed", "Deleting accounts is not switched on yet: the database change is not applied. Nothing was deleted.");
  if (error) console.error(JSON.stringify({ event: "admin_delete_user_failed", code: error.code ?? null })); // never its text: it can name the account
  const r = data as { status?: string; blocks?: string[] } | null;
  switch (r?.status) {
    case "deleted":
      return jsonResponse({ status: "deleted" });
    case "blocked":
      return errorResponse(409, "blocked", `Nothing was deleted. ${(r.blocks ?? []).map(blockText).join(" ")}`);
    case "email_mismatch":
      return errorResponse(409, "email_mismatch", "That is not this account's email address. Nothing was deleted.");
    case "user_not_found":
      return errorResponse(404, "user_not_found", "That account no longer exists.");
    default:
      return errorResponse(503, "unavailable", "The account could not be deleted. Reload the page to see if it is still there, then try again.");
  }
}
