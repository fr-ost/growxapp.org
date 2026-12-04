import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BALANCE_PLAN_DAYS, BALANCE_PLANS, PAYOUT_NETWORK_IDS, REFERRAL, isPayoutNetwork, type BalancePlan, type PayoutNetworkId } from "@/config/referrals";
import { getBillable } from "@/lib/billing/catalog";
import { getSupabasePublicConfig, getSupabaseServiceKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { displayPayoutAddress, validatePayoutAddress, type PayoutNetwork } from "./address";
import { normalizeReferralCode } from "./code";
import { readSeenTokens } from "./device";
import { logReferral, rpcFailure } from "./errors";

export { lookupReferralCode, type ReferralLookup } from "./lookup";

/**
 * The referral program's server API for the dashboard and the sign-up flow (docs/REFERRALS.md sections 4.9 and 5.1).
 * Every function uses the service role internally, takes the user id from a VERIFIED session (never from input),
 * never throws, and maps a missing migration (PGRST202 / PGRST205) to "not_installed" and a missing service key or any
 * other error to "unavailable". Logs carry statuses and error codes only.
 */

// ------------------------------------------------------------------ types
export type ReferralAttachStatus = "attached" | "invalid_code" | "not_found" | "self" | "same_email" | "same_device" | "cycle" | "not_new" | "already_referred" | "skipped" | "error";
export type ApplyCodeResult =
  | { status: "attached"; trialExpiresAt: string | null; lifetime: boolean }
  | { status: "invalid_code" | "not_found" | "self" | "same_email" | "same_device" | "cycle" | "too_late" | "has_x_account" | "already_referred" | "no_account" | "not_installed" | "unavailable" };
export type SetCodeStatus = "changed" | "invalid_code" | "blocked" | "taken" | "same_code" | "already_changed" | "no_account" | "not_installed" | "unavailable";
export type WithdrawStatus = "requested" | "invalid_amount" | "below_minimum" | "invalid_network" | "invalid_address" | "insufficient_balance" | "already_open" | "no_account" | "not_installed" | "unavailable";
export type CancelWithdrawalStatus = "canceled" | "not_found" | "processing" | "not_pending" | "not_installed" | "unavailable";
export type BuyPlanStatus = "purchased" | "already_purchased" | "invalid_product" | "insufficient_balance" | "lifetime" | "card_subscription_active" | "no_account" | "not_installed" | "unavailable";

export type ReferralStatus = "pending" | "verified" | "rejected" | "canceled";
export type RewardNote = "granted" | "partial" | "cap_reached" | "lifetime" | "referrer_deleted";
export type LedgerKind = "commission" | "commission_reversal" | "withdrawal" | "withdrawal_return" | "withdrawal_correction" | "plan_purchase";
export type WithdrawalStatus = "pending" | "processing" | "paid" | "rejected" | "canceled";

export interface ReferralSettings {
  rewardDays: number;
  capDays: number;
  friendTrialDays: number;
  commissionBps: number;
  commissionMonths: number;
  pendingDays: number;
  attachWindowDays: number;
  minWithdrawalCents: number;
  newAddressHoldHours: number;
  networks: PayoutNetworkId[];
  plans: Record<BalancePlan, number>;
}

export interface ReferralFriend {
  /** Masked, e.g. "j•••@g•••" ("Friend" when unknown). Never the email. */
  label: string;
  joinedOn: string;
  status: ReferralStatus;
  verifiedOn: string | null;
  rewardDays: number;
  rewardNote: RewardNote | null;
}

export interface ReferralLedgerLine {
  id: number;
  kind: LedgerKind;
  amountMinor: number;
  createdOn: string;
  availableOn: string;
  /** available_at > now() on the server (the Pending total's comparison); null when the database does not send it. */
  pending?: boolean | null;
}

export interface ReferralWithdrawal {
  id: string;
  amountMinor: number;
  network: PayoutNetworkId;
  /** Canonical (EVM lower case). */
  address: string;
  /** What to show: EIP-55 checksum form for EVM networks, the stored address otherwise. */
  displayAddress: string;
  status: WithdrawalStatus;
  firstAddress: boolean;
  holdUntil: string | null;
  createdAt: string;
  decidedAt: string | null;
  txHash: string | null;
  rejectReason: string | null;
}

/** The camelCase mapping of referral_overview() (section 4.9), plus the plan prices from getBillable(). */
export interface ReferralOverview {
  code: string;
  autoCode: string;
  customCode: string | null;
  canChangeCode: boolean;
  referred: { code: string; joinedOn: string; status: ReferralStatus } | null;
  lateEntry: { open: boolean; until: string | null; reason: "too_late" | "has_x_account" | "already_referred" | null };
  lifetime: boolean;
  bonus: { startsAt: string; expiresAt: string } | null;
  /** Unused bonus days banked while a lifetime plan or lifetime gift covers the account (null when not paused). */
  bonusPausedDays: number | null;
  stats: { signedUp: number; pending: number; verified: number; notCounted: number; canceled: number; daysEarned: number; daysCap: number; commissionTotalMinor: number };
  friends: ReferralFriend[];
  balance: { pendingMinor: number; availableMinor: number; nextAvailableAt: string | null };
  ledger: ReferralLedgerLine[];
  withdrawals: ReferralWithdrawal[];
  openWithdrawalId: string | null;
  settings: ReferralSettings;
  prices: { PRO_MONTHLY: number; PRO_YEARLY: number };
}

// ---------------------------------------------------------------- helpers
type Rpc = { status: "ok"; data: Record<string, unknown> } | { status: "not_installed" | "unavailable" };

async function call(fn: string, args: Record<string, unknown>): Promise<Rpc> {
  let admin: SupabaseClient;
  try {
    admin = createAdminClient();
  } catch {
    return { status: "unavailable" };
  }
  try {
    const { data, error } = await admin.rpc(fn, args);
    if (error) return { status: rpcFailure(`${fn}_failed`, error) };
    const r = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
    if (!r || typeof r !== "object") return { status: "unavailable" };
    return { status: "ok", data: r };
  } catch (e) {
    console.error(JSON.stringify({ event: `${fn}_failed`, code: e instanceof Error ? e.name : "unknown" }));
    return { status: "unavailable" };
  }
}

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.map(obj) : []);
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
const known = <T extends string>(v: unknown, allowed: readonly T[]): T | null => (allowed.includes(v as T) ? (v as T) : null);

