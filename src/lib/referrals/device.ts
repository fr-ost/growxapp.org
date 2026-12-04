import "server-only";
import { cookies } from "next/headers";
import { parseSeenTokens, SEEN_COOKIE } from "./cookies";

export { seenToken, withSeenToken } from "./cookies";

/**
 * The gx_seen tokens of this browser (the accounts that signed in here), for the same-browser referral rule. Returns []
 * when there is no cookie store (Bearer API calls, tests, static generation). Never throws.
 */
export async function readSeenTokens(): Promise<string[]> {
  try {
    const store = await cookies();
    return parseSeenTokens(store.get(SEEN_COOKIE)?.value);
  } catch {
    return [];
  }
}
