import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getNowPaymentsConfig } from "@/lib/billing/config";
import { displayPayoutAddress } from "@/lib/referrals/address";

/**
 * Admin wrappers over the referral and withdrawal RPCs (docs/REFERRALS.md sections 4.10 and 7). Same names as the SQL
 * functions in camelCase. They THROW AdminRpcError on a database error, like the other console loaders: pages call them
 * with .catch(() => null) and show a notice; API routes map code 42501 to 404 and anything else to 503. Callers MUST have
 * checked the session user is an admin; the database checks again (_is_admin).
 */

export class AdminRpcError extends Error {
  constructor(
    readonly fn: string,
    readonly code: string | null,
  ) {
    super(`${fn} failed: ${code ?? "unknown"}`);
  }
}

export interface AdminFlag {
  /** new_account | burst | inactive_friends | negative_balance | suspended | new_address | shared_address | account_deleted */
  code: string;
  detail: unknown;
}

export const WITHDRAWAL_FILTERS = ["all", "open", "pending", "processing", "paid", "rejected", "canceled"] as const;
export type WithdrawalFilter = (typeof WITHDRAWAL_FILTERS)[number];
export const REFERRAL_FILTERS = ["all", "pending", "verified", "rejected", "canceled"] as const;
export type ReferralFilter = (typeof REFERRAL_FILTERS)[number];

export const parseWithdrawalFilter = (v: unknown): WithdrawalFilter => ((WITHDRAWAL_FILTERS as readonly unknown[]).includes(v) ? (v as WithdrawalFilter) : "open");
export const parseReferralFilter = (v: unknown): ReferralFilter => ((REFERRAL_FILTERS as readonly unknown[]).includes(v) ? (v as ReferralFilter) : "all");

/** snake_case keys to camelCase, deeply (RPC results). */
export function camelize<T = unknown>(v: unknown): T {
  if (Array.isArray(v)) return v.map((x) => camelize(x)) as T;
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase()), camelize(x)])) as T;
  }
  return v as T;
}

async function rpc(admin: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await admin.rpc(fn, args);
  if (error) throw new AdminRpcError(fn, error.code ?? null);
  const r = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  if (!r || typeof r !== "object" || typeof r.status !== "string") throw new AdminRpcError(fn, "bad_result");
  return r;
}

// ------------------------------------------------------------ withdrawals
export interface AdminWithdrawalRow {
  id: string;
  userId: string;
  email: string | null;
  amountMinor: number;
  network: string;
  /** Canonical (EVM lower case). Show it in full only while the request is processing. */
  address: string;
  /** EIP-55 for EVM networks. */
  displayAddress: string;
  status: "pending" | "processing" | "paid" | "rejected" | "canceled";
  firstAddress: boolean;
  holdUntil: string | null;
  createdAt: string;
  startedAt: string | null;
  startedByEmail: string | null;
  decidedAt: string | null;
  decidedByEmail: string | null;
  txHash: string | null;
  rejectReason: string | null;
  /** admin_correct_withdrawal accepts it: rejected or canceled after it was started (release clears startedAt). */
  correctable: boolean;
  availableMinor: number;
  /** The requester's account was deleted: the balance is forfeited (1.11); a payout cannot start, reject closes it. */
  accountDeleted: boolean;
  flags: AdminFlag[];
}

export interface AdminWithdrawalList {
  total: number;
  counts: { pending: number; processing: number; paid: number; rejected: number; canceled: number };
  rows: AdminWithdrawalRow[];
}

export async function adminListWithdrawals(
  admin: SupabaseClient,
  adminId: string,
  opts: { status?: WithdrawalFilter; limit?: number; offset?: number } = {},
): Promise<AdminWithdrawalList> {
  const r = camelize<Record<string, unknown>>(
    await rpc(admin, "admin_list_withdrawals", { p_admin: adminId, p_status: opts.status ?? "all", p_limit: opts.limit ?? 50, p_offset: opts.offset ?? 0 }),
  );
  const counts = (r.counts ?? {}) as Partial<AdminWithdrawalList["counts"]>;
  const rows = ((r.rows ?? []) as Omit<AdminWithdrawalRow, "displayAddress">[]).map((w) => ({
    ...w,
    amountMinor: Number(w.amountMinor ?? 0),
    correctable: w.correctable === true,
    availableMinor: Number(w.availableMinor ?? 0),
    accountDeleted: w.accountDeleted === true,
    flags: Array.isArray(w.flags) ? w.flags : [],
    displayAddress: displayPayoutAddress(w.network, w.address ?? ""),
  }));
  return {
    total: Number(r.total ?? rows.length),
    counts: { pending: Number(counts.pending ?? 0), processing: Number(counts.processing ?? 0), paid: Number(counts.paid ?? 0), rejected: Number(counts.rejected ?? 0), canceled: Number(counts.canceled ?? 0) },
    rows,
  };
}

