import type { ReactNode } from "react";
import { payoutNetwork } from "@/config/referrals";
import { Badge } from "@/components/ui/primitives";

/**
 * Display helpers for the referral and withdrawal admin pages (docs/REFERRALS.md section 7). Pure: no hooks, no server
 * imports, so both the server pages and the client controls use them.
 */

export interface FlagView {
  code: string;
  detail: unknown;
}

export const FLAG_LABELS: Record<string, string> = {
  new_account: "New account",
  burst: "Many sign-ups in one day",
  inactive_friends: "Inactive friends",
  negative_balance: "Negative balance",
  suspended: "Suspended",
  new_address: "New address",
  shared_address: "Shared address",
};

/** Flags shown as a warning badge (the rest are neutral hints). */
export const WARN_FLAGS: ReadonlySet<string> = new Set(["negative_balance", "suspended", "shared_address"]);

export const WITHDRAWAL_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  paid: "Paid",
  rejected: "Rejected",
  canceled: "Canceled",
};

export const withdrawalTone = (status: string) => (status === "paid" ? "ok" : status === "processing" ? "accent" : status === "rejected" ? "warn" : "neutral");

export const REFERRAL_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Not counted",
  canceled: "Canceled",
};

export const referralTone = (status: string) => (status === "verified" ? "ok" : status === "rejected" || status === "canceled" ? "warn" : "neutral");

export const REWARD_NOTE_LABELS: Record<string, string> = {
  granted: "days granted",
  partial: "partial (limit reached)",
  cap_reached: "limit reached, commission only",
  lifetime: "lifetime, commission only",
  referrer_deleted: "referrer deleted",
};

export const LEDGER_KIND_LABELS: Record<string, string> = {
  commission: "Commission",
  commission_reversal: "Commission reversed",
  withdrawal: "Withdrawal",
  withdrawal_return: "Withdrawal returned",
  withdrawal_correction: "Withdrawal recorded as paid",
  plan_purchase: "Premium bought with balance",
};

export const BONUS_SOURCE_LABELS: Record<string, string> = {
  referral_reward: "Referral reward",
  balance_purchase: "Bought with balance",
  clawback: "Taken back",
  rebase: "Moved",
};

/** Labels for the admin_actions rows the referral functions write (admin_log_action). */
export const REFERRAL_ADMIN_ACTION_LABELS: Record<string, string> = {
  withdrawal_start: "Started a payout",
  withdrawal_release: "Released a payout",
  withdrawal_paid: "Marked a payout as paid",
  withdrawal_reject: "Rejected a withdrawal",
  withdrawal_correct: "Recorded a rejected payout as paid",
  referral_cancel: "Canceled a referral",
};

export const isReferralAdminAction = (action: string) => action in REFERRAL_ADMIN_ACTION_LABELS;

/** "$12.34" (or "-$1.00") from US cents. */
export const usd = (minor: number | null | undefined) => {
  if (minor === null || minor === undefined || !Number.isFinite(minor)) return "-";
  return `${minor < 0 ? "-" : ""}$${(Math.abs(minor) / 100).toFixed(2)}`;
};

export const networkLabel = (id: string | null | undefined) => (id ? payoutNetwork(id)?.label ?? id : "-");

/** Explorer link for a payout transaction, or null for an unknown network. */
export const explorerUrl = (network: string, txHash: string) => {
  const n = payoutNetwork(network);
  return n ? n.explorerTx + encodeURIComponent(txHash) : null;
};

/** "TXyz12…9abc": enough to recognise an address without showing it in full. */
export const shortAddress = (a: string | null | undefined) => (!a ? "-" : a.length <= 14 ? a : `${a.slice(0, 6)}…${a.slice(-4)}`);

/** One line for an admin_actions row written by a referral function, from its label and details. */
export function referralActionText(action: string, details: Record<string, unknown>, fallback: string): string {
  const label = REFERRAL_ADMIN_ACTION_LABELS[action] ?? fallback;
  const amount = typeof details.amount_minor === "number" ? usd(details.amount_minor) : null;
  const network = typeof details.network === "string" ? networkLabel(details.network) : null;
  const parts: string[] = [];
  if (amount) parts.push(network ? `${amount} on ${network}` : amount);
  if (action === "referral_cancel") {
    const days = Number(details.days_removed ?? 0);
    const reversed = Number(details.reversed_minor ?? 0);
    if (days) parts.push(`${days} bonus day${days === 1 ? "" : "s"} taken back`);
    if (reversed) parts.push(`${usd(reversed)} commission reversed`);
  }
  return parts.length ? `${label}: ${parts.join(", ")}` : label;
}

const flagDetail = (d: unknown) => (typeof d === "string" ? d : d === null || d === undefined ? "" : JSON.stringify(d));

/** Referrer and payout flags as badges; the detail is in the tooltip and the accessible name. */
export function FlagBadges({ flags, empty = null }: { flags: FlagView[] | null | undefined; empty?: ReactNode }) {
  if (!flags?.length) return <>{empty}</>;
  return (
    <span className="inline-flex flex-wrap gap-1" data-testid="referral-flags">
      {flags.map((f, i) => {
        const label = FLAG_LABELS[f.code] ?? f.code;
        const detail = flagDetail(f.detail);
        return (
          <span key={`${f.code}${i}`} title={detail || undefined} aria-label={detail ? `${label}: ${detail}` : label} data-flag={f.code}>
            <Badge tone={WARN_FLAGS.has(f.code) ? "warn" : "neutral"}>{label}</Badge>
          </span>
        );
      })}
    </span>
  );
}
