import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { MIGRATIONS_DIR, SUPABASE_DEFAULT_PRIVILEGES, asRole, freshDb, uid } from "./helpers/pg";

/**
 * The affiliate (referral) program on the REAL migrations (PGlite): docs/REFERRALS.md sections 3, 4 and 9.1.
 * Codes, sign-up and late attach, verification, commission and reversals, the balance ledger, withdrawals, buying
 * Premium with balance, bonus days (the worked examples of 4.4: balance purchases, and the reward days of referrals made
 * before the program became commission only), admin functions, and the
 * privilege rules of 4.1 and section 3 under Supabase's default privileges (ALL on new tables and sequences and EXECUTE
 * on new functions for anon, authenticated and service_role, with no blanket service_role grant afterwards), so every
 * closed table or function is closed by the migration's own revokes.
 */
let db: PGlite;
beforeAll(async () => {
  db = await freshDb({ beforeMigrations: SUPABASE_DEFAULT_PRIVILEGES, grantAllToServiceRole: false });
});
afterAll(async () => db.close());

type R = { status: string; [k: string]: unknown };
const DAY = 86_400_000;
const rows = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const rpc = async <T = R>(sql: string, p: unknown[] = []) => (await db.query<{ r: T }>(`select ${sql} as r`, p)).rows[0].r;
const num = async (sql: string, p: unknown[] = []) => Number(Object.values((await db.query<Record<string, unknown>>(sql, p)).rows[0])[0]);
const ms = (v: unknown) => (v instanceof Date ? v.getTime() : Date.parse(String(v)));
/** Asserts a timestamp is `days` from now (within `tolMin` minutes). */
const at = (v: unknown, days: number, tolMin = 5) => {
  const diff = ms(v) - (Date.now() + days * DAY);
  expect(Math.abs(diff), `${String(v)} should be now ${days >= 0 ? "+" : ""}${days}d`).toBeLessThan(tolMin * 60_000);
};
const span = (a: unknown, b: unknown) => (ms(b) - ms(a)) / DAY;

// ------------------------------------------------------------------ fixtures
async function user(o: { confirmed?: boolean; email?: string; ageDays?: number } = {}) {
  const id = uid();
  await db.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, $3)", [
    id, o.email ?? `${id}@example.com`, o.confirmed === false ? null : new Date().toISOString(),
  ]);
  if (o.ageDays) await db.query("update public.profiles set created_at = now() - make_interval(days => $2) where id = $1", [id, o.ageDays]);
  return id;
}
async function adminUser() {
  const a = await user();
  await db.query("insert into public.admins (user_id, note) values ($1, 'test admin')", [a]);
  return a;
}
const codeOf = async (u: string) => rpc<string>("public.referral_ensure_code($1::uuid)", [u]);
let xn = 0;
const xname = () => `rx_${++xn}`;
const link = async (u: string, name = xname()) => {
  const r = await rpc("public.register_x_account($1::uuid, $2)", [u, name]);
  expect(r.status).toBe("linked");
  return r;
};
/** As the website calls it: the same length with and without a code. */
const startTrial = (u: string, code: string | null, device: string[] = [], days = 14, refDays = 14) =>
  rpc("public.referral_start_trial($1::uuid, $2, $3, $4, $5::text[])", [u, days, refDays, code, device]);
const applyCode = (u: string, code: string | null, device: string[] = []) => rpc("public.referral_apply_code($1::uuid, $2, $3::text[])", [u, code, device]);
const verify = (u: string) => rpc("public.referral_verify($1::uuid)", [u]);
const referralOf = async (u: string) =>
  (await rows<{ referrer_id: string; status: string; status_reason: string | null; source: string; reward_days: number; reward_days_promised: number; reward_note: string | null; created_at: string; verified_username: string | null }>(
    "select * from public.referrals where referred_user_id = $1", [u]))[0];
const trialOf = async (u: string) =>
  (await rows<{ status: string; started_at: string; expires_at: string; revoked_reason: string | null }>("select * from public.trials where user_id = $1", [u]))[0];
/** The paused length (days, while a lifetime covers the account), or null when not paused. */
const pausedDays = async (u: string) => {
  const v = (await rows<{ d: string | null }>("select extract(epoch from paused_unused) / 86400 as d from public.premium_extensions where user_id = $1", [u]))[0]?.d;
  return v === null || v === undefined ? null : Number(v);
};
const bonusOf = async (u: string) => (await rows<{ starts_at: string; expires_at: string }>("select starts_at, expires_at from public.premium_extensions where user_id = $1", [u]))[0];
const extend = (u: string, days: number, source = "referral_reward", ref: string | null = null) =>
  rpc<string | null>("public.premium_extend($1::uuid, $2, $3, $4)", [u, days, source, ref]);
/** premium_base_end as JSON text: an ISO time, "infinity" or null. */
const baseEnd = (u: string) => rpc<string | null>("to_jsonb(public.premium_base_end($1::uuid))", [u]);
const balance = (u: string) => rpc<{ pending_minor: number; available_minor: number; next_available_at: string | null }>("public.referral_balance_of($1::uuid)", [u]);
const ledger = (u: string) => rows<{ kind: string; amount_minor: number; ref: string; available_at: string }>("select kind, amount_minor, ref, available_at from public.balance_ledger where user_id = $1 order by id", [u]);

/** Marks a referral as made before the program became commission only: it still brings the 7 days it was promised. */
const madeBefore = (friend: string) => db.query("update public.referrals set reward_days_promised = 7 where referred_user_id = $1", [friend]);
/** A friend who signed up with the referrer's code, pending. `old`: before the commission-only program. */
async function friendOf(referrer: string, o: { confirmed?: boolean; email?: string; old?: boolean } = {}) {
  const f = await user(o);
  const r = await startTrial(f, await codeOf(referrer));
  if (o.confirmed === false) {
    // not confirmed: the trial cannot start, so the code is attached by late entry instead
    expect(r).toMatchObject({ status: "email_not_verified", referral: "skipped" });
    expect((await applyCode(f, await codeOf(referrer))).status).toBe("attached");
  } else {
    expect(r).toMatchObject({ status: "started", referral: "attached" });
  }
  if (o.old) await madeBefore(f);
  return f;
}
/** A friend that is verified right away (links a brand-new X account). */
async function verifiedFriendOf(referrer: string, o: { old?: boolean } = {}) {
  const f = await friendOf(referrer, o);
  await link(f);
  const v = await verify(f);
  expect(v.status).toBe("verified");
  return { f, v };
}

/** Time travel for one account: every time of its trials, subscriptions, gifts, bonus and profile moves `days` back. */
async function travel(u: string, days: number) {
  const iv = `${days} days`;
  await db.exec("set session_replication_role = replica");   // no triggers: this is the clock moving, not a change
  try {
    await db.query("update public.trials set started_at = started_at - $2::interval, expires_at = expires_at - $2::interval, created_at = created_at - $2::interval where user_id = $1", [u, iv]);
    await db.query("update public.subscriptions set current_period_end = current_period_end - $2::interval, created_at = created_at - $2::interval where user_id = $1", [u, iv]);
    await db.query("update public.premium_gifts set starts_at = starts_at - $2::interval, expires_at = expires_at - $2::interval, created_at = created_at - $2::interval where user_id = $1", [u, iv]);
    await db.query("update public.premium_extensions set starts_at = starts_at - $2::interval, expires_at = expires_at - $2::interval where user_id = $1", [u, iv]);
    await db.query("update public.profiles set created_at = created_at - $2::interval where id = $1", [u, iv]);
  } finally {
    await db.exec("set session_replication_role = origin");
  }
}

// ------------------------------------------------------------------ billing helpers (the real billing_apply)
let evt = 0;
const eid = () => `ref_evt_${++evt}`;
const PRICE: Record<string, number> = { PRO_MONTHLY: 199, PRO_YEARLY: 1499, PRO_LIFETIME: 2999 };
const apply = async (provider: string, effect: Record<string, unknown>) =>
  (await rpc<{ result: string }>("public.billing_apply($1, $2, 'test', now(), $3::jsonb)", [provider, eid(), JSON.stringify(effect)])).result;

async function cryptoOrder(u: string, product: string, payId: string) {
  const days = product === "PRO_MONTHLY" ? 30 : product === "PRO_YEARLY" ? 365 : null;
  const o = await rpc<{ status: string; order_id: string }>("public.create_checkout_order($1, 'nowpayments', $2, $2, $3, 'USD', 'usdttrc20', $4, 1800)", [u, product, PRICE[product], days]);
  expect(o.status).toBe("ok");
  await db.query("select public.attach_order_ref($1, $2, null)", [o.order_id, payId]);
  return o.order_id;
}
const cryptoEffect = (orderId: string, payId: string, product: string, status: string, extra: Record<string, unknown> = {}) => ({
  kind: "payment", provider_payment_id: payId, order_id: orderId, status, fulfill: status === "succeeded", product, amount_minor: PRICE[product],
  currency: "USD", asset: "usdttrc20", asset_expected: "1", asset_received: "1", provider_status: status === "succeeded" ? "finished" : "waiting", ...extra,
});
let payN = 0;
async function cryptoBuy(u: string, product: string, extra: Record<string, unknown> = {}) {
  const payId = `np_ref_${++payN}`;
  const orderId = await cryptoOrder(u, product, payId);
  expect(await apply("nowpayments", cryptoEffect(orderId, payId, product, "succeeded", extra))).toBe("applied");
  return { payId, orderId };
}
const cryptoRefund = (payId: string, amount: number, type: "full" | "partial" = "full", adj = `refund:${payId}`) =>
  apply("nowpayments", { kind: "adjustment", provider_payment_id: payId, adjustment_id: adj, action: "refund", adj_type: type, status: "approved", amount_minor: amount });

let licN = 0;
/** A card (Freemius) subscription: order, license bound, payment applied, then the subscription synced. */
async function cardBuy(u: string, plan: "PRO_MONTHLY" | "PRO_YEARLY", o: { sandbox?: boolean } = {}) {
  const license = `lic_ref_${++licN}`;
  const amount = plan === "PRO_MONTHLY" ? 299 : 1499;
  const ord = await rpc<{ status: string; order_id: string }>("public.create_checkout_order($1, 'freemius', $2, $2, $3, 'USD', null, null, 3600)", [u, plan, amount]);
  expect(ord.status).toBe("ok");
  const email = (await rows<{ email: string }>("select email from auth.users where id = $1", [u]))[0].email;
  expect((await rpc("public.freemius_bind_order($1, $2, $3, $4, 'USD')", [license, email, plan, amount])).status).toBe("ok");
  expect(await apply("freemius", {
    kind: "payment", order_id: ord.order_id, provider_payment_id: license, product: plan, price_product: plan, amount_minor: amount, currency: "USD",
    status: "succeeded", fulfill: true, provider_status: o.sandbox ? "freemius:sandbox" : "freemius:live", sandbox: !!o.sandbox,
  })).toBe("applied");
  const end = new Date(Date.now() + (plan === "PRO_MONTHLY" ? 30 : 365) * DAY).toISOString();
  expect(await apply("freemius", { kind: "subscription_sync", provider_subscription_id: license, order_id: ord.order_id, plan, status: "active", period_end: end, cancel_at_period_end: false })).toBe("applied");
  return { license, orderId: ord.order_id };
}
const cardRefund = (license: string) =>
  apply("freemius", { kind: "adjustment", provider_payment_id: license, adjustment_id: `fs_refund_${license}`, action: "refund", adj_type: "full", status: "approved", amount_minor: 1499, subscription_ref: license });

/** Credits an available balance directly (test fixture standing in for matured commission). */
let fundN = 0;
const fund = (u: string, cents: number) =>
  db.query("insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref) values ($1, 'commission', $2, now() - interval '1 second', $3)", [u, cents, `test_fund:${++fundN}`]);

// ================================================================== privileges (4.1, 9.1)
const API = [
  "referral_settings()", "referral_lookup(text)", "referral_start_trial(uuid,integer,integer,text,text[])", "referral_apply_code(uuid,text,text[])",
  "referral_set_code(uuid,text)", "referral_verify(uuid)", "referral_freemius_charge(text,text,bigint,text,timestamptz)",
  "referral_freemius_reversal(text,text,text,bigint,text)", "referral_overview(uuid)", "referral_request_withdrawal(uuid,bigint,text,text)",
  "referral_cancel_withdrawal(uuid,uuid)", "referral_buy_plan(uuid,text,bigint,uuid)", "admin_list_withdrawals(uuid,text,integer,integer)",
  "admin_start_withdrawal(uuid,uuid)", "admin_release_withdrawal(uuid,uuid,text)", "admin_approve_withdrawal(uuid,uuid,text)",
  "admin_reject_withdrawal(uuid,uuid,text,text)", "admin_correct_withdrawal(uuid,uuid,text,text)", "admin_cancel_referral(uuid,uuid,text)",
  "admin_referral_overview(uuid,text,text,integer,integer)", "admin_user_referrals(uuid,uuid)",
];
const INTERNAL = [
  "referral_normalize_code(text)", "referral_reserved_names()", "referral_code_blocked(text)", "referral_email_key(text)", "referral_seen_token(uuid)",
  "referral_log_issue(text,text,text,text)", "referral_ensure_code(uuid)", "referral_balance_of(uuid)", "referral_referrer_flags(uuid)",
  "referral_attach(uuid,text,text[],text)", "premium_base_end(uuid)", "premium_extend(uuid,integer,text,text)", "premium_extension_rebase(uuid,text)",
  "premium_clawback(uuid,integer,text)", "referral_accrue(text,text,uuid,uuid,bigint,text,timestamptz,timestamptz)", "referral_reverse(text,text,text,bigint,text)",
  "referral_reverse_friend(uuid,text)", "referral_payment_commission()", "referral_adjustment_reversal()", "premium_extension_rebase_trigger()",
];
const TABLES = ["referral_codes", "referrals", "referral_events", "referral_commissions", "referral_reversals", "balance_ledger", "withdrawal_requests",
  "withdrawal_events", "premium_extensions", "premium_extension_events", "referral_issues"];
const canRun = async (role: string, sig: string) => (await rpc<boolean>("has_function_privilege($1, $2::regprocedure, 'EXECUTE')", [role, `public.${sig}`]));

