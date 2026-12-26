import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { isUserFilter, listAllUsers, planLabel, type ListedUser } from "@/lib/admin/console";
import { csvResponse } from "@/lib/admin/csv";
import { errorResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users/export?q=&filter= : the email addresses of the users that /admin/users lists for this search and
 * filter, on all its pages, as a CSV file. Admin only.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 320);
  const filter = request.nextUrl.searchParams.get("filter") ?? "all";
  if (!isUserFilter(filter)) return errorResponse(400, "invalid_filter", "Choose one of the filters on the Users page.");

  let users: ListedUser[];
  try {
    users = await listAllUsers(createAdminClient(), auth.user.id, { q, filter });
  } catch {
    return errorResponse(503, "unavailable", "The users could not be read. Try again.");
  }
  const rows = users.flatMap((u) => (u.email ? [[u.email, planLabel(u), u.emailConfirmedAt ? "yes" : "no", u.createdAt.slice(0, 10)]] : []));
  const name = ["growx-emails", filter === "all" ? "" : filter, q ? "search" : ""].filter(Boolean).join("-");
  return csvResponse(name, [["Email", "Plan", "Confirmed", "Joined"], ...rows]);
}
