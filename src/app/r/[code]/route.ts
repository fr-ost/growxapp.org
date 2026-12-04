import { NextResponse, type NextRequest } from "next/server";
import { isReservedReferralName, normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE, referralCookieOptions } from "@/lib/referrals/cookies";
import { lookupReferralCode } from "@/lib/referrals/lookup";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function to(request: NextRequest, code: string | null): NextResponse {
  const url = new URL("/signup", request.nextUrl.origin);
  if (code) url.searchParams.set("ref", code);
  const res = NextResponse.redirect(url, 307);
  for (const [k, v] of Object.entries(HEADERS)) res.headers.set(k, v);
  return res;
}

/**
 * GET /r/CODE: a referral link (docs/REFERRALS.md section 5.3). A code that resolves is stored in gx_ref (60 days) and
 * the visitor goes to /signup?ref=CODE. A bad format, a reserved name or a code that does not resolve leaves gx_ref
 * untouched (so a dead link never replaces a working one) and goes to plain /signup. When the check is unavailable the
 * code is stored only if there is no gx_ref yet.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code: param } = await ctx.params;
  let raw = param;
  try {
    raw = decodeURIComponent(param);
  } catch {
    // keep the raw value; it fails the format check below
  }
  const code = normalizeReferralCode(raw);
  if (!code || isReservedReferralName(code)) return to(request, null);
  const r = await lookupReferralCode(code);
  if (r.status === "not_found" || r.status === "invalid") return to(request, null);
  const secure = request.nextUrl.protocol === "https:";
  if (r.status === "ok") {
    const res = to(request, r.code);
    res.cookies.set(REFERRAL_COOKIE, r.code, referralCookieOptions(secure));
    return res;
  }
  const res = to(request, code);
  if (!request.cookies.get(REFERRAL_COOKIE)?.value) res.cookies.set(REFERRAL_COOKIE, code, referralCookieOptions(secure));
  return res;
}
