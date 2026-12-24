import { REFERRAL } from "@/config/referrals";
import { formatUsd } from "@/config/pricing";
import { isReferralNoticeStatus } from "@/lib/referrals/notice";

/**
 * Pure wording and formatting for the referral panels (docs/REFERRALS.md section 6). Every number comes from REFERRAL,
 * the overview's settings or getBillable(), never a literal.
 */

/** "2026-12-01" (a UTC day) or an ISO time to "Dec 1, 2026"; "" when missing or invalid. */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(d);
}

/** An exact deadline: "Dec 8, 2026, 10:00 AM UTC". */
export function formatDeadline(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(d)} UTC`;
}

/** Cents as dollars with the minus sign in front: "$12.50", "-$2.99" (formatUsd alone would give "$-2.99"). */
export const usdMinor = (cents: number): string => `${cents < 0 ? "-" : ""}${formatUsd(Math.abs(cents))}`;

/**
 * Whether a ledger line shows its "available {date}" tag. The overview's `pending` flag (the server's
 * `available_at > now()`, the same comparison as the Pending total) decides when present. Without it (an older
 * database), the UTC days decide: the line was pending when written (available on a later day than it was created)
 * and its availability day has not ended, so a line never loses its tag while its amount is still in Pending.
 */
export function ledgerLinePending(l: { createdOn: string; availableOn: string; pending?: boolean | null }, now: number): boolean {
  if (typeof l.pending === "boolean") return l.pending;
  if (!l.availableOn || !(l.availableOn > l.createdOn)) return false;
  const end = Date.parse(`${l.availableOn}T00:00:00Z`) + 86_400_000;
  return Number.isFinite(end) && end > now;
}

/** Cents with a sign for ledger lines: "+$1.49", "-$10.00". */
export const signedUsd = (cents: number): string => `${cents < 0 ? "-" : "+"}${formatUsd(Math.abs(cents))}`;

/** The late-entry box: what a code does (nothing for the person who enters it) and until when it can be entered. */
export const lateEntryLine = (until: string | null): string => {
  const by = formatDeadline(until);
  return `If someone invited you, enter their code ${by ? `by ${by}` : `within ${REFERRAL.attachWindowDays} days of signing up`} and before you link an X account or press Start in the extension. They earn a commission if you buy Premium. Your price stays the same.`;
};

/**
 * The one-time notice after the first activation (`?referral=<status>`); null for anything else. `referredNow` is the
 * current overview's `referred`: once the account has a referrer (a code accepted in the late-entry box after the
 * notice, or any other way), a warning about the refused code is out of date and is not shown.
 */
export function activationNotice(status: unknown, lateEntryUntil: string | null, referredNow = false): { tone: "success" | "warn"; text: string } | null {
  if (!isReferralNoticeStatus(status)) return null;
  if (status !== "attached" && referredNow) return null;
  const until = formatDeadline(lateEntryUntil);
  switch (status) {
    case "attached":
      return { tone: "success", text: "Your referral code was accepted." };
    case "invalid_code":
    case "not_found":
      return { tone: "warn", text: `We couldn't find that referral code.${until ? ` You can enter a code below until ${until}.` : ""}` };
    case "error":
      return { tone: "warn", text: `We couldn't apply the referral code right now.${until ? ` You can enter it below until ${until}.` : ""}` };
    default:
      return { tone: "warn", text: "Your referral code could not be used for this account. Your trial is not affected." };
  }
}

export type FriendStatus = "pending" | "verified" | "rejected" | "canceled";

/** The label in the list of referred people. Only a friend from before the commission-only program has reward days. */
export function friendStatusLabel(f: { status: FriendStatus; rewardDays: number }): string {
  switch (f.status) {
    case "pending":
      return "Signed up";
    case "rejected":
      return "Not counted: this X account was already used with GrowX";
    case "canceled":
      return "Canceled";
    case "verified":
      return f.rewardDays > 0 ? `Verified, +${f.rewardDays} Premium days` : "Verified";
  }
}

export const LEDGER_LABEL: Record<string, string> = {
  commission: "Commission",
  commission_reversal: "Commission reversed",
  withdrawal: "Payout request",
  withdrawal_return: "Payout amount returned",
  withdrawal_correction: "Payout recorded as sent",
  plan_purchase: "Premium bought with balance",
};

export const WITHDRAWAL_LABEL: Record<string, { text: string; tone: "ok" | "warn" | "neutral" | "accent" }> = {
  pending: { text: "Pending", tone: "neutral" },
  processing: { text: "Being paid", tone: "accent" },
  paid: { text: "Paid", tone: "ok" },
  rejected: { text: "Rejected", tone: "warn" },
  canceled: { text: "Canceled", tone: "neutral" },
};

/** A long address shortened for lists: first 6 and last 4 characters. The confirm step always shows it in full. */
export const shortAddress = (a: string): string => (a.length > 14 ? `${a.slice(0, 6)}...${a.slice(-4)}` : a);
