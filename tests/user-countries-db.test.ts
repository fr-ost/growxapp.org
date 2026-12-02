import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addUser, asRole, freshDb, uid } from "./helpers/pg";

/** The admin console's country column (public.user_countries + record_user_country), on the REAL migrations (PGlite). */
let db: PGlite;
beforeAll(async () => {
  db = await freshDb();
});
afterAll(async () => db.close());

const record = async (user: string | null, country: string | null) =>
  (await db.query<{ r: string }>("select public.record_user_country($1, $2) as r", [user, country])).rows[0].r;
const row = async (user: string) =>
  (await db.query<{ country: string; first_seen_at: Date; last_seen_at: Date }>("select country, first_seen_at, last_seen_at from public.user_countries where user_id = $1", [user])).rows[0] ?? null;

describe("user_countries", () => {
  it("records the two-letter code, normalised, and nothing else", async () => {
    const u = await addUser(db);
    expect(await record(u, " bd ")).toBe("ok");
    expect((await row(u))?.country).toBe("BD");
    const cols = (await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'user_countries' order by ordinal_position")).rows.map((r) => r.column_name);
    expect(cols).toEqual(["user_id", "country", "first_seen_at", "last_seen_at"]);
  });

  it("ignores unknown or malformed codes and unknown users", async () => {
    const u = await addUser(db);
    for (const bad of [null, "", "B", "USA", "1A", "XX", "T1", "b-d"]) expect(await record(u, bad), String(bad)).toBe("ignored");
    expect(await row(u)).toBeNull();
    expect(await record(null, "US")).toBe("ignored");
    const ghost = uid();
    expect(await record(ghost, "US")).toBe("no_account");
    expect(await row(ghost)).toBeNull();
  });

  it("writes an unchanged country at most every 6 hours, and a new country right away", async () => {
    const u = await addUser(db);
    await record(u, "DE");
    await db.query("update public.user_countries set first_seen_at = now() - interval '1 hour', last_seen_at = now() - interval '1 hour' where user_id = $1", [u]);
    const before = await row(u);
    await record(u, "DE");
    expect((await row(u))?.last_seen_at.getTime()).toBe(before?.last_seen_at.getTime());
    await record(u, "FR");
    const moved = await row(u);
    expect(moved?.country).toBe("FR");
    expect(moved!.last_seen_at.getTime()).toBeGreaterThan(before!.last_seen_at.getTime());
    expect(moved?.first_seen_at.getTime()).toBe(before?.first_seen_at.getTime());
    await db.query("update public.user_countries set last_seen_at = now() - interval '7 hours' where user_id = $1", [u]);
    const stale = await row(u);
    await record(u, "FR");
    expect((await row(u))!.last_seen_at.getTime()).toBeGreaterThan(stale!.last_seen_at.getTime());
  });

  it("browser roles can neither read nor write it, nor call the function", async () => {
    const u = await addUser(db);
    await record(u, "BD");
    for (const [role, sub] of [["authenticated", u], ["anon", null]] as const) {
      await asRole(db, role, sub, async () => {
        await expect(db.query("select country from public.user_countries")).rejects.toThrow(/permission denied/);
        await expect(db.query("insert into public.user_countries (user_id, country) values ($1, 'US')", [u])).rejects.toThrow(/permission denied/);
        await expect(db.query("select public.record_user_country($1, 'US')", [u])).rejects.toThrow(/permission denied/);
      });
    }
    expect((await row(u))?.country).toBe("BD");
  });

  it("deleting the account deletes its country", async () => {
    const u = await addUser(db);
    await record(u, "BD");
    await db.query("delete from auth.users where id = $1", [u]);
    expect(await row(u)).toBeNull();
  });
});