const STATUSES = ["pending", "verified", "rejected", "canceled"] as const;
const NOTES = ["granted", "partial", "cap_reached", "lifetime", "referrer_deleted"] as const;
const KINDS = ["commission", "commission_reversal", "withdrawal", "withdrawal_return", "withdrawal_correction", "plan_purchase"] as const;
const W_STATUSES = ["pending", "processing", "paid", "rejected", "canceled"] as const;

function mapSettings(raw: unknown): ReferralSettings {
  const s = obj(raw);
  const plans = obj(s.plans);
  const networks = Array.isArray(s.networks) ? (s.networks.filter(isPayoutNetwork) as PayoutNetworkId[]) : [];
  return {
    rewardDays: num(s.reward_days, REFERRAL.rewardDays),
    capDays: num(s.cap_days, REFERRAL.capDays),
    friendTrialDays: num(s.friend_trial_days, REFERRAL.friendTrialDays),
    commissionBps: num(s.commission_bps, REFERRAL.commissionBps),
    commissionMonths: num(s.commission_months, REFERRAL.commissionMonths),
    pendingDays: num(s.pending_days, REFERRAL.pendingDays),
    attachWindowDays: num(s.attach_window_days, REFERRAL.attachWindowDays),
    minWithdrawalCents: num(s.min_withdrawal_minor, REFERRAL.minWithdrawalCents),
    newAddressHoldHours: num(s.new_address_hold_hours, REFERRAL.newAddressHoldHours),
    networks: networks.length ? networks : [...PAYOUT_NETWORK_IDS],
    plans: { PRO_MONTHLY: num(plans.PRO_MONTHLY, BALANCE_PLAN_DAYS.PRO_MONTHLY), PRO_YEARLY: num(plans.PRO_YEARLY, BALANCE_PLAN_DAYS.PRO_YEARLY) },
  };
}

