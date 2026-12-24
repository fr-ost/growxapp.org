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
const { default: EarnPage } = await import("@/app/earn/page");
const { ReferFriends, BalancePanel } = await import("@/components/referrals/panels");
const { LateEntryBox } = await import("@/components/referrals/late-entry");
const { PlanSummary } = await import("@/components/plan-summary");
const { activationNotice, friendStatusLabel, lateEntryLine, ledgerLinePending, signedUsd, usdMinor } = await import("@/components/referrals/format");
const { parseDollars, reviewErrors } = await import("@/components/referrals/withdraw");
const { changeCodeView, ConfirmStep } = await import("@/components/referrals/change-code");
const { buyView, BuyConfirmStep } = await import("@/components/referrals/buy-with-balance");
const { OLD_REWARD, REFERRAL, REFERRAL_SHARE_TEXT, commissionCents } = await import("@/config/referrals");
const { TRIAL_DAYS, formatUsd, getTier } = await import("@/config/pricing");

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
  bonusPausedDays: null,
  stats: { signedUp: 3, pending: 1, verified: 2, notCounted: 0, canceled: 0, daysEarned: 0, commissionTotalMinor: 1234 },
  friends: [
    { label: "j•••@g•••", joinedOn: "2026-12-01", status: "verified", verifiedOn: "2026-12-02", rewardDays: 0 },
    { label: "a•••@e•••", joinedOn: "2026-12-02", status: "pending", verifiedOn: null, rewardDays: 0 },
  ],
  balance: { pendingMinor: 149, availableMinor: 1500, nextAvailableAt: "2026-12-15T00:00:00Z" },
  ledger: [{ id: 1, kind: "commission", amountMinor: 149, createdOn: "2026-12-01", availableOn: "2026-12-15" }],
  withdrawals: [],
  openWithdrawalId: null,
  settings,
  prices: { PRO_MONTHLY: 299, PRO_YEARLY: 1999 },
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

  it("pre-fills the box and the Google form from ?ref then gx_ref, says what the code does, and never writes cookies", async () => {
    available = true;
    prefill = "GX7K2Q";
    const out = decode(await html(await SignupPage({ searchParams: Promise.resolve({ next: "/dashboard", ref: "NOPE22" }) })));
    expect(prefillCalls).toEqual([["NOPE22", "GX7K2Q"]]);
    expect(out).toContain("Referral code (optional)");
    expect(out).toMatch(/<input[^>]*id="referral_code"[^>]*value="GX7K2Q"/);
    expect(out).toContain('<input type="hidden" name="referral_code" value="GX7K2Q"/>');
    expect(out).toContain('<input type="hidden" name="referral_prefill" value="GX7K2Q"/>');
    // the same trial as without a code, and who earns from it
    expect(out).toContain(`Your ${TRIAL_DAYS}-day Premium trial`);
    expect(out).toContain("Referral code GX7K2Q");
    expect(out).toContain("The person who invited you earns a commission if you buy Premium. Your trial and your price stay the same.");
    expect(out).toContain("The person who invited you will see that you joined. See our");
    expect(out).toMatch(/aria-describedby="referral_code-help"/);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it("shows an empty optional box and the regular trial when nothing resolves", async () => {
    available = true;
    const out = decode(await html(await SignupPage({ searchParams: Promise.resolve({}) })));
    expect(out).toMatch(/<input[^>]*id="referral_code"[^>]*value=""/);
    // the Google form says the box started empty, so an untouched empty box never deletes gx_ref
    expect(out).toContain('<input type="hidden" name="referral_prefill" value=""/>');
    expect(out).toContain(`Your ${TRIAL_DAYS}-day Premium trial`);
    expect(out).not.toContain("earns a commission");
  });
});

