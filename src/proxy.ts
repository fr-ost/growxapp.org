import { NextResponse, type NextRequest } from "next/server";
import { AI_CRAWLER_UA } from "@/lib/ai-crawlers";
import { isReservedReferralName, normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE, referralCookieOptions } from "@/lib/referrals/cookies";
import { lookupReferralCode } from "@/lib/referrals/lookup";
import { updateSession } from "@/lib/supabase/proxy-session";

/** Pages that need a session (the first matcher entries below). */
const SESSION_PAGES = ["/dashboard", "/account", "/admin", "/invoices", "/checkout"];
const needsSession = (path: string) => SESSION_PAGES.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // One structured line per page an AI crawler fetches (bot name and path only, no personal data): see Vercel logs.
  const bot = (request.headers.get("user-agent") ?? "").match(AI_CRAWLER_UA)?.[0];
  if (bot) console.log(JSON.stringify({ event: "ai_crawler", bot, path }));
  const ref = await referralFromQuery(request);
  // Make the cookie visible to this same request's render (the sign-up page pre-fills from it).
  if (ref) request.cookies.set(REFERRAL_COOKIE, ref);
  const res = needsSession(path) ? await updateSession(request) : ref ? NextResponse.next({ request }) : NextResponse.next();
  if (ref) res.cookies.set(REFERRAL_COOKIE, ref, referralCookieOptions(request.nextUrl.protocol === "https:"));
  return res;
}

/**
 * ?ref=CODE on any page (docs/REFERRALS.md section 5.3): the code to store in gx_ref, or null to leave the cookie alone.
 * A bad format or a reserved name (directory tags such as ?ref=producthunt) is ignored. With no gx_ref yet, or the same
 * value, the code is stored; a different existing value is replaced only by a code that resolves, so a dead link never
 * replaces a working one.
 */
async function referralFromQuery(request: NextRequest): Promise<string | null> {
  const raw = request.nextUrl.searchParams.get("ref");
  if (raw === null) return null;
  const code = normalizeReferralCode(raw);
  if (!code || isReservedReferralName(code)) return null;
  const existing = request.cookies.get(REFERRAL_COOKIE)?.value;
  if (!existing || existing === code) return code;
  const r = await lookupReferralCode(code);
  return r.status === "ok" ? r.code : null;
}

export const config = {
  matcher: [
    // Only pages that need a session. Public pages stay static; /api/* does its own auth.
    "/dashboard/:path*",
    "/account/:path*",
    "/admin/:path*",
    "/invoices/:path*",
    "/checkout/:path*",
    "/checkout",
    // Public pages, but only when an AI crawler asks (the user-agent condition keeps everyone else off this code). The
    // names must stay a literal here; tests/ai-crawlers.test.ts checks they match AI_CRAWLER_UA in src/lib/ai-crawlers.ts.
    {
      source: "/((?!_next/|api/|.*\\.[a-zA-Z0-9]{2,5}$).*)",
      has: [
        {
          type: "header",
          key: "user-agent",
          value:
            ".*(OAI-SearchBot|ChatGPT-User|GPTBot|Claude-SearchBot|Claude-User|ClaudeBot|PerplexityBot|Perplexity-User|Applebot|bingbot|DuckAssistBot|Amazonbot|meta-externalagent|MistralAI-User).*",
        },
      ],
    },
    // Public pages, but only when the URL carries ?ref= (a referral link): stores the gx_ref cookie. Keep this AFTER the
    // AI-crawler entry (tests/ai-crawlers.test.ts reads the first object). /r/CODE is its own route handler.
    { source: "/((?!_next/|api/|r/|.*\\.[a-zA-Z0-9]{2,5}$).*)", has: [{ type: "query", key: "ref" }] },
  ],
};
