import "server-only";
import { requestOrigin } from "@/lib/origin";
import { freemiusSandbox, getFreemius } from "./client";

/** The one customer-portal endpoint (must match the public URL the browser calls: the signed action URLs point to it). */
export const PORTAL_PATH = "/api/billing/card/portal";

/**
 * Freemius customer portal for the signed-in user, headless: GET ?action=portal_data returns the user's card
 * subscriptions, payments and signed action URLs (cancel renewal, invoice PDF); the SDK verifies each action's token.
 * The user is identified only by the session's email; the portal never sees another account.
 */
export async function processPortalRequest(request: Request, email: string): Promise<Response> {
  const fs = getFreemius();
  const processor = fs.customerPortal.request.createProcessor({
    portalEndpoint: `${await requestOrigin()}${PORTAL_PATH}`,
    isSandbox: freemiusSandbox(),
    getUser: async () => {
      const fsUser = await fs.api.user.retrieveByEmail(email);
      return fsUser?.id ? { id: String(fsUser.id), email } : { email };
    },
  });
  return processor(request);
}