describe("privileges under Supabase's default privileges", () => {
  it("the default privileges are really in effect for new functions and tables (sanity)", async () => {
    await db.exec("create function public.zz_default_priv_probe() returns int language sql as $$ select 1 $$");
    expect(await canRun("anon", "zz_default_priv_probe()")).toBe(true);
    expect(await canRun("service_role", "zz_default_priv_probe()")).toBe(true);
    await db.exec("drop function public.zz_default_priv_probe()");
    await db.exec("create table public.zz_default_priv_probe (id int)");
    for (const role of ["anon", "authenticated", "service_role"]) {
      for (const priv of ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE"]) {
        expect(await rpc<boolean>("has_table_privilege($1, 'public.zz_default_priv_probe', $2)", [role, priv]), `${role} ${priv}`).toBe(true);
      }
    }
    await db.exec("drop table public.zz_default_priv_probe");
  });

  it("anon and authenticated can execute no referral function; service_role exactly the API ones", async () => {
    for (const sig of [...API, ...INTERNAL]) {
      expect(await canRun("anon", sig), `anon ${sig}`).toBe(false);
      expect(await canRun("authenticated", sig), `authenticated ${sig}`).toBe(false);
    }
    for (const sig of API) expect(await canRun("service_role", sig), `service_role ${sig}`).toBe(true);
    for (const sig of INTERNAL) expect(await canRun("service_role", sig), `service_role ${sig}`).toBe(false);
    // re-created functions keep their rules
    expect(await canRun("service_role", "billing_apply(text,text,text,timestamptz,jsonb)")).toBe(true);
    expect(await canRun("authenticated", "billing_apply(text,text,text,timestamptz,jsonb)")).toBe(false);
    expect(await canRun("service_role", "admin_log_action(uuid,uuid,text,text,jsonb)")).toBe(true);
    expect(await canRun("anon", "admin_log_action(uuid,uuid,text,text,jsonb)")).toBe(false);
  });

  it("every referral function has search_path='' and none is language sql reading auth.users beyond id and email", async () => {
    for (const sig of [...API, ...INTERNAL]) {
      const p = (await rows<{ ok: boolean; lang: string }>(
        `select coalesce(p.proconfig, '{}') @> array['search_path=""'] as ok, l.lanname as lang
           from pg_proc p join pg_language l on l.oid = p.prolang where p.oid = $1::regprocedure`, [`public.${sig}`]))[0];
      expect(p.ok, sig).toBe(true);
    }
    const sqlAuth = await rows<{ proname: string }>(
      `select p.proname from pg_proc p join pg_language l on l.oid = p.prolang
        where p.pronamespace = 'public'::regnamespace and l.lanname = 'sql'
          and p.prosrc ~ 'auth\\.users' and p.prosrc ~ '(email_confirmed_at|last_sign_in_at|banned_until|created_at|raw_)'`);
    expect(sqlAuth).toEqual([]);
  });

  it("as anon, referral_code_blocked is refused", async () => {
    await expect(asRole(db, "anon", null, () => db.query("select public.referral_code_blocked('ADMIN')"))).rejects.toThrow(/permission denied/);
  });

  it("RLS on every table; browser roles read nothing except their own premium_extensions row", async () => {
    const has = (role: string, t: string, priv: string) => rpc<boolean>("has_table_privilege($1, $2, $3)", [role, `public.${t}`, priv]);
    for (const t of TABLES) {
      expect((await rows<{ r: boolean }>("select relrowsecurity as r from pg_class where oid = $1::regclass", [`public.${t}`]))[0].r, t).toBe(true);
      expect(await rpc<boolean>("has_any_column_privilege('anon', $1, 'SELECT')", [`public.${t}`]), t).toBe(false);
      expect(await has("authenticated", t, "SELECT"), t).toBe(false);
      if (t !== "premium_extensions") expect(await rpc<boolean>("has_any_column_privilege('authenticated', $1, 'SELECT')", [`public.${t}`]), t).toBe(false);
      for (const priv of ["INSERT", "UPDATE", "DELETE", "TRUNCATE"]) {
        expect(await has("anon", t, priv), `anon ${priv} ${t}`).toBe(false);
        expect(await has("authenticated", t, priv), `authenticated ${priv} ${t}`).toBe(false);
        // section 3: service_role reads only; every write goes through the SECURITY DEFINER functions
        expect(await has("service_role", t, priv), `service_role ${priv} ${t}`).toBe(false);
      }
      expect(await has("service_role", t, "SELECT"), t).toBe(true);
    }
    const a = await user();
    const b = await user();
    await extend(a, 7);
    await extend(b, 7);
    const own = await asRole(db, "authenticated", a, () => rows<{ user_id: string }>("select user_id, starts_at, expires_at, updated_at from public.premium_extensions"));
    expect(own.map((r) => r.user_id)).toEqual([a]);
    await expect(asRole(db, "authenticated", a, () => db.query("select * from public.referrals"))).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "authenticated", a, () => db.query("select * from public.balance_ledger"))).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "anon", null, () => db.query("select user_id from public.premium_extensions"))).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "authenticated", a, () => db.query("update public.premium_extensions set expires_at = now() + interval '1 year'"))).rejects.toThrow(/permission denied/);
  });

  it("as service_role, the money tables can be read but not written", async () => {
    const u = await user();
    await fund(u, 500);
    expect(await asRole(db, "service_role", null, () => num("select count(*) from public.balance_ledger where user_id = $1", [u]))).toBe(1);
    await expect(asRole(db, "service_role", null, () => db.query(
      "insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref) values ($1, 'commission', 100000, now(), 'com:fake')", [u])))
      .rejects.toThrow(/permission denied/);
    await expect(asRole(db, "service_role", null, () => db.query("update public.withdrawal_requests set status = 'paid'"))).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "service_role", null, () => db.query("delete from public.referrals"))).rejects.toThrow(/permission denied/);
  });

  it("history tables are append-only", async () => {
    const u = await user();
    await fund(u, 500);
    await expect(db.query("update public.balance_ledger set amount_minor = 1 where user_id = $1", [u])).rejects.toThrow(/append_only/);
    await expect(db.query("delete from public.balance_ledger where user_id = $1", [u])).rejects.toThrow(/append_only/);
    await extend(u, 7);
    await expect(db.query("delete from public.premium_extension_events where user_id = $1", [u])).rejects.toThrow(/append_only/);
  });
});

// ================================================================== settings and helpers (4.3)
describe("the migration header (what the owner approves)", () => {
  // Review round 4, #4: the header must name every EXISTING function this file re-creates, so approving the header
  // covers every changed production path (start_account_trial runs on every new account's first activation).
  // Found by suffix, not by version: docs/REFERRALS.md section 1 renames the file to the version apply_migration
  // records (review round 4, #3), and that rename must not break the suite.
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  const referralFiles = files.filter((f) => f.endsWith("_referrals.sql"));
  const REFERRALS = referralFiles.find((f) => /^\d{14}_referrals\.sql$/.test(f)) ?? "";
  const read = (f: string) => readFileSync(path.join(MIGRATIONS_DIR, f), "utf8");
  const defined = (sql: string) => new Set([...sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+public\.(\w+)/gi)].map((m) => m[1].toLowerCase()));
  const sql = REFERRALS ? read(REFERRALS) : "";
  const header = sql.slice(0, sql.indexOf("-- ================================================================ 0."));

  it("finds exactly one <version>_referrals.sql migration", () => {
    expect(referralFiles).toHaveLength(1);
    expect(REFERRALS).toMatch(/^\d{14}_referrals\.sql$/);
  });

  it("lists every re-created existing function and claims no trial function is untouched only when true", () => {
    const earlier = new Set(files.slice(0, files.indexOf(REFERRALS)).flatMap((f) => [...defined(read(f))]));
    const recreated = [...defined(sql)].filter((f) => earlier.has(f)).sort();
    expect(recreated).toEqual(["admin_list_users", "admin_log_action", "billing_apply", "start_account_trial"]);
    expect(recreated.filter((f) => !header.includes(f))).toEqual([]);
    expect(header).not.toMatch(/no trial, subscription or gift function is re-created/);
    expect(header).not.toMatch(/New tables and functions only/);
  });
});

describe("settings and the TS mirror", () => {
  it("referral_settings() agrees with REFERRAL, PAYOUT_NETWORKS and BALANCE_PLANS", async () => {
    const { REFERRAL, PAYOUT_NETWORKS, BALANCE_PLANS, BALANCE_PLAN_DAYS } = await import("@/config/referrals");
    const s = await rpc<Record<string, unknown>>("public.referral_settings()");
    // exactly these: no reward_days, cap_days or friend_trial_days, the program pays commission only
    expect(s).toEqual({
      commission_bps: REFERRAL.commissionBps, commission_months: REFERRAL.commissionMonths, pending_days: REFERRAL.pendingDays, attach_window_days: REFERRAL.attachWindowDays,
      min_withdrawal_minor: REFERRAL.minWithdrawalCents, new_address_hold_hours: REFERRAL.newAddressHoldHours,
      networks: PAYOUT_NETWORKS.map((n) => n.id), plans: Object.fromEntries(BALANCE_PLANS.map((p) => [p, BALANCE_PLAN_DAYS[p]])),
    });
    expect(s).toMatchObject({ commission_bps: 1000, commission_months: 12, plans: { PRO_MONTHLY: 30, PRO_YEARLY: 365 } });
  });

  it("the old reward (Terms 7.4) is what the database still gives referrals made before the change", async () => {
    const { OLD_REWARD } = await import("@/config/referrals");
    const src = (await rows<{ prosrc: string }>("select prosrc from pg_proc where oid = 'public.referral_verify(uuid)'::regprocedure"))[0].prosrc;
    expect(src).toContain(`v_left := ${OLD_REWARD.capDays} - `);
    expect(await num("select count(*) from pg_constraint where conname = 'referrals_reward_days_promised_check' and pg_get_constraintdef(oid) like $1", [`%<= ${OLD_REWARD.days}%`])).toBe(1);
  });

  it("referral_reserved_names() equals the TS lists both ways; every TS name is blocked; GX codes are not reserved in TS", async () => {
    const { RESERVED_REFERRAL_NAMES, RESERVED_REFERRAL_SUBSTRINGS } = await import("@/config/referrals");
    const { isReservedReferralName } = await import("@/lib/referrals/code");
    const sql = await rpc<{ exact: string[]; substrings: string[] }>("public.referral_reserved_names()");
    expect([...sql.exact].sort()).toEqual([...RESERVED_REFERRAL_NAMES].sort());
    expect([...sql.substrings].sort()).toEqual([...RESERVED_REFERRAL_SUBSTRINGS].sort());
    for (const n of RESERVED_REFERRAL_NAMES) {
      expect(await rpc<boolean>("public.referral_code_blocked($1)", [n]), n).toBe(true);
      expect(isReservedReferralName(n), n).toBe(true);
    }
    for (const sub of RESERVED_REFERRAL_SUBSTRINGS) expect(await rpc<boolean>("public.referral_code_blocked($1)", [`MY${sub}1`])).toBe(true);
    expect(isReservedReferralName("GX7K2Q")).toBe(false);
    expect(await rpc<boolean>("public.referral_code_blocked('GX7K2Q')")).toBe(true); // auto shape: SQL only
  });

  it("referral_seen_token equals TS seenToken", async () => {
    const { seenToken } = await import("@/lib/referrals/device");
    for (const id of [uid(), uid(), "11111111-1111-1111-1111-111111111111"]) {
      const sql = await rpc<string>("public.referral_seen_token($1::uuid)", [id]);
      expect(sql).toMatch(/^[0-9a-f]{16}$/);
      expect(seenToken(id)).toBe(sql);
    }
  });

  it("referral_normalize_code and referral_code_blocked", async () => {
    const norm = (c: string | null) => rpc<string | null>("public.referral_normalize_code($1)", [c]);
    expect(await norm(" gx 7k2q ")).toBe("GX7K2Q");
    expect(await norm("abcd\t12")).toBe("ABCD12");
    for (const bad of [null, "", "abc", "a".repeat(17), "ab-cd", "abcd!", "ÄBCD"]) expect(await norm(bad), String(bad)).toBeNull();
    const blocked = (c: string) => rpc<boolean>("public.referral_code_blocked($1)", [c]);
    for (const c of ["PRODUCTHUNT", "ADMIN", "MYGROWXCODE", "XFOLLOW99", "SHITCODE", "GX7K2Q", "GXABCD"]) expect(await blocked(c), c).toBe(true);
    for (const c of ["ALICE", "GX0000", "GXL234", "GX7K2Q9", "SUPERMAN"]) expect(await blocked(c), c).toBe(false);
    // directory and launch-site ?ref= source tags can never become someone's custom code
    for (const c of ["TOOLFOUND", "SAASHUB", "BETALIST", "UNEED", "FAZIER", "MICROLAUNCH", "PEERLIST", "TOOLIFY", "TAAFT", "FUTURETOOLS", "FUTUREPEDIA", "ALTERNATIVETO", "HACKERNEWS", "REDDIT", "NEWSLETTER"]) {
      expect(await blocked(c), c).toBe(true);
    }
    const u = await user();
    expect((await rpc("public.referral_set_code($1::uuid, 'toolfound')", [u])).status).toBe("blocked");
  });

  it("referral_email_key: lower case, googlemail as gmail, +tag removed, gmail dots removed", async () => {
    const key = (e: string | null) => rpc<string | null>("public.referral_email_key($1)", [e]);
    expect(await key("  A.B+x@GoogleMail.com ")).toBe("ab@gmail.com");
    expect(await key("ab@gmail.com")).toBe("ab@gmail.com");
    expect(await key("a.b+promo@example.com")).toBe("a.b@example.com");
    expect(await key("weird@name@example.com")).toBe("weird@name@example.com");
    expect(await key("no-at-sign")).toBeNull();
    expect(await key(null)).toBeNull();
  });
});

