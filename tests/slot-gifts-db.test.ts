import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { summarize } from "@/lib/x-accounts";
import { addUser, asRole, freshDb } from "./helpers/pg";

/** Admin gifts of extra X account slots, on the REAL migrations (PGlite). */
let db: PGlite;
let ADMIN: string;
beforeAll(async () => {
  db = await freshDb();
  ADMIN = await addUser(db);
  await db.query("insert into public.admins (user_id, note) values ($1, 'test admin')", [ADMIN]);
});
afterAll(async () => db.close());

type R = { status: string; [k: string]: unknown };
const rows = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const rpc = async (sql: string, p: unknown[]) => (await db.query<{ r: R }>(`select ${sql} as r`, p)).rows[0].r;
const grant = (admin: string, user: string, slots: number, reason: string | null = null) => rpc("public.admin_grant_slot_gift($1, $2, $3, $4)", [admin, user, slots, reason]);
const revoke = (admin: string, gift: string, reason: string | null = null) => rpc("public.admin_revoke_slot_gift($1, $2, $3)", [admin, gift, reason]);
const allowed = async (u: string) => (await rows<{ n: number }>("select public.x_account_allowed_slots($1) as n", [u]))[0].n;
const link = (u: string, name: string) => rpc("public.register_x_account($1::uuid, $2)", [u, name]);
const activeBindings = async (u: string) => (await rows("select 1 from public.x_account_bindings where user_id = $1 and status = 'active'", [u])).length;

describe("slot gifts: authorization", () => {
  it("only admins can grant or revoke; browser roles cannot call the functions or write the tables", async () => {
    const user = await addUser(db);
    await expect(grant(user, user, 1)).rejects.toThrow(/not_admin/);
    const g = await grant(ADMIN, user, 1);
    await expect(revoke(user, String(g.gift_id))).rejects.toThrow(/not_admin/);
    for (const [role, sub] of [["authenticated", user], ["anon", null]] as const) {
      await asRole(db, role, sub, async () => {
        await expect(db.query("select public.admin_grant_slot_gift($1, $1, 5, null)", [user])).rejects.toThrow(/permission denied/);
        await expect(db.query("select public.admin_revoke_slot_gift($1, $2, null)", [user, g.gift_id])).rejects.toThrow(/permission denied/);
        await expect(db.query("insert into public.account_slot_gifts (user_id, granted_by, slots) values ($1, $1, 5)", [user])).rejects.toThrow(/permission denied/);
      });
    }
  });

  it("the recipient can see their own gifted slots, but not the reason or the admin", async () => {
    const user = await addUser(db);
    const other = await addUser(db);
    await grant(ADMIN, user, 2, "support thank-you");
    await grant(ADMIN, other, 1);
    await asRole(db, "authenticated", user, async () => {
      const own = (await db.query<{ slots: number }>("select slots from public.account_slot_gifts")).rows;
      expect(own).toEqual([{ slots: 2 }]);
      await expect(db.query("select reason from public.account_slot_gifts")).rejects.toThrow(/permission denied/);
      await expect(db.query("select granted_by from public.account_slot_gifts")).rejects.toThrow(/permission denied/);
    });
  });
});

describe("slot gifts: capacity", () => {
  it("adds gifted slots to the 2 included ones, and register_x_account honours them", async () => {
    const u = await addUser(db);
    expect(await allowed(u)).toBe(2);
    const g = await grant(ADMIN, u, 2, "beta tester");
    expect(g).toMatchObject({ status: "granted", allowed_slots: 4 });
    for (const name of ["giftA", "giftB", "giftC", "giftD"]) expect((await link(u, name)).status).toBe("linked");
    expect((await link(u, "giftE")).status).toBe("no_slot");
    expect(await rows("select action, slots, reason from public.account_slot_gift_events where gift_id = $1", [g.gift_id])).toEqual([{ action: "grant", slots: 2, reason: "beta tester" }]);
  });

  it("several gifts add up", async () => {
    const u = await addUser(db);
    await grant(ADMIN, u, 1);
    await grant(ADMIN, u, 3);
    expect(await allowed(u)).toBe(6);
  });

  it("revoking lowers capacity for new links only: linked X accounts stay linked", async () => {
    const u = await addUser(db);
    const g = await grant(ADMIN, u, 1);
    for (const name of ["keepA", "keepB", "keepC"]) expect((await link(u, name)).status).toBe("linked");
    expect(await revoke(ADMIN, String(g.gift_id), "mistake")).toMatchObject({ status: "revoked", allowed_slots: 2 });
    expect(await activeBindings(u)).toBe(3);
    expect((await link(u, "keepD")).status).toBe("no_slot");
    expect((await revoke(ADMIN, String(g.gift_id))).status).toBe("already_revoked");
    expect(await rows("select status, revoke_reason from public.account_slot_gifts where id = $1", [g.gift_id])).toEqual([{ status: "revoked", revoke_reason: "mistake" }]);
    expect(await rows("select action from public.account_slot_gift_events where gift_id = $1 order by id", [g.gift_id])).toEqual([{ action: "grant" }, { action: "revoke" }]);
  });

  it("never touches paid slot grants", async () => {
    const u = await addUser(db);
    const g = await grant(ADMIN, u, 2);
    await revoke(ADMIN, String(g.gift_id));
    expect(await rows("select 1 from public.account_slot_grants where user_id = $1", [u])).toHaveLength(0);
  });
});

describe("slot gifts: validation and audit", () => {
  it("rejects a slot count outside 1..20 and an unknown user", async () => {
    const u = await addUser(db);
    for (const n of [0, -1, 21]) expect((await grant(ADMIN, u, n)).status).toBe("invalid_slots");
    expect((await grant(ADMIN, "00000000-0000-4000-8000-999999999999", 1)).status).toBe("user_not_found");
    expect((await revoke(ADMIN, "00000000-0000-4000-8000-999999999998")).status).toBe("not_found");
  });

  it("the gift log is append-only", async () => {
    const u = await addUser(db);
    await grant(ADMIN, u, 1);
    await expect(db.query("update public.account_slot_gift_events set slots = 9 where user_id = $1", [u])).rejects.toThrow(/append_only/);
    await expect(db.query("delete from public.account_slot_gift_events where user_id = $1", [u])).rejects.toThrow(/append_only/);
  });
});

describe("slot gifts: the app summary", () => {
  const b = (n: number) => Array.from({ length: n }, (_, i) => ({ username: `u${i}`, normalized_username: `u${i}`, confirmed_at: "2026-11-28T00:00:00Z" }));
  it("adds gifted slots to included and purchased ones", () => {
    expect(summarize(b(1), 1, 2)).toMatchObject({ baseAccountSlots: 2, purchasedExtraSlots: 1, giftedExtraSlots: 2, allowedAccountSlots: 5, usedAccountSlots: 1, availableAccountSlots: 4 });
  });
  it("never shows negative availability after a gift is revoked", () => {
    expect(summarize(b(4), 0, 0)).toMatchObject({ allowedAccountSlots: 2, usedAccountSlots: 4, availableAccountSlots: 0 });
  });
});
