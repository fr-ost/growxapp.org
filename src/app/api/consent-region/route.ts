import { consentRequiredIn } from "@/config/consent";

export const dynamic = "force-dynamic";

/** Whether this visitor must be asked before analytics and advertising load. Vercel names the country; it is not stored. */
export function GET(request: Request) {
  return Response.json({ required: consentRequiredIn(request.headers.get("x-vercel-ip-country")) }, { headers: { "Cache-Control": "private, max-age=3600" } });
}
