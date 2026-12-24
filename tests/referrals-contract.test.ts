import type { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SUPABASE_DEFAULT_PRIVILEGES, freshDb, uid } from "./helpers/pg";

/**
 * The TS <-> SQL contract (docs/REFERRALS.md sections 4, 5.1 and 9).
 *
 * 1. Every `.rpc("name", { ...params })` call in src/ (the whole codebase, not only referrals) names a function that the
 *    full migration chain creates, with parameter names PostgREST can resolve: every key passed is an IN parameter, and
 *    every parameter without a default is passed. Dynamic wrappers (`rpc(admin, fn, args)`) are listed explicitly and
 *    their literal call sites are scanned too, so a renamed SQL parameter or a typo fails here instead of in production.
 * 2. The referral overview and the admin mappers run against REAL results: a PGlite-backed stand-in for the service-role
 *    client executes `public.<fn>(p_x => $1, ...)` with the exact keys the app sends, and the camelCase mapping is
 *    checked field by field.
 */

const SRC = path.resolve(import.meta.dirname, "../src");

// ---------------------------------------------------------------- source scan
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.(ts|tsx|mts)$/.test(f) ? [p] : [];
  });
}

/** Wrappers that forward a dynamic function name to `.rpc(fn, args)`. Key: file (relative to src); value: wrapper name. */
const WRAPPERS: Record<string, string> = {
  "lib/admin/referrals.ts": "rpc",
  "lib/referrals/service.ts": "call",
  "lib/referrals/freemius.ts": "rpcStatus",
};

interface CallSite {
  file: string;
  line: number;
  fn: string;
  /** null when the params argument is not an object literal. */
  keys: string[] | null;
}

/** Index just past the bracket that closes the one at `open` (skipping strings, templates and comments). */
function closeOf(src: string, open: number): number {
  const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
  const stack: string[] = [pairs[src[open]]];
  let i = open + 1;
  while (i < src.length && stack.length) {
    const c = src[i];
    if (c === '"' || c === "'") {
      i++;
      while (i < src.length && src[i] !== c) i += src[i] === "\\" ? 2 : 1;
    } else if (c === "`") {
      i++;
      while (i < src.length && src[i] !== "`") {
        if (src[i] === "\\") i += 2;
        else if (src[i] === "$" && src[i + 1] === "{") i = closeOf(src, i + 1);
        else i++;
      }
    } else if (c === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && src[i + 1] === "*") {
      i = src.indexOf("*/", i + 2) + 1;
    } else if (pairs[c]) {
      stack.push(pairs[c]);
    } else if (c === stack[stack.length - 1]) {
      stack.pop();
    }
    i++;
  }
  return i;
}

/** Top-level comma-separated pieces of `src` (between brackets). */
function splitTop(src: string): string[] {
  const out: string[] = [];
  let start = 0;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if ("({[\"'`".includes(c) || (c === "/" && (src[i + 1] === "/" || src[i + 1] === "*"))) {
      if ("({[".includes(c)) i = closeOf(src, i);
      else if (c === "/") i = src[i + 1] === "/" ? src.indexOf("\n", i) + 1 || src.length : src.indexOf("*/", i) + 2;
      else {
        // a string: find its end with closeOf on a fake bracket
        const q = c;
        i++;
        while (i < src.length && src[i] !== q) {
          if (src[i] === "\\") i += 2;
          else if (q === "`" && src[i] === "$" && src[i + 1] === "{") i = closeOf(src, i + 1);
          else i++;
        }
        i++;
      }
      continue;
    }
    if (c === ",") {
      out.push(src.slice(start, i));
      start = i + 1;
    }
    i++;
  }
  out.push(src.slice(start));
  return out.map((s) => s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").trim()).filter(Boolean);
}

