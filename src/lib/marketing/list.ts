import type { SupabaseClient, User } from "@supabase/supabase-js";
import { runsAsFormula } from "@/lib/admin/csv";
import { hasOptedIn, OPT_IN_AT_KEY, OPT_IN_VIA_KEY } from "@/lib/marketing/opt-in";
import { metadataTrusted } from "@/lib/referrals/metadata";

/**
 * May this account get the newsletter? Only with a confirmed address and a tick in the box (docs/EMAIL_MARKETING.md,
 * which has the same rule as SQL). A tick on the dashboard or before Continue with Google comes from the signed-in
 * owner. One from an email sign-up counts only when that sign-up's own link confirmed the address, so nobody can opt in
 * someone else's.
 */
export function mayGetNewsletter(u: User): boolean {
  if (!u.email || !u.email_confirmed_at || !hasOptedIn(u.user_metadata)) return false;
  const via = u.user_metadata[OPT_IN_VIA_KEY];
  if (via === "google" || via === "dashboard") return true;
  // The admin list has no identities, only the names of the ways to sign in.
  return !!u.app_metadata.providers?.includes("email") && metadataTrusted(u, undefined, OPT_IN_AT_KEY);
}

/** The addresses of everyone who may get the newsletter. Throws rather than return half a list. Server only. */
export async function newsletterEmails(admin: SupabaseClient): Promise<string[]> {
  const seen = new Set<string>();
  const emails: string[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers failed: ${error.code ?? "unknown"}`);
    // By id: a sign-up meanwhile moves everyone down a place. A page with nobody new is the end.
    const fresh = data.users.filter((u) => !seen.has(u.id));
    if (!fresh.length) return emails;
    for (const u of fresh) {
      seen.add(u.id);
      // No real address starts like a formula, and the apostrophe that makes one safe would turn it into another address.
      if (mayGetNewsletter(u) && !runsAsFormula(u.email!)) emails.push(u.email!);
    }
  }
}
