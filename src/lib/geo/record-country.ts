import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { getSupabaseServiceKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/** Header Vercel adds to every request with the visitor's country, looked up from the IP address at its edge. */
export const COUNTRY_HEADER = "x-vercel-ip-country";
const EVERY_MS = 6 * 60 * 60 * 1000;
const recent = new Map<string, number>();

/**
 * The visitor's country code from the hosting provider's geolocation header. Only trusted on Vercel (VERCEL=1), which
 * sets the header itself; anywhere else (local, tests) it is ignored. Unknown values (XX, T1) give null.
 */
export function countryFromHeaders(h: Pick<Headers, "get">, env: Record<string, string | undefined> = process.env): string | null {
  if (env.VERCEL !== "1") return null;
  const c = (h.get(COUNTRY_HEADER) ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : null;
}

/**
 * Remember which country a signed-in user connects from, for the admin console. Only the two-letter code is stored,
 * never the IP address. Runs after the response, never blocks or fails the request, and writes at most once every 6
 * hours per user and country from one server instance (the database applies the same limit across instances).
 */
export function rememberCountry(userId: string, h: Pick<Headers, "get">): void {
  try {
    const country = countryFromHeaders(h);
    if (!country || !getSupabaseServiceKey()) return;
    const key = `${userId}:${country}`;
    const now = Date.now();
    if ((recent.get(key) ?? 0) > now - EVERY_MS) return;
    if (recent.size >= 10_000) recent.clear();
    recent.set(key, now);
    after(async () => {
      try {
        const { error } = await createAdminClient().rpc("record_user_country", { p_user: userId, p_country: country });
        if (error) console.error(JSON.stringify({ event: "user_country_failed", code: error.code ?? "unknown" }));
      } catch {
        // network trouble: the next visit after the throttle window tries again
      }
    });
  } catch {
    // bookkeeping only: never let it break a page or an API call
  }
}

/** rememberCountry() with the current request's headers (pages and server actions); a no-op outside a request. */
export async function rememberCountryFromRequest(userId: string): Promise<void> {
  try {
    rememberCountry(userId, await headers());
  } catch {
    // outside a request scope (tests, static generation): nothing to record
  }
}
