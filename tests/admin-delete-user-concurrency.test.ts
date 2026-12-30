import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { Client, type ClientConfig } from "pg";
import { MIGRATIONS_DIR, SUPABASE_STUBS } from "./helpers/pg";
import { execPipeline, findPostgresBin, splitSqlStatements, startRealPg, type RealPg } from "./helpers/realpg";

/**
 * Deleting an account while something else happens to it at the same moment, on a real PostgreSQL server with many
 * connections, and applying the migration to a database in use. Skipped when no PostgreSQL server is installed.
 */
const available = !!findPostgresBin();
let pg: RealPg;
let ADMIN: string;
beforeAll(async () => {
  if (!available) return;
  pg = await startRealPg();
  ADMIN = await user();
  await q("insert into public.admins (user_id, note) values ($1, 'test admin')", [ADMIN]);
}, 120_000);
afterAll(async () => {
  if (pg) await pg.stop();
}, 60_000);

type R = { status: string; [k: string]: unknown };
const ROUNDS = 12;
let n = 0;
const uuid = () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`;
const q = (text: string, values: unknown[] = []) => pg.pool.query(text, values);
const rpc = async <T = R>(sql: string, values: unknown[] = []) => (await q(`select ${sql} as r`, values)).rows[0].r as T;
const count = async (sql: string, values: unknown[] = []) => Number((await q(`select count(*) as n from ${sql}`, values)).rows[0].n);
async function user() {
  const id = uuid();
  await q("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [id, `${id}@c.com`]);
  return id;
}
const del = (u: string) => rpc("public.admin_delete_user($1::uuid, $2::uuid, $3, 'user_request')", [ADMIN, u, `${u}@c.com`]);
const gone = async (u: string) => (await count("auth.users where id = $1", [u])) === 0;
/** Nothing in the tables that belong to an account may still point at a deleted one. */
async function expectNoLeftovers(u: string) {
  for (const t of ["public.x_account_bindings", "public.x_account_binding_events", "public.trials", "public.subscriptions", "public.payments", "public.checkout_orders", "public.premium_gifts"])
    expect(await count(`${t} where user_id = $1`, [u]), t).toBe(0);
}
/** Runs both at once, in either order, and gives their answers. */
const race = async <A, B>(a: () => Promise<A>, b: () => Promise<B>, round: number) => {
  const [x, y] = round % 2 ? [a(), b()] : ((r) => [r[1], r[0]] as [Promise<A>, Promise<B>])([b(), a()] as [Promise<B>, Promise<A>]);
  return [await x, await y] as [A, B];
};

describe.skipIf(!available)("deleting an account while something else happens to it (PostgreSQL)", () => {
  it("waits for everything that is still writing to the account: payments, X accounts, trial, gifts and referrals", async () => {
    const u = await user();
    for (const name of ["growx.early_adopter", `growx.x_accounts:${u}`, `growx.trial:${u}`, `growx.gift:${u}`, `growx.referral:${u}`]) {
      const writer = await pg.pool.connect();
      const admin = await pg.pool.connect();
      try {
        await writer.query("begin");
        await writer.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [name]);
        await admin.query("begin");
        await admin.query("set local lock_timeout = '150ms'");
        await expect(admin.query("select public.admin_delete_user($1::uuid, $2::uuid, $3, 'user_request')", [ADMIN, u, `${u}@c.com`]), name).rejects.toMatchObject({ code: "55P03" });
      } finally {
        await admin.query("rollback");
        await writer.query("rollback");
        admin.release();
        writer.release();
      }
    }
    expect((await del(u)).status).toBe("deleted");
  });

  it("two clicks at the same moment delete once", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      const [a, b] = await race(() => del(u), () => del(u), i);
      expect([a.status, b.status].sort()).toEqual(["deleted", "user_not_found"]);
      expect(await count("public.admin_actions where target_user_id = $1", [u])).toBe(1);
    }
  });

  it("a late crypto payment that lands at the same moment: no error, no deadlock, and nothing tied to the account", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      const ref = `race_np_${i}`;
      const o = await rpc("public.create_checkout_order($1, 'nowpayments', 'PRO_MONTHLY', 'PRO_MONTHLY', 299, 'USD', 'usdttrc20', 30, 3600)", [u]);
      await q("select public.attach_order_ref($1, $2, null)", [o.order_id, ref]);
      await q("update public.checkout_orders set reservation_expires_at = now() - interval '1 minute' where id = $1", [o.order_id]);
      const ipn = () => rpc<{ result: string }>("public.billing_apply('nowpayments', $1, 'test', now(), $2::jsonb)", [ref, JSON.stringify({
        kind: "payment", provider_payment_id: ref, order_id: o.order_id, status: "succeeded", fulfill: true, product: "PRO_MONTHLY", amount_minor: 299,
        currency: "USD", asset: "usdttrc20", asset_expected: "3", asset_received: "3", provider_status: "finished",
      })]);
      const [d, p] = await race(() => del(u), ipn, i);
      expect(d.status).toBe("deleted");
      expect(["applied", "unlinked"]).toContain(p.result);
      expect(await gone(u)).toBe(true);
      await expectNoLeftovers(u);
      // Paid before the deletion: the payment is kept without the account. After it: the order was already gone.
      expect(await count("public.payments where provider_payment_id = $1 and user_id is null and status = 'succeeded'", [ref])).toBe(p.result === "applied" ? 1 : 0);
      expect(d.payments_kept).toBe(p.result === "applied" ? 1 : 0);
    }
  }, 60_000);

  /** The other side's answer, or the code of its database error (23503: the account was gone before it could write). */
  const answer = (p: Promise<R>) => p.catch((e: { code?: string }) => ({ status: `error:${e.code}` }) as R);

  it("an X account, a trial or a gift given at the same moment leaves nothing behind", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const actions: [string[], (u: string) => Promise<R>][] = [
        [["linked", "no_account", "error:23503"], (u) => rpc("public.register_x_account($1::uuid, $2)", [u, `race_x_${i}`])],
        [["started", "no_account", "error:23503"], (u) => rpc("public.start_account_trial($1::uuid, 14)", [u])],
        [["granted", "user_not_found", "error:23503"], (u) => rpc("public.admin_grant_gift($1::uuid, $2::uuid, '30d', 'race')", [ADMIN, u])],
      ];
      for (const [answers, act] of actions) {
        const u = await user();
        const [d, r] = await race(() => del(u), () => answer(act(u)), i);
        expect(d.status).toBe("deleted");
        expect(answers).toContain(r.status);
        expect(await gone(u)).toBe(true);
        await expectNoLeftovers(u);
        expect(await count("public.premium_gift_events where user_id = $1 and reason is not null", [u])).toBe(0);
      }
    }
  }, 60_000);

  it("a payout requested at the same moment is never paid from a deleted account", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      await q("insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref) values ($1, 'commission', 1000, now() - interval '1 second', $2)", [u, `race_fund_${i}`]);
      const [d, w] = await race(() => del(u), () => rpc("public.referral_request_withdrawal($1::uuid, 1000, 'tron_usdt', 'TJRabPrwbZy45sbavfcjinPJC18kjpRTv8')", [u]), i);
      if (d.status === "blocked") {
        // The request was first: the account stays until the payout is finished.
        expect([d.blocks, w.status, await gone(u)]).toEqual([["payout_open"], "requested", false]);
        continue;
      }
      expect([d.status, await gone(u)]).toEqual(["deleted", true]);
      if (w.status !== "requested") continue;
      // The request was a moment later: it can only be rejected, never started.
      expect((await rpc("public.admin_start_withdrawal($1::uuid, $2::uuid)", [ADMIN, w.id])).status).toBe("account_deleted");
      expect((await rpc("public.admin_reject_withdrawal($1::uuid, $2::uuid, 'account deleted', 'pending')", [ADMIN, w.id])).status).toBe("rejected");
    }
  }, 60_000);

  it("a checkout opened at the same moment: either the deletion waits for it or there is no order", async () => {
    for (let i = 0; i < ROUNDS; i++) {
      const u = await user();
      const [d, o] = await race(
        () => del(u),
        () => answer(rpc("public.create_checkout_order($1, 'nowpayments', 'PRO_LIFETIME', 'PRO_LIFETIME', 5999, 'USD', 'usdttrc20', null, 3600)", [u])), i);
      if (o.status === "ok") expect([d.status, d.blocks]).toEqual(["blocked", ["payment_open"]]);
      else expect([d.status, o.status]).toEqual(["deleted", "error:23503"]);
      expect(await count("public.checkout_orders where user_id is null and created_at > now() - interval '1 minute' and status = 'created'")).toBe(0);
    }
  }, 60_000);
});

describe.skipIf(!available)("applying the migration to a database in use (PostgreSQL)", () => {
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  const FILE = files.find((f) => /^\d{14}_admin_delete_user\.sql$/.test(f)) ?? "";
  let sql = "";
  let locks = "";
  let cfg: ClientConfig;
  let u: string;
  const connect = async (c: ClientConfig = cfg) => {
    const client = new Client(c);
    await client.connect();
    return client;
  };
  const RANK = ["AccessShareLock", "RowShareLock", "RowExclusiveLock", "ShareUpdateExclusiveLock", "ShareLock", "ShareRowExclusiveLock", "ExclusiveLock", "AccessExclusiveLock"];
  /** The strongest lock `c` holds on every table of public and auth (beyond plain reads). */
  const held = async (c: Client) => {
    const { rows } = await c.query(
      `select n.nspname || '.' || r.relname as rel, l.mode from pg_locks l join pg_class r on r.oid = l.relation join pg_namespace n on n.oid = r.relnamespace
        where l.pid = pg_backend_pid() and l.granted and r.relkind = 'r' and n.nspname in ('public', 'auth')`);
    const out: Record<string, number> = {};
    for (const { rel, mode } of rows) if (RANK.indexOf(mode) > 0) out[rel] = Math.max(out[rel] ?? 0, RANK.indexOf(mode));
    return out;
  };
  /** A database of the same server with every migration before this one, and one account that has paid. */
  const earlier = async (database: string) => {
    const o = pg.pool.options;
    await q(`create database ${database}`);
    const c = { host: o.host, port: o.port, user: o.user, database };
    const client = await connect(c);
    await client.query(SUPABASE_STUBS.replace(/create role [^;]*;/g, ""));
    for (const f of files.slice(0, files.indexOf(FILE))) await client.query(readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"));
    await client.query("insert into auth.users (id, email) values ($1, 'paid@c.com')", [u]);
    await client.query("insert into public.payments (user_id, provider, provider_payment_id, product, amount_minor, currency, status) values ($1, 'nowpayments', 'old_pay', 'PRO_MONTHLY', 299, 'USD', 'succeeded')", [u]);
    await client.end();
    return c;
  };

  beforeAll(async () => {
    expect(files.filter((f) => f.endsWith("_admin_delete_user.sql"))).toHaveLength(1);
    sql = readFileSync(path.join(MIGRATIONS_DIR, FILE), "utf8");
    locks = sql.slice(0, sql.indexOf("alter table public.payments alter column user_id"));
    expect(locks).toMatch(/lock table public\.checkout_orders/);
    u = uuid();
    cfg = await earlier("delete_apply");
  }, 120_000);

  it("section 0 already holds every lock the file takes on an existing table", async () => {
    const c = await connect();
    try {
      await c.query("begin");
      await c.query(locks);
      const early = await held(c);
      await c.query("rollback; begin");
      await c.query(sql);
      const full = await held(c);
      await c.query("rollback");
      expect(Object.keys(full).length).toBeGreaterThan(3);
      expect(Object.entries(full).filter(([rel, rank]) => (early[rel] ?? 0) < rank)).toEqual([]);
    } finally {
      await c.end();
    }
  }, 60_000);

  it("a busy table makes it give up within seconds and change nothing", async () => {
    const busy = await connect();
    const c = await connect();
    try {
      await busy.query("begin");
      await busy.query("update public.trials set status = status");
      const t = Date.now();
      await expect(c.query(sql)).rejects.toMatchObject({ code: "55P03" });
      expect(Date.now() - t).toBeLessThan(10_000);
      expect((await c.query("select to_regprocedure('public.admin_delete_user(uuid,uuid,text,text)') as f")).rows[0].f).toBeNull();
      expect((await c.query("select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name = 'user_id'")).rows[0].is_nullable).toBe("NO");
    } finally {
      await busy.query("rollback");
      await busy.end();
      await c.end();
    }
  }, 60_000);

  it("applies as the Supabase command line sends it, keeps every row as it was, and works right away", async () => {
    const before = await connect();
    const read = async (c: Client) => (await c.query("select to_jsonb(p) as p from public.payments p")).rows;
    const rows = await read(before);
    await before.end();
    const r = await execPipeline(cfg, splitSqlStatements(sql));
    expect(r.error).toBeNull();
    expect(r.notices.filter((x) => x.code === "25P01")).toEqual([]);
    const c = await connect();
    try {
      expect(await read(c)).toEqual(rows);
      const admin = uuid();
      await c.query("insert into auth.users (id, email) values ($1, 'boss@c.com')", [admin]);
      await c.query("insert into public.admins (user_id, note) values ($1, 'x')", [admin]);
      expect((await c.query("select public.admin_delete_user($1, $2, 'paid@c.com', 'user_request') as r", [admin, u])).rows[0].r).toEqual({ status: "deleted", payments_kept: 1, orders_kept: 0, trial_kept: false });
      expect(await read(c)).toEqual([{ p: { ...rows[0].p, user_id: null } }]);
    } finally {
      await c.end();
    }
  }, 60_000);
});
