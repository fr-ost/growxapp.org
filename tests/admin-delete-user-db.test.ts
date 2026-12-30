import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SUPABASE_DEFAULT_PRIVILEGES, addSession, asRole, freshDb, uid } from "./helpers/pg";

/**
 * Deleting an account for good (admin_delete_check, admin_delete_user) on the REAL migrations (PGlite), with
 * production's default privileges: what is erased, the few records that stay and are no longer tied to a person, when
 * the database refuses, and that the audit logs stay append-only for everything else. See docs/ADMIN.md.
 */
let db: PGlite;
let ADMIN: string;
beforeAll(async () => {
  db = await freshDb({ beforeMigrations: SUPABASE_DEFAULT_PRIVILEGES, grantAllToServiceRole: false });
  // Supabase Auth keeps half-finished sign-ins here, with a user id but no foreign key.
  await db.exec("create table auth.flow_state (id uuid primary key default gen_random_uuid(), user_id uuid, provider_access_token text)");
  ADMIN = await user("owner@growx.test");
  await db.query("insert into public.admins (user_id, note) values ($1, 'test admin')", [ADMIN]);
});
afterAll(async () => db.close());

type R = { status: string; [k: string]: unknown };
const rows = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const rpc = async <T = R>(sql: string, p: unknown[] = []) => (await db.query<{ r: T }>(`select ${sql} as r`, p)).rows[0].r;
const num = async (sql: string, p: unknown[] = []) => Number(Object.values((await rows(sql, p))[0])[0]);
const ok = async (r: Promise<R> | R, status: string) => {
  const v = await r;
  expect(v.status, JSON.stringify(v)).toBe(status);
  return v;
};

async function user(email = `${uid()}@users.test`) {
  const id = uid();
  await db.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [id, email]);
  return id;
}
const emailOf = async (u: string) => (await rows<{ email: string }>("select email from auth.users where id = $1", [u]))[0]?.email;
const exists = async (u: string) => (await num("select count(*) from auth.users where id = $1", [u])) === 1;
const check = (u: string, admin = ADMIN) => rpc("public.admin_delete_check($1::uuid, $2::uuid)", [admin, u]);
const del = async (u: string, o: { email?: string | null; reason?: string | null; admin?: string } = {}) =>
  rpc("public.admin_delete_user($1::uuid, $2::uuid, $3, $4)", [o.admin ?? ADMIN, u, o.email === undefined ? await emailOf(u) : o.email, o.reason === undefined ? "user_request" : o.reason]);
const link = (u: string, name: string) => ok(rpc("public.register_x_account($1::uuid, $2)", [u, name]), "linked");
const trial = (u: string) => rpc("public.start_account_trial($1::uuid, 14)", [u]);

// ------------------------------------------------------------------ purchases, through the real billing functions
const PRICE: Record<string, number> = { PRO_MONTHLY: 299, PRO_YEARLY: 1999, PRO_LIFETIME: 5999, PRO_LIFETIME_EARLY: 2999, X_ACCOUNT_SLOT: 99 };
const PLAN: Record<string, string | null> = { PRO_MONTHLY: "PRO_MONTHLY", PRO_YEARLY: "PRO_YEARLY", PRO_LIFETIME: "PRO_LIFETIME", PRO_LIFETIME_EARLY: "PRO_LIFETIME", X_ACCOUNT_SLOT: null };
let seq = 0;
const next = (p: string) => `${p}_${++seq}`;
const apply = async (provider: string, effect: Record<string, unknown>) =>
  (await rpc<{ result: string }>("public.billing_apply($1, $2, 'test', now(), $3::jsonb)", [provider, next("evt"), JSON.stringify(effect)])).result;

/** A crypto order whose one hour window has passed (`open`: still open), with its NOWPayments id. */
async function cryptoOrder(u: string, product: string, o: { open?: boolean } = {}) {
  const days = product === "PRO_MONTHLY" ? 30 : product === "PRO_YEARLY" ? 365 : null;
  const r = await ok(rpc("public.create_checkout_order($1, 'nowpayments', $2, $3, $4, 'USD', 'usdttrc20', $5, 3600)", [u, product, PLAN[product], PRICE[product], days]), "ok");
  const id = r.order_id as string;
  const ref = next("np");
  await db.query("select public.attach_order_ref($1, $2, null)", [id, ref]);
  if (!o.open) await closeWindow(id);
  return { id, ref, product };
}
/** Moves the last change of the matching rows into the past (without the trigger that stamps every change). */
async function aged(table: "payments" | "checkout_orders", interval: string, where: string, p: unknown[]) {
  await db.exec(`alter table public.${table} disable trigger ${table}_touch`);
  await db.query(`update public.${table} set updated_at = now() - interval '${interval}' where ${where}`, p);
  await db.exec(`alter table public.${table} enable trigger ${table}_touch`);
}
const closeWindow = (order: string) => db.query("update public.checkout_orders set reservation_expires_at = now() - interval '1 minute' where id = $1", [order]);
type Order = Awaited<ReturnType<typeof cryptoOrder>>;
const ipn = (o: Order, status: string, received = "0", extra: Record<string, unknown> = {}) =>
  apply("nowpayments", {
    kind: "payment", provider_payment_id: o.ref, order_id: o.id, status, fulfill: status === "succeeded", product: o.product, amount_minor: PRICE[o.product],
    currency: "USD", asset: "usdttrc20", asset_expected: "3.0", asset_received: received, provider_status: status, ...extra,
  });
