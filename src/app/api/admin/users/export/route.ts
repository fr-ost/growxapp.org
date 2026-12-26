import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { isUserFilter, listAllUsers, planLabel, type ListedUser } from "@/lib/admin/console";
import { errorResponse } from "@/lib/api/guards";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * One CSV cell. A spreadsheet runs a cell that starts with =, +, - or @ as a formula, and anyone can sign up with an
 * address like =1+1@example.com, so such a cell gets an apostrophe in front.
 */
const cell = (text: string) => {
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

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
  const csv = [["Email", "Plan", "Confirmed", "Joined"], ...rows].map((r) => `${r.map(cell).join(",")}\r\n`).join("");
  const name = ["growx-emails", filter === "all" ? "" : filter, q ? "search" : "", new Date().toISOString().slice(0, 10)].filter(Boolean).join("-");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"`, "Cache-Control": "no-store" },
  });
}