describe("dashboard wording", () => {
  it("activation notices use the constants and only known statuses", () => {
    expect(activationNotice("attached", null)).toEqual({ tone: "success", text: "Your referral code was accepted." });
    for (const s of ["self", "same_email", "same_device", "cycle", "not_new", "already_referred"])
      expect(activationNotice(s, null)?.text).toBe("Your referral code could not be used for this account. Your trial is not affected.");
    const until = "2026-12-08T10:00:00Z";
    expect(activationNotice("not_found", until)?.text).toBe("We couldn't find that referral code. You can enter a code below until Dec 8, 2026, 10:00 AM UTC.");
    expect(activationNotice("invalid_code", until)?.text).toContain("You can enter a code below until");
    expect(activationNotice("error", until)?.text).toBe("We couldn't apply the referral code right now. You can enter it below until Dec 8, 2026, 10:00 AM UTC.");
    expect(activationNotice("skipped", until)).toBeNull();
    expect(activationNotice("<b>x</b>", until)).toBeNull();
    expect(activationNotice(undefined, until)).toBeNull();
  });

  it("a warning disappears once the account is referred (a late-entry code was accepted after it)", () => {
    // /dashboard?referral=not_found, then a valid code in the late-entry box: the page re-renders at the same URL.
    for (const s of ["not_found", "invalid_code", "error", "self", "same_email", "same_device", "cycle", "not_new", "already_referred"])
      expect(activationNotice(s, null, true)).toBeNull();
    expect(activationNotice("attached", null, true)?.tone).toBe("success");
    expect(activationNotice("not_found", null, false)?.text).toBe("We couldn't find that referral code.");
  });

  it("friend labels per status; days only for a friend from before the commission-only program", () => {
    const f = (status: "pending" | "verified" | "rejected" | "canceled", rewardDays = 0) => friendStatusLabel({ status, rewardDays });
    expect(f("pending")).toBe("Signed up");
    expect(f("verified")).toBe("Verified");
    expect(f("verified", 7)).toBe("Verified, +7 Premium days");
    expect(f("rejected")).toBe("Not counted: this X account was already used with GrowX");
    expect(f("canceled")).toBe("Canceled");
  });

  it("late-entry line, money and amounts", () => {
    expect(lateEntryLine("2026-12-08T10:00:00Z")).toBe(
      "If someone invited you, enter their code by Dec 8, 2026, 10:00 AM UTC and before you link an X account or press Start in the extension. They earn a commission if you buy Premium. Your price stays the same.",
    );
    expect(lateEntryLine(null)).toContain(`enter their code within ${REFERRAL.attachWindowDays} days of signing up and before you link an X account`);
    expect(signedUsd(149)).toBe("+$1.49");
    expect(signedUsd(-1000)).toBe("-$10.00");
    expect(parseDollars("12")).toBe(1200);
    expect(parseDollars("$12.5")).toBe(1250);
    expect(parseDollars("12.505")).toBeNull();
    expect(parseDollars("abc")).toBeNull();
  });
});