async function buyCrypto(u: string, product: string) {
  const o = await cryptoOrder(u, product, { open: true });
  expect(await ipn(o, "succeeded", "3.0")).toBe("applied");
  return o;
}
let license = 5000;
/** A card subscription as the Freemius sync records it. */
async function buyCard(u: string, plan: "PRO_MONTHLY" | "PRO_YEARLY", o: { cancel?: boolean; endsIn?: string } = {}) {
  const lic = String(++license);
  await ok(rpc("public.create_checkout_order($1, 'freemius', $2, $2, $3, 'USD', null, null, 3600)", [u, plan, PRICE[plan]]), "ok");
  const b = await ok(rpc("public.freemius_bind_order($1, $2, $3, $4, 'USD')", [lic, await emailOf(u), plan, PRICE[plan]]), "ok");
  expect(await apply("freemius", {
    kind: "payment", order_id: b.order_id, provider_payment_id: lic, product: plan, price_product: plan, amount_minor: PRICE[plan], currency: "USD",
    status: "succeeded", fulfill: true, customer_ref: "77", subscription_ref: lic, provider_status: "freemius:live", sandbox: false,
  })).toBe("applied");
  const end = (await rows<{ t: Date }>("select now() + $1::interval as t", [o.endsIn ?? "20 days"]))[0].t.toISOString();
  expect(await apply("freemius", {
    kind: "subscription_sync", provider_subscription_id: lic, order_id: b.order_id, customer_ref: "77", plan, status: "active", period_end: end, cancel_at_period_end: !!o.cancel,
  })).toBe("applied");
  return { lic, orderId: b.order_id as string };
}
const fund = (u: string, cents: number) =>
  db.query("insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref) values ($1, 'commission', $2, now() - interval '1 second', $3)", [u, cents, next("fund")]);
const TRON = "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8";
const requestPayout = async (u: string) => (await ok(rpc("public.referral_request_withdrawal($1::uuid, 1000, 'tron_usdt', $2)", [u, TRON]), "requested")).id as string;

// ------------------------------------------------------------------ finding leftovers
/** Every row of every table (public and auth) that contains `text` anywhere: { "public.trials": 1 }. */
async function traces(text: string) {
  const out: Record<string, number> = {};
  for (const { t } of await rows<{ t: string }>("select schemaname || '.' || tablename as t from pg_tables where schemaname in ('public', 'auth') order by 1")) {
    const n = await num(`select count(*) from ${t} x where to_jsonb(x)::text ilike '%' || $1 || '%'`, [text]);
    if (n) out[t] = n;
  }
  return out;
}
/** Everything in the database as text, to prove that a refused or failed deletion changed nothing. */
async function snapshot() {
  const out: Record<string, unknown> = {};
  for (const { t } of await rows<{ t: string }>("select schemaname || '.' || tablename as t from pg_tables where schemaname in ('public', 'auth') order by 1"))
    out[t] = (await rows<{ d: string | null }>(`select string_agg(to_jsonb(x)::text, E'\\n' order by to_jsonb(x)::text) as d from ${t} x`))[0].d;
  return out;
}

/** An account that has used everything: at least one row in every table that has a user column. */
async function everythingUser(email: string, x: { trial: string; second: string; typed: string }) {
  const inviter = await user();
  const u = await user(email);
  const s = await addSession(db, u);
  await rpc("public.register_active_session($1::uuid, $2::uuid, 'web', false)", [u, s]);
  await db.query("insert into auth.flow_state (user_id, provider_access_token) values ($1, 'google-token')", [u]);
  await db.query("insert into public.x_profiles (user_id, x_username) values ($1, $2)", [u, x.typed]);
  await ok(trial(u), "started");
  await db.query("select public.referral_apply_code($1::uuid, $2)", [u, await rpc<string>("public.referral_ensure_code($1::uuid)", [inviter])]);
  await link(u, x.trial);
  await link(u, x.second);
  await db.query("select public.record_user_country($1::uuid, 'BD')", [u]);

  // Gifts and admin changes, with an administrator who typed the address into every reason.
  const g = await ok(rpc("public.admin_grant_gift($1::uuid, $2::uuid, '30d', $3)", [ADMIN, u, `for ${email}`]), "granted");
  await rpc("public.admin_revoke_gift($1::uuid, $2::uuid, $3)", [ADMIN, g.gift_id, `asked by ${email}`]);
  await rpc("public.admin_grant_slot_gift($1::uuid, $2::uuid, 2, $3)", [ADMIN, u, `slots for ${email}`]);
  await ok(rpc("public.admin_log_action($1::uuid, $2::uuid, 'change_email', $3, $4::jsonb)", [ADMIN, u, `mail from ${email}`, JSON.stringify({ from: `old.${email}`, to: email })]), "ok");

  // Purchases: a paid month, a paid slot, and checkouts that never brought money.
  const month = await buyCrypto(u, "PRO_MONTHLY");
  const slot = await buyCrypto(u, "X_ACCOUNT_SLOT");
  const unpaid = await cryptoOrder(u, "PRO_YEARLY");
  expect(await ipn(unpaid, "expired")).toBe("applied");
  const opened = await cryptoOrder(u, "PRO_LIFETIME");

  // The affiliate program: a friend who bought, a payout, bonus days, and a referral an administrator canceled.
  const friend = await user();
  const code = await rpc<string>("public.referral_ensure_code($1::uuid)", [u]);
  await rpc("public.referral_apply_code($1::uuid, $2)", [friend, code]);
  await buyCrypto(friend, "PRO_LIFETIME");
  const canceled = await user();
  await rpc("public.referral_apply_code($1::uuid, $2)", [canceled, code]);
  await ok(rpc("public.admin_cancel_referral($1::uuid, $2::uuid, $3)", [ADMIN, canceled, `same person as ${email}`]), "canceled");
  await rpc("public.premium_extend($1::uuid, 7, 'referral_reward', $2)", [u, next("reward")]);
  await fund(u, 1000);
  const payout = await requestPayout(u);
  await ok(rpc("public.referral_cancel_withdrawal($1::uuid, $2::uuid)", [u, payout]), "canceled");
  return { u, inviter, friend, canceled, code, month, slot, unpaid, opened };
}

