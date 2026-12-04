import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig, getSupabaseServiceKey } from "@/lib/env";
import { normalizeReferralCode } from "./code";

/**
 * Does a referral code resolve? Used by the proxy, the /r/ route, the sign-up page and signupAction.
 *
 * No "server-only" here (the proxy imports it), and no createAdminClient (src/lib/supabase/admin.ts imports
 * "server-only"): it builds its own service-role client. The service key is not a NEXT_PUBLIC_ variable, so if this file
 * were ever bundled for the browser it would get no key and answer "unavailable". Never reveals who owns a code.
 */

export type ReferralLookup = { status: "ok"; code: string } | { status: "invalid" | "not_found" | "unavailable" };

const TIMEOUT_MS = 1500;
let cached: { key: string; client: SupabaseClient } | null = null;

function client(): SupabaseClient | null {
  const url = getSupabasePublicConfig()?.url;
  const key = getSupabaseServiceKey();
  if (!url || !key) return null;
  const id = `${url}:${key}`;
  if (cached?.key !== id) cached = { key: id, client: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) };
  return cached.client;
}

/** rpc referral_lookup. A missing URL or key, a missing function (PGRST202), any error or a 1.5 s timeout: "unavailable". Never throws. */
export async function lookupReferralCode(code: string): Promise<ReferralLookup> {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return { status: "invalid" };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const admin = client();
    if (!admin) return { status: "unavailable" };
    const timeout = new Promise<ReferralLookup>((resolve) => {
      timer = setTimeout(() => resolve({ status: "unavailable" }), TIMEOUT_MS);
    });
    const call = (async (): Promise<ReferralLookup> => {
      const { data, error } = await admin.rpc("referral_lookup", { p_code: normalized });
      if (error) {
        if (error.code !== "PGRST202") console.error(JSON.stringify({ event: "referral_lookup_failed", code: error.code ?? "unknown" }));
        return { status: "unavailable" };
      }
      const r = (Array.isArray(data) ? data[0] : data) as { status?: string; code?: string } | null;
      if (r?.status === "ok" && typeof r.code === "string" && normalizeReferralCode(r.code)) return { status: "ok", code: normalizeReferralCode(r.code)! };
      if (r?.status === "invalid" || r?.status === "not_found") return { status: r.status };
      return { status: "unavailable" };
    })().catch((): ReferralLookup => ({ status: "unavailable" }));
    return await Promise.race([call, timeout]);
  } catch {
    return { status: "unavailable" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
