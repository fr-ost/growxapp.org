import { cloneElement, createElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Entitlement } from "@/lib/entitlement/types";
import type { ReferralOverview } from "@/lib/referrals/service";

// ---------- mocks: server actions (never run here), the referral service, Google availability, cookies, the session
const stub = async () => ({});
vi.mock("@/app/dashboard/referral-actions", () => ({
  applyReferralCodeAction: stub,
  changeReferralCodeAction: stub,
  buyPlanWithBalanceAction: stub,
  requestWithdrawalAction: stub,
  cancelWithdrawalAction: stub,
}));
vi.mock("@/app/login/actions", () => ({ signupAction: stub, googleAction: async () => undefined, googleSignUpAction: stub }));
let available = false;
vi.mock("@/lib/referrals/service", () => ({ referralsAvailable: async () => available }));
let prefill: string | null = null;
const prefillCalls: unknown[][] = [];
vi.mock("@/lib/referrals/prefill", () => ({
  signupReferralPrefill: async (...a: unknown[]) => {
    prefillCalls.push(a);
    return prefill;
  },
}));
vi.mock("@/lib/auth/google", () => ({ googleSignInAvailable: async () => true }));
const cookieSet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (n === "gx_ref" ? { value: "GX7K2Q" } : undefined), set: cookieSet, delete: cookieSet }),
}));
vi.mock("@/lib/supabase/user", () => ({ getCurrentUser: async () => null }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(`REDIRECT:${u}`); }, useRouter: () => ({ refresh() {} }) }));

const { default: SignupPage } = await import("@/app/signup/page");
const { ReferFriends, BalancePanel } = await import("@/components/referrals/panels");
const { LateEntryBox } = await import("@/components/referrals/late-entry");
const { PlanSummary } = await import("@/components/plan-summary");
const { activationNotice, friendStatusLabel, lateEntryLine, signedUsd } = await import("@/components/referrals/format");
const { parseDollars } = await import("@/components/referrals/withdraw");
const { REFERRAL, REFERRAL_SHARE_TEXT } = await import("@/config/referrals");
const { TRIAL_DAYS } = await import("@/config/pricing");

async function resolveTree(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(resolveTree));
  if (!isValidElement(node)) return node;
  const el = node as ReactElement<{ children?: ReactNode }>;
  if (typeof el.type === "function" && el.type.constructor.name === "AsyncFunction") {
    return resolveTree(await (el.type as (p: unknown) => Promise<ReactNode>)(el.props));
  }
  if (el.props && "children" in el.props) return cloneElement(el, { children: await resolveTree(el.props.children) });
  return el;
}
const html = async (node: ReactNode) => renderToStaticMarkup(createElement(Fragment, null, await resolveTree(node))).replace(/<!-- -->/g, "");
const render = (node: ReactElement) => renderToStaticMarkup(node).replace(/<!-- -->/g, "");
const decode = (s: string) => s.replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');

const settings = {
  rewardDays: REFERRAL.rewardDays,
  capDays: REFERRAL.capDays,
  friendTrialDays: REFERRAL.friendTrialDays,
  commissionBps: REFERRAL.commissionBps,
  commissionMonths: REFERRAL.commissionMonths,
  pendingDays: REFERRAL.pendingDays,
  attachWindowDays: REFERRAL.attachWindowDays,
  minWithdrawalCents: REFERRAL.minWithdrawalCents,
  newAddressHoldHours: REFERRAL.newAddressHoldHours,
  networks: ["tron_usdt", "bsc_usdt", "base_usdc", "sol_usdt", "eth_usdt"] as ReferralOverview["settings"]["networks"],
  plans: { PRO_MONTHLY: 30, PRO_YEARLY: 365 },
};
const overview = (over: Partial<ReferralOverview> = {}): ReferralOverview => ({
  code: "GX7K2Q",
  autoCode: "GX7K2Q",
  customCode: null,
  canChangeCode: true,
  referred: null,
  lateEntry: { open: false, until: null, reason: "too_late" },
  lifetime: false,
  bonus: null,
  stats: { signedUp: 3, pending: 1, verified: 2, notCounted: 0, canceled: 0, daysEarned: 14, daysCap: 90, commissionTotalMinor: 1234 },
  friends: [
    { label: "j•••@g•••", joinedOn: "2026-12-01", status: "verified", verifiedOn: "2026-12-02", rewardDays: 7, rewardNote: "granted" },
    { label: "a•••@e•••", joinedOn: "2026-12-02", status: "pending", verifiedOn: null, rewardDays: 0, rewardNote: null },
  ],
  balance: { pendingMinor: 149, availableMinor: 1500, nextAvailableAt: "2026-12-15T00:00:00Z" },
  ledger: [{ id: 1, kind: "commission", amountMinor: 149, createdOn: "2026-12-01", availableOn: "2026-12-15" }],
  withdrawals: [],
  openWithdrawalId: null,
  settings,
  prices: { PRO_MONTHLY: 299, PRO_YEARLY: 1499 },
  ...over,
});
const NOW = Date.parse("2026-12-04T12:00:00Z");