describe("what is erased and what stays", () => {
  const EMAIL = "erase.me@mailbox.test";
  const X = { trial: "TrialHandle", second: "SecondHandle", typed: "TypedHandle" };
  let d: Awaited<ReturnType<typeof everythingUser>>;
  let result: R;
  let before: { stats: Record<string, unknown>; payments: unknown[]; orders: unknown[] };
  const paymentsOf = (ids: string[]) =>
    rows("select id, product, amount_minor, currency, status, refunded_minor, asset_received, created_at::text, updated_at::text from public.payments where order_id = any($1::uuid[]) order by id", [ids]);
  const ordersOf = (ids: string[]) => rows("select id, product, status, expected_amount_minor, created_at::text, updated_at::text from public.checkout_orders where id = any($1::uuid[]) order by id", [ids]);

  beforeAll(async () => {
    d = await everythingUser(EMAIL, X);
    // The fixture really touches every table that knows about users, so a table added later cannot be forgotten here.
    const userTables = (await rows<{ t: string }>(
      `select distinct 'public.' || table_name as t from information_schema.columns
        where table_schema = 'public' and data_type = 'uuid' and column_name in ('user_id', 'target_user_id', 'referred_user_id', 'referrer_id') order by 1`)).map((r) => r.t);
    const used = Object.keys(await traces(d.u));
    expect(userTables.filter((t) => !used.includes(t) && t !== "public.admins")).toEqual([]);

    // Paid nine days ago: a deletion that stamped these rows would show (invoices read the refund date from there).
    await aged("payments", "9 days", "order_id = any($1::uuid[])", [[d.month.id, d.slot.id]]);
    await aged("checkout_orders", "9 days", "id = any($1::uuid[])", [[d.month.id, d.slot.id]]);
    before = {
      stats: await rpc<Record<string, unknown>>("public.admin_stats($1::uuid)", [ADMIN]),
      payments: await paymentsOf([d.month.id, d.slot.id]),
      orders: await ordersOf([d.month.id, d.slot.id]),
    };
    result = await del(d.u);
  });

  it("answers what it kept", () => {
    expect(result).toEqual({ status: "deleted", payments_kept: 2, orders_kept: 2, trial_kept: true });
  });

  it("the account, its sign-ins and its profile are gone", async () => {
    expect(await exists(d.u)).toBe(false);
    for (const t of ["auth.sessions", "auth.flow_state", "public.active_sessions", "public.x_profiles", "public.x_profile_history", "public.subscriptions", "public.premium_gifts",
      "public.account_slot_gifts", "public.account_slot_grants", "public.premium_extensions", "public.user_countries", "public.x_account_bindings", "public.x_account_binding_events"])
      expect(await num(`select count(*) from ${t} where user_id = $1`, [d.u]), t).toBe(0);
    expect(await num("select count(*) from public.profiles where id = $1", [d.u])).toBe(0);
  });

  it("the email address is nowhere in the database any more, not even in the admin logs", async () => {
    expect(await traces(EMAIL)).toEqual({});
  });

  it("of the X usernames only the one that used the free trial stays, without the account", async () => {
    expect(await traces(X.trial)).toEqual({ "public.trials": 1 });
    expect(await traces(X.second)).toEqual({});
    expect(await traces(X.typed)).toEqual({});
    expect(await rows("select user_id, status from public.trials where x_username_normalized = 'trialhandle'")).toEqual([{ user_id: null, status: "expired" }]);
  });

  it("the old internal id is left only in histories that hold no personal data", async () => {
    expect(Object.keys(await traces(d.u)).sort()).toEqual([
      "public.account_slot_gift_events", "public.admin_actions", "public.balance_ledger", "public.premium_extension_events", "public.premium_gift_events",
      "public.referral_codes", "public.referral_commissions", "public.referral_events", "public.referrals", "public.withdrawal_events", "public.withdrawal_requests",
    ]);
  });

  it("keeps the records of real payments unchanged, only without the account", async () => {
    expect(await paymentsOf([d.month.id, d.slot.id])).toEqual(before.payments);
    expect(await ordersOf([d.month.id, d.slot.id])).toEqual(before.orders);
    expect(await rows("select distinct user_id from public.payments where order_id = any($1::uuid[])", [[d.month.id, d.slot.id]])).toEqual([{ user_id: null }]);
    expect(await rows("select distinct user_id from public.checkout_orders where id = any($1::uuid[])", [[d.month.id, d.slot.id]])).toEqual([{ user_id: null }]);
    const after = await rpc<Record<string, unknown>>("public.admin_stats($1::uuid)", [ADMIN]);
    for (const k of Object.keys(before.stats).filter((k) => /revenue|net/.test(k))) expect(after[k], k).toEqual(before.stats[k]);
    expect(Object.keys(before.stats).some((k) => /revenue|net/.test(k))).toBe(true);
  });

  it("removes checkouts and payment attempts that never brought money", async () => {
    expect(await num("select count(*) from public.checkout_orders where id = any($1::uuid[])", [[d.unpaid.id, d.opened.id]])).toBe(0);
    expect(await num("select count(*) from public.payments where provider_payment_id = any($1)", [[d.unpaid.ref, d.opened.ref]])).toBe(0);
  });

  it("logs the deletion with the administrator and the reason, and nothing about the person", async () => {
    expect(await rows("select admin_id, action, reason, details from public.admin_actions where target_user_id = $1 order by id desc limit 1", [d.u])).toEqual([
      { admin_id: ADMIN, action: "delete_account", reason: "user_request", details: { payments_kept: 2, orders_kept: 2, trial_kept: true } },
    ]);
    // The older entries stay, without the text an administrator typed and without the addresses.
    expect(await rows("select action, reason, details from public.admin_actions where target_user_id = $1 and action = 'change_email'", [d.u])).toEqual([{ action: "change_email", reason: null, details: {} }]);
    expect(await rows("select action, reason from public.premium_gift_events where user_id = $1 order by id", [d.u])).toEqual([{ action: "grant", reason: null }, { action: "revoke", reason: null }]);
    expect(await rows("select action, slots, reason from public.account_slot_gift_events where user_id = $1", [d.u])).toEqual([{ action: "grant", slots: 2, reason: null }]);
  });

  it("other people keep everything: the friend's purchase and the canceled referral's facts", async () => {
    expect(await exists(d.friend)).toBe(true);
    expect(await num("select count(*) from public.payments where user_id = $1 and status = 'succeeded'", [d.friend])).toBe(1);
    expect(await rows("select status, decision_reason from public.referrals where referred_user_id = $1", [d.canceled])).toEqual([{ status: "canceled", decision_reason: null }]);
    expect((await rows<{ detail: Record<string, unknown> }>("select detail from public.referral_events where referred_user_id = $1 and action = 'canceled'", [d.canceled]))[0].detail).toEqual({ days_removed: 0, reversed_minor: 0, was: "pending" });
    expect(await rows("select reason, details from public.admin_actions where target_user_id = $1 and action = 'referral_cancel'", [d.canceled])).toEqual([{ reason: null, details: { referrer_id: d.u, days_removed: 0, reversed_minor: 0 } }]);
  });

  it("nothing went wrong quietly (the referral program writes swallowed errors to referral_issues)", async () => {
    expect(await rows("select context, sqlstate, message from public.referral_issues")).toEqual([]);
  });

  it("the referral code stays taken and leads nowhere", async () => {
    expect(await num("select count(*) from public.referral_codes where code = $1", [d.code])).toBe(1);
    expect((await rpc("public.referral_lookup($1)", [d.code])).status).not.toBe("ok");
    const late = await user();
    expect((await rpc("public.referral_apply_code($1::uuid, $2)", [late, d.code])).status).not.toBe("attached");
  });
});

