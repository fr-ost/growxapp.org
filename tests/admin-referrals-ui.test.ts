import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Admin referral and withdrawal UI (docs/REFERRALS.md section 7): the nine tabs, the open-withdrawals badge, the payout
 * controls per status (the full address only while processing), the user page panel and the audit labels.
 */

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
// AdminNav renders the async badge; it is tested on its own below (importActual).
vi.mock("@/components/admin/open-withdrawals", () => ({ OpenWithdrawalsBadge: () => null, loadOpenWithdrawals: async () => null }));

let currentUser: { id: string } | null = null;
let rpcResult: { data: unknown; error: { code: string } | null } = { data: null, error: null };
const rpc = vi.fn(async (fn: string, args: unknown) => (void fn, void args, rpcResult));
vi.mock("@/lib/supabase/user", () => ({ getCurrentUser: async () => currentUser }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: (fn: string, args: unknown) => rpc(fn, args) }) }));

const { AdminNav } = await import("@/components/admin/admin-nav");
const view = await import("@/components/admin/referral-view");
const { WithdrawalActions, WithdrawalFlash, withdrawalActionOutcome } = await import("@/components/admin/referrals-admin");
const { UserReferralsPanel } = await import("@/components/admin/user-referrals");
const badge = await vi.importActual<typeof import("@/components/admin/open-withdrawals")>("@/components/admin/open-withdrawals");

const html = (el: ReactElement) => renderToStaticMarkup(el).replace(/<!-- -->/g, "");

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EVM = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAeD";
type W = Parameters<typeof WithdrawalActions>[0]["w"];
const w = (o: Partial<W> = {}): W => ({
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  status: "pending",
  network: "eth_usdt",
  amountMinor: 1234,
  availableMinor: 500,
  displayAddress: null,
  startedAt: null,
  correctable: false,
  onHold: false,
  holdUntilLabel: null,
  isSelf: false,
  ...o,
});
const actions = (o: Partial<W> = {}) => html(createElement(WithdrawalActions, { w: w(o) }));

describe("admin nav", () => {
  it("has nine tabs, with Referrals and Withdrawals before the audit log", () => {
    const out = html(createElement(AdminNav, { current: "/admin/withdrawals" }));
    const labels = [...out.matchAll(/<a [^>]*>([^<]+)/g)].map((m) => m[1]);
    expect(labels).toEqual(["Overview", "Users", "Gifts", "Payments", "X accounts", "Early bird", "Referrals", "Withdrawals", "Audit log"]);
    expect(out).toMatch(/aria-current="page"[^>]*href="\/admin\/withdrawals"/);
  });
});