/** Maps the snake_case referral_overview() result. Exported for tests. */
export function mapReferralOverview(r: Record<string, unknown>): ReferralOverview {
  const referred = r.referred ? obj(r.referred) : null;
  const late = obj(r.late_entry);
  const bonus = r.bonus ? obj(r.bonus) : null;
  const stats = obj(r.stats);
  const balance = obj(r.balance);
  const code = str(r.code) ?? str(r.auto_code) ?? "";
  return {
    code,
    autoCode: str(r.auto_code) ?? code,
    customCode: str(r.custom_code),
    canChangeCode: r.can_change_code === true,
    referred: referred ? { code: str(referred.code) ?? "", joinedOn: str(referred.joined_on) ?? "", status: pick(referred.status, STATUSES, "pending") } : null,
    lateEntry: { open: late.open === true, until: str(late.until), reason: known(late.reason, ["too_late", "has_x_account", "already_referred"] as const) },
    lifetime: r.lifetime === true,
    bonus: bonus && str(bonus.starts_at) && str(bonus.expires_at) ? { startsAt: str(bonus.starts_at)!, expiresAt: str(bonus.expires_at)! } : null,
    bonusPausedDays: r.bonus_paused_days == null || !Number.isFinite(Number(r.bonus_paused_days)) ? null : Number(r.bonus_paused_days),
    stats: {
      signedUp: num(stats.signed_up),
      pending: num(stats.pending),
      verified: num(stats.verified),
      notCounted: num(stats.not_counted),
      canceled: num(stats.canceled),
      daysEarned: num(stats.days_earned),
      daysCap: num(stats.days_cap, REFERRAL.capDays),
      commissionTotalMinor: num(stats.commission_total_minor),
    },
    friends: arr(r.friends).map((f) => ({
      label: str(f.label) ?? "Friend",
      joinedOn: str(f.joined_on) ?? "",
      status: pick(f.status, STATUSES, "pending"),
      verifiedOn: str(f.verified_on),
      rewardDays: num(f.reward_days),
      rewardNote: known(f.reward_note, NOTES),
    })),
    balance: { pendingMinor: num(balance.pending_minor), availableMinor: num(balance.available_minor), nextAvailableAt: str(balance.next_available_at) },
    ledger: arr(r.ledger).map((l) => ({
      id: num(l.id),
      kind: pick(l.kind, KINDS, "commission"),
      amountMinor: num(l.amount_minor),
      createdOn: str(l.created_on) ?? "",
      availableOn: str(l.available_on) ?? "",
      pending: typeof l.pending === "boolean" ? l.pending : null,
    })),
    withdrawals: arr(r.withdrawals).map((w) => {
      const network = isPayoutNetwork(w.network) ? w.network : "tron_usdt";
      const address = str(w.address) ?? "";
      return {
        id: str(w.id) ?? "",
        amountMinor: num(w.amount_minor),
        network,
        address,
        displayAddress: displayPayoutAddress(network, address),
        status: pick(w.status, W_STATUSES, "pending"),
        firstAddress: w.first_address === true,
        holdUntil: str(w.hold_until),
        createdAt: str(w.created_at) ?? "",
        decidedAt: str(w.decided_at),
        txHash: str(w.tx_hash),
        rejectReason: str(w.reject_reason),
      };
    }),
    openWithdrawalId: str(r.open_withdrawal_id),
    settings: mapSettings(r.settings),
    prices: { PRO_MONTHLY: getBillable("PRO_MONTHLY").amountMinor, PRO_YEARLY: getBillable("PRO_YEARLY").amountMinor },
  };
}

// ------------------------------------------------------------ availability
let availability: { value: boolean; until: number } | null = null;

/**
 * Whether the referral program can be shown: false without the Supabase URL or service key, when the migration is
 * missing (PGRST202) and on any error. Probes referral_settings(); caches true for 5 minutes and false for 60 seconds.
 * Never throws.
 */
export async function referralsAvailable(): Promise<boolean> {
  const now = Date.now();
  if (availability && availability.until > now) return availability.value;
  let value = false;
  if (getSupabasePublicConfig() && getSupabaseServiceKey()) {
    try {
      const { error } = await createAdminClient().rpc("referral_settings");
      value = !error;
      if (error && error.code !== "PGRST202") console.error(JSON.stringify({ event: "referral_settings_failed", code: error.code ?? "unknown" }));
    } catch {
      value = false;
    }
  }
  availability = { value, until: now + (value ? 5 * 60_000 : 60_000) };
  return value;
}

/** Tests only: forget the cached availability. */
export function resetReferralsAvailableCache(): void {
  availability = null;
}

// ------------------------------------------------------------------ reads
export async function getReferralOverview(userId: string): Promise<{ status: "ok"; overview: ReferralOverview } | { status: "no_account" | "not_installed" | "unavailable" }> {
  const r = await call("referral_overview", { p_user: userId });
  if (r.status !== "ok") return { status: r.status };
  if (r.data.status === "no_account") return { status: "no_account" };
  if (r.data.status !== "ok") return { status: "unavailable" };
  try {
    return { status: "ok", overview: mapReferralOverview(r.data) };
  } catch {
    return { status: "unavailable" };
  }
}

// ----------------------------------------------------------------- writes
const APPLY_STATUSES = ["invalid_code", "not_found", "self", "same_email", "same_device", "cycle", "too_late", "has_x_account", "already_referred", "no_account"] as const;

