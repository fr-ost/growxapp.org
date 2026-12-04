/**
 * The one-time activation notice (docs/REFERRALS.md sections 5.5 and 6): /auth/callback, /auth/confirm, loginAction and
 * signupAction add `referral=<status>` to the redirect only when this activation started the trial, the target is the
 * dashboard and the status is one the dashboard explains. Nothing is stored. Pure.
 */

export const REFERRAL_NOTICE_STATUSES = ["attached", "self", "same_email", "same_device", "cycle", "not_new", "already_referred", "invalid_code", "not_found", "error"] as const;
export type ReferralNoticeStatus = (typeof REFERRAL_NOTICE_STATUSES)[number];

export const isReferralNoticeStatus = (v: unknown): v is ReferralNoticeStatus => (REFERRAL_NOTICE_STATUSES as readonly unknown[]).includes(v);

/** `next` (a safe relative path) with `referral=<status>` added when the rule above holds; unchanged otherwise. */
export function withReferralNotice(next: string, trial: string, referral: string | null | undefined): string {
  if (trial !== "started" || !isReferralNoticeStatus(referral)) return next;
  const url = new URL(next, "https://growx.invalid");
  if (url.pathname !== "/dashboard") return next;
  url.searchParams.set("referral", referral);
  return `${url.pathname}${url.search}${url.hash}`;
}