describe("open withdrawals badge", () => {
  beforeEach(() => {
    rpc.mockClear();
    currentUser = { id: ADMIN };
  });

  it("counts pending + processing from admin_list_withdrawals('open')", async () => {
    rpcResult = { data: { status: "ok", total: 3, counts: { pending: 2, processing: 1, paid: 9, rejected: 1, canceled: 4 }, rows: [] }, error: null };
    const el = await badge.OpenWithdrawalsBadge();
    expect(rpc).toHaveBeenCalledWith("admin_list_withdrawals", { p_admin: ADMIN, p_status: "open", p_limit: 1, p_offset: 0 });
    const out = html(el as ReactElement);
    expect(out).toContain('data-testid="open-withdrawals-badge"');
    expect(out).toContain(">3<");
    expect(out).toContain("3 open requests");
  });

  it("shows nothing when none wait, when the migration is missing, or when signed out", async () => {
    rpcResult = { data: { status: "ok", total: 0, counts: { pending: 0, processing: 0, paid: 2, rejected: 0, canceled: 0 }, rows: [] }, error: null };
    expect(await badge.OpenWithdrawalsBadge()).toBeNull();
    rpcResult = { data: null, error: { code: "PGRST202" } };
    expect(await badge.OpenWithdrawalsBadge()).toBeNull();
    currentUser = null;
    rpc.mockClear();
    expect(await badge.OpenWithdrawalsBadge()).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("withdrawal controls", () => {
  it("pending: Start payout and Reject, never the address", () => {
    const out = actions();
    expect(out).toContain(">Start payout<");
    expect(out).toContain(">Reject<");
    expect(out).not.toContain("Mark paid");
    expect(out).not.toContain("Record as paid");
    expect(out).not.toContain('data-testid="payout-details"');
  });

  it("pending on hold: Start payout is disabled and the wait is named", () => {
    const out = actions({ onHold: true, holdUntilLabel: "Dec 5, 2026, 9:30 AM UTC" });
    expect(out).toMatch(/<button[^>]*disabled=""[^>]*>Start payout<\/button>/);
    expect(out).toContain("the payout can start after Dec 5, 2026, 9:30 AM UTC");
  });

  it("pending on a deleted account: no Start payout, only Reject, and the forfeit is named", () => {
    const out = actions({ accountDeleted: true, onHold: true, holdUntilLabel: "Dec 5, 2026, 9:30 AM UTC" });
    expect(out).not.toContain("Start payout");
    expect(out).toContain(">Reject<");
    expect(out).toContain("This account was deleted: its balance is forfeited.");
    expect(out).not.toContain("the payout can start after");
    expect(out).not.toMatch(/[–—]/);
  });

  it("processing: the full address and amount with Copy buttons, then Mark paid, Release and Reject", () => {
    const out = actions({ status: "processing", displayAddress: EVM, startedAt: "2026-12-04T10:00:00Z" });
    expect(out).toContain('data-testid="payout-details"');
    expect(out).toContain(EVM);
    expect(out).toContain("$12.34");
    expect(out).toContain("Copy amount");
    expect(out).toContain("Copy address");
    for (const b of ["Mark paid", "Release", "Reject"]) expect(out).toContain(`>${b}<`);
    expect(out).not.toContain(">Start payout<");
  });

  it("an admin's own request: no button at all (no Start payout, Release, Mark paid, Reject or Record as paid)", () => {
    const pending = actions({ isSelf: true });
    expect(pending).not.toContain("<button");
    expect(pending).toContain("This is your own request.");
    const processing = actions({ status: "processing", displayAddress: EVM, startedAt: "2026-12-04T10:00:00Z", isSelf: true });
    for (const b of ["Mark paid", "Release", "Reject"]) expect(processing).not.toContain(`>${b}<`);
    const own = actions({ status: "canceled", correctable: true, isSelf: true });
    expect(own).not.toContain("Record as paid");
    expect(own).toContain("This is your own request.");
  });

  it("rejected or canceled after a start offers Record as paid; other final states offer nothing", () => {
    expect(actions({ status: "rejected", startedAt: "2026-12-04T10:00:00Z", correctable: true })).toContain(">Record as paid<");
    // released (started_at cleared) and then canceled by the user: still correctable
    expect(actions({ status: "canceled", correctable: true })).toContain(">Record as paid<");
    for (const status of ["rejected", "paid", "canceled"] as const) expect(actions({ status })).not.toContain("<button");
  });
});

describe("withdrawal action results", () => {
  const fail = (status: string, message = `server text for ${status}`) => ({ ok: false, json: { status, error: { message } } });

  it("a stale view (another admin acted, the user canceled) reloads the page and closes the controls", () => {
    for (const [mode, status] of [["start", "not_pending"], ["reject", "not_pending"], ["approve", "not_processing"], ["release", "not_processing"], ["correct", "not_correctable"], ["reject", "state_changed"], ["start", "account_deleted"], ["start", "on_hold"]] as const) {
      const out = withdrawalActionOutcome(mode, fail(status));
      expect(out, `${mode}/${status}`).toMatchObject({ tone: "error", refresh: true, close: true });
      expect(out.text).toContain(`server text for ${status}`);
      expect(out.text).toContain("The list now shows its current status.");
    }
  });

  it("Mark paid on a request that is no longer being paid says how to book funds already sent", () => {
    expect(withdrawalActionOutcome("approve", fail("not_processing")).text).toContain("record them with Record as paid");
    expect(withdrawalActionOutcome("release", fail("not_processing")).text).not.toContain("Record as paid");
    expect(withdrawalActionOutcome("start", fail("not_pending")).text).not.toContain("Record as paid");
  });

  it("input errors keep the form open without a reload; success reloads", () => {
    for (const status of ["invalid_tx_hash", "reason_required", "tx_hash_used", "self", "unavailable"])
      expect(withdrawalActionOutcome("approve", fail(status)), status).toMatchObject({ refresh: false, close: false });
    expect(withdrawalActionOutcome("approve", { ok: false, json: {} })).toMatchObject({ text: "The change was not saved.", refresh: false });
    expect(withdrawalActionOutcome("approve", { ok: true, json: { status: "paid" } })).toMatchObject({ tone: "success", refresh: true, close: true });
  });

  it("the flash area renders its children and nothing else until a message arrives", () => {
    const out = html(createElement(WithdrawalFlash, null, createElement("p", null, "rows")));
    expect(out).toBe("<p>rows</p>");
  });

  it("result copy has no em or en dashes", () => {
    for (const mode of ["start", "approve", "release", "reject", "correct"] as const)
      for (const status of ["not_pending", "not_processing", "not_correctable", "state_changed"]) expect(withdrawalActionOutcome(mode, fail(status, "x")).text).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("referral view helpers", () => {
  it("formats dollars, addresses and explorer links", () => {
    expect(view.usd(1234)).toBe("$12.34");
    expect(view.usd(-100)).toBe("-$1.00");
    expect(view.usd(null)).toBe("-");
    expect(view.shortAddress(EVM)).toBe("0x5aAe…eAeD");
    expect(view.shortAddress("short")).toBe("short");
    expect(view.explorerUrl("tron_usdt", "abc")).toBe("https://tronscan.org/#/transaction/abc");
    expect(view.explorerUrl("nope", "abc")).toBeNull();
    // a TRON id entered with 0x links to the bare id (Tronscan does not resolve 0x...); EVM hashes keep their 0x
    const h = "ab".repeat(32);
    expect(view.explorerUrl("tron_usdt", `0x${h}`)).toBe(`https://tronscan.org/#/transaction/${h}`);
    expect(view.explorerUrl("tron_usdt", `0X${h}`)).toBe(`https://tronscan.org/#/transaction/${h}`);
    expect(view.explorerUrl("bsc_usdt", `0x${h}`)).toBe(`https://bscscan.com/tx/0x${h}`);
    expect(view.explorerUrl("sol_usdt", "5a/b")).toBe("https://solscan.io/tx/5a%2Fb");
    expect(view.networkLabel("base_usdc")).toBe("USDC on Base");
  });

  it("labels the six audit actions and only those", () => {
    for (const a of ["withdrawal_start", "withdrawal_release", "withdrawal_paid", "withdrawal_reject", "withdrawal_correct", "referral_cancel"]) expect(view.isReferralAdminAction(a)).toBe(true);
    expect(view.isReferralAdminAction("suspend")).toBe(false);
    expect(view.referralActionText("withdrawal_start", { amount_minor: 2500, network: "tron_usdt" }, "x")).toBe("Started a payout: $25.00 on USDT on TRON (TRC20)");
    expect(view.referralActionText("withdrawal_reject", { withdrawal_id: "id", was: "pending" }, "x")).toBe("Rejected a withdrawal");
    expect(view.referralActionText("referral_cancel", { days_removed: 7, reversed_minor: 150 }, "x")).toBe("Canceled a referral: 7 bonus days taken back, $1.50 commission reversed");
  });

  it("shows negative_balance, suspended, shared_address and account_deleted as warnings", () => {
    const out = html(createElement(view.FlagBadges, { flags: ["account_deleted", "negative_balance", "suspended", "shared_address", "new_address", "burst"].map((code) => ({ code, detail: "d" })) }));
    const warn = [...out.matchAll(/data-flag="([a-z_]+)"[^>]*><span class="[^"]*bg-warn-soft/g)].map((m) => m[1]);
    expect(warn).toEqual(["account_deleted", "negative_balance", "suspended", "shared_address"]);
    expect(out).toContain("New address");
    expect(out).toContain("Account deleted");
  });

  it("copy has no em or en dashes", () => {
    const strings = [
      ...Object.values(view.FLAG_LABELS),
      ...Object.values(view.REFERRAL_ADMIN_ACTION_LABELS),
      ...Object.values(view.LEDGER_KIND_LABELS),
      ...Object.values(view.REWARD_NOTE_LABELS),
      actions({ status: "processing", displayAddress: EVM, startedAt: "x" }),
    ];
    for (const s of strings) expect(s).not.toMatch(/[–—]/);
  });
});

describe("user page referral panel", () => {
  const data = {
    codes: [{ code: "GX7K2Q", kind: "auto" as const }, { code: "JANE", kind: "custom" as const }],
    referredBy: { referrerId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", email: "ref@example.com", code: "GX2222", status: "pending", createdAt: "2026-12-01T00:00:00Z", verifiedAt: null, rewardDays: 0 },
    friends: [{ userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", email: "friend@example.com", status: "verified", createdAt: "2026-12-01T00:00:00Z", verifiedAt: "2026-12-02T00:00:00Z", rewardDays: 7, rewardNote: "granted", commissionMinor: 99 }],
    balance: { pendingMinor: 99, availableMinor: -50 },
    ledger: [{ id: 1, kind: "commission_reversal", amountMinor: -50, availableAt: "2026-01-01T00:00:00Z", createdAt: "2026-12-03T00:00:00Z" }],
    withdrawals: [{ id: "w1", status: "paid", network: "eth_usdt", address: EVM.toLowerCase(), displayAddress: EVM, amountMinor: 1000, txHash: "0x" + "a".repeat(64), createdAt: "2026-12-03T00:00:00Z" }],
    bonus: { startsAt: "2026-12-01T00:00:00Z", expiresAt: "2026-12-08T00:00:00Z", pausedDays: null as number | null },
    bonusEvents: [{ id: 3, source: "referral_reward", days: 7, newStartsAt: "2026-12-01T00:00:00Z", newExpiresAt: "2026-12-08T00:00:00Z", createdAt: "2026-12-02T00:00:00Z" }],
    flags: [{ code: "negative_balance", detail: "Available balance -50 cents" }],
  };
  const panel = (load: Parameters<typeof UserReferralsPanel>[0]["load"], viewerId = ADMIN) =>
    html(createElement(UserReferralsPanel, { load, userId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", viewerId }));

  it("a failure or a missing migration stays inside the panel", () => {
    expect(panel({ status: "error" })).toContain("Referral details could not be loaded.");
    const notInstalled = panel({ status: "not_installed" });
    expect(notInstalled).toContain("_referrals.sql");
    // No version in the notice: the file is renamed to the version apply_migration records (docs/SUPABASE_PRODUCTION.md).
    expect(notInstalled).not.toMatch(/\d{14}_referrals\.sql/);
  });

  it("shows codes, referrer, friends, balance, ledger, withdrawals and bonus days", () => {
    const out = panel({ status: "ok", data });
    for (const s of ["GX7K2Q", "JANE (custom)", "ref@example.com", "friend@example.com", "+7 days", "-$0.50 available", "Commission reversed", "Negative balance", "Referral reward +7 days", "https://etherscan.io/tx/0x"]) expect(out).toContain(s);
    // The address is shortened here; payouts are handled on the Withdrawals tab.
    expect(out).not.toContain(EVM);
    expect(out).toContain('data-testid="cancel-referral"');
  });

  it("a bonus paused under lifetime shows the banked days, not its empty dates", () => {
    const out = panel({ status: "ok", data: { ...data, bonus: { startsAt: "2026-12-04T00:00:00Z", expiresAt: "2026-12-04T00:00:00Z", pausedDays: 7 } } });
    expect(out).toContain("Paused while lifetime is active (7 days banked)");
    expect(out).not.toContain("Waiting behind the current plan");
  });

  it("no Cancel when the viewing admin is the referrer", () => {
    expect(panel({ status: "ok", data }, data.referredBy.referrerId)).not.toContain('data-testid="cancel-referral"');
  });
});

describe("admin user directory: bonus days", () => {
  const flags = (o: Partial<Record<"paidActive" | "giftActive" | "trialActive" | "bonusActive", boolean>>) =>
    ({ paidActive: false, giftActive: false, trialActive: false, bonusActive: false, ...o });

  it("labels bonus-only Premium as Premium, in resolveEntitlement's precedence (paid > gift > trial > bonus)", async () => {
    const { planLabel, planTone, USER_FILTER_LABELS } = await import("@/lib/admin/console");
    expect(planLabel(flags({ bonusActive: true }))).toBe("Premium (bonus days)");
    expect(planTone(flags({ bonusActive: true }))).toBe("ok");
    expect(planLabel(flags({ bonusActive: true, trialActive: true }))).toBe("Trial");
    expect(planTone(flags({ bonusActive: true, trialActive: true }))).toBe("accent");
    expect(planLabel(flags({ bonusActive: true, paidActive: true }))).toBe("Premium (paid)");
    expect(planLabel(flags({ bonusActive: true, giftActive: true }))).toBe("Premium (gift)");
    expect(planLabel(flags({}))).toBe("Free");
    expect(planTone(flags({}))).toBe("neutral");
    expect(USER_FILTER_LABELS.premium).toBe("Premium (paid, gift or bonus days)");
  });

  it("listUsers carries admin_list_users' bonus_active through", async () => {
    const { listUsers } = await import("@/lib/admin/console");
    const row = { id: "u1", email: "a@example.com", created_at: "2026-12-01T00:00:00Z", last_sign_in_at: null, email_confirmed_at: null, banned_until: null,
      providers: ["email"], x_accounts: [], payments: 0, is_admin: false, trial_active: false, trial_used: true, paid_active: false, gift_active: false };
    const client = (rows: unknown[]) => ({ rpc: async () => ({ data: { total: rows.length, rows }, error: null }), from: () => { throw new Error("no table"); } });
    const on = await listUsers(client([{ ...row, bonus_active: true }]) as never, ADMIN, { q: "", filter: "premium", page: 1 });
    expect(on.rows[0]).toMatchObject({ bonusActive: true, paidActive: false, country: null });
    const off = await listUsers(client([{ ...row, bonus_active: false }]) as never, ADMIN, { q: "", filter: "free", page: 1 });
    expect(off.rows[0].bonusActive).toBe(false);
  });
});
