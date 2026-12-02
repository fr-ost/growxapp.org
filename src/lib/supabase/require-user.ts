import "server-only";
import { redirect } from "next/navigation";
import { rememberCountryFromRequest } from "@/lib/geo/record-country";
import { getAuthState } from "./user";

/** Server-side gate for protected pages/actions. Does not trust the proxy alone. */
export async function requireUser(returnTo = "/dashboard") {
  const state = await getAuthState();
  if (state.status === "active") {
    // Admin console only: the country code of this request (never the IP), recorded after the response.
    await rememberCountryFromRequest(state.user.id);
    return state.user;
  }
  // Signed in elsewhere: send this browser to the login page, which explains why and clears its stale cookies.
  if (state.status === "revoked") redirect(`/login?error=session_replaced&next=${encodeURIComponent(returnTo)}`);
  // Could not verify the session (database/network): fail closed with an error page, not a misleading login prompt.
  if (state.status === "error") throw new Error("session_check_failed");
  redirect(`/login?next=${encodeURIComponent(returnTo)}`);
}