describe("after the deletion", () => {
  it("the same X account cannot get a second free trial, and its name is free to link again", async () => {
    const u = await user();
    await ok(trial(u), "started");
    await link(u, "OnceOnly");
    await ok(del(u), "deleted");
    const back = await user();
    await ok(trial(back), "started");
    await link(back, "onceonly");
    expect(await rows("select status, revoked_reason from public.trials where user_id = $1", [back])).toEqual([{ status: "revoked", revoked_reason: "x_account_trial_used" }]);
  });

  it("the X account of that free trial does not count as a new friend for a referral either", async () => {
    const u = await user();
    await ok(trial(u), "started");
    await link(u, "NotNewHere");
    await ok(del(u), "deleted");
    const inviter = await user();
    const back = await user();
    await rpc("public.referral_apply_code($1::uuid, $2)", [back, await rpc<string>("public.referral_ensure_code($1::uuid)", [inviter])]);
    await link(back, "notnewhere");
    expect(await rpc("public.referral_verify($1::uuid)", [back])).toEqual({ status: "rejected" });
  });

  it("a trial that never had an X account is simply deleted", async () => {
    const u = await user();
    await ok(trial(u), "started");
    const total = await num("select count(*) from public.trials");
    expect(await del(u)).toEqual({ status: "deleted", payments_kept: 0, orders_kept: 0, trial_kept: false });
    expect(await num("select count(*) from public.trials")).toBe(total - 1);
  });

  it("a kept trial does not count as a running trial", async () => {
    const running = async () => (await rpc<Record<string, number>>("public.admin_stats($1::uuid)", [ADMIN])).trials_active;
    const start = await running();
    const u = await user();
    await ok(trial(u), "started");
    await link(u, "CountMeOut");
    expect(await running()).toBe(start + 1);
    await ok(del(u), "deleted");
    expect(await running()).toBe(start);
  });

  it("the same address can sign up again as a new account that sees nothing of the old one", async () => {
    const u = await user("back.again@mailbox.test");
    await buyCrypto(u, "PRO_LIFETIME");
    await ok(del(u), "deleted");
    const again = await user("back.again@mailbox.test");
    await asRole(db, "authenticated", again, async () => {
      for (const t of ["payments", "checkout_orders", "subscriptions", "trials"]) expect((await db.query(`select 1 from public.${t}`)).rows, t).toHaveLength(0);
    });
  });

  it("a token the deleted person still has reads nothing and cannot bring the account back", async () => {
    const u = await user();
    await buyCrypto(u, "PRO_LIFETIME");
    await ok(del(u), "deleted");
    await asRole(db, "authenticated", u, async () => {
      for (const t of ["profiles", "payments", "checkout_orders", "subscriptions", "trials"]) expect((await db.query(`select 1 from public.${t}`)).rows, t).toHaveLength(0);
      await db.query("select public.ensure_my_profile()").catch(() => undefined);
    });
    expect(await num("select count(*) from public.profiles where id = $1", [u])).toBe(0);
  });

  it("late messages about the kept payment never fail: a crypto update is ignored, a refund is recorded", async () => {
    const u = await user();
    const o = await buyCrypto(u, "PRO_MONTHLY");
    await ok(del(u), "deleted");
    expect(await ipn(o, "succeeded", "3.0")).toBe("unlinked");
    expect(await apply("nowpayments", { kind: "adjustment", provider_payment_id: o.ref, adjustment_id: next("adj"), action: "refund", adj_type: "full", status: "approved", amount_minor: 299 })).toBe("applied");
    expect(await rows("select status, refunded_minor, user_id, updated_at > now() - interval '1 minute' as touched from public.payments where provider_payment_id = $1", [o.ref])).toEqual([{ status: "refunded", refunded_minor: 299, user_id: null, touched: true }]);
  });

  it("a card license of a deleted account is still found by its order, without an account", async () => {
    const u = await user();
    const c = await buyCard(u, "PRO_YEARLY", { cancel: true });
    const email = await emailOf(u);
    await ok(del(u), "deleted");
    expect(await rpc("public.freemius_bind_order($1, $2, 'PRO_YEARLY', 1999, 'USD')", [c.lic, email])).toEqual({ status: "ok", order_id: c.orderId, user_id: null, bound: "existing" });
    // Freemius refunds it later: the kept payment shows it, although the subscription is gone.
    expect(await apply("freemius", { kind: "adjustment", provider_payment_id: c.lic, adjustment_id: next("fs"), subscription_ref: c.lic, action: "refund", adj_type: "full", status: "approved", amount_minor: 1999 })).toBe("applied");
    expect(await rows("select status, refunded_minor, user_id from public.payments where provider_payment_id = $1", [c.lic])).toEqual([{ status: "refunded", refunded_minor: 1999, user_id: null }]);
  });

  it("commission a friend already brought stays with the person who invited them", async () => {
    const inviter = await user();
    const friend = await user();
    await rpc("public.referral_apply_code($1::uuid, $2)", [friend, await rpc<string>("public.referral_ensure_code($1::uuid)", [inviter])]);
    await buyCrypto(friend, "PRO_LIFETIME");
    const pending = async () => (await rpc<{ pending_minor: number }>("public.referral_balance_of($1::uuid)", [inviter])).pending_minor;
    expect(await pending()).toBe(599);
    await ok(del(friend), "deleted");
    expect(await pending()).toBe(599);
  });

  it("nobody earns from a friend whose inviter was deleted", async () => {
    const inviter = await user();
    const friend = await user();
    await rpc("public.referral_apply_code($1::uuid, $2)", [friend, await rpc<string>("public.referral_ensure_code($1::uuid)", [inviter])]);
    await ok(del(inviter), "deleted");
    await buyCrypto(friend, "PRO_LIFETIME");
    expect(await num("select count(*) from public.referral_commissions where referrer_id = $1", [inviter])).toBe(0);
  });

  it("an early bird sale still counts as sold", async () => {
    const u = await user();
    const o = await buyCrypto(u, "PRO_LIFETIME_EARLY");
    const sold = await num("select count(*) from public.early_adopter_slots");
    expect(sold).toBeGreaterThan(0);
    await ok(del(u), "deleted");
    expect(await num("select count(*) from public.early_adopter_slots")).toBe(sold);
    expect(await num("select count(*) from public.early_adopter_slots s join public.payments p on p.id = s.payment_id where p.provider_payment_id = $1", [o.ref])).toBe(1);
  });

  it("money that arrived but was not enough, and orders to refund, are kept", async () => {
    const u = await user();
    const part = await cryptoOrder(u, "PRO_MONTHLY");
    expect(await ipn(part, "partially_paid", "1.5")).toBe("applied");
    // Partly paid counts as money even when the provider did not say how much.
    const silent = await cryptoOrder(u, "PRO_LIFETIME");
    expect(await ipn(silent, "partially_paid", "0")).toBe("applied");
    await aged("payments", "3 days", "provider_payment_id = any($1)", [[part.ref, silent.ref]]);
    const refund = await cryptoOrder(u, "PRO_YEARLY");
    await db.query("update public.checkout_orders set status = 'refund_required' where id = $1", [refund.id]);
    // An expired attempt that did receive something is money too.
    const late = await cryptoOrder(u, "X_ACCOUNT_SLOT");
    expect(await ipn(late, "expired", "0.00040")).toBe("applied");
    expect(await del(u)).toEqual({ status: "deleted", payments_kept: 3, orders_kept: 4, trial_kept: false });
    expect(await num("select count(*) from public.payments where provider_payment_id = any($1) and user_id is null", [[part.ref, silent.ref, late.ref]])).toBe(3);
    expect(await num("select count(*) from public.checkout_orders where id = any($1::uuid[]) and user_id is null", [[part.id, silent.id, refund.id, late.id]])).toBe(4);
  });
});