// ================================================================== codes
describe("codes, lookup and the custom code", () => {
  it("creates one automatic code per account, stable across calls", async () => {
    const u = await user();
    const c = await codeOf(u);
    expect(c).toMatch(/^GX[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
    expect(await codeOf(u)).toBe(c);
    expect(await num("select count(*) from public.referral_codes where user_id = $1", [u])).toBe(1);
  });

  it("referral_lookup: ok (normalized) | invalid | not_found, never the owner", async () => {
    const u = await user();
    const c = await codeOf(u);
    expect(await rpc("public.referral_lookup($1)", [` ${c.toLowerCase()} `])).toEqual({ status: "ok", code: c });
    expect(await rpc("public.referral_lookup('ab')")).toEqual({ status: "invalid" });
    expect(await rpc("public.referral_lookup('NOPE22')")).toEqual({ status: "not_found" });
    // a stored custom code that is now reserved stops resolving
    await db.query("insert into public.referral_codes (code, user_id, kind) values ('PRESS', $1, 'custom')", [await user()]);
    expect(await rpc("public.referral_lookup('press')")).toEqual({ status: "not_found" });
  });

  it("referral_set_code: changed once; invalid_code, blocked, taken, same_code, already_changed, no_account; auto code keeps working", async () => {
    const u = await user();
    const auto = await codeOf(u);
    expect(await rpc("public.referral_set_code($1::uuid, 'ab')", [u])).toEqual({ status: "invalid_code" });
    expect(await rpc("public.referral_set_code($1::uuid, 'producthunt')", [u])).toEqual({ status: "blocked" });
    expect(await rpc("public.referral_set_code($1::uuid, 'GXABCD')", [u])).toEqual({ status: "blocked" });
    expect(await rpc("public.referral_set_code($1::uuid, $2)", [u, auto])).toEqual({ status: "same_code" });
    const other = await user();
    expect((await rpc("public.referral_set_code($1::uuid, 'TAKENONE')", [other])).status).toBe("changed");
    expect(await rpc("public.referral_set_code($1::uuid, 'takenone')", [u])).toEqual({ status: "taken" });
    expect(await rpc("public.referral_set_code($1::uuid, ' my code 1 ')", [u])).toEqual({ status: "changed", code: "MYCODE1" });
    expect(await rpc("public.referral_set_code($1::uuid, 'mycode1')", [u])).toEqual({ status: "same_code" });
    expect(await rpc("public.referral_set_code($1::uuid, 'ANOTHER1')", [u])).toEqual({ status: "already_changed" });
    expect(await rpc("public.referral_set_code($1::uuid, 'ANOTHER2')", [uid()])).toEqual({ status: "no_account" });
    expect(await rpc("public.referral_lookup($1)", [auto])).toEqual({ status: "ok", code: auto });
    expect(await rpc("public.referral_lookup('MYCODE1')")).toEqual({ status: "ok", code: "MYCODE1" });
  });

  it("a deleted account's codes stay taken and stop resolving", async () => {
    const u = await user();
    expect((await rpc("public.referral_set_code($1::uuid, 'GONEUSER')", [u])).status).toBe("changed");
    const auto = await codeOf(u);
    await db.query("delete from auth.users where id = $1", [u]);
    expect(await rpc("public.referral_lookup('GONEUSER')")).toEqual({ status: "not_found" });
    expect(await rpc("public.referral_lookup($1)", [auto])).toEqual({ status: "not_found" });
    expect(await rpc("public.referral_set_code($1::uuid, 'GONEUSER')", [await user()])).toEqual({ status: "taken" });
    expect((await startTrial(await user(), "GONEUSER")).referral).toBe("not_found");
  });
});

// ================================================================== sign-up attach (4.5)
describe("referral_start_trial (first activation with a code)", () => {
  it("attached: the normal trial and a signup referral that promises no days", async () => {
    const owner = await user();
    const f = await user();
    const r = await startTrial(f, (await codeOf(owner)).toLowerCase());
    expect(r).toMatchObject({ status: "started", referral: "attached" });
    const t = await trialOf(f);
    expect(Math.round(span(t.started_at, t.expires_at))).toBe(14);
    expect(await referralOf(f)).toMatchObject({ referrer_id: owner, status: "pending", source: "signup", status_reason: null, reward_days_promised: 0 });
    expect(await num("select count(*) from public.referral_events where referred_user_id = $1 and action = 'attached'", [f])).toBe(1);
  });

  it("refusals keep the 14-day trial: invalid_code, not_found, self, same_email, same_device, not_new, cycle, skipped", async () => {
    const owner = await user({ email: "ab@gmail.com" });
    const code = await codeOf(owner);
    const cases: [string, () => Promise<{ f: string; code: string | null; device?: string[] }>][] = [
      ["invalid_code", async () => ({ f: await user(), code: "x!" })],
      ["not_found", async () => ({ f: await user(), code: "NOPE22" })],
      ["self", async () => ({ f: owner, code })],
      ["same_email", async () => ({ f: await user({ email: "A.B+x@googlemail.com" }), code })],
      ["same_device", async () => ({ f: await user(), code, device: ["0000000000000000", await rpc<string>("public.referral_seen_token($1::uuid)", [owner])] })],
      ["not_new", async () => ({ f: await user({ ageDays: 8 }), code })],
      ["skipped", async () => ({ f: await user(), code: null })],
      ["skipped", async () => ({ f: await user(), code: "  " })],
    ];
    for (const [want, make] of cases) {
      const c = await make();
      const r = await startTrial(c.f, c.code, c.device ?? []);
      expect(r, want).toMatchObject({ status: "started", referral: want });
      const t = await trialOf(c.f);
      expect(Math.round(span(t.started_at, t.expires_at)), want).toBe(14);
      expect(await referralOf(c.f), want).toBeUndefined();
    }
    // cycle: the owner was referred by the new account (possible when the owner entered it late)
    const a = await user();
    const b = await user();
    expect((await applyCode(b, await codeOf(a))).status).toBe("attached");     // b referred by a
    // a has no trial yet; a uses b's code -> cycle
    expect(await startTrial(a, await codeOf(b))).toMatchObject({ status: "started", referral: "cycle" });
  });

  it("already has a trial: already_used / not_new without attaching", async () => {
    const owner = await user();
    const f = await user();
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [f])).status).toBe("started");
    expect(await startTrial(f, await codeOf(owner))).toEqual({ status: "already_used", referral: "not_new" });
    expect(await referralOf(f)).toBeUndefined();
  });

  it("email not confirmed, or first X binding already had a trial: that status, referral skipped, no referrals row", async () => {
    const owner = await user();
    const code = await codeOf(owner);
    const unconfirmed = await user({ confirmed: false });
    expect(await startTrial(unconfirmed, code)).toEqual({ status: "email_not_verified", referral: "skipped" });
    expect(await referralOf(unconfirmed)).toBeUndefined();

    const old = await user();
    await db.query("insert into public.trials (user_id, x_username_normalized, started_at, expires_at, status) values ($1, 'usedname', now() - interval '40 days', now() - interval '10 days', 'expired')", [old]);
    const f = await user();
    await link(f, "usedname");
    expect(await startTrial(f, code)).toEqual({ status: "x_account_trial_used", referral: "skipped" });
    expect(await referralOf(f)).toBeUndefined();
    expect(await trialOf(f)).toBeUndefined();

    expect(await startTrial(uid(), code)).toEqual({ status: "no_account", referral: "skipped" });
  });

  it("an account attached earlier by late entry (trial could not start) gets the normal trial later", async () => {
    const owner = await user();
    const f = await user({ confirmed: false });
    expect(await applyCode(f, await codeOf(owner))).toEqual({ status: "attached" });
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [f]);
    expect(await startTrial(f, null)).toMatchObject({ status: "started", referral: "attached" });
    const t = await trialOf(f);
    expect(Math.round(span(t.started_at, t.expires_at))).toBe(14);
  });

  it("referral_start_trial and start_account_trial hold the account's x_accounts lock (serialized with register_x_account)", async () => {
    const held = async (u: string, call: () => Promise<unknown>) => {
      await db.exec("begin");
      try {
        await call();
        return await num(
          `select count(*) from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and objsubid = 1
              and ((classid::bigint << 32) | objid::bigint) = hashtextextended('growx.x_accounts:' || $1::text, 0)`, [u]);
      } finally {
        await db.exec("rollback");
      }
    };
    const f = await user();
    expect(await held(f, () => startTrial(f, null))).toBe(1);
    const g = await user();
    expect(await held(g, () => rpc("public.start_account_trial($1::uuid, 14)", [g]))).toBe(1);
  });

  it("rejects day counts outside 1..60", async () => {
    const f = await user();
    await expect(startTrial(f, null, [], 0, 14)).rejects.toThrow(/invalid_trial_days/);
    await expect(startTrial(f, null, [], 14, 61)).rejects.toThrow(/invalid_trial_days/);
    expect(await trialOf(f)).toBeUndefined();
  });
});

// ================================================================== late entry (4.5)
describe("referral_apply_code (late entry)", () => {
  it("only attaches the code: an active trial keeps its dates", async () => {
    const owner = await user();
    const f = await user();
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [f])).status).toBe("started");
    await travel(f, 3);
    const before = await trialOf(f);
    expect(await applyCode(f, await codeOf(owner))).toEqual({ status: "attached" });
    expect(await trialOf(f)).toEqual(before);
    expect(await referralOf(f)).toMatchObject({ source: "late", status: "pending", reward_days_promised: 0 });
    expect(await bonusOf(f)).toBeUndefined();
  });

  it("no trial row: starts none, and the activation afterwards gives the normal trial", async () => {
    const owner = await user();
    const f = await user();
    expect(await applyCode(f, await codeOf(owner))).toEqual({ status: "attached" });
    expect(await trialOf(f)).toBeUndefined();
    expect(await bonusOf(f)).toBeUndefined();
    expect(await num("select count(*) from public.premium_extension_events where user_id = $1", [f])).toBe(0);
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [f])).status).toBe("started");
    const t = await trialOf(f);
    expect(Math.round(span(t.started_at, t.expires_at))).toBe(14);
  });

  it("holds the account's x_accounts lock (serialized with register_x_account)", async () => {
    const owner = await user();
    const f = await user();
    const code = await codeOf(owner);
    await db.exec("begin");
    try {
      expect((await applyCode(f, code)).status).toBe("attached");
      expect(await num(
        `select count(*) from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and objsubid = 1
            and ((classid::bigint << 32) | objid::bigint) = hashtextextended('growx.x_accounts:' || $1::text, 0)`, [f])).toBe(1);
    } finally {
      await db.exec("rollback");
    }
  });

  it("worked example 3: late entry, then an X account that already had a trial revokes everything", async () => {
    const owner = await user();
    const f = await user();
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [f])).status).toBe("started");
    expect((await applyCode(f, await codeOf(owner))).status).toBe("attached");
    const other = await user();
    await db.query("insert into public.trials (user_id, x_username_normalized, started_at, expires_at, status) values ($1, 'hadtrial', now() - interval '30 days', now() - interval '16 days', 'active')", [other]);
    await link(f, "hadtrial");
    expect(await trialOf(f)).toMatchObject({ status: "revoked", revoked_reason: "x_account_trial_used" });
    expect(await bonusOf(f)).toBeUndefined();
    expect(await baseEnd(f)).toBeNull();
    // and the referral is rejected at verification (X account used before), so the referrer gets nothing
    expect(await verify(f)).toEqual({ status: "rejected" });
    expect(await bonusOf(owner)).toBeUndefined();
  });

  it("a lifetime account and an unconfirmed account can enter a code too; no trial starts", async () => {
    const owner = await user();
    const life = await user();
    await cryptoBuy(life, "PRO_LIFETIME");
    for (const f of [life, await user({ confirmed: false })]) {
      expect(await applyCode(f, await codeOf(owner))).toEqual({ status: "attached" });
      expect(await trialOf(f)).toBeUndefined();
      expect(await bonusOf(f)).toBeUndefined();
    }
  });

  it("refusals: too_late (referral_attach's not_new), has_x_account, already_referred, self, same_device, cycle, codes, no_account", async () => {
    const owner = await user();
    const code = await codeOf(owner);
    const old = await user({ ageDays: 8 });
    expect(await rpc<string>("public.referral_attach($1::uuid, $2, '{}'::text[], 'late')", [old, code])).toBe("not_new");
    expect(await applyCode(old, code)).toEqual({ status: "too_late" });

    const linked = await user();
    await link(linked);
    expect(await applyCode(linked, code)).toEqual({ status: "has_x_account" });
    // a released binding still counts
    const released = await user();
    const b = await link(released);
    await db.query("select public.support_change_x_account($1, 'release', 'support:test', 'released for the referral test')", [b.binding_id]);
    expect(await applyCode(released, code)).toEqual({ status: "has_x_account" });

    const f = await user();
    expect((await applyCode(f, code)).status).toBe("attached");
    expect(await applyCode(f, await codeOf(await user()))).toEqual({ status: "already_referred" });
    expect(await applyCode(owner, code)).toEqual({ status: "self" });
    const dev = await user();
    expect(await applyCode(dev, code, [await rpc<string>("public.referral_seen_token($1::uuid)", [owner])])).toEqual({ status: "same_device" });
    expect(await referralOf(dev)).toBeUndefined();
    // f was referred by owner; owner now enters f's code -> cycle
    expect(await applyCode(owner, await codeOf(f))).toEqual({ status: "cycle" });
    expect(await applyCode(await user(), "ab")).toEqual({ status: "invalid_code" });
    expect(await applyCode(await user(), "NOPE22")).toEqual({ status: "not_found" });
    expect(await applyCode(uid(), code)).toEqual({ status: "no_account" });
    expect(await applyCode(await user({ email: `${owner}@EXAMPLE.com` }), code)).toEqual({ status: "same_email" });
  });
});

