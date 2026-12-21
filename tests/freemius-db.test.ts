import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addUser, asRole, freshDb } from "./helpers/pg";

/**
 * Freemius (card) as a third billing provider, on the REAL migrations (PGlite): orders, binding a Freemius license to
 * its order, fulfilment through billing_apply (lifetime, early bird, slots), card subscriptions (renew, cancel at period
 * end, expiry, plan change), refunds and chargebacks. See supabase/migrations/*_freemius_provider.sql.
 */
let db: PGlite;
beforeAll(async () => {
  db = await freshDb();
});
afterAll(async () => db.close());

type R = { status: string; code?: string; order_id?: string; user_id?: string; bound?: string };
let evt = 0;
const eid = () => `fs_evt_${++evt}`;
const rows = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const emailOf = async (u: string) => (await rows<{ email: string }>("select email from auth.users where id = $1", [u]))[0].email;

const AMOUNT: Record<string, number> = { PRO_MONTHLY: 299, PRO_YEARLY: 1499, PRO_LIFETIME: 5999, PRO_LIFETIME_EARLY: 2999, X_ACCOUNT_SLOT: 99 };
const PLAN: Record<string, string | null> = { PRO_MONTHLY: "PRO_MONTHLY", PRO_YEARLY: "PRO_YEARLY", PRO_LIFETIME: "PRO_LIFETIME", PRO_LIFETIME_EARLY: "PRO_LIFETIME", X_ACCOUNT_SLOT: null };

async function order(user: string, product: string, provider = "freemius", ttl = 3600): Promise<R> {
  return (await db.query<{ r: R }>("select public.create_checkout_order($1,$2,$3,$4,$5,'USD',null,$6,$7) as r", [
    user, provider, product, PLAN[product], AMOUNT[product], provider === "nowpayments" && PLAN[product] && product !== "PRO_LIFETIME" && product !== "PRO_LIFETIME_EARLY" ? (product === "PRO_YEARLY" ? 365 : 30) : null, ttl,
  ])).rows[0].r;
}
const bind = async (license: string, email: string, product: string) =>
  (await db.query<{ r: R }>("select public.freemius_bind_order($1, $2, $3, $4, 'USD') as r", [license, email, product, AMOUNT[product]])).rows[0].r;
async function apply(effect: Record<string, unknown>, occurredAt: string | null = null, id = eid()) {
  return (await db.query<{ r: { result: string } }>("select public.billing_apply('freemius',$1,'test',$2::timestamptz,$3::jsonb) as r", [id, occurredAt, JSON.stringify(effect)])).rows[0].r.result;
}
const paid = (orderId: string, license: string, product: string, extra: Record<string, unknown> = {}) => ({
  kind: "payment", order_id: orderId, provider_payment_id: license, product, price_product: product, amount_minor: AMOUNT[product],
  currency: "USD", status: "succeeded", fulfill: true, provider_status: "freemius:sandbox", customer_ref: "fs_user_1", ...extra,
});
const sync = (orderId: string, license: string, plan: string, periodEnd: string, extra: Record<string, unknown> = {}) => ({
  kind: "subscription_sync", provider_subscription_id: license, order_id: orderId, plan, status: "active", period_end: periodEnd,
  cancel_at_period_end: false, customer_ref: "fs_user_1", ...extra,
});
const days = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const subsOf = (u: string) => rows<{ plan: string; status: string; provider: string; current_period_end: string | null; cancel_at_period_end: boolean; access_revoked_at: string | null; revoked_reason: string | null }>(
  "select plan, status, provider, current_period_end, cancel_at_period_end, access_revoked_at, revoked_reason from public.subscriptions where user_id = $1 order by created_at", [u]);
const orderStatus = async (id: string) => (await rows<{ status: string }>("select status from public.checkout_orders where id = $1", [id]))[0].status;
const allowed = async (u: string) => (await rows<{ n: number }>("select public.x_account_allowed_slots($1) as n", [u]))[0].n;

/** A complete card purchase, as the server performs it: order, bind the license, apply the verified payment. */
async function buy(user: string, product: string, license: string) {
  const o = await order(user, product);
  expect(o.status, product).toBe("ok");
  const b = await bind(license, await emailOf(user), product);
  expect(b).toMatchObject({ status: "ok", order_id: o.order_id, bound: "open_order" });
  return { orderId: o.order_id!, result: await apply(paid(o.order_id!, license, product)) };
}

