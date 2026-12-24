import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { Client, type ClientConfig } from "pg";
import { MIGRATIONS_DIR, SUPABASE_STUBS } from "./helpers/pg";
import { execPipeline, findPostgresBin, splitSqlStatements, startRealPg, type RealPg } from "./helpers/realpg";

/**
 * The referral program under TRUE concurrency (a real PostgreSQL server, many connections): docs/REFERRALS.md 9.3.
 * Every pair below races on the same rows; the locks and re-checks of section 4.2 must make exactly one outcome win
 * and leave the money consistent. Skipped automatically when no PostgreSQL server binaries are installed.
 */
const available = !!findPostgresBin();
let pg: RealPg;

beforeAll(async () => {
  if (available) pg = await startRealPg();
}, 120_000);
afterAll(async () => {
  if (pg) await pg.stop();
}, 60_000);

type R = { status: string; [k: string]: unknown };
const DAY = 86_400_000;
const ROUNDS = 8;
let n = 0;
const uuid = () => `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`;
const q = (text: string, values: unknown[] = []) => pg.pool.query(text, values);
const rpc = async <T = R>(sql: string, values: unknown[] = []) => (await q(`select ${sql} as r`, values)).rows[0].r as T;
const scalar = async (text: string, values: unknown[] = []) => Number(Object.values((await q(text, values)).rows[0])[0]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function user() {
  const id = uuid();
  await q("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [id, `${id}@c.com`]);
  return id;
}
async function adminUser() {
  const a = await user();
  await q("insert into public.admins (user_id, note) values ($1, 'test admin')", [a]);
  return a;
}
const codeOf = (u: string) => rpc<string>("public.referral_ensure_code($1::uuid)", [u]);
async function friendOf(owner: string) {
  const f = await user();
  const r = await rpc("public.referral_start_trial($1::uuid, 14, 14, $2, '{}'::text[])", [f, await codeOf(owner)]);
  expect(r).toMatchObject({ status: "started", referral: "attached" });
  return f;
}
let xn = 0;
const link = async (u: string) => expect((await rpc("public.register_x_account($1::uuid, $2)", [u, `cx_${++xn}`])).status).toBe("linked");
let fundN = 0;
const fund = (u: string, cents: number) =>
  q("insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref) values ($1, 'commission', $2, now() - interval '1 second', $3)", [u, cents, `test_fund:${++fundN}`]);
const available_ = async (u: string) => Number((await rpc<{ available_minor: number }>("public.referral_balance_of($1::uuid)", [u])).available_minor);
let evt = 0;
const apply = async (provider: string, effect: Record<string, unknown>) =>
  (await rpc<{ result: string }>("public.billing_apply($1, $2, 'test', now(), $3::jsonb)", [provider, `cc_evt_${++evt}`, JSON.stringify(effect)])).result;
let licN = 0;
/** A card license recorded for the user (the payments row referral_freemius_charge looks up). */
async function license(u: string) {
  const lic = `cc_lic_${++licN}`;
  await q("insert into public.payments (user_id, provider, provider_payment_id, product, amount_minor, currency, status) values ($1, 'freemius', $2, 'PRO_MONTHLY', 299, 'USD', 'succeeded')", [u, lic]);
  return lic;
}
const PRICE: Record<string, number> = { PRO_MONTHLY: 199, PRO_LIFETIME: 2999 };
let payN = 0;
/** A crypto order ready to be paid, and the effect that pays it. */
async function cryptoOrder(u: string, product: "PRO_MONTHLY" | "PRO_LIFETIME") {
  const payId = `cc_np_${++payN}`;
  const o = await rpc<{ status: string; order_id: string }>("public.create_checkout_order($1, 'nowpayments', $2, $2, $3, 'USD', 'usdttrc20', $4, 1800)", [u, product, PRICE[product], product === "PRO_MONTHLY" ? 30 : null]);
  expect(o.status).toBe("ok");
  await q("select public.attach_order_ref($1, $2, null)", [o.order_id, payId]);
  return {
    kind: "payment", provider_payment_id: payId, order_id: o.order_id, status: "succeeded", fulfill: true, product, amount_minor: PRICE[product],
    currency: "USD", asset: "usdttrc20", asset_expected: "1", asset_received: "1", provider_status: "finished",
  };
}
const TRON = "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8";
async function pendingWithdrawal(u: string) {
  await fund(u, 1000);
  const w = await rpc("public.referral_request_withdrawal($1::uuid, 1000, 'tron_usdt', $2)", [u, TRON]);
  expect(w.status).toBe("requested");
  await q("update public.withdrawal_requests set hold_until = now() - interval '1 second' where id = $1", [w.id]);
  return w.id as string;
}
const hex64 = () => Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

describe.skipIf(!available)("referrals under real concurrency (PostgreSQL)", () => {
  it("admin cancel vs verify: always ends canceled, and no reward days survive", async () => {
    const admin = await adminUser();
    for (let i = 0; i < ROUNDS; i++) {
      const owner = await user();
      const f = await friendOf(owner);
      // a referral from before the commission-only program: the only kind that still grants days
      await q("update public.referrals set reward_days_promised = 7 where referred_user_id = $1", [f]);
      await link(f);
      const [v, c] = await Promise.all([
        rpc("public.referral_verify($1::uuid)", [f]),
        rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'race test')", [admin, f]),
      ]);
      expect(c.status).toBe("canceled");
      expect(["verified", "canceled"]).toContain(v.status);
      if (v.status === "verified") expect(Number(c.days_removed)).toBeCloseTo(7, 1);
      expect((await q("select status from public.referrals where referred_user_id = $1", [f])).rows[0].status).toBe("canceled");
      const unused = await scalar("select coalesce(extract(epoch from max(expires_at - greatest(starts_at, now()))), 0) from public.premium_extensions where user_id = $1", [owner]);
      expect(unused).toBeLessThan(60);
    }
  }, 60_000);

  it("admin cancel vs commission accrual: the referrer never keeps commission from a canceled referral", async () => {
    const admin = await adminUser();
    for (let i = 0; i < ROUNDS; i++) {
      const owner = await user();
      const f = await friendOf(owner);
      const lic = await license(f);
      const [a, c] = await Promise.all([
        rpc("public.referral_freemius_charge($1, $2, 1000, 'USD', now())", [lic, `fs:race${i}`]),
        rpc("public.admin_cancel_referral($1::uuid, $2::uuid, 'race test')", [admin, f]),
      ]);
      expect(c.status).toBe("canceled");
      expect(["accrued", "not_eligible"]).toContain(a.status);
      if (a.status === "accrued") expect(c.reversed_minor).toBe(100);
      expect(await scalar("select coalesce(sum(commission_minor - reversed_minor), 0) from public.referral_commissions where referred_user_id = $1", [f])).toBe(0);
      expect(await scalar("select coalesce(sum(amount_minor), 0) from public.balance_ledger where user_id = $1", [owner])).toBe(0);
    }
  }, 60_000);

  it("admin start vs user cancel: exactly one wins", async () => {
    const admin = await adminUser();
    const wins = { started: 0, canceled: 0 };
    for (let i = 0; i < ROUNDS * 2; i++) {
      const u = await user();
      const id = await pendingWithdrawal(u);
      const [s, c] = await Promise.all([
        rpc("public.admin_start_withdrawal($1::uuid, $2::uuid)", [admin, id]),
        rpc("public.referral_cancel_withdrawal($1::uuid, $2::uuid)", [u, id]),
      ]);
      if (s.status === "started") {
        expect(c.status).toBe("processing");
        wins.started++;
        expect(await available_(u)).toBe(0);
      } else {
        expect(s.status).toBe("not_pending");
        expect(c.status).toBe("canceled");
        wins.canceled++;
        expect(await available_(u)).toBe(1000);
      }
      expect(await scalar("select count(*) from public.balance_ledger where withdrawal_id = $1", [id])).toBe(s.status === "started" ? 1 : 2);
    }
    expect(wins.started + wins.canceled).toBe(ROUNDS * 2);
  }, 60_000);

  it("approve vs cancel: a request being paid is never canceled and never returned", async () => {
    const admin = await adminUser();
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      const id = await pendingWithdrawal(u);
      expect((await rpc("public.admin_start_withdrawal($1::uuid, $2::uuid)", [admin, id])).status).toBe("started");
      const [a, c] = await Promise.all([
        rpc("public.admin_approve_withdrawal($1::uuid, $2::uuid, $3)", [admin, id, hex64()]),
        rpc("public.referral_cancel_withdrawal($1::uuid, $2::uuid)", [u, id]),
      ]);
      expect(a.status).toBe("paid");
      expect(["processing", "not_pending"]).toContain(c.status);
      expect((await q("select status from public.withdrawal_requests where id = $1", [id])).rows[0].status).toBe("paid");
      expect(await scalar("select count(*) from public.balance_ledger where kind = 'withdrawal_return' and withdrawal_id = $1", [id])).toBe(0);
      expect(await available_(u)).toBe(0);
    }
  }, 60_000);

  it("two mutual late entries: one attaches, the other returns cycle", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const a = await user();
      const b = await user();
      const [ca, cb] = [await codeOf(a), await codeOf(b)];
      const results = await Promise.all([
        rpc("public.referral_apply_code($1::uuid, $2, '{}'::text[])", [a, cb]),
        rpc("public.referral_apply_code($1::uuid, $2, '{}'::text[])", [b, ca]),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual(["attached", "cycle"]);
      expect(await scalar("select count(*) from public.referrals where referred_user_id in ($1, $2)", [a, b])).toBe(1);
    }
  }, 60_000);

  it("crypto IPN vs balance purchase: the final coverage ends now + 60 days either way", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      await fund(u, 199);
      const effect = await cryptoOrder(u, "PRO_MONTHLY");
      const [ipn, buy] = await Promise.all([
        apply("nowpayments", effect),
        rpc("public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid)", [u, uuid()]),
      ]);
      expect(ipn).toBe("applied");
      expect(buy.status).toBe("purchased");
      const end = (await q(
        "select greatest(public.premium_base_end($1::uuid), (select expires_at from public.premium_extensions where user_id = $1)) as e", [u])).rows[0].e as Date;
      expect(Math.abs(end.getTime() - (Date.now() + 60 * DAY))).toBeLessThan(5 * 60_000);
      const b = (await q("select starts_at, expires_at from public.premium_extensions where user_id = $1", [u])).rows[0];
      expect((b.expires_at.getTime() - b.starts_at.getTime()) / DAY).toBeCloseTo(30, 2);   // parked after the crypto month
      expect(await available_(u)).toBe(0);
    }
  }, 60_000);

  it("lifetime fulfilment vs referral_buy_plan: lifetime first -> 'lifetime' and no debit; purchase first -> purchased", async () => {
    // lifetime commits first: the purchase waits on the global lock, then sees the lifetime
    {
      const u = await user();
      await fund(u, 500);
      const effect = await cryptoOrder(u, "PRO_LIFETIME");
      const c = await pg.pool.connect();
      try {
        await c.query("begin");
        await c.query("select public.billing_apply('nowpayments', $1, 'test', now(), $2::jsonb)", [`cc_evt_${++evt}`, JSON.stringify(effect)]);
        const buy = rpc("public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid)", [u, uuid()]);
        await sleep(300);
        await c.query("commit");
        expect(await buy).toEqual({ status: "lifetime" });
      } finally {
        c.release();
      }
      expect(await scalar("select count(*) from public.balance_ledger where user_id = $1 and kind = 'plan_purchase'", [u])).toBe(0);
      expect(await scalar("select count(*) from public.premium_extensions where user_id = $1", [u])).toBe(0);
    }
    // the purchase commits first: it is a normal purchase (the days wait untouched behind the lifetime)
    {
      const u = await user();
      await fund(u, 500);
      const effect = await cryptoOrder(u, "PRO_LIFETIME");
      const c = await pg.pool.connect();
      try {
        await c.query("begin");
        const r = (await c.query("select public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid) as r", [u, uuid()])).rows[0].r as R;
        expect(r.status).toBe("purchased");
        const life = apply("nowpayments", effect);
        await sleep(300);
        await c.query("commit");
        expect(await life).toBe("applied");
      } finally {
        c.release();
      }
      expect(await scalar("select count(*) from public.balance_ledger where user_id = $1 and kind = 'plan_purchase'", [u])).toBe(1);
    }
    // free race: always one of the two consistent outcomes
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      await fund(u, 500);
      const effect = await cryptoOrder(u, "PRO_LIFETIME");
      const [, buy] = await Promise.all([apply("nowpayments", effect), rpc("public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid)", [u, uuid()])]);
      const debits = await scalar("select count(*) from public.balance_ledger where user_id = $1 and kind = 'plan_purchase'", [u]);
      expect(buy.status === "lifetime" ? debits === 0 : buy.status === "purchased" && debits === 1).toBe(true);
    }
  }, 60_000);

  it("parallel withdrawal requests and plan purchases never spend more than the balance", async () => {
    const u = await user();
    await fund(u, 1500);
    const results = await Promise.all([
      ...Array.from({ length: 6 }, () => rpc("public.referral_request_withdrawal($1::uuid, 1000, 'tron_usdt', $2)", [u, TRON])),
      ...Array.from({ length: 6 }, () => rpc("public.referral_buy_plan($1::uuid, 'PRO_MONTHLY', 199, $2::uuid)", [u, uuid()])),
    ]);
    const requested = results.filter((r) => r.status === "requested").length;
    const bought = results.filter((r) => r.status === "purchased").length;
    expect(requested).toBeLessThanOrEqual(1);
    expect(results.every((r) => ["requested", "already_open", "insufficient_balance", "purchased"].includes(r.status))).toBe(true);
    expect(await available_(u)).toBe(1500 - 1000 * requested - 199 * bought);
    expect(await available_(u)).toBeGreaterThanOrEqual(0);
  }, 60_000);
});