beforeEach(() => {
  available = false;
  prefill = null;
  prefillCalls.length = 0;
  cookieSet.mockClear();
});

describe("/signup and the referral code box", () => {
  it("has no code box while the program is unavailable (renders as before)", async () => {
    const out = await html(await SignupPage({ searchParams: Promise.resolve({ next: "/dashboard" }) }));
    expect(out).not.toContain('id="referral_code"');
    expect(out).not.toContain('name="referral_code"');
    expect(out).toContain(`Your ${TRIAL_DAYS}-day Premium trial`);
    expect(prefillCalls).toEqual([]);
  });

  it("pre-fills the box and the Google form from ?ref then gx_ref, names the longer trial, and never writes cookies", async () => {
    available = true;
    prefill = "GX7K2Q";
    const out = decode(await html(await SignupPage({ searchParams: Promise.resolve({ next: "/dashboard", ref: "NOPE22" }) })));
    expect(prefillCalls).toEqual([["NOPE22", "GX7K2Q"]]);
    expect(out).toContain("Referral code (optional)");
    expect(out).toMatch(/<input[^>]*id="referral_code"[^>]*value="GX7K2Q"/);
    expect(out).toContain('<input type="hidden" name="referral_code" value="GX7K2Q"/>');
    expect(out).toContain(`Your ${REFERRAL.friendTrialDays}-day Premium trial`);
    expect(out).toContain("Create your account on this page (email or Google) to get the longer trial.");
    expect(out).toContain("The person who invited you will see that you joined. See our");
    expect(out).toMatch(/aria-describedby="referral_code-help"/);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it("shows an empty optional box and the regular trial when nothing resolves", async () => {
    available = true;
    const out = decode(await html(await SignupPage({ searchParams: Promise.resolve({}) })));
    expect(out).toMatch(/<input[^>]*id="referral_code"[^>]*value=""/);
    expect(out).toContain(`Your ${TRIAL_DAYS}-day Premium trial`);
    expect(out).not.toContain("to get the longer trial");
  });
});

describe("dashboard wording", () => {
  it("activation notices use the constants and only known statuses", () => {
    expect(activationNotice("attached", null)?.text).toBe(`Code accepted: your Premium trial is ${REFERRAL.friendTrialDays} days.`);
    for (const s of ["self", "same_email", "same_device", "cycle", "not_new", "already_referred"])
      expect(activationNotice(s, null)?.text).toBe(`Your code could not be used for this account, so your trial is ${TRIAL_DAYS} days.`);
    const until = "2026-12-08T10:00:00Z";
    expect(activationNotice("not_found", until)?.text).toBe(`We couldn't find that code, so your trial is ${TRIAL_DAYS} days. You can enter a code below until Dec 8, 2026, 10:00 AM UTC.`);
    expect(activationNotice("invalid_code", until)?.text).toContain("You can enter a code below until");
    expect(activationNotice("error", until)?.text).toBe("We couldn't apply the code right now. You can enter it below until Dec 8, 2026, 10:00 AM UTC.");
    expect(activationNotice("skipped", until)).toBeNull();
    expect(activationNotice("<b>x</b>", until)).toBeNull();
    expect(activationNotice(undefined, until)).toBeNull();
  });

  it("friend labels per status and note", () => {
    const f = (status: "pending" | "verified" | "rejected" | "canceled", rewardNote: Parameters<typeof friendStatusLabel>[0]["rewardNote"], rewardDays = 7) => friendStatusLabel({ status, rewardNote, rewardDays }, 90);
    expect(f("pending", null)).toBe("Signed up: waiting for them to link an X account in the GrowX extension");
    expect(f("verified", "granted")).toBe("Verified, +7 days");
    expect(f("verified", "partial", 3)).toBe("Verified, +3 days (90-day limit reached)");
    expect(f("verified", "cap_reached", 0)).toBe("Verified (limit reached, commission only)");
    expect(f("verified", "lifetime", 0)).toBe("Verified (lifetime: commission only)");
    expect(f("rejected", null)).toBe("Not counted: this X account was already used with GrowX");
    expect(f("canceled", null)).toBe("Canceled");
  });

  it("late-entry line, money and amounts", () => {
    expect(lateEntryLine("2026-12-08T10:00:00Z")).toBe("Enter it by Dec 8, 2026, 10:00 AM UTC and before you link an X account or press Start in the extension.");
    expect(signedUsd(149)).toBe("+$1.49");
    expect(signedUsd(-1000)).toBe("-$10.00");
    expect(parseDollars("12")).toBe(1200);
    expect(parseDollars("$12.5")).toBe(1250);
    expect(parseDollars("12.505")).toBeNull();
    expect(parseDollars("abc")).toBeNull();
  });
});

describe("Refer friends panel", () => {
  it("shows the link, an X draft, the code, stats and masked friends, never per-friend money", () => {
    const out = decode(render(createElement(ReferFriends, { o: overview() })));
    expect(out).toContain("/r/GX7K2Q");
    const share = out.match(/href="(https:\/\/x\.com\/intent\/post[^"]+)"/)?.[1];
    expect(share).toBeTruthy();
    const u = new URL(share!);
    expect(u.searchParams.get("text")).toBe(REFERRAL_SHARE_TEXT);
    expect(u.searchParams.get("url")).toMatch(/\/r\/GX7K2Q$/);
    expect(out).toContain(`you get ${REFERRAL.rewardDays} days of Premium for each friend who starts using the extension (up to ${REFERRAL.capDays}) and ${REFERRAL.commissionBps / 100}% of what they pay for ${REFERRAL.commissionMonths} months.`);
    expect(out).toContain("Change code");
    expect(out).toContain("14 of 90");
    expect(out).toContain("$12.34");
    expect(out).toContain("j•••@g•••");
    expect(out).toContain("Verified, +7 days");
    expect(out).toContain("Signed up: waiting for them to link an X account in the GrowX extension");
    expect(out).not.toMatch(/@gmail|\$1\.49/);
  });

  it("referred and lifetime lines; no Change code once used", () => {
    const out = decode(render(createElement(ReferFriends, { o: overview({ lifetime: true, canChangeCode: false, referred: { code: "ABCD", joinedOn: "2026-12-01", status: "pending" }, friends: [] }) })));
    expect(out).toContain("You joined with code ABCD.");
    expect(out).toContain("Lifetime accounts earn commission, not days.");
    expect(out).not.toContain("Change code");
  });
});

describe("Balance panel", () => {
  it("shows pending, available, the next date and buy buttons enabled only when covered", () => {
    const out = decode(render(createElement(BalancePanel, { o: overview({ balance: { pendingMinor: 149, availableMinor: 1200, nextAvailableAt: "2026-12-15T00:00:00Z" } }), now: NOW })));
    expect(out).toContain("$12.00");
    expect(out).toContain("$1.49");
    expect(out).toContain("Next amount becomes available Dec 15, 2026");
    expect(out).toMatch(/<button[^>]*>Buy Monthly with balance \(\$2\.99\)<\/button>/);
    expect(out).not.toMatch(/<button[^>]*disabled[^>]*>Buy Monthly/);
    expect(out).toMatch(/<button[^>]*disabled[^>]*>Buy Yearly with balance \(\$14\.99\)<\/button>/);
    expect(out).toContain('data-testid="withdraw-form"');
    for (const n of ["USDT on TRON (TRC20)", "USDT on BNB Smart Chain (BEP20)", "USDC on Base", "USDT on Solana", "USDT on Ethereum (ERC20)"]) expect(out).toContain(n);
    expect(out).toContain("+$1.49");
    expect(out).toContain("available Dec 15, 2026");
  });

  it("lifetime accounts see the commission-only line instead of Buy buttons; low balances cannot withdraw", () => {
    const out = render(createElement(BalancePanel, { o: overview({ lifetime: true, balance: { pendingMinor: 0, availableMinor: 500, nextAvailableAt: null } }), now: NOW }));
    expect(out).toContain("Lifetime accounts earn commission only.");
    expect(out).not.toContain("with balance (");
    expect(out).not.toContain('data-testid="withdraw-form"');
    expect(out).toContain("at least $10.00");
  });

  it("an open pending request can be canceled; processing cannot; history links paid payouts to the explorer", () => {
    const base = { network: "tron_usdt" as const, address: "TXYZ", displayAddress: "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8", firstAddress: true, holdUntil: "2026-12-05T12:00:00Z", createdAt: "2026-12-04T12:00:00Z", decidedAt: null, rejectReason: null, txHash: null };
    const pending = render(createElement(BalancePanel, { o: overview({ openWithdrawalId: "w1", withdrawals: [{ ...base, id: "w1", amountMinor: 1000, status: "pending" }] }), now: NOW }));
    expect(pending).toContain('name="id" value="w1"');
    expect(pending).toContain("Cancel request");
    expect(pending).toContain("New addresses wait 24 hours before the payout can be sent");
    expect(pending).toContain("TJRabPrwbZy45sbavfcjinPJC18kjpRTv8");
    expect(pending).not.toContain('data-testid="withdraw-form"');

    const processing = render(
      createElement(BalancePanel, {
        o: overview({
          openWithdrawalId: "w1",
          withdrawals: [
            { ...base, id: "w1", amountMinor: 1000, status: "processing" },
            { ...base, id: "w0", amountMinor: 2000, status: "paid", txHash: "ab".repeat(32) },
            { ...base, id: "w2", amountMinor: 1100, status: "rejected", rejectReason: "Wrong network" },
          ],
        }),
        now: NOW,
      }),
    );
    expect(processing).toContain("Being paid: it can no longer be canceled.");
    expect(processing).not.toContain("Cancel request");
    expect(processing).toContain(`href="https://tronscan.org/#/transaction/${"ab".repeat(32)}"`);
    expect(processing).toContain("Reason: Wrong network");
  });
});

describe("late-entry box", () => {
  it("shows the title, the deadline line and the pre-filled code while open, and nothing when closed", () => {
    const line = lateEntryLine("2026-12-08T10:00:00Z");
    const out = render(createElement(LateEntryBox, { open: true, line, prefill: "GX7K2Q" }));
    expect(out).toContain("Have a referral code?");
    expect(out).toContain(line);
    expect(out).toMatch(/<input[^>]*name="referral_code"[^>]*value="GX7K2Q"/);
    expect(render(createElement(LateEntryBox, { open: false, line, prefill: null }))).toBe("");
  });
});

describe("plan summary: bonus days", () => {
  const ent = (over: Partial<Entitlement>): Entitlement => ({
    plan: "FREE",
    isPremium: false,
    expiresAt: null,
    source: "none",
    paymentWarning: null,
    trial: { used: true, active: false, startedAt: null, expiresAt: null },
    gift: null,
    bonus: null,
    checkedAt: "2026-12-04T12:00:00Z",
    ...over,
  });

  it("a trial followed by bonus days", () => {
    const out = render(
      createElement(PlanSummary, {
        e: ent({
          plan: "TRIAL",
          isPremium: true,
          source: "trial",
          expiresAt: "2026-12-22T12:00:00Z",
          trial: { used: true, active: true, startedAt: "2026-12-01T12:00:00Z", expiresAt: "2026-12-15T12:00:00Z" },
          bonus: { startsAt: "2026-12-15T12:00:00Z", expiresAt: "2026-12-22T12:00:00Z", effective: false },
        }),
      }),
    );
    expect(out).toContain("+7 bonus days");
    expect(out).toContain("Your trial ends Dec 15, 2026, 12:00 PM UTC. Your bonus days follow: Premium until Dec 22, 2026, 12:00 PM UTC.");
    expect(out).toContain("Bonus days are used after your current paid plan, trial or gift ends.");
    expect(out).toContain("Premium trial");
  });

  it("a parked segment and the card wait line (card wording only through byCard)", () => {
    const e = ent({
      plan: "PRO_MONTHLY",
      isPremium: true,
      source: "subscription",
      expiresAt: "2026-12-30T00:00:00Z",
      bonus: { startsAt: "2026-12-20T00:00:00Z", expiresAt: "2026-12-30T00:00:00Z", effective: false },
    });
    const out = render(createElement(PlanSummary, { e, bonusWaitsForCard: true }));
    expect(out).toContain("+10 bonus days");
    expect(out).toContain("Bonus days start on Dec 20, 2026, 12:00 AM UTC.");
    expect(out.includes("Your bonus days wait until your card subscription ends.")).toBe(process.env.NEXT_PUBLIC_CARD_PAYMENTS === "1");
  });

  it("bonus days alone are labelled, and nothing shows without a bonus", () => {
    const on = render(createElement(PlanSummary, { e: ent({ plan: "PRO_MONTHLY", isPremium: true, source: "subscription", expiresAt: "2026-12-09T12:00:00Z", bonus: { startsAt: "2026-12-02T12:00:00Z", expiresAt: "2026-12-09T12:00:00Z", effective: true } }) }));
    expect(on).toContain("Premium Monthly (bonus days)");
    expect(on).toContain("+5 bonus days");
    const off = render(createElement(PlanSummary, { e: ent({}) }));
    expect(off).not.toContain("bonus days");
  });
});