// ================================================================== verification (4.6)
describe("referral_verify", () => {
  it("fast path, email_not_verified and waiting, then verified without any Premium days", async () => {
    expect(await verify(await user())).toEqual({ status: "no_referral" });
    const owner = await user();
    const f = await friendOf(owner, { confirmed: false });
    await link(f);
    expect(await verify(f)).toEqual({ status: "email_not_verified" });
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [f]);
    const g = await friendOf(owner);
    expect(await verify(g)).toEqual({ status: "waiting" });
    const name = xname();
    await link(g, name);
    expect(await verify(g)).toEqual({ status: "verified", reward_days: 0, reward_note: null });
    expect(await referralOf(g)).toMatchObject({ status: "verified", reward_days: 0, reward_note: null, verified_username: name });
    expect(await verify(g)).toEqual({ status: "already_verified" });
    expect(await verify(f)).toMatchObject({ status: "verified" });
    expect(await bonusOf(owner)).toBeUndefined();
    expect(await num("select count(*) from public.premium_extension_events where user_id = $1", [owner])).toBe(0);
  });

  it("a referral made before the commission-only program still brings its 7 days, once", async () => {
    const owner = await user();
    const { f, v } = await verifiedFriendOf(owner, { old: true });
    expect(v).toEqual({ status: "verified", reward_days: 7, reward_note: "granted" });
    expect(await referralOf(f)).toMatchObject({ status: "verified", reward_days: 7, reward_note: "granted" });
    expect(await verify(f)).toEqual({ status: "already_verified" });
    const b = await bonusOf(owner);
    expect(span(b.starts_at, b.expires_at)).toBeCloseTo(7, 3);
    // a newer friend of the same referrer adds nothing
    expect((await verifiedFriendOf(owner)).v).toEqual({ status: "verified", reward_days: 0, reward_note: null });
    expect(await bonusOf(owner)).toEqual(b);
  });

  it("the friend's own release and re-link is not 'used before'", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const b = await link(f, "relinkme");
    await db.query("select public.support_change_x_account($1, 'release', 'support:test', 'released and linked again by the same user')", [b.binding_id]);
    await link(f, "relinkme");
    expect((await verify(f)).status).toBe("verified");
  });

  it("another account's earlier link, or another account's trial, rejects and reverses the friend's commission", async () => {
    const owner = await user();
    const z = await user();
    const zb = await link(z, "usedbefore");
    await db.query("select public.support_change_x_account($1, 'release', 'support:test', 'released so the name is free again')", [zb.binding_id]);
    await db.query("delete from auth.users where id = $1", [z]);    // deleted accounts count too
    const f = await friendOf(owner);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    expect((await rpc("public.referral_freemius_charge($1, 'fs:rej1', 1000, 'USD', now())", [license])).status).toBe("accrued");
    await link(f, "usedbefore");
    expect(await verify(f)).toEqual({ status: "rejected" });
    expect(await referralOf(f)).toMatchObject({ status: "rejected", status_reason: "x_account_used_before", reward_days: 0 });
    expect(await bonusOf(owner)).toBeUndefined();
    expect((await balance(owner)).pending_minor).toBe(0);
    expect(await rows("select reversal_ref from public.referral_reversals where reversal_ref like $1", [`reject:${f}:%`])).toHaveLength(1);
    expect(await verify(f)).toEqual({ status: "rejected" });

    const t = await user();
    await db.query("insert into public.trials (user_id, x_username_normalized, started_at, expires_at, status) values ($1, 'trialname', now() - interval '20 days', now() - interval '6 days', 'active')", [t]);
    const g = await friendOf(owner);
    await link(g, "trialname");
    expect(await verify(g)).toEqual({ status: "rejected" });
  });

  it("old referrals keep the old cap: 12 x 7 days, then a partial 6, then cap_reached; deletion and cancellation never give cap back", async () => {
    const owner = await user();
    const friends: string[] = [];
    for (let i = 0; i < 12; i++) friends.push((await verifiedFriendOf(owner, { old: true })).f);
    const p = await verifiedFriendOf(owner, { old: true });
    expect(p.v).toEqual({ status: "verified", reward_days: 6, reward_note: "partial" });
    const c = await verifiedFriendOf(owner, { old: true });
    expect(c.v).toEqual({ status: "verified", reward_days: 0, reward_note: "cap_reached" });
    const b = await bonusOf(owner);
    expect(span(b.starts_at, b.expires_at)).toBeCloseTo(90, 2);
    // deleting a verified friend and cancelling another does not free any cap
    await db.query("delete from auth.users where id = $1", [friends[0]]);
    const a = await adminUser();
    expect((await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'abuse test')", [a, friends[1]])).status).toBe("canceled");
    expect((await verifiedFriendOf(owner, { old: true })).v).toEqual({ status: "verified", reward_days: 0, reward_note: "cap_reached" });
    expect(await num("select sum(days) from public.premium_extension_events where user_id = $1 and source = 'referral_reward'", [owner])).toBe(90);
  });

  it("referrer deleted: the row survives, no second referrer, verification gives no days", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const old = await friendOf(owner, { old: true });
    await db.query("delete from auth.users where id = $1", [owner]);
    expect(await referralOf(f)).toMatchObject({ referrer_id: owner, status: "pending" });
    expect(await applyCode(f, await codeOf(await user()))).toEqual({ status: "already_referred" });
    await link(f);
    expect(await verify(f)).toEqual({ status: "verified", reward_days: 0, reward_note: null });
    await link(old);
    expect(await verify(old)).toEqual({ status: "verified", reward_days: 0, reward_note: "referrer_deleted" });
  });

  it("lifetime referrer: an old referral brings no days either", async () => {
    const owner = await user();
    await cryptoBuy(owner, "PRO_LIFETIME");
    expect((await verifiedFriendOf(owner, { old: true })).v).toEqual({ status: "verified", reward_days: 0, reward_note: "lifetime" });
    expect((await verifiedFriendOf(owner)).v).toEqual({ status: "verified", reward_days: 0, reward_note: null });
    expect(await bonusOf(owner)).toBeUndefined();
  });
});

// ================================================================== bonus days: the nine worked examples (4.4)
describe("bonus days (premium_extensions)", () => {
  it("1. crypto Yearly day 0, verified referral day 1 (365..372), full refund day 5: the days move behind the trial (14..21), never 372", async () => {
    const r = await user();
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [r])).status).toBe("started");
    const { payId } = await cryptoBuy(r, "PRO_YEARLY");
    await travel(r, 1);
    await verifiedFriendOf(r, { old: true });
    let b = await bonusOf(r);
    at(b.starts_at, 364);
    at(b.expires_at, 371);
    await travel(r, 4);                       // now = day 5
    expect(await cryptoRefund(payId, PRICE.PRO_YEARLY)).toBe("applied");
    b = await bonusOf(r);
    at(b.starts_at, 9);                       // day 14
    at(b.expires_at, 16);                     // day 21
  });

  it("1b. same with no other coverage, card Yearly: day 5..12", async () => {
    const r = await user();
    const { license } = await cardBuy(r, "PRO_YEARLY");
    await travel(r, 1);
    await verifiedFriendOf(r, { old: true });
    at((await bonusOf(r)).starts_at, 364);
    await travel(r, 4);
    expect(await cardRefund(license)).toBe("applied");
    const b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 7);
  });

  it("2. reward days while a crypto Monthly runs are parked after it; refund: now..now+7", async () => {
    const r = await user();
    const { payId } = await cryptoBuy(r, "PRO_MONTHLY");
    await verifiedFriendOf(r, { old: true });
    let b = await bonusOf(r);
    at(b.starts_at, 30);
    at(b.expires_at, 37);
    await cryptoRefund(payId, PRICE.PRO_MONTHLY);
    b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 7);
  });

  it("4. bonus active, crypto Monthly bought: parked 30..37; refund: back to now..now+7 (length unchanged)", async () => {
    const r = await user();
    await extend(r, 7);
    const { payId } = await cryptoBuy(r, "PRO_MONTHLY");
    let b = await bonusOf(r);
    at(b.starts_at, 30);
    at(b.expires_at, 37);
    expect((await rows<{ end: string }>("select current_period_end as end from public.subscriptions where user_id = $1", [r]))[0].end).toBeDefined();
    await cryptoRefund(payId, PRICE.PRO_MONTHLY);
    b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 7);
    expect(span(b.starts_at, b.expires_at)).toBeCloseTo(7, 3);
  });

  it("5. bonus day 0..7, card Yearly day 1 (6 unused days parked), card refunded day 3: bonus day 3..9", async () => {
    const r = await user();
    await extend(r, 7);
    await travel(r, 1);                       // day 1
    const { license } = await cardBuy(r, "PRO_YEARLY");
    let b = await bonusOf(r);
    at(b.starts_at, 365);
    expect(span(b.starts_at, b.expires_at)).toBeCloseTo(6, 3);
    await travel(r, 2);                       // day 3
    expect(await cardRefund(license)).toBe("applied");
    b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 6);                      // day 9: exactly the 6 unused days, no refunded paid time
  });

  it("6. bonus then crypto then admin cancel: coverage ends at purchase + 30; crypto then bonus then cancel: the crypto end", async () => {
    const a = await adminUser();
    for (const order of ["bonus_first", "crypto_first"] as const) {
      const r = await user();
      let friend: string;
      if (order === "bonus_first") {
        friend = (await verifiedFriendOf(r, { old: true })).f;
        await cryptoBuy(r, "PRO_MONTHLY");
      } else {
        await cryptoBuy(r, "PRO_MONTHLY");
        friend = (await verifiedFriendOf(r, { old: true })).f;
      }
      at((await bonusOf(r)).expires_at, 37);
      const c = await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'abuse: fake account')", [a, friend]);
      expect(c, order).toMatchObject({ status: "canceled", reversed_minor: 0 });
      expect(Number(c.days_removed)).toBeCloseTo(7, 1);
      at((await bonusOf(r)).expires_at, 30);
      at(await baseEnd(r), 30);
    }
  });

  it("7. balance Monthly stacked on a crypto Yearly, Yearly refunded: 30 days from now", async () => {
    const r = await user();
    const { payId } = await cryptoBuy(r, "PRO_YEARLY");
    await fund(r, 500);
    const p = await rpc("public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid)", [r, uid()]);
    expect(p).toMatchObject({ status: "purchased", days: 30 });
    at(p.expires_at, 395);
    await cryptoRefund(payId, PRICE.PRO_YEARLY);
    const b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 30);
  });

  it("8. lifetime bought while bonus exists: the unused length is paused; lifetime refunded: the days come back after now", async () => {
    const r = await user();
    const monthly = await cryptoBuy(r, "PRO_MONTHLY");
    await extend(r, 7);
    at((await bonusOf(r)).starts_at, 30);
    const life = await cryptoBuy(r, "PRO_LIFETIME");
    expect(await baseEnd(r)).toBe("infinity");
    expect(await pausedDays(r)).toBeCloseTo(7, 2);
    const p = await bonusOf(r);
    expect(ms(p.expires_at)).toBe(ms(p.starts_at));   // an empty segment: nothing runs while lifetime covers
    // readers: the overview names the banked days (no running bonus window), the admin view carries paused_days
    const ov = await rpc<{ bonus: unknown; bonus_paused_days: number | string | null; lifetime: boolean }>("public.referral_overview($1::uuid)", [r]);
    expect(ov.lifetime).toBe(true);
    expect(ov.bonus).toBeNull();
    expect(Number(ov.bonus_paused_days)).toBeCloseTo(7, 2);
    const adm = await adminUser();
    const au = await rpc<{ bonus: { paused_days: number | string | null } }>("public.admin_user_referrals($1::uuid, $2::uuid)", [adm, r]);
    expect(Number(au.bonus.paused_days)).toBeCloseTo(7, 2);
    await cryptoRefund(monthly.payId, PRICE.PRO_MONTHLY);   // the plan it waited behind ends while lifetime covers
    expect(await pausedDays(r)).toBeCloseTo(7, 2);
    expect(await extend(r, 7, "referral_reward", `life:${r}`)).toBeNull();     // lifetime earns no days
    await cryptoRefund(life.payId, PRICE.PRO_LIFETIME);
    const b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 7);
    expect(await pausedDays(r)).toBeNull();
    expect((await rpc<{ bonus_paused_days: unknown }>("public.referral_overview($1::uuid)", [r])).bonus_paused_days).toBeNull();
  });

  it("8b. bonus running when a lifetime is bought, lifetime refunded 10 days later: the full 7 days come back from now", async () => {
    const r = await user();
    await extend(r, 7);
    at((await bonusOf(r)).starts_at, 0);
    const life = await cryptoBuy(r, "PRO_LIFETIME");
    await travel(r, 10);
    await cryptoRefund(life.payId, PRICE.PRO_LIFETIME);
    const b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 7);
    const ev = await rows<{ cause: string; base_end: string | null }>("select cause, to_jsonb(base_end) #>> '{}' as base_end from public.premium_extension_events where user_id = $1 and source = 'rebase' order by id", [r]);
    expect(ev).toEqual([   // paused, then resumed: both audited
      { cause: expect.stringMatching(/^subscriptions:INSERT:paused$/), base_end: "infinity" },
      { cause: expect.stringMatching(/:resumed$/), base_end: null },
    ]);
  });

  it("8c. balance days parked behind a Monthly, lifetime bought, refunded on day 40 (after the parked end): the 30 paid days all come back", async () => {
    const r = await user();
    await cryptoBuy(r, "PRO_MONTHLY");
    await fund(r, 1000);
    expect((await rpc("public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid)", [r, uid()])).status).toBe("purchased");
    at((await bonusOf(r)).expires_at, 60);
    const life = await cryptoBuy(r, "PRO_LIFETIME");
    await travel(r, 40);
    await cryptoRefund(life.payId, PRICE.PRO_LIFETIME);
    const b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 30);
  });

  it("8d. a lifetime gift revoked 10 days after it was granted over running balance days gives them all back", async () => {
    const a = await adminUser();
    const r = await user();
    await extend(r, 7, "balance_purchase", `plan:gift:${r}`);
    expect((await rpc("public.admin_grant_gift($1::uuid, $2::uuid, 'lifetime', 'thanks')", [a, r])).status).toBe("granted");
    expect(await baseEnd(r)).toBe("infinity");
    expect(await pausedDays(r)).toBeCloseTo(7, 2);
    await travel(r, 10);
    const giftId = (await rows<{ id: string }>("select id from public.premium_gifts where user_id = $1", [r]))[0].id;
    expect((await rpc("public.admin_revoke_gift($1::uuid, $2::uuid, 'mistake')", [a, giftId])).status).toBe("revoked");
    const b = await bonusOf(r);
    at(b.starts_at, 0);
    at(b.expires_at, 7);
  });

  it("8e. a clawback while lifetime covers takes from the paused length (replay returns the same); a later refund restores the rest", async () => {
    const r = await user();
    await extend(r, 7);
    const life = await cryptoBuy(r, "PRO_LIFETIME");
    expect(Number(await rpc<string>("public.premium_clawback($1::uuid, 3, 'clawback:paused')", [r]))).toBeCloseTo(3, 2);
    expect(Number(await rpc<string>("public.premium_clawback($1::uuid, 3, 'clawback:paused')", [r]))).toBeCloseTo(3, 2);
    expect(await pausedDays(r)).toBeCloseTo(4, 2);
    expect(Number(await rpc<string>("public.premium_clawback($1::uuid, 30, 'clawback:paused2')", [r]))).toBeCloseTo(4, 2);
    expect(await pausedDays(r)).toBeCloseTo(0, 2);
    await cryptoRefund(life.payId, PRICE.PRO_LIFETIME);
    expect(await pausedDays(r)).toBeNull();
    const b = await bonusOf(r);
    expect(ms(b.expires_at)).toBeLessThanOrEqual(Date.now() + 60_000);   // nothing left to restore
  });

  it("9. a card renewal moves the parked bonus by one period", async () => {
    const r = await user();
    const { license } = await cardBuy(r, "PRO_MONTHLY");
    await extend(r, 7);
    at((await bonusOf(r)).starts_at, 30);
    const renewed = new Date(Date.now() + 60 * DAY).toISOString();
    expect(await apply("freemius", { kind: "subscription_sync", provider_subscription_id: license, plan: "PRO_MONTHLY", status: "active", period_end: renewed, cancel_at_period_end: false })).toBe("applied");
    const b = await bonusOf(r);
    at(b.starts_at, 60);
    at(b.expires_at, 67);
  });

  it("gift grants park the bonus; a revoked gift brings it forward; rebase without change writes nothing", async () => {
    const a = await adminUser();
    const r = await user();
    await extend(r, 7);
    const events = () => num("select count(*) from public.premium_extension_events where user_id = $1 and source = 'rebase'", [r]);
    const g = await rpc("public.admin_grant_gift($1::uuid, $2::uuid, '30d', 'thanks')", [a, r]);
    expect(g.status).toBe("granted");
    at((await bonusOf(r)).starts_at, 30);
    const n = await events();
    await db.query("select public.premium_extension_rebase($1::uuid, 'test')", [r]);
    expect(await events()).toBe(n);
    const giftId = (await rows<{ id: string }>("select id from public.premium_gifts where user_id = $1", [r]))[0].id;
    expect((await rpc("public.admin_revoke_gift($1::uuid, $2::uuid, 'mistake')", [a, giftId])).status).toBe("revoked");
    at((await bonusOf(r)).starts_at, 0);
    at((await bonusOf(r)).expires_at, 7);
  });

  it("premium_extend is idempotent per (source, ref); premium_clawback never goes into the past", async () => {
    const r = await user();
    const e1 = await extend(r, 7, "balance_purchase", "plan:x:1");
    const e2 = await extend(r, 7, "balance_purchase", "plan:x:1");
    expect(e2).toEqual(e1);
    expect(await num("select count(*) from public.premium_extension_events where user_id = $1", [r])).toBe(1);
    const removed = await rpc<string>("public.premium_clawback($1::uuid, 30, 'clawback:test')", [r]);
    expect(Number(removed)).toBeCloseTo(7, 1);
    const b = await bonusOf(r);
    expect(ms(b.expires_at)).toBeGreaterThanOrEqual(ms(b.starts_at));
    expect(Math.abs(ms(b.expires_at) - Date.now())).toBeLessThan(60_000);
    expect(Number(await rpc<string>("public.premium_clawback($1::uuid, 30, 'clawback:test')", [r]))).toBeCloseTo(7, 1); // replay
    expect(await num("select count(*) from public.premium_extension_events where user_id = $1 and source = 'clawback'", [r])).toBe(1);
  });
});