describe("card orders", () => {
  it("every product can be ordered with provider 'freemius' (slots too)", async () => {
    const u = await addUser(db);
    for (const p of ["PRO_MONTHLY", "PRO_YEARLY", "PRO_LIFETIME", "X_ACCOUNT_SLOT"]) expect((await order(u, p)).status, p).toBe("ok");
    expect(await rows("select provider from public.checkout_orders where user_id = $1 and provider <> 'freemius'", [u])).toHaveLength(0);
  });

  it("one renewing card subscription at a time; crypto prepaid time stays independent", async () => {
    const u = await addUser(db);
    const { orderId } = await buy(u, "PRO_MONTHLY", "lic_sub_1");
    expect(await apply(sync(orderId, "lic_sub_1", "PRO_MONTHLY", days(30)), days(0))).toBe("applied");
    expect(await order(u, "PRO_YEARLY")).toEqual({ status: "error", code: "already_subscribed" });
    expect((await order(u, "PRO_YEARLY", "nowpayments")).status).toBe("ok");
    // once that subscription has ended, a new card subscription can be bought
    await db.query("update public.subscriptions set current_period_end = now() - interval '1 day' where user_id = $1 and provider = 'freemius'", [u]);
    expect((await order(u, "PRO_YEARLY")).status).toBe("ok");
  });
});

describe("binding a Freemius license to its order", () => {
  it("binds the buyer's oldest open order once; later calls return the same order", async () => {
    const u = await addUser(db);
    const a = await order(u, "PRO_LIFETIME");
    const email = await emailOf(u);
    expect(await bind("lic_b1", email.toUpperCase(), "PRO_LIFETIME")).toMatchObject({ status: "ok", order_id: a.order_id, user_id: u, bound: "open_order" });
    expect(await bind("lic_b1", "someone-else@example.com", "PRO_LIFETIME")).toMatchObject({ status: "ok", order_id: a.order_id, bound: "existing" });
    expect((await rows<{ provider_ref: string; status: string }>("select provider_ref, status from public.checkout_orders where id = $1", [a.order_id]))[0]).toEqual({ provider_ref: "lic_b1", status: "pending" });
  });

  it("without an open order it records one (so a paid purchase is never lost)", async () => {
    const u = await addUser(db);
    const b = await bind("lic_b2", await emailOf(u), "PRO_LIFETIME");
    expect(b).toMatchObject({ status: "ok", user_id: u, bound: "new_order" });
    expect(await apply(paid(b.order_id!, "lic_b2", "PRO_LIFETIME"))).toBe("applied");
    expect(await subsOf(u)).toMatchObject([{ plan: "PRO_LIFETIME", status: "active", provider: "freemius" }]);
  });

  it("refuses unknown buyers and bad input", async () => {
    expect(await bind("lic_b3", "nobody@example.com", "PRO_LIFETIME")).toEqual({ status: "error", code: "user_not_found" });
    expect(await bind("", "x@example.com", "PRO_LIFETIME")).toEqual({ status: "error", code: "invalid_request" });
    expect((await db.query<{ r: R }>("select public.freemius_bind_order('lic_b4', 'x@example.com', 'PRO_FOREVER', 100, 'USD') as r")).rows[0].r).toEqual({ status: "error", code: "invalid_request" });
  });

  it("only the service role can bind", async () => {
    const u = await addUser(db);
    for (const role of ["anon", "authenticated"] as const) {
      await expect(asRole(db, role, u, () => db.query("select public.freemius_bind_order('lic_x', 'x@example.com', 'PRO_LIFETIME', 5999, 'USD')"))).rejects.toThrow(/permission denied/);
    }
  });
});