/** Keys of an object literal source `{ a: 1, b, "c": 2 }`; throws on spreads (cannot be checked statically). */
function objectKeys(lit: string): string[] {
  return splitTop(lit.slice(1, -1)).map((p) => {
    if (p.startsWith("...")) throw new Error(`spread in rpc params: ${p}`);
    const m = /^(?:["']([\w$]+)["']|([A-Za-z_$][\w$]*))\s*(?::|$)/.exec(p);
    if (!m) throw new Error(`unparsed rpc param: ${p}`);
    return m[1] ?? m[2];
  });
}

function scanSource(): { calls: CallSite[]; dynamic: string[] } {
  const calls: CallSite[] = [];
  const dynamic: string[] = [];
  for (const abs of walk(SRC)) {
    const file = path.relative(SRC, abs).split(path.sep).join("/");
    const src = readFileSync(abs, "utf8");
    const names = ["rpc", ...(WRAPPERS[file] && WRAPPERS[file] !== "rpc" ? [WRAPPERS[file]] : [])];
    const re = new RegExp(`(\\.|\\b)(${names.join("|")})\\s*(?:<[^>()]*>)?\\(`, "g");
    for (let m: RegExpExecArray | null; (m = re.exec(src)); ) {
      const isMethod = m[1] === ".";
      const name = m[2];
      // `.rpc(` is always a Supabase call; a bare `rpc(`/`call(` only in the wrapper's own file.
      if (!isMethod && !(WRAPPERS[file] === name)) continue;
      if (isMethod && name !== "rpc") continue;
      const open = m.index + m[0].length - 1;
      const before = src.slice(Math.max(0, m.index - 30), m.index);
      if (/(?:function|async)\s*$/.test(before)) continue; // the wrapper's own declaration
      const args = splitTop(src.slice(open + 1, closeOf(src, open) - 1));
      const line = src.slice(0, m.index).split("\n").length;
      // Wrappers like rpc(admin, "fn", {...}) take the client first.
      const fnIdx = args.findIndex((a, i) => i < 2 && /^["'`][a-z_][a-z0-9_]*["'`]$/.test(a));
      if (fnIdx < 0) {
        dynamic.push(`${file}:${name}`);
        continue;
      }
      const fn = args[fnIdx].slice(1, -1);
      const p = args[fnIdx + 1];
      calls.push({ file: `${file}:${line}`, line, fn, keys: p === undefined ? [] : p.startsWith("{") ? objectKeys(p) : null });
    }
  }
  return { calls, dynamic };
}

// ------------------------------------------------------------------ database
let db: PGlite;

interface ProcRow {
  proname: string;
  args: string[] | null;
  modes: string[] | null;
  nargs: number;
  ndefaults: number;
  service: boolean;
}

beforeAll(async () => {
  // Supabase's default privileges (tables, sequences and functions; see also advisor_followups.sql:3-5) and no blanket
  // service_role grant afterwards, so every revoke in the migrations is tested as production has it.
  db = await freshDb({ beforeMigrations: SUPABASE_DEFAULT_PRIVILEGES, grantAllToServiceRole: false });
});
afterAll(async () => db?.close());

describe("every .rpc() call in src/ matches a function in the migrations", () => {
  const { calls, dynamic } = scanSource();

  it("finds the calls (sanity) and only the known dynamic wrappers", () => {
    expect(calls.length).toBeGreaterThan(40);
    for (const fn of ["referral_overview", "referral_start_trial", "admin_list_withdrawals", "billing_apply", "start_account_trial", "referral_freemius_charge"]) {
      expect(calls.map((c) => c.fn), fn).toContain(fn);
    }
    expect([...new Set(dynamic)].sort()).toEqual(Object.keys(WRAPPERS).map((f) => `${f}:rpc`).sort());
  });

  it("each name exists in pg_proc with exactly resolvable parameter names, executable by service_role", async () => {
    const procs = (
      await db.query<ProcRow>(`
        select p.proname, p.proargnames as args, p.proargmodes::text[] as modes, p.pronargs as nargs, p.pronargdefaults as ndefaults,
               has_function_privilege('service_role', p.oid, 'execute') as service
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'`)
    ).rows;
    const byName = new Map<string, ProcRow[]>();
    for (const p of procs) byName.set(p.proname, [...(byName.get(p.proname) ?? []), p]);

    const problems: string[] = [];
    for (const c of calls) {
      const candidates = byName.get(c.fn);
      if (!candidates) {
        problems.push(`${c.file}: ${c.fn} does not exist`);
        continue;
      }
      if (c.keys === null) {
        problems.push(`${c.file}: ${c.fn} params are not an object literal`);
        continue;
      }
      const ok = candidates.some((p) => {
        const names = (p.args ?? []).slice(0, p.nargs).filter((_, i) => !p.modes || p.modes[i] === "i" || p.modes[i] === "b");
        const inNames = p.modes ? (p.args ?? []).filter((_, i) => p.modes![i] === "i" || p.modes![i] === "b") : names;
        const required = inNames.slice(0, inNames.length - p.ndefaults);
        return c.keys!.every((k) => inNames.includes(k)) && required.every((r) => c.keys!.includes(r)) && new Set(c.keys).size === c.keys!.length && p.service;
      });
      if (!ok) {
        const sigs = candidates.map((p) => `(${(p.args ?? []).join(", ")}) defaults=${p.ndefaults} service_role=${p.service}`).join(" | ");
        problems.push(`${c.file}: ${c.fn}{${c.keys.join(", ")}} does not match ${sigs}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

// ----------------------------------------------- a PGlite-backed service client
type RpcResult = { data: unknown; error: { code: string; message: string } | null };

/** Executes `public.<fn>(k => $n, ...)` like PostgREST would, with the exact keys the app passed. */
async function pgRpc(fn: string, args: Record<string, unknown> = {}): Promise<RpcResult> {
  if (!/^[a-z_][a-z0-9_]*$/.test(fn)) return { data: null, error: { code: "PGRST202", message: "bad name" } };
  const keys = Object.keys(args);
  for (const k of keys) if (!/^[a-z_][a-z0-9_]*$/.test(k)) return { data: null, error: { code: "PGRST202", message: "bad key" } };
  const exists = await db.query("select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = $1", [fn]);
  if (!exists.rows.length) return { data: null, error: { code: "PGRST202", message: `Could not find the function public.${fn}` } };
  const sql = `select to_jsonb(public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")})) as r`;
  try {
    await db.exec("set role service_role");
    const r = await db.query<{ r: unknown }>(sql, keys.map((k) => args[k] ?? null));
    return { data: r.rows[0]?.r ?? null, error: null };
  } catch (e) {
    const err = e as { code?: string; message?: string };
    return { data: null, error: { code: err.code ?? "XX000", message: err.message ?? "error" } };
  } finally {
    await db.exec("reset role");
  }
}
const fakeClient = { rpc: (fn: string, args?: Record<string, unknown>) => pgRpc(fn, args) };

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => fakeClient }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [], set: () => {}, delete: () => {} }) }));

// ------------------------------------------------------------------ fixtures
const q = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const sel = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await q<{ r: T }>(`select ${sql} as r`, p))[0].r;

async function user(email?: string) {
  const id = uid();
  await db.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [id, email ?? `${id}@example.com`]);
  return id;
}
async function adminUser(email?: string) {
  const a = await user(email);
  await db.query("insert into public.admins (user_id, note) values ($1, 'contract test')", [a]);
  return a;
}
/** A real card purchase through billing_apply (order, bound license, payment), returning the license id. */
async function cardBuy(u: string) {
  const license = `lic_contract_${u.slice(-4)}`;
  const ord = await sel<{ status: string; order_id: string }>("public.create_checkout_order($1, 'freemius', 'PRO_YEARLY', 'PRO_YEARLY', 1499, 'USD', null, null, 3600)", [u]);
  expect(ord.status).toBe("ok");
  const email = (await q<{ email: string }>("select email from auth.users where id = $1", [u]))[0].email;
  expect((await sel<{ status: string }>("public.freemius_bind_order($1, $2, 'PRO_YEARLY', 1499, 'USD')", [license, email])).status).toBe("ok");
  const effect = {
    kind: "payment", order_id: ord.order_id, provider_payment_id: license, product: "PRO_YEARLY", price_product: "PRO_YEARLY", amount_minor: 1499,
    currency: "USD", status: "succeeded", fulfill: true, provider_status: "freemius:live", sandbox: false,
  };
  const r = await sel<{ result: string }>("public.billing_apply('freemius', $1, 'test', now(), $2::jsonb)", [`contract_${license}`, JSON.stringify(effect)]);
  expect(r.result).toBe("applied");
  return license;
}

const TRON = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"; // valid base58check (version 0x41)
const TRON_TX = "a".repeat(64);
const EVM_CHECKSUM = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed"; // EIP-55 test vector

describe("referral flows through the app code against real PGlite results", () => {
  let owner: string;
  let friend: string;
  let other: string;
  let admin: string;
  let ownerCode: string;
  let withdrawalId: string;

  beforeAll(async () => {
    owner = await user("owner.person@example.com");
    admin = await adminUser("staff.member@example.com");
    friend = await user("Jane.Doe@Gmail.com");
    other = await user("other.person@example.org");
  });

  it("getReferralOverview creates the code; activateAccount attaches it through referral_start_trial", async () => {
    const { getReferralOverview } = await import("@/lib/referrals/service");
    const o = await getReferralOverview(owner);
    if (o.status !== "ok") throw new Error(`overview: ${o.status}`);
    ownerCode = o.overview.code;
    expect(ownerCode).toMatch(/^GX[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
    expect(o.overview).toMatchObject({ autoCode: ownerCode, customCode: null, canChangeCode: true, referred: null, lifetime: false, bonus: null, openWithdrawalId: null });

    const { activateAccount } = await import("@/lib/trial/auto");
    const created = (await q<{ created_at: Date }>("select created_at from auth.users where id = $1", [friend]))[0].created_at;
    const r = await activateAccount(
      { id: friend, created_at: new Date(created).toISOString(), email_confirmed_at: new Date().toISOString(), identities: [{ provider: "google" }] },
      { referralCode: ownerCode, device: [] },
    );
    expect(r).toEqual({ trial: "started", referral: "attached" });
    const trial = (await q<{ started_at: Date; expires_at: Date }>("select started_at, expires_at from public.trials where user_id = $1", [friend]))[0];
    expect(Math.round((+new Date(trial.expires_at) - +new Date(trial.started_at)) / 86_400_000)).toBe(14);   // the normal trial
  });

  it("applyReferralCode and setReferralCode map real statuses", async () => {
    const { applyReferralCode, setReferralCode } = await import("@/lib/referrals/service");
    expect(await applyReferralCode(friend, ownerCode, { device: [] })).toEqual({ status: "already_referred" });
    expect(await applyReferralCode(other, "NOPE22", { device: [] })).toEqual({ status: "not_found" });
    expect((await setReferralCode(other, "growxfan")).status).toBe("blocked");
    const changed = await setReferralCode(owner, "Contract9");
    expect(changed).toEqual({ status: "changed", code: "CONTRACT9" });
    expect((await setReferralCode(owner, "Another9")).status).toBe("already_changed");
  });

  it("verifyReferral and the card commission path (recordFreemiusCharge) write what the overview reads", async () => {
    // A friend from before the commission-only program, so the reward fields below are not all empty.
    await db.query("update public.referrals set reward_days_promised = 7 where referred_user_id = $1", [friend]);
    await sel("public.register_x_account($1::uuid, 'contract_x')", [friend]);
    const { verifyReferral } = await import("@/lib/referrals/verify");
    expect(await verifyReferral(friend)).toBe("verified");
    const license = await cardBuy(friend);
    const { recordFreemiusCharge, recordFreemiusReversal } = await import("@/lib/referrals/freemius");
    expect(await recordFreemiusCharge(fakeClient as never, { licenseId: license, paymentId: "p1", baseMinor: 1499, currency: "usd", chargedAt: new Date().toISOString() })).toBe("accrued");
    expect(await recordFreemiusCharge(fakeClient as never, { licenseId: license, paymentId: "p1", baseMinor: 1499, currency: "USD", chargedAt: new Date().toISOString() })).toBe("duplicate");
    expect(await recordFreemiusReversal(fakeClient as never, { licenseId: license, paymentId: "r1", boundPaymentId: "nope", amountMinor: 100, kind: "refund" })).toBe("no_commission");
    // The 14-day pending window: move this commission's availability into the past (fixture standing in for time).
    await db.exec("set session_replication_role = replica");
    try {
      await db.query("update public.referral_commissions set available_at = now() - interval '1 minute' where referrer_id = $1", [owner]);
      await db.query("update public.balance_ledger set available_at = now() - interval '1 minute' where user_id = $1", [owner]);
    } finally {
      await db.exec("set session_replication_role = origin");
    }
    // Real money for a withdrawal of at least $10 (fixture: a matured balance on top of the real commission).
    await db.query("insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref) values ($1, 'commission', 1500, now() - interval '1 minute', 'contract_fund')", [owner]);
  });

  it("requestWithdrawal, then mapReferralOverview on the real referral_overview() result", async () => {
    const { requestWithdrawal, getReferralOverview } = await import("@/lib/referrals/service");
    expect((await requestWithdrawal(owner, { amountCents: 1000, network: "tron_usdt", address: "nope" })).status).toBe("invalid_address");
    const w = await requestWithdrawal(owner, { amountCents: 1000, network: "tron_usdt", address: ` ${TRON} ` });
    expect(w).toMatchObject({ status: "requested", id: expect.any(String), holdUntil: expect.any(String), firstAddress: true });
    withdrawalId = w.id!;
    expect((await requestWithdrawal(owner, { amountCents: 1000, network: "tron_usdt", address: TRON })).status).toBe("already_open");

    const raw = await sel<Record<string, unknown>>("public.referral_overview($1::uuid)", [owner]);
    const { mapReferralOverview } = await import("@/lib/referrals/service");
    const m = mapReferralOverview(raw);
    // Every top-level key the SQL returns is consumed by the mapper (no silent drift either way).
    expect(Object.keys(raw).sort()).toEqual(
      ["auto_code", "balance", "bonus", "bonus_paused_days", "can_change_code", "code", "custom_code", "friends", "late_entry", "ledger", "lifetime", "open_withdrawal_id", "referred", "settings", "stats", "status", "withdrawals"].sort(),
    );
    expect(m).toMatchObject({
      code: "CONTRACT9",
      customCode: "CONTRACT9",
      canChangeCode: false,
      referred: null,
      lateEntry: { open: true, reason: null },
      lifetime: false,
      stats: { signedUp: 1, pending: 0, verified: 1, notCounted: 0, canceled: 0, daysEarned: 7, commissionTotalMinor: 149 },
      balance: { pendingMinor: 0, availableMinor: 149 + 1500 - 1000, nextAvailableAt: null },
      openWithdrawalId: withdrawalId,
      settings: { commissionBps: 1000, commissionMonths: 12, pendingDays: 14, attachWindowDays: 7, minWithdrawalCents: 1000, newAddressHoldHours: 24, plans: { PRO_MONTHLY: 30, PRO_YEARLY: 365 } },
    });
    expect(m.autoCode).toBe(ownerCode);
    expect(m.lateEntry.until).toEqual(expect.any(String));
    expect(m.settings.networks).toEqual(["tron_usdt", "bsc_usdt", "base_usdc", "sol_usdt", "eth_usdt"]);
    expect(m.bonus).toEqual({ startsAt: expect.any(String), expiresAt: expect.any(String) });
    expect(m.bonusPausedDays).toBeNull();
    expect(m.friends).toEqual([{ label: "j•••@g•••", joinedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), status: "verified", verifiedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), rewardDays: 7 }]);
    expect(m.ledger.map((l) => [l.kind, l.amountMinor]).sort()).toEqual([["commission", 149], ["commission", 1500], ["withdrawal", -1000]].sort());
    // every line here is already available: the server's pending flag (available_at > now()) says so
    for (const l of m.ledger) expect(l).toEqual({ id: expect.any(Number), kind: l.kind, amountMinor: l.amountMinor, createdOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), availableOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), pending: false });
    expect(m.withdrawals).toEqual([
      { id: withdrawalId, amountMinor: 1000, network: "tron_usdt", address: TRON, displayAddress: TRON, status: "pending", firstAddress: true, holdUntil: expect.any(String), createdAt: expect.any(String), decidedAt: null, txHash: null, rejectReason: null },
    ]);
    // Snake-case objects inside are mapped too: nothing the SQL returns is lost by a key typo.
    expect(Object.keys((raw.withdrawals as Record<string, unknown>[])[0]).sort()).toEqual(
      ["address", "amount_minor", "created_at", "decided_at", "first_address", "hold_until", "id", "network", "reject_reason", "status", "tx_hash"].sort(),
    );
    expect(Object.keys(raw.stats as object).sort()).toEqual(["canceled", "commission_total_minor", "days_earned", "not_counted", "pending", "signed_up", "verified"]);
    expect(Object.keys(raw.balance as object).sort()).toEqual(["available_minor", "next_available_at", "pending_minor"]);
    expect(Object.keys(raw.late_entry as object).sort()).toEqual(["open", "reason", "until"]);

    const full = await getReferralOverview(owner);
    expect(full.status).toBe("ok");
    if (full.status === "ok") expect(full.overview.prices.PRO_MONTHLY).toBeGreaterThan(0);

    const fo = await getReferralOverview(friend);
    if (fo.status !== "ok") throw new Error(fo.status);
    expect(fo.overview.referred).toEqual({ code: ownerCode, joinedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), status: "verified" });
    expect(fo.overview.lateEntry).toMatchObject({ open: false, reason: "already_referred" });
    expect(await getReferralOverview(uid())).toEqual({ status: "no_account" });
  });

  it("adminListWithdrawals maps the real admin_list_withdrawals() rows", async () => {
    const { adminListWithdrawals, loadOpenWithdrawalCount } = await import("@/lib/admin/referrals");
    const raw = await sel<{ rows: Record<string, unknown>[] }>("public.admin_list_withdrawals($1::uuid, 'all', 50, 0)", [admin]);
    const list = await adminListWithdrawals(fakeClient as never, admin, { status: "open" });
    expect(list.counts).toEqual({ pending: 1, processing: 0, paid: 0, rejected: 0, canceled: 0 });
    expect(list.total).toBe(1);
    expect(list.rows).toEqual([
      {
        id: withdrawalId, userId: owner, email: "owner.person@example.com", amountMinor: 1000, network: "tron_usdt", address: TRON, displayAddress: TRON,
        status: "pending", firstAddress: true, holdUntil: expect.any(String), createdAt: expect.any(String), startedAt: null, startedByEmail: null,
        decidedAt: null, decidedByEmail: null, txHash: null, rejectReason: null, correctable: false, availableMinor: 649, accountDeleted: false,
        flags: expect.arrayContaining([{ code: "new_address", detail: expect.anything() }]),
      },
    ]);
    // Every SQL row key reaches the mapped row (camelCased) and the TS row type has nothing the SQL lacks.
    const camel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
    expect(Object.keys(raw.rows[0]).map(camel).concat("displayAddress").sort()).toEqual(Object.keys(list.rows[0]).sort());
    expect(await loadOpenWithdrawalCount(fakeClient as never, admin)).toBe(1);
  });

  it("admin withdrawal actions: hold, start, approve with the app's statuses", async () => {
    const r = await import("@/lib/admin/referrals");
    expect(await r.adminStartWithdrawal(fakeClient as never, admin, withdrawalId)).toMatchObject({ status: "on_hold", holdUntil: expect.any(String) });
    await db.query("update public.withdrawal_requests set hold_until = now() - interval '1 minute' where id = $1", [withdrawalId]);
    expect(await r.adminStartWithdrawal(fakeClient as never, admin, withdrawalId)).toMatchObject({ status: "started", network: "tron_usdt", address: TRON, amountMinor: 1000 });
    const { cancelWithdrawal } = await import("@/lib/referrals/service");
    expect(await cancelWithdrawal(owner, withdrawalId)).toEqual({ status: "processing" });
    expect((await r.adminReleaseWithdrawal(fakeClient as never, admin, withdrawalId, "no")).status).toBe("reason_required");
    expect((await r.adminApproveWithdrawal(fakeClient as never, admin, withdrawalId, "bad")).status).toBe("invalid_tx_hash");
    expect((await r.adminApproveWithdrawal(fakeClient as never, admin, withdrawalId, TRON_TX)).status).toBe("paid");
    expect((await r.adminRejectWithdrawal(fakeClient as never, admin, withdrawalId, "too late now", "processing")).status).toBe("not_pending");
    expect((await r.adminCorrectWithdrawal(fakeClient as never, admin, withdrawalId, TRON_TX, "already paid")).status).toBe("not_correctable");
    await expect(r.adminStartWithdrawal(fakeClient as never, owner, withdrawalId)).rejects.toMatchObject({ code: "42501" });

    // An EVM request: stored lower case, shown EIP-55 by the mapper.
    const { requestWithdrawal } = await import("@/lib/referrals/service");
    const evm = await requestWithdrawal(owner, { amountCents: 1000, network: "base_usdc", address: EVM_CHECKSUM.toLowerCase() });
    expect(evm.status).toBe("insufficient_balance"); // 649 - 1000 paid: 649 left
  });

  it("adminReferralOverview and adminUserReferrals map the real results", async () => {
    const { adminReferralOverview, adminUserReferrals, adminCancelReferral } = await import("@/lib/admin/referrals");
    const raw = await sel<Record<string, Record<string, unknown>[] & Record<string, unknown>>>("public.admin_referral_overview($1::uuid, 'all', null, 50, 0)", [admin]);
    const o = await adminReferralOverview(fakeClient as never, admin, { status: "all", query: "owner.person" });
    expect(o.total).toBe(1);
    expect(o.rows).toEqual([
      expect.objectContaining({ referredUserId: friend, referredEmail: "Jane.Doe@Gmail.com", referrerId: owner, referrerEmail: "owner.person@example.com", code: ownerCode, source: "signup", status: "verified", statusReason: null, rewardDays: 7, rewardNote: "granted", commissionMinor: 149, referrerFlags: expect.any(Array) }),
    ]);
    const camel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
    expect(Object.keys((raw.rows as unknown as Record<string, unknown>[])[0]).map(camel).sort()).toEqual(Object.keys(o.rows[0]).sort());
    expect(Object.keys(raw.stats).map(camel).sort()).toEqual(
      ["codes", "referrals", "pending", "verified", "rejected", "canceled", "daysGranted", "commissionMinor", "reversedMinor", "pendingMinor", "availableMinor", "paidOutMinor", "openWithdrawals", "openWithdrawalsMinor", "processingWithdrawals", "issues"].sort(),
    );
    expect(o.stats).toMatchObject({ verified: expect.any(Number), paidOutMinor: expect.any(Number) });
    expect(o.stats.paidOutMinor).toBeGreaterThanOrEqual(1000);
    expect(o.topReferrers).toEqual(expect.arrayContaining([expect.objectContaining({ userId: owner, email: "owner.person@example.com", referrals: 1, verified: 1, commissionMinor: 149, flags: expect.any(Array) })]));
    expect(Array.isArray(o.issues)).toBe(true);

    const ur = await adminUserReferrals(fakeClient as never, admin, owner);
    expect(ur).not.toBeNull();
    expect(ur!.codes.map((c) => c.kind).sort()).toEqual(["auto", "custom"]);
    expect(ur!.referredBy).toBeNull();
    expect(ur!.friends).toEqual([expect.objectContaining({ userId: friend, email: "Jane.Doe@Gmail.com", status: "verified", rewardDays: 7, rewardNote: "granted", commissionMinor: 149 })]);
    expect(ur!.balance).toEqual({ pendingMinor: 0, availableMinor: 649 });
    expect(ur!.ledger.length).toBe(3);
    expect(ur!.withdrawals).toEqual([expect.objectContaining({ id: withdrawalId, status: "paid", txHash: TRON_TX, displayAddress: TRON })]);
    expect(ur!.bonus).toEqual({ startsAt: expect.any(String), expiresAt: expect.any(String), pausedDays: null });
    expect(ur!.bonusEvents.length).toBeGreaterThan(0);
    const fr = await adminUserReferrals(fakeClient as never, admin, friend);
    expect(fr!.referredBy).toEqual(expect.objectContaining({ referrerId: owner, email: "owner.person@example.com", code: ownerCode, status: "verified", rewardDays: 7 }));
    expect(await adminUserReferrals(fakeClient as never, admin, uid())).toBeNull();

    const c = await adminCancelReferral(fakeClient as never, admin, friend, "contract test cancel");
    expect(c).toMatchObject({ status: "canceled", daysRemoved: expect.any(Number), reversedMinor: 149 });
  });

  it("buyPlanWithBalance and cancelWithdrawal map real statuses", async () => {
    const { buyPlanWithBalance, cancelWithdrawal } = await import("@/lib/referrals/service");
    const id = "6f1c2b9e-1111-4222-8333-444455556666";
    // Balance after the cancel above: 649 - 149 = 500 cents; Monthly costs getBillable()'s price.
    const { getBillable } = await import("@/lib/billing/catalog");
    const price = getBillable("PRO_MONTHLY").amountMinor;
    const before = Number((await sel<{ available_minor: number }>("public.referral_balance_of($1::uuid)", [owner])).available_minor);
    expect(before).toBe(500);
    if (price <= before) {
      const bought = await buyPlanWithBalance(owner, "PRO_MONTHLY", id);
      expect(bought).toEqual({ status: "purchased", expiresAt: expect.any(String), days: 30 });
      expect(await buyPlanWithBalance(owner, "PRO_MONTHLY", id)).toEqual({ status: "already_purchased", expiresAt: bought.expiresAt, days: 30 });
      expect(Number((await sel<{ available_minor: number }>("public.referral_balance_of($1::uuid)", [owner])).available_minor)).toBe(before - price);
    } else {
      expect((await buyPlanWithBalance(owner, "PRO_MONTHLY", id)).status).toBe("insufficient_balance");
    }
    expect((await buyPlanWithBalance(owner, "PRO_YEARLY", "7f1c2b9e-1111-4222-8333-444455556666")).status).toBe("insufficient_balance");
    expect(await cancelWithdrawal(owner, uid())).toEqual({ status: "not_found" });
  });
});