// ================================================================== commission (4.7)
describe("commission", () => {
  const charge = (license: string, ref: string, base: number, at: string | null = null, currency = "USD") =>
    rpc("public.referral_freemius_charge($1, $2, $3, $4, coalesce($5::timestamptz, now()))", [license, ref, base, currency, at]);
  const reversal = (license: string, ref: string, chargeRef: string, amount: number, kind = "refund") =>
    rpc("public.referral_freemius_reversal($1, $2, $3, $4, $5)", [license, ref, chargeRef, amount, kind]);

  it("card: 10% rounded down, pending 14 days; duplicate; currency, zero, unlinked, sandbox", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    const r = await charge(license, "fs:p1", 299);
    expect(r).toMatchObject({ status: "accrued", commission_minor: 29 });
    expect(await charge(license, "fs:p1", 299)).toEqual({ status: "duplicate" });
    expect(await charge(license, "fs:p2", 299, null, "EUR")).toEqual({ status: "currency" });
    expect(await charge(license, "fs:p3", 9)).toEqual({ status: "zero" });
    expect(await charge("lic_unknown", "fs:p4", 299)).toEqual({ status: "unlinked" });
    const s = await friendOf(owner);
    const sb = await cardBuy(s, "PRO_MONTHLY", { sandbox: true });
    expect(await charge(sb.license, "fs:p5", 299)).toEqual({ status: "sandbox" });
    const bal = await balance(owner);
    expect(bal).toMatchObject({ pending_minor: 29, available_minor: 0 });
    at(bal.next_available_at, 14);
    expect(await ledger(owner)).toEqual([expect.objectContaining({ kind: "commission", amount_minor: 29, ref: `com:${r.commission_id}` })]);
  });

  it("charge before the late-entry attach: before_referral; a renewal after it accrues; a replay of the old charge stays before_referral", async () => {
    const owner = await user();
    const f = await user();
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [f])).status).toBe("started");
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    const firstAt = new Date(Date.now() - 60_000).toISOString();
    expect((await applyCode(f, await codeOf(owner))).status).toBe("attached");
    expect(await charge(license, "fs:first", 299, firstAt)).toEqual({ status: "before_referral" });
    expect((await charge(license, "fs:renew", 299)).status).toBe("accrued");
    expect(await charge(license, "fs:first", 299, firstAt)).toEqual({ status: "before_referral" });
    expect(await num("select count(*) from public.referral_commissions where referred_user_id = $1", [f])).toBe(1);
  });

  it("outside_window (12 months after the friend's sign-up), not_eligible (rejected, canceled, referrer deleted), no_referral", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    await db.query("update public.profiles set created_at = now() - interval '12 months' where id = $1", [f]);
    await db.query("update public.referrals set created_at = now() - interval '12 months' where referred_user_id = $1", [f]);
    expect(await charge(license, "fs:late", 299)).toEqual({ status: "outside_window" });
    expect((await charge(license, "fs:inwin", 299, new Date(Date.now() - 2 * DAY).toISOString())).status).toBe("accrued");

    const g = await friendOf(owner);
    const gl = (await cardBuy(g, "PRO_MONTHLY")).license;
    await db.query("delete from auth.users where id = $1", [owner]);
    expect(await charge(gl, "fs:gone", 299)).toEqual({ status: "not_eligible" });

    const lone = await user();
    const ll = (await cardBuy(lone, "PRO_MONTHLY")).license;
    expect(await charge(ll, "fs:lone", 299)).toEqual({ status: "no_referral" });
  });

  it("NOWPayments: a live payment accrues once at the transition; replayed IPNs and partial-refund updates fire it once", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    await db.exec("set track_functions = 'all'");
    const accrueCalls = async () => {
      await db.query("select pg_stat_force_next_flush()");
      return num("select coalesce((select calls from pg_stat_user_functions where schemaname = 'public' and funcname = 'referral_accrue'), 0)");
    };
    const payId = `np_ref_${++payN}`;
    const orderId = await cryptoOrder(f, "PRO_YEARLY", payId);
    expect(await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "pending"))).toBe("applied");
    const c0 = await accrueCalls();
    expect(await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "succeeded"))).toBe("applied");
    expect(await accrueCalls()).toBe(c0 + 1);
    for (let i = 0; i < 3; i++) await apply("nowpayments", { ...cryptoEffect(orderId, payId, "PRO_YEARLY", "succeeded"), fulfill: false });
    expect(await cryptoRefund(payId, 100, "partial", `partial:${payId}`)).toBe("applied");
    expect(await accrueCalls()).toBe(c0 + 1);
    const com = await rows<{ base_minor: number; commission_minor: number; charge_ref: string; reversed_minor: number }>("select * from public.referral_commissions where referred_user_id = $1", [f]);
    expect(com).toHaveLength(1);
    expect(com[0]).toMatchObject({ base_minor: 1499, commission_minor: 149, charge_ref: payId });
    expect(com[0].reversed_minor).toBe(9);   // floor(149 * 100 / 1499) = 9, through the payment_adjustments trigger
    // full refund later: the rest is reversed
    expect(await cryptoRefund(payId, 1499)).toBe("applied");
    expect((await rows<{ reversed_minor: number }>("select reversed_minor from public.referral_commissions where referred_user_id = $1", [f]))[0].reversed_minor).toBe(149);
    expect((await balance(owner)).pending_minor).toBe(0);
  });

  it("a sandbox NOWPayments payment (inserted as succeeded, or updated to succeeded) creates no commission", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    await cryptoBuy(f, "PRO_MONTHLY", { sandbox: true });
    const payId = `np_ref_${++payN}`;
    const orderId = await cryptoOrder(f, "PRO_YEARLY", payId);
    await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "pending", { sandbox: true }));
    await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "succeeded"));    // later effect without the field
    expect(await rows<{ sandbox: boolean }>("select sandbox from public.payments where user_id = $1", [f])).toEqual([{ sandbox: true }, { sandbox: true }]);
    expect(await num("select count(*) from public.referral_commissions where referred_user_id = $1", [f])).toBe(0);
    // a direct insert as succeeded with sandbox also creates nothing
    await db.query("insert into public.payments (user_id, provider, provider_payment_id, product, amount_minor, currency, status, sandbox) values ($1, 'nowpayments', 'np_direct_sb', 'PRO_MONTHLY', 199, 'USD', 'succeeded', true)", [f]);
    expect(await num("select count(*) from public.referral_commissions where referred_user_id = $1", [f])).toBe(0);
  });

  it("an order flagged refund_required earns nothing", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const payId = `np_ref_${++payN}`;
    const orderId = await cryptoOrder(f, "PRO_MONTHLY", payId);
    await db.query("update public.checkout_orders set status = 'refund_required' where id = $1", [orderId]);
    expect(await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_MONTHLY", "succeeded"))).toBe("rejected:refund_required");
    expect(await num("select count(*) from public.referral_commissions where referred_user_id = $1", [f])).toBe(0);
  });

  it("card: a payment whose order ended refund_required (early bird bought after sell-out) earns nothing", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const prev = (await rows<{ enabled: boolean; sales_cap: number }>("select enabled, sales_cap from public.early_bird_settings where id = 1"))[0];
    await db.query("update public.early_bird_settings set enabled = true, sales_cap = (select count(*) from public.early_adopter_slots) where id = 1");
    try {
      const license = `lic_ref_${++licN}`;
      const email = (await rows<{ email: string }>("select email from auth.users where id = $1", [f]))[0].email;
      const b = await rpc<{ status: string; order_id: string }>("public.freemius_bind_order($1, $2, 'PRO_LIFETIME_EARLY', 2499, 'USD')", [license, email]);
      expect(await apply("freemius", {
        kind: "payment", order_id: b.order_id, provider_payment_id: license, product: "PRO_LIFETIME_EARLY", price_product: "PRO_LIFETIME_EARLY",
        amount_minor: 2499, currency: "USD", status: "succeeded", fulfill: true, provider_status: "freemius:live", sandbox: false,
      })).toBe("refund_required:early_adopter_unavailable");
      expect(await charge(license, "fs:eb_soldout", 2499)).toEqual({ status: "refund_required" });
      expect(await num("select count(*) from public.referral_commissions where referred_user_id = $1", [f])).toBe(0);
      expect(await balance(owner)).toMatchObject({ pending_minor: 0, available_minor: 0 });
    } finally {
      await db.query("update public.early_bird_settings set enabled = $1, sales_cap = $2 where id = 1", [prev.enabled, prev.sales_cap]);
    }
  });

  it("NOWPayments: an order opened before a late-entry attach earns nothing even when it confirms after it", async () => {
    const owner = await user();
    const f = await user();
    const payId = `np_ref_${++payN}`;
    const orderId = await cryptoOrder(f, "PRO_YEARLY", payId);
    expect(await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "confirming"))).toBe("applied");   // funds sent
    expect((await applyCode(f, await codeOf(owner))).status).toBe("attached");
    expect(await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "succeeded"))).toBe("applied");
    expect(await num("select count(*) from public.referral_commissions where referred_user_id = $1", [f])).toBe(0);
    expect(await num("select count(*) from public.referral_issues where ref in (select id::text from public.payments where provider_payment_id = $1)", [payId])).toBe(0);
    // an order opened after the attach accrues
    const later = await cryptoBuy(f, "PRO_MONTHLY");
    expect(await rows("select charge_ref, commission_minor from public.referral_commissions where referred_user_id = $1", [f])).toEqual([{ charge_ref: later.payId, commission_minor: 19 }]);
  });

  it("NOWPayments: charged_at is the order's creation; the 14 pending days still run from the confirmation", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    await db.query("update public.referrals set created_at = now() - interval '20 days' where referred_user_id = $1", [f]);
    await db.query("update public.profiles set created_at = now() - interval '20 days' where id = $1", [f]);
    const payId = `np_ref_${++payN}`;
    const orderId = await cryptoOrder(f, "PRO_YEARLY", payId);
    await db.query("update public.checkout_orders set created_at = now() - interval '10 days' where id = $1", [orderId]);
    expect(await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_YEARLY", "succeeded"))).toBe("applied");
    const c = (await rows<{ charged_at: string; available_at: string }>("select charged_at, available_at from public.referral_commissions where referred_user_id = $1", [f]))[0];
    at(c.charged_at, -10);
    at(c.available_at, 14);
  });

  it("refunds reverse pro rata and replays never add twice; a 10-cent refund on 299 replayed 50 times: one nothing_left", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    expect((await charge(license, "fs:small", 299)).commission_minor).toBe(29);
    for (let i = 0; i < 50; i++) {
      const r = await reversal(license, "fs:r10", "fs:small", 10);
      expect(r).toEqual(i === 0 ? { status: "nothing_left" } : { status: "duplicate" });
    }
    expect(await rows("select outcome, refund_base_minor, amount_minor from public.referral_reversals where reversal_ref = 'fs:r10'")).toEqual([{ outcome: "nothing_left", refund_base_minor: 10, amount_minor: 0 }]);
    expect((await rows<{ refunded_base_minor: number; reversed_minor: number }>("select refunded_base_minor, reversed_minor from public.referral_commissions where charge_ref = 'fs:small'"))[0]).toEqual({ refunded_base_minor: 10, reversed_minor: 0 });

    expect((await charge(license, "fs:big", 1000)).commission_minor).toBe(100);
    expect(await reversal(license, "fs:rb1", "fs:big", 500)).toEqual({ status: "reversed", amount_minor: 50 });
    expect(await reversal(license, "fs:rb1", "fs:big", 500)).toEqual({ status: "duplicate" });
    expect(await reversal(license, "fs:rb2", "fs:big", 900)).toEqual({ status: "reversed", amount_minor: 50 });   // clamped to the base
    expect(await reversal(license, "fs:rb3", "fs:big", 1, "chargeback")).toEqual({ status: "nothing_left" });
    expect(await reversal(license, "fs:x", "fs:none", 1)).toEqual({ status: "no_commission" });
    await expect(reversal(license, "fs:y", "fs:big", 1, "void")).rejects.toThrow(/invalid_kind/);
    await expect(rpc("public.referral_reverse('freemius', 'z', 'fs:big', 1, 'bogus')")).rejects.toThrow(/invalid_kind/);
  });

  it("chargeback after the commission became available makes the balance negative", async () => {
    const owner = await user();
    const f = await friendOf(owner);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    await db.query("update public.referrals set created_at = now() - interval '20 days' where referred_user_id = $1", [f]);
    await db.query("update public.profiles set created_at = now() - interval '20 days' where id = $1", [f]);
    expect((await charge(license, "fs:old", 10_000, new Date(Date.now() - 15 * DAY).toISOString())).commission_minor).toBe(1000);
    expect(await balance(owner)).toMatchObject({ available_minor: 1000, pending_minor: 0 });
    const w = await rpc("public.referral_request_withdrawal($1::uuid, 1000, 'tron_usdt', 'TJRabPrwbZy45sbavfcjinPJC18kjpRTv8')", [owner]);
    expect(w.status).toBe("requested");
    expect(await reversal(license, "fs:cb", "fs:old", 10_000, "chargeback")).toEqual({ status: "reversed", amount_minor: 1000 });
    expect((await balance(owner)).available_minor).toBe(-1000);
    const flags = await rpc<{ code: string }[]>("public.referral_referrer_flags($1::uuid)", [owner]);
    expect(flags.map((x) => x.code)).toContain("negative_balance");
  });

  it("a canceled friend with three commissions reverses all three (refs cancel:<friend>:<id>)", async () => {
    const owner = await user();
    const a = await adminUser();
    const f = await friendOf(owner);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    const ids: number[] = [];
    for (const [i, base] of [299, 1499, 2999].entries()) ids.push(Number((await charge(license, `fs:three${i}`, base)).commission_id));
    const r = await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'self-referral ring')", [a, f]);
    expect(r).toMatchObject({ status: "canceled", reversed_minor: 29 + 149 + 299 });
    expect((await rows<{ reversal_ref: string }>("select reversal_ref from public.referral_reversals where reversal_ref like $1 order by id", [`cancel:${f}:%`])).map((x) => x.reversal_ref))
      .toEqual(ids.map((id) => `cancel:${f}:${id}`));
    expect((await balance(owner)).pending_minor).toBe(0);
    expect(await charge(license, "fs:after", 299)).toEqual({ status: "not_eligible" });
  });
});