/** Late entry (dashboard). Reads gx_seen itself unless `opts.device` is given (the same-browser rule is never skipped). */
export async function applyReferralCode(userId: string, code: string, opts: { device?: string[] } = {}): Promise<ApplyCodeResult> {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return { status: "invalid_code" };
  const device = opts.device ?? (await readSeenTokens());
  const r = await call("referral_apply_code", { p_user: userId, p_code: normalized, p_device: device });
  if (r.status !== "ok") return { status: r.status };
  const s = r.data.status;
  if (s === "attached") {
    logReferral("referral_attached", { source: "late" });
    return { status: "attached", trialExpiresAt: str(r.data.trial_expires_at), lifetime: r.data.lifetime === true };
  }
  const status = known(s, APPLY_STATUSES);
  return status ? { status } : { status: "unavailable" };
}

const SET_STATUSES = ["changed", "invalid_code", "blocked", "taken", "same_code", "already_changed", "no_account"] as const;

/** The one-time custom code. */
export async function setReferralCode(userId: string, code: string): Promise<{ status: SetCodeStatus; code?: string }> {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return { status: "invalid_code" };
  const r = await call("referral_set_code", { p_user: userId, p_code: normalized });
  if (r.status !== "ok") return { status: r.status };
  const status = known(r.data.status, SET_STATUSES);
  if (!status) return { status: "unavailable" };
  return status === "changed" ? { status, code: str(r.data.code) ?? normalized } : { status };
}

const WITHDRAW_STATUSES = ["requested", "invalid_amount", "below_minimum", "invalid_network", "invalid_address", "insufficient_balance", "already_open", "no_account"] as const;

/** A payout request. The address is checked here (checksums) and its format again in SQL. */
export async function requestWithdrawal(
  userId: string,
  input: { amountCents: number; network: PayoutNetwork; address: string },
): Promise<{ status: WithdrawStatus; id?: string; holdUntil?: string; firstAddress?: boolean }> {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) return { status: "invalid_amount" };
  if (input.amountCents < REFERRAL.minWithdrawalCents) return { status: "below_minimum" };
  if (!isPayoutNetwork(input.network)) return { status: "invalid_network" };
  const addr = validatePayoutAddress(input.network, input.address);
  if (!addr.ok) return { status: "invalid_address" };
  const r = await call("referral_request_withdrawal", { p_user: userId, p_amount_minor: input.amountCents, p_network: input.network, p_address: addr.address });
  if (r.status !== "ok") return { status: r.status };
  const status = known(r.data.status, WITHDRAW_STATUSES);
  if (!status) return { status: "unavailable" };
  if (status !== "requested") return { status };
  logReferral("referral_withdrawal_requested", { network: input.network });
  return { status, id: str(r.data.id) ?? undefined, holdUntil: str(r.data.hold_until) ?? undefined, firstAddress: r.data.first_address === true };
}

const CANCEL_STATUSES = ["canceled", "not_found", "processing", "not_pending"] as const;

export async function cancelWithdrawal(userId: string, id: string): Promise<{ status: CancelWithdrawalStatus }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { status: "not_found" };
  const r = await call("referral_cancel_withdrawal", { p_user: userId, p_id: id });
  if (r.status !== "ok") return { status: r.status };
  return { status: known(r.data.status, CANCEL_STATUSES) ?? "unavailable" };
}

const BUY_STATUSES = ["purchased", "already_purchased", "invalid_product", "insufficient_balance", "lifetime", "card_subscription_active", "no_account"] as const;

/** Premium Monthly or Yearly paid from the available balance, at the regular price. `requestId` makes a double submit buy once. */
export async function buyPlanWithBalance(userId: string, product: BalancePlan, requestId: string): Promise<{ status: BuyPlanStatus; expiresAt?: string; days?: number }> {
  if (!(BALANCE_PLANS as readonly string[]).includes(product)) return { status: "invalid_product" };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)) return { status: "unavailable" };
  const price = getBillable(product).amountMinor;
  const r = await call("referral_buy_plan", { p_user: userId, p_product: product, p_price_minor: price, p_request_id: requestId });
  if (r.status !== "ok") return { status: r.status };
  const status = known(r.data.status, BUY_STATUSES);
  if (!status) return { status: "unavailable" };
  if (status === "purchased" || status === "already_purchased") {
    if (status === "purchased") logReferral("referral_balance_purchase", { product });
    return { status, expiresAt: str(r.data.expires_at) ?? undefined, days: r.data.days === undefined ? undefined : num(r.data.days) };
  }
  return { status };
}
