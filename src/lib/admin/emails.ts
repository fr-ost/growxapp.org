import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The emails behind user ids, for the admin lists. Every account has a profile, so an id without an entry is a deleted
 * account. When the read fails nobody is called deleted: every id then stands for itself.
 */
export async function emailsFor(admin: SupabaseClient, ids: (string | null | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map();
  const { data, error } = await admin.from("profiles").select("id, email").in("id", unique);
  if (error) return new Map(unique.map((id) => [id, id]));
  return new Map(((data ?? []) as { id: string; email: string | null }[]).map((r) => [r.id, r.email ?? r.id]));
}
