// Client-safe words for deleting an account (docs/ADMIN.md, "Deleting an account"). The rules are in the database:
// admin_delete_check and admin_delete_user.

/** Shown where an admin list would name an account that no longer exists. */
export const DELETED_ACCOUNT = "(deleted account)";

/** Fixed choices, so the audit log never holds typed text about a person who asked to be forgotten. */
export const DELETE_REASONS = [
  { id: "user_request", label: "The user asked for it" },
  { id: "duplicate", label: "Duplicate account" },
  { id: "abuse", label: "Spam or abuse" },
] as const;
export type DeleteReason = (typeof DELETE_REASONS)[number]["id"];
export const DELETE_REASON_IDS = DELETE_REASONS.map((r) => r.id) as [DeleteReason, ...DeleteReason[]];
export const deleteReasonLabel = (id: string | null) => DELETE_REASONS.find((r) => r.id === id)?.label ?? id;

/** What stands in the way of a deletion (admin_delete_check), as loaded by the user page. */
export type DeletionCheck = { status: "ok"; blocks: string[] } | { status: "not_installed" } | { status: "error" };

const BLOCKS: Record<string, string> = {
  self: "This is your own account. You cannot delete it here.",
  target_is_admin: "This account is an administrator. Remove it from public.admins in the Supabase SQL Editor first.",
  card_renews: "A card plan still renews. Cancel it in the Freemius dashboard first, or the card would be charged again. Then reload this page.",
  payout_open: "A withdrawal request is open. Pay or reject it on the Withdrawals tab first.",
  payment_open: "A checkout or crypto payment is still open. Wait until it is finished. An unused checkout closes by itself after an hour.",
};
export const blockText = (code: string) => BLOCKS[code] ?? code;

/** What this account would lose, to read before deleting it. `balance` is null when it could not be loaded. */
export function deletionWarnings(a: { refundsDue: number; balance: { availableMinor: number; pendingMinor: number } | null; paidPlan: string | null; suspended: boolean }): string[] {
  const balance = a.balance ? a.balance.availableMinor + a.balance.pendingMinor : 0;
  return [
    a.refundsDue > 0 && "An order of this account is marked as needing a refund. If you have not paid it back yet, do that first: after the deletion the order no longer shows whose it was.",
    !a.balance && "The referral balance could not be checked. Money left on it would be lost.",
    balance > 0 && `A referral balance of $${(balance / 100).toFixed(2)} would be lost. Our Terms ask people to withdraw it first.`,
    a.paidPlan && `${a.paidPlan} would end now, without a refund.`,
    a.suspended && "This account is suspended. Once it is deleted, the same person can sign up again.",
  ].filter((w): w is string => !!w);
}