describe("when it refuses (nothing changes)", () => {
  /** Runs `fn` and expects its answer, with the whole database unchanged. */
  const refused = async (fn: () => Promise<R>, answer: R) => {
    const s = await snapshot();
    expect(await fn()).toEqual(answer);
    expect(await snapshot()).toEqual(s);
  };

  it("only an administrator can run it, and only through the website's server", async () => {
    const u = await user();
    const other = await user();
    await expect(del(u, { admin: other })).rejects.toThrow(/not_admin/);
    await expect(del(u, { admin: other, reason: "not a reason" })).rejects.toThrow(/not_admin/);
    await expect(check(u, other)).rejects.toThrow(/not_admin/);
    await expect(rpc("public.admin_delete_user(null, $1::uuid, 'x', 'user_request')", [u])).rejects.toThrow(/not_admin/);
    for (const [role, sub] of [["authenticated", ADMIN], ["anon", null]] as const) {
      await asRole(db, role, sub, async () => {
        await expect(db.query("select public.admin_delete_user($1::uuid, $2::uuid, 'x', 'user_request')", [ADMIN, u])).rejects.toThrow(/permission denied/);
        await expect(db.query("select public.admin_delete_check($1::uuid, $2::uuid)", [ADMIN, u])).rejects.toThrow(/permission denied/);
      });
    }
    const email = await emailOf(u);
    await asRole(db, "service_role", null, async () => {
      expect(await check(u)).toEqual({ status: "ok", blocks: [] });
      await ok(rpc("public.admin_delete_user($1::uuid, $2::uuid, $3, 'user_request')", [ADMIN, u, email]), "deleted");
    });
    expect(await exists(u)).toBe(false);
  });

  it("needs the account's exact email address (capitals and spaces around it do not matter)", async () => {
    const u = await user("Exact.Match@mailbox.test");
    for (const email of ["other@mailbox.test", "", null, "exact.match@mailbox", u]) await refused(() => del(u, { email }), { status: "email_mismatch" });
    await ok(del(u, { email: "  exact.MATCH@mailbox.test " }), "deleted");
  });

  it("an account without an email address is confirmed with its user id", async () => {
    const u = uid();
    await db.query("insert into auth.users (id) values ($1)", [u]);
    await refused(() => del(u, { email: "" }), { status: "email_mismatch" });
    await refused(() => del(u, { email: null }), { status: "email_mismatch" });
    await ok(del(u, { email: u.toUpperCase() }), "deleted");
  });

  it("takes only the fixed reasons, so no personal text lands in the log", async () => {
    const u = await user();
    for (const reason of ["asked by bob@example.com", "", null]) await refused(() => del(u, { reason }), { status: "reason_required" });
    for (const reason of ["user_request", "duplicate", "abuse"]) await ok(del(await user(), { reason }), "deleted");
  });

  it("unknown accounts, and a second click on the same account", async () => {
    await refused(() => del("00000000-0000-4000-8000-0000000fffff", { email: "x@y.z" }), { status: "user_not_found" });
    expect(await check("00000000-0000-4000-8000-0000000fffff")).toEqual({ status: "user_not_found" });
    const u = await user();
    const email = await emailOf(u);
    await ok(del(u), "deleted");
    await refused(() => del(u, { email }), { status: "user_not_found" });
  });

  it("never the administrator's own account, or another administrator", async () => {
    await refused(() => del(ADMIN), { status: "blocked", blocks: ["self"] });
    const other = await user();
    await db.query("insert into public.admins (user_id, note) values ($1, 'second')", [other]);
    expect(await check(other)).toEqual({ status: "ok", blocks: ["target_is_admin"] });
    await refused(() => del(other), { status: "blocked", blocks: ["target_is_admin"] });
    await db.query("delete from public.admins where user_id = $1", [other]);
    await ok(del(other), "deleted");
  });

  it("a card plan that still renews: Freemius would keep charging, so it must be canceled there first", async () => {
    const u = await user();
    const c = await buyCard(u, "PRO_MONTHLY");
    expect(await check(u)).toEqual({ status: "ok", blocks: ["card_renews"] });
    await refused(() => del(u), { status: "blocked", blocks: ["card_renews"] });
    // Canceled in Freemius: the paid time still runs, but nothing is charged any more.
    await db.query("update public.subscriptions set cancel_at_period_end = true where provider_subscription_id = $1", [c.lic]);
    expect(await check(u)).toEqual({ status: "ok", blocks: [] });
    await ok(del(u), "deleted");
  });

  it("card plans that ended, were refunded, or are lifetime do not block; nor does crypto, which never renews", async () => {
    const ended = await user();
    await buyCard(ended, "PRO_YEARLY", { endsIn: "-31 days" });
    const refunded = await user();
    const r = await buyCard(refunded, "PRO_MONTHLY");
    await db.query("update public.subscriptions set access_revoked_at = now(), revoked_reason = 'refund' where provider_subscription_id = $1", [r.lic]);
    const crypto = await user();
    await buyCrypto(crypto, "PRO_YEARLY");
    for (const u of [ended, refunded, crypto]) {
      expect(await check(u)).toEqual({ status: "ok", blocks: [] });
      await ok(del(u), "deleted");
    }
    // A failed renewal is retried for a while, so a plan that ended a few days ago still blocks.
    const retrying = await user();
    await buyCard(retrying, "PRO_YEARLY", { endsIn: "-3 days" });
    expect(await check(retrying)).toEqual({ status: "ok", blocks: ["card_renews"] });
  });

  it("an open payout request is finished or rejected first", async () => {
    const u = await user();
    await fund(u, 1000);
    const w = await requestPayout(u);
    expect(await check(u)).toEqual({ status: "ok", blocks: ["payout_open"] });
    await refused(() => del(u), { status: "blocked", blocks: ["payout_open"] });
    await ok(rpc("public.admin_reject_withdrawal($1::uuid, $2::uuid, 'account closes', 'pending')", [ADMIN, w]), "rejected");
    await ok(del(u), "deleted");
    expect(await num("select count(*) from public.withdrawal_requests where user_id = $1", [u])).toBe(1);
  });

  it("a checkout that is open right now, or crypto that is on its way", async () => {
    const u = await user();
    const o = await cryptoOrder(u, "PRO_MONTHLY", { open: true });
    expect(await check(u)).toEqual({ status: "ok", blocks: ["payment_open"] });
    await refused(() => del(u), { status: "blocked", blocks: ["payment_open"] });
    await closeWindow(o.id);
    expect(await check(u)).toEqual({ status: "ok", blocks: [] });
    for (const [status, received] of [["confirming", "3.0"], ["partially_paid", "1.0"]]) {
      expect(await ipn(o, status, received)).toBe("applied");
      expect(await check(u)).toEqual({ status: "ok", blocks: ["payment_open"] });
    }
    // A message that never came must not block the account for ever.
    await aged("payments", "25 hours", "provider_payment_id = $1", [o.ref]);
    expect(await check(u)).toEqual({ status: "ok", blocks: [] });
    await ok(del(u), "deleted");
  });

  it("names every reason at once", async () => {
    const u = await user();
    await buyCard(u, "PRO_YEARLY");
    await fund(u, 1000);
    await requestPayout(u);
    await cryptoOrder(u, "X_ACCOUNT_SLOT", { open: true });
    await refused(() => del(u), { status: "blocked", blocks: ["card_renews", "payout_open", "payment_open"] });
  });

  it("an error half way undoes everything", async () => {
    const d = await everythingUser("half.way@mailbox.test", { trial: "HalfTrial", second: "HalfSecond", typed: "HalfTyped" });
    await db.exec(`create function public.test_boom() returns trigger language plpgsql as $$ begin raise exception 'boom'; end $$;
      create trigger test_boom before delete on public.user_countries for each row execute function public.test_boom();`);
    const s = await snapshot();
    await expect(del(d.u)).rejects.toThrow(/boom/);
    expect(await snapshot()).toEqual(s);
    await db.exec("drop trigger test_boom on public.user_countries; drop function public.test_boom();");
    await ok(del(d.u), "deleted");
  });
});