// ================================================================== billing_apply sandbox marker (4.8)
describe("billing_apply stores payments.sandbox", () => {
  it("stores the flag and keeps it sticky", async () => {
    const u = await user();
    const payId = `np_ref_${++payN}`;
    const orderId = await cryptoOrder(u, "PRO_MONTHLY", payId);
    await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_MONTHLY", "pending"));
    const sb = async () => (await rows<{ sandbox: boolean }>("select sandbox from public.payments where provider_payment_id = $1", [payId]))[0].sandbox;
    expect(await sb()).toBe(false);
    await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_MONTHLY", "confirming", { sandbox: true }));
    expect(await sb()).toBe(true);
    await apply("nowpayments", cryptoEffect(orderId, payId, "PRO_MONTHLY", "succeeded", { sandbox: false }));
    expect(await sb()).toBe(true);
  });
});

// ================================================================== withdrawals (4.9, 4.10)
const TRON = "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8";
const EVM = "0x52908400098527886E0F7030069857D2E4169EE7";
const SOL = "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T";
const txEvm = () => `0x${Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")}`;
describe("withdrawals", () => {
  const request = (u: string, amount: number, network: string, address: string) =>
    rpc("public.referral_request_withdrawal($1::uuid, $2, $3, $4)", [u, amount, network, address]);
  const cancel = (u: string, id: unknown) => rpc("public.referral_cancel_withdrawal($1::uuid, $2::uuid)", [u, id]);
  const start = (a: string, id: unknown) => rpc("public.admin_start_withdrawal($1::uuid, $2::uuid)", [a, id]);
  const approve = (a: string, id: unknown, tx: string) => rpc("public.admin_approve_withdrawal($1::uuid, $2::uuid, $3)", [a, id, tx]);
  // expected: the status the admin acted on; by default the row's current status (a fresh view)
  const reject = (a: string, id: unknown, reason = "address looks wrong", expected: string | null = null) =>
    rpc("public.admin_reject_withdrawal($1::uuid, $2::uuid, $3, coalesce($4::text, (select status from public.withdrawal_requests where id = $2::uuid)))", [a, id, reason, expected]);
  const release = (a: string, id: unknown, reason = "not sent yet") => rpc("public.admin_release_withdrawal($1::uuid, $2::uuid, $3)", [a, id, reason]);
  const correct = (a: string, id: unknown, tx: string, reason = "funds were sent after all") => rpc("public.admin_correct_withdrawal($1::uuid, $2::uuid, $3, $4)", [a, id, tx, reason]);
  const endHold = (id: unknown) => db.query("update public.withdrawal_requests set hold_until = now() - interval '1 second' where id = $1", [id]);
  const statusOf = async (id: unknown) => (await rows<{ status: string }>("select status from public.withdrawal_requests where id = $1", [id]))[0].status;

  it("request validation", async () => {
    const u = await user();
    await fund(u, 5000);
    expect(await request(u, 0, "tron_usdt", TRON)).toEqual({ status: "invalid_amount" });
    expect(await request(u, 999, "tron_usdt", TRON)).toEqual({ status: "below_minimum" });
    expect(await request(u, 1000, "btc", TRON)).toEqual({ status: "invalid_network" });
    expect(await request(u, 1000, "tron_usdt", EVM)).toEqual({ status: "invalid_address" });
    expect(await request(u, 1000, "eth_usdt", TRON)).toEqual({ status: "invalid_address" });
    expect(await request(u, 1000, "sol_usdt", "0OIl" + SOL.slice(4))).toEqual({ status: "invalid_address" });
    expect(await request(u, 6000, "tron_usdt", TRON)).toEqual({ status: "insufficient_balance" });
    expect(await request(uid(), 1000, "tron_usdt", TRON)).toEqual({ status: "no_account" });
    const r = await request(u, 1500, "sol_usdt", ` ${SOL} `);
    expect(r).toMatchObject({ status: "requested", first_address: true });
    at(r.hold_until, 1, 2);
    expect(await request(u, 1000, "tron_usdt", TRON)).toEqual({ status: "already_open" });
    expect(await balance(u)).toMatchObject({ available_minor: 3500 });
    expect(await ledger(u)).toContainEqual(expect.objectContaining({ kind: "withdrawal", amount_minor: -1500, ref: `wd:${r.id}` }));
    expect((await rows<{ address: string }>("select address from public.withdrawal_requests where id = $1", [r.id]))[0].address).toBe(SOL);
  });

  it("cancel works only from pending; processing returns processing; another user's id is not_found", async () => {
    const u = await user();
    const a = await adminUser();
    await fund(u, 3000);
    const r1 = await request(u, 1000, "tron_usdt", TRON);
    expect(await cancel(await user(), r1.id)).toEqual({ status: "not_found" });
    expect(await cancel(u, r1.id)).toEqual({ status: "canceled" });
    expect(await cancel(u, r1.id)).toEqual({ status: "not_pending" });
    expect((await balance(u)).available_minor).toBe(3000);
    const r2 = await request(u, 1000, "tron_usdt", TRON);
    expect(await start(a, r2.id)).toMatchObject({ status: "on_hold" });
    await endHold(r2.id);
    expect(await start(a, r2.id)).toEqual({ status: "started", network: "tron_usdt", address: TRON, amount_minor: 1000, available_minor: 2000 });
    expect(await start(a, r2.id)).toEqual({ status: "not_pending" });
    expect(await cancel(u, r2.id)).toEqual({ status: "processing" });
    expect(await statusOf(r2.id)).toBe("processing");
    expect(await num("select count(*) from public.admin_actions where target_user_id = $1 and action = 'withdrawal_start'", [u])).toBe(1);
  });

  it("approve only from processing; tx hash format and reuse; self", async () => {
    const u = await user();
    const a = await adminUser();
    await fund(u, 3000);
    const r = await request(u, 1000, "eth_usdt", EVM);
    const tx = txEvm();
    expect(await approve(a, r.id, tx)).toEqual({ status: "not_processing" });
    await endHold(r.id);
    expect((await start(a, r.id)).status).toBe("started");
    expect(await approve(a, r.id, "0x1234")).toEqual({ status: "invalid_tx_hash" });
    expect(await approve(a, r.id, ` ${tx.toUpperCase().replace("0X", "0x")} `)).toEqual({ status: "paid" });
    expect((await rows("select status, tx_key from public.withdrawal_requests where id = $1", [r.id]))[0]).toEqual({ status: "paid", tx_key: tx });
    // the same hash cannot pay a second request
    const v = await user();
    await fund(v, 2000);
    const r2 = await request(v, 1000, "eth_usdt", EVM.toLowerCase());
    await endHold(r2.id);
    await start(a, r2.id);
    expect(await approve(a, r2.id, tx)).toEqual({ status: "tx_hash_used" });
    // admins cannot act on their own requests
    await fund(a, 2000);
    const own = await request(a, 1000, "tron_usdt", TRON);
    await endHold(own.id);
    const other = await adminUser();
    expect(await start(a, own.id)).toEqual({ status: "self" });
    expect((await start(other, own.id)).status).toBe("started");
    expect(await approve(a, own.id, txEvm().slice(2))).toEqual({ status: "self" });
    expect(await approve(other, own.id, txEvm().slice(2))).toEqual({ status: "paid" });   // TRON accepts a bare 64-hex hash
    await expect(start(u, r.id)).rejects.toThrow(/not_admin/);
  });

  it("reject from pending and from processing returns the amount; release goes back to pending; correct only rejected-after-start", async () => {
    const u = await user();
    const a = await adminUser();
    await fund(u, 1000);
    const r1 = await request(u, 1000, "tron_usdt", TRON);
    expect(await reject(a, r1.id, "  ")).toEqual({ status: "reason_required" });
    expect(await reject(a, r1.id)).toEqual({ status: "rejected" });
    expect(await reject(a, r1.id)).toEqual({ status: "not_pending" });
    expect((await balance(u)).available_minor).toBe(1000);
    expect(await correct(a, r1.id, txEvm().slice(2))).toEqual({ status: "not_correctable" });   // never started

    const r2 = await request(u, 1000, "tron_usdt", TRON);
    expect(await release(a, r2.id)).toEqual({ status: "not_processing" });
    await endHold(r2.id);
    await start(a, r2.id);
    expect(await release(a, r2.id, "x")).toEqual({ status: "reason_required" });
    expect(await release(a, r2.id)).toEqual({ status: "released" });
    expect((await rows("select status, started_at, started_by from public.withdrawal_requests where id = $1", [r2.id]))[0]).toEqual({ status: "pending", started_at: null, started_by: null });
    expect(await cancel(u, r2.id)).toEqual({ status: "canceled" });

    const r3 = await request(u, 1000, "tron_usdt", TRON);
    await endHold(r3.id);
    await start(a, r3.id);
    expect(await reject(a, r3.id, "no funds were sent")).toEqual({ status: "rejected" });
    expect((await balance(u)).available_minor).toBe(1000);
    // the user withdraws again elsewhere, then the admin finds the first payout went out after all
    await fund(u, 0 + 1);
    expect(await correct(a, r3.id, "bad")).toEqual({ status: "invalid_tx_hash" });
    const tx = txEvm().slice(2);
    expect(await correct(a, r3.id, tx, "")).toEqual({ status: "reason_required" });
    expect(await correct(a, r3.id, tx)).toEqual({ status: "corrected" });
    expect(await correct(a, r3.id, tx)).toEqual({ status: "not_correctable" });
    expect((await rows("select status, tx_hash from public.withdrawal_requests where id = $1", [r3.id]))[0]).toEqual({ status: "paid", tx_hash: tx });
    expect((await balance(u)).available_minor).toBe(1);
    expect(await ledger(u)).toContainEqual(expect.objectContaining({ kind: "withdrawal_correction", amount_minor: -1000, ref: `wdc:${r3.id}` }));
    expect((await rows<{ action: string }>("select action from public.withdrawal_events where withdrawal_id = $1 order by id", [r3.id])).map((e) => e.action))
      .toEqual(["requested", "started", "rejected", "corrected"]);
    expect(await num("select count(*) from public.admin_actions where target_user_id = $1 and action in ('withdrawal_reject','withdrawal_release','withdrawal_correct')", [u])).toBe(4);
  });

  it("a reject from a stale view is refused: pending seen, another admin started it (state_changed, nothing written)", async () => {
    const u = await user();
    const a = await adminUser();
    const b = await adminUser();
    await fund(u, 3000);
    const r = await request(u, 1000, "tron_usdt", TRON);
    await endHold(r.id);
    expect((await start(a, r.id)).status).toBe("started");
    // B's page still shows pending, so B never saw the "No funds were sent" confirmation
    expect(await reject(b, r.id, "address looks wrong", "pending")).toEqual({ status: "state_changed", current: "processing" });
    expect(await statusOf(r.id)).toBe("processing");
    expect(await num("select count(*) from public.balance_ledger where ref = $1", [`wdr:${r.id}`])).toBe(0);
    expect(await num("select count(*) from public.withdrawal_events where withdrawal_id = $1 and action = 'rejected'", [r.id])).toBe(0);
    expect(await num("select count(*) from public.admin_actions where action = 'withdrawal_reject' and target_user_id = $1", [u])).toBe(0);
    expect((await balance(u)).available_minor).toBe(2000);
    // with the confirmation (expected processing) it is rejected once
    expect(await reject(b, r.id, "no funds were sent", "processing")).toEqual({ status: "rejected" });
    expect(await num("select count(*) from public.balance_ledger where ref = $1", [`wdr:${r.id}`])).toBe(1);
    expect((await balance(u)).available_minor).toBe(3000);
    // a missing expected status never rejects
    const r2 = await request(u, 1000, "tron_usdt", TRON);
    expect(await rpc("public.admin_reject_withdrawal($1::uuid, $2::uuid, $3, null)", [b, r2.id, "address looks wrong"])).toEqual({ status: "state_changed", current: "pending" });
    expect(await statusOf(r2.id)).toBe("pending");
    // a released request (back to pending) seen as processing is refused too
    await endHold(r2.id);
    await start(a, r2.id);
    expect(await release(a, r2.id)).toEqual({ status: "released" });
    expect(await reject(b, r2.id, "no funds were sent", "processing")).toEqual({ status: "state_changed", current: "pending" });
    expect(await statusOf(r2.id)).toBe("pending");
    expect(await reject(b, r2.id, "address looks wrong", "pending")).toEqual({ status: "rejected" });
  });

  it("admins cannot release or reject their own request; a request started, released and then canceled can still be recorded as paid", async () => {
    const a = await adminUser();
    const other = await adminUser();
    await fund(a, 5000);
    const own = await request(a, 2000, "tron_usdt", TRON);
    await endHold(own.id);
    expect((await start(other, own.id)).status).toBe("started");
    // the requester cannot undo the payout another admin is sending
    expect(await release(a, own.id)).toEqual({ status: "self" });
    expect(await reject(a, own.id, "no funds were sent")).toEqual({ status: "self" });
    expect(await statusOf(own.id)).toBe("processing");
    expect(await cancel(a, own.id)).toEqual({ status: "processing" });
    expect((await balance(a)).available_minor).toBe(3000);
    // a release by mistake after the funds went out, then the user cancels: the payout can still be booked
    expect(await release(other, own.id)).toEqual({ status: "released" });
    expect(await cancel(a, own.id)).toEqual({ status: "canceled" });
    expect((await balance(a)).available_minor).toBe(5000);
    const listed = async (id: unknown) => (await rpc<{ rows: { id: string; correctable: boolean }[] }>(
      "public.admin_list_withdrawals($1::uuid, 'canceled', 100, 0)", [other])).rows.find((x) => x.id === id);
    expect(await listed(own.id)).toMatchObject({ correctable: true });
    const tx = txEvm().slice(2);
    expect(await correct(a, own.id, tx)).toEqual({ status: "self" });
    expect(await correct(other, own.id, tx)).toEqual({ status: "corrected" });
    expect((await rows("select status, tx_hash from public.withdrawal_requests where id = $1", [own.id]))[0]).toEqual({ status: "paid", tx_hash: tx });
    expect((await balance(a)).available_minor).toBe(3000);
    expect((await rows<{ action: string }>("select action from public.withdrawal_events where withdrawal_id = $1 order by id", [own.id])).map((e) => e.action))
      .toEqual(["requested", "started", "released", "canceled", "corrected"]);
    // a request canceled (or rejected) without ever being started stays not_correctable
    const u = await user();
    await fund(u, 1000);
    const never = await request(u, 1000, "tron_usdt", TRON);
    expect(await cancel(u, never.id)).toEqual({ status: "canceled" });
    expect(await listed(never.id)).toMatchObject({ correctable: false });
    expect(await correct(other, never.id, txEvm().slice(2))).toEqual({ status: "not_correctable" });
  });

  it("a checksum address and its lower-case form are one address; the hold key is per network; shared_address across EVM networks", async () => {
    const u = await user();
    const a = await adminUser();
    await fund(u, 5000);
    const r1 = await request(u, 1000, "bsc_usdt", EVM);
    expect(r1.first_address).toBe(true);
    expect((await rows("select address, address_key, hold_key from public.withdrawal_requests where id = $1", [r1.id]))[0]).toEqual({
      address: EVM.toLowerCase(), address_key: `evm:${EVM.toLowerCase()}`, hold_key: `bsc_usdt:${EVM.toLowerCase()}`,
    });
    await endHold(r1.id);
    await start(a, r1.id);
    expect((await approve(a, r1.id, txEvm())).status).toBe("paid");
    const r2 = await request(u, 1000, "bsc_usdt", EVM.toLowerCase());
    expect(r2.first_address).toBe(false);                 // no second hold
    at(r2.hold_until, 0, 1);
    expect((await start(a, r2.id)).status).toBe("started");
    await approve(a, r2.id, txEvm());
    const r3 = await request(u, 1000, "eth_usdt", EVM);   // same wallet, another network: waits 24 hours
    expect(r3.first_address).toBe(true);
    expect(await start(a, r3.id)).toMatchObject({ status: "on_hold" });

    const v = await user();
    await fund(v, 1000);
    const rv = await request(v, 1000, "base_usdc", EVM.toLowerCase());
    expect(rv.status).toBe("requested");
    const list = await rpc<{ rows: { id: string; flags: { code: string }[] }[]; counts: Record<string, number>; total: number }>(
      "public.admin_list_withdrawals($1::uuid, 'open', 100, 0)", [a]);
    const row = list.rows.find((x) => x.id === rv.id)!;
    expect(row.flags.map((f) => f.code)).toEqual(expect.arrayContaining(["new_address", "shared_address", "new_account"]));
    expect(list.rows.every((x) => ["pending", "processing"].includes((x as unknown as { status: string }).status))).toBe(true);
    expect(list.counts.paid).toBeGreaterThanOrEqual(2);
    await expect(rpc("public.admin_list_withdrawals($1::uuid, 'weird', 10, 0)", [a])).rejects.toThrow(/invalid_filter/);
    await expect(rpc("public.admin_list_withdrawals($1::uuid, 'all', 10, 0)", [u])).rejects.toThrow(/not_admin/);
  });

  it("a deleted account: flagged in the list, no payout starts, and reject, approve and correct still work and are audited", async () => {
    const a = await adminUser();
    const logged = async (u: string) => (await rows<{ action: string; admin_id: string }>(
      "select action, admin_id from public.admin_actions where target_user_id = $1 order by id", [u])).map((x) => x.action);
    const gone = async (u: string) => db.query("delete from auth.users where id = $1", [u]);   // cascades to the profile

    // (1) pending when the account is deleted: listed with account_deleted, start refused, reject closes it (audited)
    const u1 = await user();
    await fund(u1, 3000);
    const r1 = await request(u1, 1000, "tron_usdt", TRON);
    await endHold(r1.id);
    await gone(u1);
    const list = await rpc<{ rows: { id: string; email: string | null; account_deleted: boolean; flags: { code: string }[] }[] }>(
      "public.admin_list_withdrawals($1::uuid, 'open', 100, 0)", [a]);
    const row = list.rows.find((x) => x.id === r1.id)!;
    expect(row).toMatchObject({ email: null, account_deleted: true });
    expect(row.flags[0].code).toBe("account_deleted");
    expect(list.rows.filter((x) => x.id !== r1.id && x.account_deleted === false).length).toBe(list.rows.filter((x) => x.id !== r1.id).length);
    expect(await start(a, r1.id)).toEqual({ status: "account_deleted" });
    expect(await statusOf(r1.id)).toBe("pending");
    expect(await num("select count(*) from public.withdrawal_events where withdrawal_id = $1 and action = 'started'", [r1.id])).toBe(0);
    expect(await reject(a, r1.id, "account deleted")).toEqual({ status: "rejected" });
    expect(await logged(u1)).toEqual(["withdrawal_reject"]);

    // (2) started, then the account is deleted while funds are on the way: approve still books the payout (audited)
    const u2 = await user();
    await fund(u2, 3000);
    const r2 = await request(u2, 1000, "eth_usdt", EVM);
    await endHold(r2.id);
    expect((await start(a, r2.id)).status).toBe("started");
    await gone(u2);
    expect(await approve(a, r2.id, txEvm())).toEqual({ status: "paid" });
    expect(await logged(u2)).toEqual(["withdrawal_start", "withdrawal_paid"]);

    // (3) started and released after the deletion (audited), then rejected
    const u3 = await user();
    await fund(u3, 3000);
    const r3 = await request(u3, 1000, "tron_usdt", TRON);
    await endHold(r3.id);
    expect((await start(a, r3.id)).status).toBe("started");
    await gone(u3);
    expect(await release(a, r3.id)).toEqual({ status: "released" });
    expect(await start(a, r3.id)).toEqual({ status: "account_deleted" });
    expect(await reject(a, r3.id)).toEqual({ status: "rejected" });
    expect(await logged(u3)).toEqual(["withdrawal_start", "withdrawal_release", "withdrawal_reject"]);

    // (4) started and rejected by mistake, the account deleted, then the transfer is found: correct books it (audited)
    const u4 = await user();
    await fund(u4, 3000);
    const r4 = await request(u4, 1000, "eth_usdt", EVM);
    await endHold(r4.id);
    expect((await start(a, r4.id)).status).toBe("started");
    expect((await reject(a, r4.id)).status).toBe("rejected");
    await gone(u4);
    expect(await correct(a, r4.id, txEvm())).toEqual({ status: "corrected" });
    expect(await logged(u4)).toEqual(["withdrawal_start", "withdrawal_reject", "withdrawal_correct"]);
    expect(await ledger(u4)).toContainEqual(expect.objectContaining({ kind: "withdrawal_correction", amount_minor: -1000, ref: `wdc:${r4.id}` }));
  });
});

