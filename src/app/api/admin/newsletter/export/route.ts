import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { csvResponse } from "@/lib/admin/csv";
import { errorResponse } from "@/lib/api/guards";
import { newsletterEmails } from "@/lib/marketing/list";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/newsletter/export : the addresses of the people who ticked the newsletter box, as a CSV file for
 * Resend's "Import CSV". Only the address, because that is all /privacy says Resend gets. Admin only.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const emails = await newsletterEmails(createAdminClient()).catch(() => null);
  if (!emails) return errorResponse(503, "unavailable", "The newsletter list could not be read. Try again.");
  return csvResponse("growx-newsletter", [["email"], ...emails.map((e) => [e])]);
}