describe("fulfilment", () => {
  it("lifetime: one active lifetime subscription; replays never grant twice", async () => {
    const u = await addUser(db);
    const { orderId, result } = await buy(u, "PRO_LIFETIME", "lic_l1");
    expect(result).toBe("applied");
    expect(await orderStatus(orderId)).toBe("fulfilled");
    expect(await apply(paid(orderId, "lic_l1", "PRO_LIFETIME"))).toBe("duplicate_fulfillment");
    expect(await subsOf(u)).toMatchObject([{ plan: "PRO_LIFETIME", status: "active", provider: "freemius", current_period_end: null }]);
  });

  it("validates the product and currency against the order, and flags a mismatch for a refund", async () => {
    const u = await addUser(db);
    const o = await order(u, "PRO_LIFETIME");
    await bind("lic_v1", await emailOf(u), "PRO_LIFETIME");
    expect(await apply(paid(o.order_id!, "lic_v1", "PRO_LIFETIME", { price_product: "X_ACCOUNT_SLOT" }))).toBe("rejected:order_validation_failed");
    expect(await orderStatus(o.order_id!)).toBe("refund_required");
    const v = await addUser(db);
    const o2 = await order(v, "PRO_LIFETIME");
    await bind("lic_v2", await emailOf(v), "PRO_LIFETIME");
    expect(await apply(paid(o2.order_id!, "lic_v2", "PRO_LIFETIME", { currency: "EUR" }))).toBe("rejected:order_validation_failed");
    expect(await subsOf(u)).toHaveLength(0);
    expect(await subsOf(v)).toHaveLength(0);
  });

  it("slots: a card slot counts toward the 10 slot limit together with crypto slots", async () => {
    const u = await addUser(db);
    for (let i = 0; i < 9; i++) expect((await buy(u, "X_ACCOUNT_SLOT", `lic_s${i}`)).result).toBe("applied");
    expect(await allowed(u)).toBe(11);
    const tenth = await order(u, "X_ACCOUNT_SLOT", "nowpayments");
    expect(tenth.status).toBe("ok"); // crypto order open: 9 paid + 1 open
    expect(await order(u, "X_ACCOUNT_SLOT")).toEqual({ status: "error", code: "slot_limit_reached" });
  });

  it("slots: a paid card slot is granted even past the limit when it arrives without an order (honour the payment)", async () => {
    const u = await addUser(db);
    for (let i = 0; i < 10; i++) await buy(u, "X_ACCOUNT_SLOT", `lic_p${i}`);
    const b = await bind("lic_p10", await emailOf(u), "X_ACCOUNT_SLOT");
    expect(b.bound).toBe("new_order");
    expect(await apply(paid(b.order_id!, "lic_p10", "X_ACCOUNT_SLOT"))).toBe("applied");
    expect(await allowed(u)).toBe(13);
  });

  it("early bird: card and crypto share one count; a card sale claims a spot", async () => {
    await db.query("update public.early_bird_settings set enabled = true, sales_cap = (select count(*) from public.early_adopter_slots) + 2");
    const [a, b, c] = [await addUser(db), await addUser(db), await addUser(db)];
    expect((await order(a, "PRO_LIFETIME_EARLY", "nowpayments")).status).toBe("ok"); // crypto reservation
    const card = await buy(b, "PRO_LIFETIME_EARLY", "lic_e1"); // card sale
    expect(card.result).toBe("applied");
    expect(await subsOf(b)).toMatchObject([{ plan: "PRO_LIFETIME", status: "active", provider: "freemius" }]);
    expect(await rows("select 1 from public.early_adopter_slots s join public.payments p on p.id = s.payment_id where p.provider_payment_id = 'lic_e1'")).toHaveLength(1);
    expect(await order(c, "PRO_LIFETIME_EARLY")).toEqual({ status: "error", code: "early_unavailable" }); // 1 sold + 1 reserved = cap
  });

  it("early bird bought without an order after the spots are gone: refund required, no lifetime", async () => {
    await db.query("update public.early_bird_settings set enabled = true, sales_cap = (select count(*) from public.early_adopter_slots)");
    const u = await addUser(db);
    const b = await bind("lic_e2", await emailOf(u), "PRO_LIFETIME_EARLY");
    expect(await apply(paid(b.order_id!, "lic_e2", "PRO_LIFETIME_EARLY"))).toBe("refund_required:early_adopter_unavailable");
    expect(await subsOf(u)).toHaveLength(0);
    expect(await orderStatus(b.order_id!)).toBe("refund_required");
  });
});