// ================================================================== buy Premium with balance (4.9)
describe("referral_buy_plan", () => {
  const buy = (u: string, product: string, price: number, req: string) => rpc("public.referral_buy_plan($1::uuid, $2, $3, $4::uuid)", [u, product, price, req]);

  it("purchased once per request id; a replay returns already_purchased with no second debit; another user's id does not match", async () => {
    const u = await user();
    await fund(u, 2000);
    const req = uid();
    const p = await buy(u, "PRO_MONTHLY", 199, req);
    expect(p).toMatchObject({ status: "purchased", days: 30 });
    at(p.expires_at, 30);
    const again = await buy(u, "PRO_MONTHLY", 199, req);
    expect(again).toEqual({ status: "already_purchased", expires_at: p.expires_at, days: 30 });
    expect((await balance(u)).available_minor).toBe(2000 - 199);
    expect((await ledger(u)).filter((l) => l.kind === "plan_purchase")).toEqual([expect.objectContaining({ amount_minor: -199, ref: `plan:${u}:${req}` })]);
    const v = await user();
    await fund(v, 2000);
    expect((await buy(v, "PRO_YEARLY", 1499, req)).status).toBe("purchased");
    at((await bonusOf(v)).expires_at, 365);
  });

  it("refusals: invalid_product, insufficient_balance, lifetime (no debit), card_subscription_active, no_account", async () => {
    const u = await user();
    await fund(u, 300);
    expect(await buy(u, "PRO_LIFETIME", 299, uid())).toEqual({ status: "invalid_product" });
    expect(await buy(u, "PRO_MONTHLY", 0, uid())).toEqual({ status: "invalid_product" });
    expect(await buy(u, "PRO_YEARLY", 1499, uid())).toEqual({ status: "insufficient_balance" });
    expect(await buy(uid(), "PRO_MONTHLY", 199, uid())).toEqual({ status: "no_account" });
    const life = await user();
    await fund(life, 5000);
    await cryptoBuy(life, "PRO_LIFETIME");
    expect(await buy(life, "PRO_MONTHLY", 199, uid())).toEqual({ status: "lifetime" });
    expect((await ledger(life)).filter((l) => l.kind === "plan_purchase")).toHaveLength(0);
    const card = await user();
    await fund(card, 5000);
    await cardBuy(card, "PRO_MONTHLY");
    expect(await buy(card, "PRO_MONTHLY", 199, uid())).toEqual({ status: "card_subscription_active" });
    await db.query("update public.subscriptions set cancel_at_period_end = true where user_id = $1", [card]);
    expect((await buy(card, "PRO_MONTHLY", 199, uid())).status).toBe("purchased");
    at((await bonusOf(card)).starts_at, 30);
  });
});

// ================================================================== dashboard and admin reads
describe("referral_overview", () => {
  it("returns the dashboard shape with masked friends and no per-friend money", async () => {
    expect(await rpc("public.referral_overview($1::uuid)", [uid()])).toEqual({ status: "no_account" });
    const owner = await user();
    const f = await friendOf(owner, { email: "Jane.Doe@Gmail.com" });
    await link(f);
    await verify(f);
    const { license } = await cardBuy(f, "PRO_MONTHLY");
    await rpc("public.referral_freemius_charge($1, 'fs:ov1', 1000, 'USD', now())", [license]);
    const o = await rpc<Record<string, unknown> & { friends: Record<string, unknown>[]; stats: Record<string, number>; late_entry: Record<string, unknown> }>(
      "public.referral_overview($1::uuid)", [owner]);
    expect(o).toMatchObject({
      status: "ok", custom_code: null, can_change_code: true, referred: null, lifetime: false,
      late_entry: { open: true, reason: null },
      bonus: null, stats: { signed_up: 1, pending: 0, verified: 1, not_counted: 0, canceled: 0, days_earned: 0, commission_total_minor: 100 },
      balance: { pending_minor: 100, available_minor: 0 }, withdrawals: [], open_withdrawal_id: null,
    });
    expect(o.code).toBe(o.auto_code);
    expect(o.settings).toEqual(await rpc("public.referral_settings()"));
    expect(o.stats).not.toHaveProperty("days_cap");
    expect(o.friends).toEqual([{ label: "j•••@g•••", joined_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), status: "verified", verified_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), reward_days: 0, reward_note: null }]);
    expect(JSON.stringify(o.friends)).not.toMatch(/jane|doe|rx_|lic_|amount|commission/i);
    // pending: the same available_at > now comparison as the Pending total (this commission is 14 days out)
    expect(o.ledger).toEqual([expect.objectContaining({ kind: "commission", amount_minor: 100, pending: true })]);
    expect(Object.keys((o.ledger as Record<string, unknown>[])[0]).sort()).toEqual(["amount_minor", "available_on", "created_on", "id", "kind", "pending"]);

    // a friend from before the change: the days stay visible
    await verifiedFriendOf(owner, { old: true });
    const o2 = await rpc<{ bonus: unknown; stats: Record<string, number>; friends: Record<string, unknown>[] }>("public.referral_overview($1::uuid)", [owner]);
    expect(o2.stats).toMatchObject({ signed_up: 2, verified: 2, days_earned: 7 });
    expect(o2.friends.map((x) => x.reward_days).sort()).toEqual([0, 7]);
    expect(o2.bonus).toMatchObject({ starts_at: expect.any(String), expires_at: expect.any(String) });

    const fo = await rpc<Record<string, unknown>>("public.referral_overview($1::uuid)", [f]);
    expect(fo).toMatchObject({ referred: { code: o.code, status: "verified" }, late_entry: { open: false, reason: "already_referred" }, bonus: null });
    const old = await rpc<Record<string, unknown>>("public.referral_overview($1::uuid)", [await user({ ageDays: 9 })]);
    expect(old.late_entry).toMatchObject({ open: false, reason: "too_late" });
  });
});