/** Open requests (pending + processing), for the Withdrawals tab badge and the overview card. */
export async function loadOpenWithdrawalCount(admin: SupabaseClient, adminId: string): Promise<number> {
  const { counts } = await adminListWithdrawals(admin, adminId, { status: "open", limit: 1, offset: 0 });
  return counts.pending + counts.processing;
}

export type AdminActionResult = { status: string } & Record<string, unknown>;

/**
 * pending -> processing. started (network, address, amountMinor, availableMinor) | not_found | not_pending |
 * account_deleted (the balance is forfeited: reject instead) | on_hold (holdUntil) | self.
 */
export async function adminStartWithdrawal(admin: SupabaseClient, adminId: string, id: string): Promise<AdminActionResult> {
  return camelize(await rpc(admin, "admin_start_withdrawal", { p_admin: adminId, p_id: id }));
}

/** processing -> pending (no funds were sent). released | not_found | not_processing | self | reason_required. */
export async function adminReleaseWithdrawal(admin: SupabaseClient, adminId: string, id: string, reason: string): Promise<AdminActionResult> {
  return camelize(await rpc(admin, "admin_release_withdrawal", { p_admin: adminId, p_id: id, p_reason: reason }));
}

/** processing -> paid. paid | not_found | not_processing | self | invalid_tx_hash | tx_hash_used. */
export async function adminApproveWithdrawal(admin: SupabaseClient, adminId: string, id: string, txHash: string): Promise<AdminActionResult> {
  return camelize(await rpc(admin, "admin_approve_withdrawal", { p_admin: adminId, p_id: id, p_tx_hash: txHash }));
}

/**
 * pending or processing -> rejected (the amount returns), only when the row is still in `expected`, the status the admin
 * acted on ('processing' only with the "No funds were sent" confirmation).
 * rejected | not_found | not_pending | state_changed (current) | self | reason_required.
 */
export async function adminRejectWithdrawal(
  admin: SupabaseClient,
  adminId: string,
  id: string,
  reason: string,
  expected: "pending" | "processing",
): Promise<AdminActionResult> {
  return camelize(await rpc(admin, "admin_reject_withdrawal", { p_admin: adminId, p_id: id, p_reason: reason, p_expected_status: expected }));
}

/** rejected, or released and then canceled, after a start -> paid (debits again). corrected | not_found | not_correctable | self | invalid_tx_hash | tx_hash_used | reason_required. */
export async function adminCorrectWithdrawal(admin: SupabaseClient, adminId: string, id: string, txHash: string, reason: string): Promise<AdminActionResult> {
  return camelize(await rpc(admin, "admin_correct_withdrawal", { p_admin: adminId, p_id: id, p_tx_hash: txHash, p_reason: reason }));
}

// -------------------------------------------------------------- referrals
/** canceled (daysRemoved, reversedMinor) | not_found | already_canceled | already_rejected | self | reason_required. `referredId` = the friend. */
export async function adminCancelReferral(admin: SupabaseClient, adminId: string, referredId: string, reason: string): Promise<AdminActionResult> {
  return camelize(await rpc(admin, "admin_cancel_referral", { p_admin: adminId, p_referred: referredId, p_reason: reason }));
}

export interface AdminReferralStats {
  codes: number;
  referrals: number;
  pending: number;
  verified: number;
  rejected: number;
  canceled: number;
  daysGranted: number;
  commissionMinor: number;
  reversedMinor: number;
  pendingMinor: number;
  availableMinor: number;
  paidOutMinor: number;
  openWithdrawals: number;
  openWithdrawalsMinor: number;
  processingWithdrawals: number;
  issues: number;
}

export interface AdminReferralRow {
  referredUserId: string;
  referredEmail: string | null;
  referrerId: string;
  referrerEmail: string | null;
  code: string;
  source: "signup" | "late";
  status: "pending" | "verified" | "rejected" | "canceled";
  statusReason: string | null;
  createdAt: string;
  verifiedAt: string | null;
  rewardDays: number;
  rewardNote: string | null;
  commissionMinor: number;
  referrerFlags: AdminFlag[];
}

export interface AdminTopReferrer {
  userId: string;
  email: string | null;
  referrals: number;
  verified: number;
  commissionMinor: number;
  flags: AdminFlag[];
}