describe("the rules that stay", () => {
  it("payments, orders and trials still need a real account when they are made", async () => {
    await expect(db.query("insert into public.payments (user_id, provider, provider_payment_id, product, amount_minor, currency, status) values (null, 'nowpayments', 'no_user', 'PRO_MONTHLY', 299, 'USD', 'pending')")).rejects.toThrow(/user_id/);
    await expect(db.query("select public.create_checkout_order(null, 'nowpayments', 'PRO_LIFETIME', 'PRO_LIFETIME', 5999, 'USD', 'usdttrc20', null, 3600)")).rejects.toThrow(/user_id/);
    await expect(db.query("insert into public.trials (user_id, expires_at) values (null, now() + interval '14 days')")).rejects.toThrow(/user_id/);
  });

  it("an account that opened a checkout or paid can only be deleted this way: the Supabase dashboard's delete stays refused", async () => {
    const paid = await user();
    await buyCrypto(paid, "PRO_MONTHLY");
    const opened = await user();
    await cryptoOrder(opened, "PRO_YEARLY");
    for (const u of [paid, opened]) {
      await expect(db.query("delete from auth.users where id = $1", [u])).rejects.toThrow(/foreign key/);
      expect(await num("select count(*) from public.checkout_orders where user_id = $1", [u])).toBe(1);
      await ok(del(u), "deleted");
    }
  });

  it("an order or payment still gets a new time stamp when it changes", async () => {
    const o = await buyCrypto(await user(), "PRO_MONTHLY");
    const fresh = (t: string) => num(`select count(*) from public.${t} where ${t === "payments" ? "order_id" : "id"} = $1 and updated_at > now() - interval '1 minute'`, [o.id]);
    for (const t of ["payments", "checkout_orders"] as const) {
      await aged(t, "9 days", `${t === "payments" ? "order_id" : "id"} = $1`, [o.id]);
      expect(await fresh(t), t).toBe(0);
    }
    await db.query("update public.payments set status = 'refunded' where order_id = $1", [o.id]);
    await db.query("update public.checkout_orders set status = 'refund_required' where id = $1", [o.id]);
    for (const t of ["payments", "checkout_orders"]) expect(await fresh(t), t).toBe(1);
  });

  it("the logs stay append-only: for everyone, for every other account, for every other column, and for money", async () => {
    const a = await user();
    const b = await user();
    for (const u of [a, b]) {
      await rpc("public.admin_log_action($1::uuid, $2::uuid, 'suspend', 'because', '{}'::jsonb)", [ADMIN, u]);
      await link(u, next("logx"));
      await fund(u, 1000);
      await ok(rpc("public.admin_reject_withdrawal($1::uuid, $2::uuid, 'wrong network', 'pending')", [ADMIN, await requestPayout(u)]), "rejected");
      await rpc("public.premium_extend($1::uuid, 7, 'referral_reward', $2)", [u, next("reward")]);
    }
    const refuse = (sql: string, p: unknown[]) => expect(db.query(sql, p), sql).rejects.toThrow(/append_only|append-only/);
    // Without the erase flag nothing can be changed.
    await refuse("update public.admin_actions set reason = null where target_user_id = $1", [a]);
    await refuse("delete from public.x_account_binding_events where user_id = $1", [a]);
    await db.query("select set_config('growx.erase_user', $1, false)", [a]);
    try {
      await refuse("update public.admin_actions set reason = null where target_user_id = $1", [b]);
      await refuse("update public.admin_actions set reason = null, action = 'unsuspend' where target_user_id = $1", [a]);
      await refuse("update public.admin_actions set reason = null, admin_id = $1 where target_user_id = $1", [a]);
      // Text can only be taken away, never written.
      await refuse("update public.admin_actions set reason = 'something nicer' where target_user_id = $1", [a]);
      await refuse("update public.admin_actions set reason = null, details = '{\"added\": 1}'::jsonb where target_user_id = $1", [a]);
      await refuse("delete from public.admin_actions where target_user_id = $1", [a]);
      await refuse("delete from public.x_account_binding_events where user_id = $1", [b]);
      await refuse("update public.x_account_binding_events set username = 'x' where user_id = $1", [a]);
      await refuse("update public.balance_ledger set amount_minor = 1 where user_id = $1", [a]);
      await refuse("delete from public.balance_ledger where user_id = $1", [a]);
      await refuse("update public.withdrawal_events set reason = null where user_id = $1 and action = 'rejected'", [a]);
      await refuse("update public.premium_extension_events set days = 1 where user_id = $1", [a]);
    } finally {
      await db.query("select set_config('growx.erase_user', '', false)");
    }
    // The flag ends with the function that sets it, not only with the transaction.
    const email = await emailOf(a);
    await db.transaction(async (tx) => {
      expect((await tx.query<{ r: R }>("select public.admin_delete_user($1::uuid, $2::uuid, $3, 'user_request') as r", [ADMIN, a, email])).rows[0].r.status).toBe("deleted");
      await expect(tx.query("update public.admin_actions set reason = null where target_user_id = $1", [a])).rejects.toThrow(/append_only/);
      await tx.rollback();
    });
    await ok(del(a), "deleted");
    await refuse("update public.admin_actions set reason = null where target_user_id = $1", [a]);
  });

  it("works where Supabase Auth has no flow_state table", async () => {
    await db.exec("alter table auth.flow_state rename to flow_state_away");
    try {
      await ok(del(await user()), "deleted");
    } finally {
      await db.exec("alter table auth.flow_state_away rename to flow_state");
    }
  });
});
