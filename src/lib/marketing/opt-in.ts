/**
 * Marketing email consent (docs/EMAIL_MARKETING.md). Pure helpers shared by the sign-up forms, the server actions and
 * /auth/callback.
 *
 * The box on /signup starts unticked and is optional. A tick is saved in the account's user_metadata as the time it was
 * given and the sign-up way. No keys means no consent, so accounts that never saw the box are never on the list.
 */

/** The hidden input both sign-up forms post ("1") while the box is ticked. */
export const OPT_IN_FIELD = "marketing_opt_in";
/** The same tick on the Google callback URL (the account does not exist yet when the form is posted). */
export const OPT_IN_PARAM = "marketing";
export const OPT_IN_AT_KEY = "growx_marketing_opt_in_at";
export const OPT_IN_VIA_KEY = "growx_marketing_opt_in_via";

export type OptInVia = "email" | "google";

/** Exactly "1": anything else (missing, "0", "on", repeated junk) is not a tick. */
export const isOptIn = (v: unknown): boolean => v === "1";

/** The user_metadata a tick adds. Never call it without one. */
export function optInMetadata(via: OptInVia, now: Date = new Date()): Record<string, string> {
  return { [OPT_IN_AT_KEY]: now.toISOString(), [OPT_IN_VIA_KEY]: via };
}