/**
 * Applying the referral migration (<version>_referrals.sql) to a live database (review round 4, #5). The migration must take every lock it
 * needs on an existing table up front (section 0) with a lock_timeout, so that a busy table makes the apply fail
 * within seconds while readers of payments and admin_actions keep running, instead of the apply sitting on ACCESS
 * EXCLUSIVE payments while it queues for another table. Runs in a second database of the same server holding every
 * migration before this one.
 */
describe.skipIf(!available)("applying the referral migration to a live database (PostgreSQL)", () => {
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  // Found by suffix, not by version (the file is renamed to the version apply_migration records, review round 4, #3),
  // and read in beforeAll so a skipped suite never touches it.
  const REFERRALS = files.find((f) => /^\d{14}_referrals\.sql$/.test(f)) ?? "";
  let referralSql = "";
  // The statements of section 0 that only take locks (everything before the first change to an existing table).
  let preamble = "";
  let cfg: ClientConfig;
  const client = async () => {
    const c = new Client(cfg);
    await c.connect();
    return c;
  };
  const RANK: Record<string, number> = {
    AccessShareLock: 1, RowShareLock: 2, RowExclusiveLock: 3, ShareUpdateExclusiveLock: 4, ShareLock: 5,
    ShareRowExclusiveLock: 6, ExclusiveLock: 7, AccessExclusiveLock: 8,
  };
  /** The strongest lock `c` holds on each table that existed before the migration (beyond plain reads). */
  const heldOnExisting = async (c: Client, existing: Set<string>) => {
    const pid = (await c.query("select pg_backend_pid() as p")).rows[0].p;
    const rows = (await c.query(
      `select n.nspname || '.' || r.relname as rel, l.mode from pg_locks l join pg_class r on r.oid = l.relation
         join pg_namespace n on n.oid = r.relnamespace where l.pid = $1 and l.granted and r.relkind in ('r', 'p')`, [pid])).rows;
    const out: Record<string, number> = {};
    for (const { rel, mode } of rows) if (existing.has(rel) && RANK[mode] > RANK.AccessShareLock) out[rel] = Math.max(out[rel] ?? 0, RANK[mode]);
    return out;
  };
  let existing: Set<string>;
  let paymentId: string;
  /** A new database of the same server holding every migration before this one. */
  const earlierDb = async (database: string) => {
    const opts = pg.pool.options;
    await q(`create database ${database}`);
    const dbCfg: ClientConfig = { host: opts.host, port: opts.port, user: opts.user, database };
    const c = new Client(dbCfg);
    await c.connect();
    // Roles are per cluster and already exist; the rest of the stubs is per database.
    await c.query(SUPABASE_STUBS.replace(/create role [^;]*;/g, ""));
    for (const f of files.slice(0, files.indexOf(REFERRALS))) await c.query(readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"));
    return { dbCfg, c };
  };

  beforeAll(async () => {
    expect(files.filter((f) => f.endsWith("_referrals.sql"))).toHaveLength(1);
    referralSql = readFileSync(path.join(MIGRATIONS_DIR, REFERRALS), "utf8");
    preamble = referralSql.slice(0, referralSql.indexOf("alter table public.payments add column"));
    expect(preamble).toMatch(/lock table public\.payments in exclusive mode/);
    const { dbCfg, c } = await earlierDb("referral_apply");
    cfg = dbCfg;
    try {
      existing = new Set((await c.query(
        "select n.nspname || '.' || r.relname as rel from pg_class r join pg_namespace n on n.oid = r.relnamespace where r.relkind in ('r', 'p')")).rows.map((r) => r.rel));
      const u = uuid();
      await c.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [u, `${u}@c.com`]);
      paymentId = (await c.query(
        "insert into public.payments (user_id, provider, provider_payment_id, product, amount_minor, currency, status) values ($1, 'nowpayments', 'apply_dl', 'PRO_MONTHLY', 199, 'USD', 'succeeded') returning id",
        [u])).rows[0].id;
    } finally {
      await c.end();
    }
  }, 120_000);

  it("section 0 already holds every lock the whole migration takes on an existing table", async () => {
    const c = await client();
    try {
      await c.query("begin");
      await c.query(preamble);
      const early = await heldOnExisting(c, existing);
      await c.query("rollback");
      await c.query("begin");
      await c.query(referralSql);
      const full = await heldOnExisting(c, existing);
      await c.query("rollback");
      expect(Object.keys(full).length).toBeGreaterThan(0);
      const short = Object.entries(full).filter(([rel, rank]) => (early[rel] ?? 0) < rank).map(([rel]) => rel);
      expect(short).toEqual([]);
      expect(full["public.payments"]).toBe(RANK.AccessExclusiveLock);
    } finally {
      await c.end();
    }
  }, 60_000);

  it("a busy trials table: payments and admin_actions stay readable and the apply fails fast, changing nothing", async () => {
    const slow = await client();
    const m = await client();
    const reader = await client();
    try {
      await slow.query("begin");
      await slow.query("update public.trials set status = status where false"); // an in-flight writer (webhook, admin action)
      await m.query("begin");
      const t0 = Date.now();
      const applying = m.query(referralSql).then(() => "applied", (e: Error) => e.message);
      await sleep(500); // the apply is now waiting for trials
      await reader.query("set statement_timeout = '1500ms'");
      const read = async (sql: string) => reader.query(sql).then(() => "ok", (e: Error) => e.message);
      expect(await read("select count(*) from public.payments")).toBe("ok");
      expect(await read("select count(*) from public.admin_actions")).toBe("ok");
      expect(await applying).toMatch(/lock timeout/);
      expect(Date.now() - t0).toBeLessThan(10_000);
      await m.query("rollback");
      await slow.query("commit");
      const col = await reader.query("select 1 from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name = 'sandbox'");
      expect(col.rowCount).toBe(0);
      expect((await reader.query("select to_regclass('public.referrals') as r")).rows[0].r).toBeNull();
    } finally {
      await Promise.all([slow.end(), m.end(), reader.end()]);
    }
  }, 60_000);

  it("an in-flight refund (payments FOR UPDATE, then a payment_adjustments insert) makes the apply wait, not deadlock", async () => {
    // billing_apply's refund/chargeback path, split at the point where section 0 can start between its two statements.
    const t = await client();
    const m = await client();
    try {
      await t.query("begin");
      await t.query("select id from public.payments where id = $1 for update", [paymentId]);
      await m.query("begin");
      const applying = m.query(referralSql).then(() => "applied", (e: Error) => e.message);
      await sleep(300); // the apply is now in section 0, waiting on payments
      const insert = await t.query(
        "insert into public.payment_adjustments (provider, adjustment_id, payment_id, action, amount_minor) values ('nowpayments', $1, $2, 'refund', 199)",
        [`apply_dl_${Date.now()}`, paymentId]).then(() => "inserted", (e: Error) => e.message);
      expect(insert).toBe("inserted");
      await t.query("commit");
      expect(await applying).toBe("applied");
      await m.query("rollback");
    } finally {
      await Promise.all([t.end(), m.end()]);
    }
  }, 60_000);

  it("applies through the Supabase CLI route: one extended-protocol batch, no BEGIN, a single Sync", async () => {
    // `supabase db push` / `migration up` / `db reset` send the file as Parse/Bind/Execute per statement and one Sync
    // (pgconn ExecBatch). That is an implicit transaction but not a transaction block: before PostgreSQL 18 a top-level
    // LOCK TABLE or SET LOCAL is refused there (25P01), and pool.query (one simple Query) cannot show it.
    const { dbCfg, c } = await earlierDb("referral_apply_cli");
    try {
      const probe = await execPipeline(dbCfg, ["lock table public.payments in share mode", "select 1"]);
      if (Number((await c.query("show server_version_num")).rows[0].server_version_num) < 180000) {
        expect(probe.error?.code).toBe("25P01"); // the helper really sends a pipeline outside a transaction block
      }
      const statements = splitSqlStatements(referralSql);
      expect(statements.length).toBeGreaterThan(100);
      const r = await execPipeline(dbCfg, [...statements, "show lock_timeout"]);
      expect(r.error).toBeNull();
      expect(r.notices.filter((n) => n.code === "25P01")).toEqual([]);
      expect(r.rows.at(-1)).toBe("3s"); // the lock_timeout of section 0 lasted to the end of the batch
      const col = await c.query("select 1 from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name = 'sandbox'");
      expect(col.rowCount).toBe(1);
      expect((await c.query("select to_regclass('public.referrals') as r")).rows[0].r).toBe("referrals");
    } finally {
      await c.end();
    }
  }, 120_000);

  it("on a quiet database the migration applies in one transaction", async () => {
    const c = await client();
    try {
      await c.query("begin");
      await c.query(referralSql);
      await c.query("rollback");
    } finally {
      await c.end();
    }
  }, 60_000);
});