describe("Your affiliate link panel", () => {
  it("shows the link, an X draft, the code, stats and masked people, never per-person money or days", () => {
    const out = decode(render(createElement(ReferFriends, { o: overview() })));
    expect(out).toContain("/r/GX7K2Q");
    const share = out.match(/href="(https:\/\/x\.com\/intent\/post[^"]+)"/)?.[1];
    expect(share).toBeTruthy();
    const u = new URL(share!);
    expect(u.searchParams.get("text")).toBe(REFERRAL_SHARE_TEXT);
    expect(u.searchParams.get("url")).toMatch(/\/r\/GX7K2Q$/);
    expect(out.replace(/\s+/g, " ")).toContain(
      `you earn ${REFERRAL.commissionBps / 100}% of every payment they make in their first ${REFERRAL.commissionMonths} months, renewals included. For example, Premium Yearly ($19.99) earns you $1.99.`,
    );
    expect(out).toContain("say that you earn a commission");
    expect(out).toContain("Change code");
    expect(out).toContain("$12.34");
    expect(out).toContain("j•••@g•••");
    expect(out).toMatch(/>Verified<\/span>/);
    expect(out).toMatch(/>Signed up<\/span>/);
    expect(out).not.toMatch(/@gmail|\$1\.49/);
    // no Premium days anywhere, unless old ones were earned
    expect(out).not.toMatch(/\bdays?\b/i);
    expect(out).not.toContain('data-testid="days-earned"');
  });

  it("days earned before the commission-only program stay visible", () => {
    const o = overview();
    const out = decode(render(createElement(ReferFriends, { o: { ...o, stats: { ...o.stats, daysEarned: 7 }, friends: [{ ...o.friends[0], rewardDays: 7 }] } })));
    expect(out).toContain("You also earned 7 Premium days from people who joined before the program became commission only. You keep them.");
    expect(out).toContain("Verified, +7 Premium days");
  });

  it("referred and lifetime lines; no Change code once used", () => {
    const out = decode(render(createElement(ReferFriends, { o: overview({ lifetime: true, canChangeCode: false, referred: { code: "ABCD", joinedOn: "2026-12-01", status: "pending" }, friends: [] }) })));
    expect(out).toContain("You joined with code ABCD.");
    expect(out).toContain("Nobody has signed up with your link yet.");
    expect(out).not.toContain("Change code");
    expect(out).not.toContain('data-testid="bonus-paused"');
  });

  it("bonus days banked under a lifetime plan are named, with no dates", () => {
    const out = decode(render(createElement(ReferFriends, { o: overview({ lifetime: true, bonusPausedDays: 6.5 }) })));
    expect(out).toContain("7 bonus days are paused while your lifetime plan is active. If the lifetime plan ends, they come back in full.");
    expect(out).not.toMatch(/[–—]/);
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
    expect(out).toMatch(/<button[^>]*disabled[^>]*>Buy Yearly with balance \(\$19\.99\)<\/button>/);
    expect(out).toContain('data-testid="withdraw-form"');
    for (const n of ["USDT on TRON (TRC20)", "USDT on BNB Smart Chain (BEP20)", "USDC on Base", "USDT on Solana", "USDT on Ethereum (ERC20)"]) expect(out).toContain(n);
    expect(out).toContain("+$1.49");
    expect(out).toContain("available Dec 15, 2026");
  });

  it("lifetime accounts have nothing to buy and see that instead of Buy buttons; low balances cannot withdraw", () => {
    const out = render(createElement(BalancePanel, { o: overview({ lifetime: true, balance: { pendingMinor: 0, availableMinor: 500, nextAvailableAt: null } }), now: NOW }));
    expect(out).toContain("You already have Premium for life, so there is nothing to buy. You can withdraw your balance below.");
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
            { ...base, id: "w0", amountMinor: 2000, status: "paid", txHash: `0x${"ab".repeat(32)}` },
            { ...base, id: "w2", amountMinor: 1100, status: "rejected", rejectReason: "Wrong network" },
          ],
        }),
        now: NOW,
      }),
    );
    expect(processing).toContain("Being paid: it can no longer be canceled.");
    expect(processing).not.toContain("Cancel request");
    // stored with the 0x the admin typed; the Tronscan link uses the bare id
    expect(processing).toContain(`href="https://tronscan.org/#/transaction/${"ab".repeat(32)}"`);
    expect(processing).not.toContain("transaction/0x");
    expect(processing).toContain("Reason: Wrong network");
  });
});

describe("money and dates shown honestly", () => {
  it("a negative available balance reads -$2.99, never $-2.99", () => {
    expect(usdMinor(-299)).toBe("-$2.99");
    expect(usdMinor(0)).toBe("$0.00");
    expect(usdMinor(1500)).toBe("$15.00");
    const out = decode(render(createElement(BalancePanel, { o: overview({ balance: { pendingMinor: 0, availableMinor: -299, nextAvailableAt: null } }), now: NOW })));
    expect(out).toMatch(/data-testid="balance-available"[^>]*>-\$2\.99</);
    expect(out).not.toContain("$-");
  });

  it("a ledger line keeps its 'available' tag for as long as its amount is pending", () => {
    // available_at 2026-12-15 18:00 UTC, seen at 09:00 UTC that day: still pending
    const dec15 = Date.parse("2026-12-15T09:00:00Z");
    const commission = { createdOn: "2026-12-01", availableOn: "2026-12-15" };
    expect(ledgerLinePending(commission, dec15)).toBe(true);
    expect(ledgerLinePending(commission, Date.parse("2026-12-16T00:00:01Z"))).toBe(false);
    // a debit written available now is never tagged, even on its own day
    expect(ledgerLinePending({ createdOn: "2026-12-04", availableOn: "2026-12-04" }, NOW)).toBe(false);
    // the server's flag wins when the overview sends it
    expect(ledgerLinePending({ ...commission, pending: false }, dec15)).toBe(false);
    expect(ledgerLinePending({ ...commission, pending: true }, Date.parse("2026-12-20T00:00:00Z"))).toBe(true);
    const out = decode(render(createElement(BalancePanel, { o: overview(), now: dec15 })));
    expect(out).toContain("available Dec 15, 2026");
  });

  it("the payout amount accepts a decimal comma and explains a bad format separately from the minimum", () => {
    expect(parseDollars("25,50")).toBe(2550);
    expect(parseDollars("1,5")).toBe(150);
    expect(parseDollars("1,000")).toBeNull();
    expect(parseDollars("1.000,50")).toBeNull();
    const base = { network: "tron_usdt" as const, address: "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8", availableMinor: 4000, minCents: 1000 };
    expect(reviewErrors({ ...base, amount: "25,50" })).toEqual({});
    expect(reviewErrors({ ...base, amount: "abc" }).amount).toBe("Enter an amount like 12.50.");
    expect(reviewErrors({ ...base, amount: "5" }).amount).toBe("The minimum is $10.00.");
    expect(reviewErrors({ ...base, amount: "50" }).amount).toBe("That is more than your available balance.");
    expect(reviewErrors({ ...base, amount: "20", network: null })).toEqual({ network: "Choose a network." });
    expect(reviewErrors({ ...base, amount: "20", address: "nope" })).toEqual({ address: "Check the address: it is not a valid address for this network." });
  });
});

