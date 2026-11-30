import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_PURCHASED_X_ACCOUNT_SLOTS } from "@/config/x-account-slots";
import { checkSlotPurchase } from "@/lib/x-accounts/purchase-limit";

type Result = { data: unknown[] | null; error: unknown };

/** A chainable stand-in for the admin client: records every filter and resolves each table to a fixed result. */
function fakeAdmin(results: Record<string, Result>) {
  const calls: Record<string, string[]> = {};
  const client = {
    from(table: string) {
      const log: string[] = (calls[table] = []);
      const q = {
        select: (c: string) => (log.push(`select ${c}`), q),
        eq: (k: string, v: unknown) => (log.push(`eq ${k}=${String(v)}`), q),
        in: (k: string, v: unknown[]) => (log.push(`in ${k}=${v.join(",")}`), q),
        or: (f: string) => (log.push(`or ${f}`), q),
        then: (resolve: (r: Result) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve(results[table]).then(resolve, reject),
      };
      return q;
    },
  };
  return { admin: client as unknown as SupabaseClient, calls };
}

const grants = (...slots: number[]): Result => ({ data: slots.map((s) => ({ slots: s })), error: null });
const orders = (n: number): Result => ({ data: Array.from({ length: n }, (_, i) => ({ id: `o${i}` })), error: null });
const NOW = new Date("2026-11-30T12:00:00.000Z");

describe("checkSlotPurchase (at most 10 purchased extra X account slots per account)", () => {
  it("the limit is 10", () => expect(MAX_PURCHASED_X_ACCOUNT_SLOTS).toBe(10));

  it("allows a purchase below the limit and reports what counts", async () => {
    const { admin } = fakeAdmin({ account_slot_grants: grants(1, 1, 1), checkout_orders: orders(2) });
    expect(await checkSlotPurchase(admin, "u-1", NOW)).toEqual({ ok: true, owned: 3, open: 2 });
  });

  it("allows the 10th slot (9 owned, nothing open)", async () => {
    const { admin } = fakeAdmin({ account_slot_grants: grants(...Array(9).fill(1)), checkout_orders: orders(0) });
    expect(await checkSlotPurchase(admin, "u-1", NOW)).toEqual({ ok: true, owned: 9, open: 0 });
  });

  it("refuses an 11th slot once 10 are owned, whatever is open", async () => {
    for (const open of [0, 1]) {
      const { admin } = fakeAdmin({ account_slot_grants: grants(...Array(10).fill(1)), checkout_orders: orders(open) });
      expect(await checkSlotPurchase(admin, "u-1", NOW)).toEqual({ ok: false, reason: "limit_reached", owned: 10, open });
    }
  });

  it("counts open slot payments, so parallel checkouts cannot pass the limit", async () => {
    const { admin } = fakeAdmin({ account_slot_grants: grants(...Array(8).fill(1)), checkout_orders: orders(2) });
    expect(await checkSlotPurchase(admin, "u-1", NOW)).toEqual({ ok: false, reason: "limit_with_open_orders", owned: 8, open: 2 });
  });

  it("sums the slots column (a grant row may hold more than one slot)", async () => {
    const { admin } = fakeAdmin({ account_slot_grants: grants(4, 6), checkout_orders: orders(0) });
    expect(await checkSlotPurchase(admin, "u-1", NOW)).toMatchObject({ ok: false, reason: "limit_reached", owned: 10 });
  });

  it("reads only this user's ACTIVE paid grants (refunded slots and gifts do not count) and only open slot orders", async () => {
    const { admin, calls } = fakeAdmin({ account_slot_grants: grants(), checkout_orders: orders(0) });
    await checkSlotPurchase(admin, "u-1", NOW);
    expect(calls.account_slot_grants).toEqual(["select slots", "eq user_id=u-1", "eq status=active"]);
    expect(calls.checkout_orders).toEqual([
      "select id",
      "eq user_id=u-1",
      "eq product=X_ACCOUNT_SLOT",
      "in status=created,pending",
      `or reservation_expires_at.is.null,reservation_expires_at.gt."2026-11-30T12:00:00.000Z"`,
    ]);
    expect(calls.account_slot_gifts).toBeUndefined();
  });

  it("fails closed when either read errors", async () => {
    for (const r of [
      { account_slot_grants: { data: null, error: { code: "57014" } }, checkout_orders: orders(0) },
      { account_slot_grants: grants(1), checkout_orders: { data: null, error: { code: "57014" } } },
    ]) {
      const { admin } = fakeAdmin(r);
      expect(await checkSlotPurchase(admin, "u-1", NOW)).toEqual({ ok: false, reason: "error" });
    }
  });
});