describe("card subscriptions", () => {
  it("first sync creates the subscription; renewals extend it; a canceled renewal keeps access until the period end; expiry ends it", async () => {
    const u = await addUser(db);
    const { orderId, result } = await buy(u, "PRO_MONTHLY", "lic_m1");
    expect(result).toBe("applied");
    expect(await subsOf(u)).toHaveLength(0); // the payment alone grants nothing for a subscription
    expect(await orderStatus(orderId)).toBe("pending");

    const t0 = Date.now();
    const at = (s: number) => new Date(t0 + s * 1000).toISOString();
    expect(await apply(sync(orderId, "lic_m1", "PRO_MONTHLY", days(30)), at(1))).toBe("applied");
    expect(await orderStatus(orderId)).toBe("fulfilled");
    expect(await subsOf(u)).toMatchObject([{ plan: "PRO_MONTHLY", status: "active", provider: "freemius", cancel_at_period_end: false }]);

    expect(await apply(sync(orderId, "lic_m1", "PRO_MONTHLY", days(60)), at(2))).toBe("applied");
    expect(Date.parse((await subsOf(u))[0].current_period_end!)).toBeGreaterThan(Date.now() + 59 * 86_400_000);

    expect(await apply(sync(orderId, "lic_m1", "PRO_MONTHLY", days(60), { cancel_at_period_end: true }), at(3))).toBe("applied");
    expect(await subsOf(u)).toMatchObject([{ status: "active", cancel_at_period_end: true }]);

    expect(await apply(sync(orderId, "lic_m1", "PRO_MONTHLY", days(60)), at(2))).toBe("stale"); // older than applied state
    expect(await apply(sync(orderId, "lic_m1", "PRO_MONTHLY", days(-1), { status: "canceled", cancel_at_period_end: true }), at(4))).toBe("applied");
    expect(await subsOf(u)).toMatchObject([{ status: "canceled" }]);
  });

  it("a plan change (monthly to yearly) updates the plan of the same subscription", async () => {
    const u = await addUser(db);
    const { orderId } = await buy(u, "PRO_MONTHLY", "lic_m2");
    const t0 = Date.now();
    expect(await apply(sync(orderId, "lic_m2", "PRO_MONTHLY", days(30)), new Date(t0 + 1000).toISOString())).toBe("applied");
    expect(await apply(sync(orderId, "lic_m2", "PRO_YEARLY", days(365)), new Date(t0 + 2000).toISOString())).toBe("applied");
    expect(await subsOf(u)).toMatchObject([{ plan: "PRO_YEARLY", status: "active" }]);
  });
});

describe("refunds and chargebacks", () => {
  const adj = (license: string, action: string, id: string, amount: number, extra: Record<string, unknown> = {}) => ({
    kind: "adjustment", provider_payment_id: license, adjustment_id: id, action, adj_type: "full", status: "approved", amount_minor: amount, ...extra,
  });

  it("a full refund revokes a card lifetime; applied once", async () => {
    const u = await addUser(db);
    await buy(u, "PRO_LIFETIME", "lic_r1");
    expect(await apply(adj("lic_r1", "refund", "fs:pay_1", 5999))).toBe("applied");
    expect(await apply(adj("lic_r1", "refund", "fs:pay_1", 5999))).toBe("duplicate_adjustment");
    expect(await subsOf(u)).toMatchObject([{ status: "refunded", revoked_reason: "refund" }]);
  });

  it("a refund on a card subscription revokes it through the subscription reference", async () => {
    const u = await addUser(db);
    const { orderId } = await buy(u, "PRO_YEARLY", "lic_r2");
    await apply(sync(orderId, "lic_r2", "PRO_YEARLY", days(365)), days(0));
    expect(await apply(adj("lic_r2", "refund", "fs:pay_2", 1499, { subscription_ref: "lic_r2" }))).toBe("applied");
    const [s] = await subsOf(u);
    expect(s.access_revoked_at).not.toBeNull();
    expect(s.status).toBe("refunded");
    // later syncs never restore a refunded subscription
    expect(await apply(sync(orderId, "lic_r2", "PRO_YEARLY", days(365)), days(1))).toBe("revoked_unchanged");
  });

  it("a chargeback revokes a card slot and marks the payment disputed", async () => {
    const u = await addUser(db);
    await buy(u, "X_ACCOUNT_SLOT", "lic_r3");
    expect(await allowed(u)).toBe(3);
    expect(await apply(adj("lic_r3", "chargeback", "fs:pay_3", 99))).toBe("applied");
    expect(await allowed(u)).toBe(2);
    expect((await rows<{ status: string }>("select status from public.payments where provider = 'freemius' and provider_payment_id = 'lic_r3'"))[0].status).toBe("disputed");
  });
});