export interface AdminReferralIssue {
  id: number;
  context: string;
  ref: string | null;
  sqlstate: string | null;
  message: string | null;
  createdAt: string;
}

export interface AdminReferralOverview {
  stats: AdminReferralStats;
  total: number;
  rows: AdminReferralRow[];
  topReferrers: AdminTopReferrer[];
  issues: AdminReferralIssue[];
}

export async function adminReferralOverview(
  admin: SupabaseClient,
  adminId: string,
  opts: { status?: ReferralFilter; query?: string; limit?: number; offset?: number } = {},
): Promise<AdminReferralOverview> {
  const r = camelize<Record<string, unknown>>(
    await rpc(admin, "admin_referral_overview", {
      p_admin: adminId,
      p_status: opts.status ?? "all",
      p_query: opts.query?.trim() || null,
      p_limit: opts.limit ?? 50,
      p_offset: opts.offset ?? 0,
    }),
  );
  return {
    stats: (r.stats ?? {}) as AdminReferralStats,
    total: Number(r.total ?? 0),
    rows: (r.rows ?? []) as AdminReferralRow[],
    topReferrers: (r.topReferrers ?? []) as AdminTopReferrer[],
    issues: (r.issues ?? []) as AdminReferralIssue[],
  };
}

export interface AdminUserReferrals {
  codes: { code: string; kind: "auto" | "custom" }[];
  referredBy: { referrerId: string; email: string | null; code: string; status: string; createdAt: string; verifiedAt: string | null; rewardDays: number } | null;
  friends: { userId: string; email: string | null; status: string; createdAt: string; verifiedAt: string | null; rewardDays: number; rewardNote: string | null; commissionMinor: number }[];
  balance: { pendingMinor: number; availableMinor: number };
  /** Latest 50 ledger lines (camelCase of the balance_ledger columns). */
  ledger: Record<string, unknown>[];
  /** Latest 20 withdrawal requests (camelCase), each with displayAddress. */
  withdrawals: (Record<string, unknown> & { network?: string; address?: string; displayAddress: string })[];
  /** pausedDays: the unused length banked while a lifetime covers the account (the dates are then an empty segment). */
  bonus: { startsAt: string; expiresAt: string; pausedDays: number | null } | null;
  /** Latest 20 premium_extension_events (camelCase). */
  bonusEvents: Record<string, unknown>[];
  flags: AdminFlag[];
}

function bonusOf(raw: unknown): AdminUserReferrals["bonus"] {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const paused = b.pausedDays == null ? null : Number(b.pausedDays);
  return { startsAt: String(b.startsAt ?? ""), expiresAt: String(b.expiresAt ?? ""), pausedDays: paused !== null && Number.isFinite(paused) ? paused : null };
}

/** One account's referral side for the admin user page; null when the user does not exist. Throws on a DB error. */
export async function adminUserReferrals(admin: SupabaseClient, adminId: string, userId: string): Promise<AdminUserReferrals | null> {
  const raw = await rpc(admin, "admin_user_referrals", { p_admin: adminId, p_user: userId });
  if (raw.status === "user_not_found") return null;
  const r = camelize<Record<string, unknown>>(raw);
  const withdrawals = ((r.withdrawals ?? []) as (Record<string, unknown> & { network?: string; address?: string })[]).map((w) => ({
    ...w,
    displayAddress: displayPayoutAddress(String(w.network ?? ""), String(w.address ?? "")),
  }));
  return {
    codes: (r.codes ?? []) as AdminUserReferrals["codes"],
    referredBy: (r.referredBy ?? null) as AdminUserReferrals["referredBy"],
    friends: (r.friends ?? []) as AdminUserReferrals["friends"],
    balance: { pendingMinor: Number((r.balance as Record<string, unknown> | undefined)?.pendingMinor ?? 0), availableMinor: Number((r.balance as Record<string, unknown> | undefined)?.availableMinor ?? 0) },
    ledger: (r.ledger ?? []) as Record<string, unknown>[],
    withdrawals,
    bonus: bonusOf(r.bonus),
    bonusEvents: (r.bonusEvents ?? []) as Record<string, unknown>[],
    flags: (r.flags ?? []) as AdminFlag[],
  };
}

/** /admin/referrals notice "Crypto is in sandbox mode: sandbox payments never earn commission." while NOWPAYMENTS_ENV=sandbox. */
export const cryptoSandboxMode = (): boolean => getNowPaymentsConfig().environment === "sandbox";