describe("confirm steps and their messages", () => {
  const noop = () => undefined;

  it("an already_changed refusal that closes the editor (canChange now false) is shown, not swallowed", () => {
    const state = { status: "already_changed", message: "You have already changed your code once.", subject: "JOHN" };
    const v = changeCodeView({ canChange: false, editing: true, confirming: null, input: "john", state });
    expect(v.open).toBe(false);
    expect(v.topNotice).toEqual({ tone: "error", text: "You have already changed your code once." });
    // while the editor is open the refusal shows inside it, not on top
    const open = changeCodeView({ canChange: true, editing: true, confirming: null, input: "john", state: { ...state, status: "taken", message: "That code is already taken." } });
    expect(open.topNotice).toBeNull();
    expect(open.formError).toBe("That code is already taken.");
  });

  it("a refusal for one code never shows in the confirm step for another", () => {
    const taken = { status: "taken", message: "That code is already taken.", subject: "JOHN" };
    expect(changeCodeView({ canChange: true, editing: true, confirming: "JOHN2", input: "JOHN2", state: taken }).confirmError).toBeNull();
    expect(changeCodeView({ canChange: true, editing: true, confirming: "JOHN", input: "john", state: taken }).confirmError).toBe("That code is already taken.");
    // and it leaves the input once the user types another code
    expect(changeCodeView({ canChange: true, editing: true, confirming: null, input: "JOHN2", state: taken }).formError).toBeNull();
    expect(changeCodeView({ canChange: true, editing: true, confirming: null, input: " john ", state: taken }).formError).toBe("That code is already taken.");
  });

  it("a balance purchase refusal shows only in the confirm step of that purchase (same request id)", () => {
    const refused = { status: "insufficient_balance", message: "Your available balance does not cover this plan.", subject: "req-yearly" };
    expect(buyView({ confirm: { plan: "PRO_MONTHLY", requestId: "req-monthly" }, state: refused }).confirmError).toBeNull();
    expect(buyView({ confirm: { plan: "PRO_YEARLY", requestId: "req-yearly" }, state: refused }).confirmError).toBe("Your available balance does not cover this plan.");
    expect(buyView({ confirm: null, state: refused }).topNotice).toEqual({ tone: "error", text: "Your available balance does not cover this plan." });
    expect(buyView({ confirm: { plan: "PRO_MONTHLY", requestId: "req-monthly" }, state: refused }).topNotice).toBeNull();
  });

  it("confirm steps are labelled groups whose title can take focus (no role=dialog without a real dialog)", () => {
    const code = render(createElement(ConfirmStep, { code: "JOHN", autoCode: "GX7K2Q", error: null, action: noop, onBack: noop }));
    const buy = render(createElement(BuyConfirmStep, { plan: "PRO_MONTHLY", requestId: "r1", price: 299, error: null, action: noop, onBack: noop }));
    for (const [out, title] of [[code, "code-confirm-title"], [buy, "buy-confirm-title"]] as const) {
      expect(out).toContain(`role="group" aria-labelledby="${title}"`);
      expect(out).toMatch(new RegExp(`<p id="${title}" tabindex="-1"`));
      expect(out).not.toContain('role="dialog"');
    }
    const panel = render(createElement(BalancePanel, { o: overview(), now: NOW }));
    expect(panel).toMatch(/<p role="alert" class="sr-only" data-testid="withdraw-review-errors">/);
    expect(panel).toMatch(/<button[^>]*id="withdraw-review"/);
    expect(panel).toMatch(/<button[^>]*id="buy-balance-pro_monthly"/);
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

  it("a trial with a longer paid plan: the bonus does not follow the trial, the real start date shows", () => {
    // trial ends Dec 18 2026, Yearly bought on day 2 ends Dec 4 2027, so the 7 bonus days are parked behind the Yearly
    const out = render(
      createElement(PlanSummary, {
        e: ent({
          plan: "PRO_YEARLY",
          isPremium: true,
          source: "subscription",
          expiresAt: "2027-12-11T12:00:00Z",
          trial: { used: true, active: true, startedAt: "2026-12-04T12:00:00Z", expiresAt: "2026-12-18T12:00:00Z" },
          bonus: { startsAt: "2027-12-04T12:00:00Z", expiresAt: "2027-12-11T12:00:00Z", effective: false },
        }),
      }),
    );
    expect(out).toContain("+7 bonus days");
    expect(out).toContain("Bonus days start on Dec 4, 2027, 12:00 PM UTC.");
    expect(out).not.toContain("Your bonus days follow");
    expect(out).not.toContain("Your trial ends");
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

describe("the affiliate program is commission only, everywhere it is described", () => {
  const text = (s: string) => decode(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  /** Words of the old program: days for a referral, or a longer trial for the person who signs up with a link. */
  const OLD_PROMISE = /reward days|days of Premium for|longer trial|\b21[- ]day|\+\s?\d+ days|free Premium for (each|every)|up to 90/i;

  it("/earn, signed out: 10%, the real prices with the database's rounding, no days as a reward", async () => {
    const out = await html(await EarnPage());
    const page = text(out);
    expect(page).toContain("Earn 10% with the GrowX affiliate program");
    expect(page).toContain(`They get the same ${TRIAL_DAYS}-day Premium trial and the same prices as everyone else.`);
    const rows = [...out.slice(out.indexOf('data-testid="earn-amounts"'), out.indexOf("</table>")).matchAll(/<tr>(.*?)<\/tr>/g)].map((m) => text(m[1]).trim());
    const life = getTier("PRO_LIFETIME");
    expect(rows).toEqual([
      `Premium Monthly ${formatUsd(299)} $0.29 each payment`,
      `Premium Yearly ${formatUsd(1999)} $1.99 each payment`,
      `${life.name}, early-bird price (first ${life.earlyBird!.limit} buyers) $29.99 $2.99 one payment`,
      `${life.name} $59.99 $5.99 one payment`,
    ]);
    expect(page).toContain("Say that you earn a commission wherever you share your link.");
    expect(page).not.toMatch(OLD_PROMISE);
    expect(page).not.toMatch(/[\u2013\u2014]/);
  });

  it("commissionCents rounds down to the cent, like public.referral_accrue", () => {
    expect([0, 9, 10, 99, 299, 1999, 2999, 5999].map(commissionCents)).toEqual([0, 0, 1, 9, 29, 199, 299, 599]);
  });

  it("the FAQ promises no days: only the question about the old program names them", async () => {
    const { faqGroups } = await import("@/content/faq");
    const items = faqGroups.find((g) => g.id === "referrals")!.items;
    const old = items.filter((f) => /still give free Premium days/.test(f.q));
    expect(old).toHaveLength(1);
    expect(old[0].a).toContain("The program now pays commission only");
    for (const f of items.filter((x) => x !== old[0])) expect(`${f.q} ${f.a}`, f.q).not.toMatch(OLD_PROMISE);
    for (const f of items) expect(f.a, f.q).not.toMatch(/[\u2013\u2014]/);
  });

  it("Terms section 7: commission only, and old referrals keep what they were promised", async () => {
    const { default: TermsPage } = await import("@/app/terms/page");
    const terms = text(await html(createElement(TermsPage)));
    const section = terms.slice(terms.indexOf("7. Affiliate program"));
    const seven4 = section.slice(section.indexOf("7.4 "), section.indexOf("7.5 "));
    expect(seven4).toContain(`${OLD_REWARD.days} days`);
    expect(seven4).toContain(`${OLD_REWARD.capDays} days`);
    // 7.4 is the only place in section 7 with the old reward
    expect(section.replace(seven4, "").slice(0, section.indexOf("8. ") - seven4.length)).not.toMatch(OLD_PROMISE);
    expect(section).not.toMatch(/[\u2013\u2014]/);
  });
});