describe("admin functions", () => {
  it("admin_cancel_referral statuses", async () => {
    const a = await adminUser();
    const owner = await user();
    const f = await friendOf(owner);
    expect(await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'no')", [a, f])).toEqual({ status: "reason_required" });
    expect(await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'fraud ring')", [a, uid()])).toEqual({ status: "not_found" });
    await expect(rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'fraud ring')", [owner, f])).rejects.toThrow(/not_admin/);
    const selfAdmin = await adminUser();
    const sf = await friendOf(selfAdmin);
    expect(await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'fraud ring')", [selfAdmin, sf])).toEqual({ status: "self" });
    expect(await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'fraud ring')", [a, f])).toEqual({ status: "canceled", days_removed: 0, reversed_minor: 0 });
    expect(await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'fraud ring')", [a, f])).toEqual({ status: "already_canceled" });
    expect(await referralOf(f)).toMatchObject({ status: "canceled", status_reason: "admin" });
    expect(await verify(f)).toEqual({ status: "canceled" });
    const g = await friendOf(owner);
    await link(g, "rejectme");
    await db.query("insert into public.x_account_binding_events (user_id, binding_id, action, username, normalized_username, actor) values ($1, $2, 'linked', 'rejectme', 'rejectme', 'self')", [uid(), uid()]);
    expect(await verify(g)).toEqual({ status: "rejected" });
    expect(await rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'fraud ring')", [a, g])).toEqual({ status: "already_rejected" });
    expect(await num("select count(*) from public.admin_actions where target_user_id = $1 and action = 'referral_cancel'", [f])).toBe(1);
  });

  it("admin_referral_overview, admin_user_referrals and referrer flags", async () => {
    const a = await adminUser();
    const owner = await user({ email: "burst.owner@example.com" });
    const friends: string[] = [];
    for (let i = 0; i < 5; i++) friends.push(await friendOf(owner));
    await db.query("update auth.users set banned_until = now() + interval '1 day' where id = $1", [owner]);
    const ov = await rpc<{ status: string; stats: Record<string, number>; total: number; rows: { referrer_flags: { code: string }[]; referrer_email: string }[]; top_referrers: { user_id: string; referrals: number }[]; issues: unknown[] }>(
      "public.admin_referral_overview($1::uuid, 'pending', 'burst.owner', 50, 0)", [a]);
    expect(ov.status).toBe("ok");
    expect(ov.total).toBe(5);
    expect(ov.rows[0].referrer_email).toBe("burst.owner@example.com");
    expect(ov.rows[0].referrer_flags.map((x) => x.code)).toEqual(expect.arrayContaining(["new_account", "burst", "suspended"]));
    expect(ov.stats.referrals).toBeGreaterThanOrEqual(5);
    expect(ov.top_referrers.some((t) => t.user_id === owner && t.referrals === 5)).toBe(true);
    await expect(rpc("public.admin_referral_overview($1::uuid, 'bogus', null, 50, 0)", [a])).rejects.toThrow(/invalid_filter/);

    const ur = await rpc<{ status: string; codes: { code: string; kind: string }[]; friends: unknown[]; referred_by: unknown; flags: unknown[] }>("public.admin_user_referrals($1::uuid, $2::uuid)", [a, owner]);
    expect(ur).toMatchObject({ status: "ok", referred_by: null, codes: [{ kind: "auto" }] });
    expect(ur.friends).toHaveLength(5);
    const fr = await rpc<{ referred_by: { referrer_id: string; status: string } }>("public.admin_user_referrals($1::uuid, $2::uuid)", [a, friends[0]]);
    expect(fr.referred_by).toMatchObject({ referrer_id: owner, status: "pending" });
    expect(await rpc("public.admin_user_referrals($1::uuid, $2::uuid)", [a, uid()])).toEqual({ status: "user_not_found" });

    // inactive_friends: 3 verified over 7 days ago, none seen after verifying
    const quiet = await user();
    for (let i = 0; i < 3; i++) await verifiedFriendOf(quiet);
    await db.query("update public.referrals set verified_at = now() - interval '10 days' where referrer_id = $1", [quiet]);
    expect((await rpc<{ code: string }[]>("public.referral_referrer_flags($1::uuid)", [quiet])).map((x) => x.code)).toContain("inactive_friends");
  });

  it("admin_log_action accepts the new actions only for admins", async () => {
    const a = await adminUser();
    const u = await user();
    expect((await rpc("public.admin_log_action($1::uuid, $2::uuid, 'referral_cancel', 'r', '{}'::jsonb)", [a, u])).status).toBe("ok");
    expect((await rpc("public.admin_log_action($1::uuid, $2::uuid, 'suspend', 'r', '{}'::jsonb)", [a, u])).status).toBe("ok");
    await expect(rpc("public.admin_log_action($1::uuid, $2::uuid, 'revoke_sessions', 'r', '{}'::jsonb)", [a, u])).rejects.toThrow(/invalid_action/);
    // no profile: the console actions stay not_found (404 in their routes); withdrawal actions are still audited
    const ghost = uid();
    expect(await rpc("public.admin_log_action($1::uuid, $2::uuid, 'suspend', 'r', '{}'::jsonb)", [a, ghost])).toEqual({ status: "not_found" });
    expect(await rpc("public.admin_log_action($1::uuid, $2::uuid, 'referral_cancel', 'r', '{}'::jsonb)", [a, ghost])).toEqual({ status: "not_found" });
    expect(await rpc("public.admin_log_action($1::uuid, null, 'withdrawal_reject', 'r', '{}'::jsonb)", [a])).toEqual({ status: "not_found" });
    expect((await rpc("public.admin_log_action($1::uuid, $2::uuid, 'withdrawal_reject', 'r', '{}'::jsonb)", [a, ghost])).status).toBe("ok");
    expect(await num("select count(*) from public.admin_actions where target_user_id = $1", [ghost])).toBe(1);
  });

  it("admin_list_users counts bonus days the way resolveEntitlement does (in force only; a trial wins)", async () => {
    const a = await adminUser();
    const tag = `dir${Date.now()}`;
    const named = (n: string) => user({ email: `${tag}.${n}@example.com` });
    const seg = (u: string, from: string, to: string, paused: string | null = null) =>
      db.query(`insert into public.premium_extensions (user_id, starts_at, expires_at, paused_unused) values ($1, ${from}, ${to}, $2::interval)
                on conflict (user_id) do update set starts_at = excluded.starts_at, expires_at = excluded.expires_at, paused_unused = excluded.paused_unused`, [u, paused]);
    type Row = { id: string; trial_active: boolean; paid_active: boolean; gift_active: boolean; bonus_active: boolean };
    const list = async (filter: string) =>
      (await rpc<{ rows: Row[] }>("public.admin_list_users($1::uuid, $2, $3, 100, 0)", [a, tag, filter])).rows;
    const ids = async (filter: string) => (await list(filter)).map((r) => r.id).sort();

    const bonus = await named("bonus");                  // reward days with no plan: Premium from bonus days
    await extend(bonus, 7);
    const bought = await named("bought");                // Premium Yearly bought with balance
    await fund(bought, 5000);
    expect((await rpc("public.referral_buy_plan($1::uuid, 'PRO_YEARLY', 1499, $2::uuid)", [bought, uid()])).status).toBe("purchased");
    const parked = await named("parked");                // a future segment grants nothing yet
    await seg(parked, "now() + interval '1 day'", "now() + interval '8 days'");
    const paused = await named("paused");                // an empty (paused) segment grants nothing
    await seg(paused, "now()", "now()", "7 days");
    const expired = await named("expired");
    await seg(expired, "now() - interval '8 days'", "now() - interval '1 day'");
    const life = await named("life");                    // lifetime with the days paused: paid, not bonus
    await extend(life, 7);
    await cryptoBuy(life, "PRO_LIFETIME");
    expect(await pausedDays(life)).toBeCloseTo(7, 2);
    const trial = await named("trial");                  // trial with a segment in force: the trial wins
    expect((await rpc("public.start_account_trial($1::uuid, 14)", [trial])).status).toBe("started");
    await seg(trial, "now() - interval '1 day'", "now() + interval '6 days'");

    const all = new Map((await list("all")).map((r) => [r.id, r]));
    expect(all.get(bonus)).toMatchObject({ bonus_active: true, paid_active: false, gift_active: false, trial_active: false });
    expect(all.get(bought)).toMatchObject({ bonus_active: true, paid_active: false });
    for (const u of [parked, paused, expired]) expect(all.get(u)).toMatchObject({ bonus_active: false, paid_active: false, trial_active: false });
    expect(all.get(life)).toMatchObject({ bonus_active: false, paid_active: true });
    expect(all.get(trial)).toMatchObject({ bonus_active: true, trial_active: true });

    expect(await ids("premium")).toEqual([bonus, bought, life].sort());
    expect(await ids("free")).toEqual([parked, paused, expired].sort());
    expect(await ids("trial")).toEqual([trial]);
  });
});

// ================================================================== the commission-only migration on live data
describe("affiliate_commission_only.sql on a database that already has referrals", () => {
  const SUFFIX = "_affiliate_commission_only.sql";
  const file = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(SUFFIX));
  const sql = file.length === 1 ? readFileSync(path.join(MIGRATIONS_DIR, file[0]), "utf8") : "";
  const FUNCTIONS = ["referral_settings()", "referral_apply_code(uuid,text,text[])", "referral_verify(uuid)", "referral_overview(uuid)"];

  it("there is one such file, and its header names every function it re-creates", () => {
    expect(file).toHaveLength(1);
    const header = sql.slice(0, sql.indexOf("select pg_catalog.set_config"));
    const recreated = [...sql.matchAll(/create or replace function public\.(\w+)/g)].map((m) => m[1]).sort();
    expect(recreated).toEqual(["referral_apply_code", "referral_overview", "referral_settings", "referral_verify"]);
    expect(recreated.filter((f) => !header.includes(f))).toEqual([]);
    expect(sql).not.toMatch(/\b(update|delete from|truncate|drop)\s+(table\s+|only\s+)?public\.(trials|premium_|balance_|referral_comm|subscriptions|payments)/i);
  });

  it("keeps every trial, bonus day and history row, and the days promised to referrals that already exist", async () => {
    const live = await freshDb({ beforeMigrations: SUPABASE_DEFAULT_PRIVILEGES, grantAllToServiceRole: false, before: SUFFIX });
    const main = db;
    db = live;   // the fixtures above work on this database until the end of the test
    try {
      const owner = await user();
      const code = await codeOf(owner);
      // before the change, as production had it: a verified friend (7 days granted) and a pending one, both with a 21-day trial
      const verified = await user();
      expect(await startTrial(verified, code, [], 14, 21)).toMatchObject({ status: "started", referral: "attached" });
      await link(verified);
      expect(await verify(verified)).toEqual({ status: "verified", reward_days: 7, reward_note: "granted" });
      const waiting = await user();
      expect(await startTrial(waiting, code, [], 14, 21)).toMatchObject({ status: "started", referral: "attached" });
      const late = await user();
      expect(await applyCode(late, code)).toMatchObject({ status: "attached", lifetime: false });

      const snapshot = async () => ({
        trials: await rows("select * from public.trials order by user_id"),
        bonus: await rows("select * from public.premium_extensions order by user_id"),
        bonusEvents: await rows("select * from public.premium_extension_events order by id"),
        referrals: (await rows("select * from public.referrals order by referred_user_id")).map((r) => {
          const row: Record<string, unknown> = { ...r };
          delete row.reward_days_promised;
          return row;
        }),
        events: await rows("select * from public.referral_events order by id"),
        ledger: await rows("select * from public.balance_ledger order by id"),
      });
      const before = await snapshot();
      await live.exec(sql);
      expect(await snapshot()).toEqual(before);
      expect(await rows("select distinct reward_days_promised as d from public.referrals")).toEqual([{ d: 7 }]);

      // a friend who joins after it: normal trial, no days for anyone
      const fresh = await user();
      expect(await startTrial(fresh, code)).toMatchObject({ status: "started", referral: "attached" });
      expect(await referralOf(fresh)).toMatchObject({ reward_days_promised: 0 });
      await link(fresh);
      expect(await verify(fresh)).toEqual({ status: "verified", reward_days: 0, reward_note: null });
      // the two old ones still bring what they were promised
      for (const f of [waiting, late]) {
        await link(f);
        expect(await verify(f)).toEqual({ status: "verified", reward_days: 7, reward_note: "granted" });
      }
      const b = await bonusOf(owner);
      expect(span(b.starts_at, b.expires_at)).toBeCloseTo(21, 3);

      // same privileges as before, under Supabase's default privileges
      for (const sig of FUNCTIONS) {
        expect(await canRun("anon", sig), `anon ${sig}`).toBe(false);
        expect(await canRun("authenticated", sig), `authenticated ${sig}`).toBe(false);
        expect(await canRun("service_role", sig), `service_role ${sig}`).toBe(true);
      }
      // a second run changes nothing (the column exists, so the newer referral keeps 0)
      const again = await snapshot();
      await live.exec(sql);
      expect(await snapshot()).toEqual(again);
      expect(await referralOf(fresh)).toMatchObject({ reward_days_promised: 0 });
    } finally {
      db = main;
      await live.close();
    }
  }, 60_000);
});