describe("freemius_fill_payment_amount (lifetime payments recorded as 0)", () => {
  const fill = async (license: string, amount: number, currency = "USD") =>
    (await db.query<{ r: { status: string; payment_id?: string } }>("select public.freemius_fill_payment_amount($1, $2, $3) as r", [license, amount, currency])).rows[0].r;
  const amountOf = async (license: string) =>
    (await rows<{ amount_minor: number; status: string }>("select amount_minor, status from public.payments where provider = 'freemius' and provider_payment_id = $1", [license]))[0];

  it("fills a 0 with Freemius's amount once; never overwrites, lowers or touches the status", async () => {
    const u = await addUser(db);
    const o = await order(u, "PRO_LIFETIME");
    await bind("7700001", await emailOf(u), "PRO_LIFETIME");
    expect(await apply(paid(o.order_id!, "7700001", "PRO_LIFETIME", { amount_minor: 0 }))).toBe("applied");
    expect(await amountOf("7700001")).toEqual({ amount_minor: 0, status: "succeeded" });

    expect(await fill("7700001", 5999)).toMatchObject({ status: "filled" });
    expect(await amountOf("7700001")).toEqual({ amount_minor: 5999, status: "succeeded" });
    expect(await fill("7700001", 1)).toEqual({ status: "unchanged" });
    expect(await fill("7700001", 99999)).toEqual({ status: "unchanged" });
    expect((await amountOf("7700001")).amount_minor).toBe(5999);
  });

  it("refuses bad input and another currency; never creates a payment or touches crypto payments", async () => {
    const u = await addUser(db);
    const o = await order(u, "PRO_LIFETIME");
    await bind("7700002", await emailOf(u), "PRO_LIFETIME");
    await apply(paid(o.order_id!, "7700002", "PRO_LIFETIME", { amount_minor: 0 }));
    expect(await fill("7700002", 0)).toEqual({ status: "invalid_request" });
    expect(await fill("7700002", -5)).toEqual({ status: "invalid_request" });
    expect(await fill("lic_x", 5999)).toEqual({ status: "invalid_request" });
    expect(await fill("7700002", 5999, "US")).toEqual({ status: "invalid_request" });
    expect(await fill("7700002", 5999, "EUR")).toEqual({ status: "unchanged" });
    expect(await fill("7799999", 5999)).toEqual({ status: "unchanged" });
    expect((await rows("select 1 from public.payments where provider_payment_id = '7799999'"))).toHaveLength(0);
    await db.query("update public.payments set provider = 'nowpayments' where provider_payment_id = '7700002'");
    expect(await fill("7700002", 5999)).toEqual({ status: "unchanged" });
  });

  it("only the server (service_role) may call it", async () => {
    const u = await addUser(db);
    for (const role of ["anon", "authenticated"] as const) {
      await expect(asRole(db, role, u, () => db.query("select public.freemius_fill_payment_amount('7700003', 5999, 'USD')"))).rejects.toThrow(/permission denied/);
    }
  });
});

describe("admin_log_action: freemius_resync", () => {
  it("accepts the new action for an admin and still refuses unknown actions", async () => {
    const admin = await addUser(db);
    const target = await addUser(db);
    await db.query("insert into public.admins (user_id) values ($1)", [admin]);
    const log = async (action: string) =>
      (await db.query<{ r: { status: string } }>("select public.admin_log_action($1, $2, $3, 'Re-sync from Freemius', '{\"license_id\":\"1\"}') as r", [admin, target, action])).rows[0].r;
    expect(await log("freemius_resync")).toMatchObject({ status: "ok" });
    await expect(log("freemius_refund")).rejects.toThrow(/invalid_action/);
  });
});
