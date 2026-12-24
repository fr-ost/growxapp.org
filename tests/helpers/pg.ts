import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export const MIGRATIONS_DIR = path.resolve(import.meta.dirname, "../../supabase/migrations");

/** Stand-ins for the parts of Supabase our SQL depends on (auth schema + API roles). */
export const SUPABASE_STUBS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, created_at timestamptz not null default now(), last_sign_in_at timestamptz,
    email_confirmed_at timestamptz, banned_until timestamptz, raw_app_meta_data jsonb not null default '{}'::jsonb);
  create table auth.sessions (id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade, not_after timestamptz);
  create table auth.refresh_tokens (id bigserial primary key, session_id uuid references auth.sessions (id) on delete cascade, revoked boolean not null default false);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
`;

/** Every migration in order; with `before`, only those before the one whose file name ends with that suffix. */
export const migrationSql = (before?: string) => {
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  const end = before ? files.findIndex((f) => f.endsWith(before)) : files.length;
  if (end < 0) throw new Error(`no migration ends with ${before}`);
  return files.slice(0, end).map((f) => readFileSync(path.join(MIGRATIONS_DIR, f), "utf8"));
};

/**
 * Supabase's default privileges for objects the migrations create in public: every API role gets ALL on new tables
 * and sequences and EXECUTE on new functions, so a migration's own revokes are what keeps a table or function closed.
 * Pass as `beforeMigrations` (with `grantAllToServiceRole: false`) to test privileges as production has them.
 */
export const SUPABASE_DEFAULT_PRIVILEGES = `
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

/**
 * `beforeMigrations`: SQL run after the stubs and before the first migration (e.g. SUPABASE_DEFAULT_PRIVILEGES).
 * `grantAllToServiceRole` (default true): after the migrations, grant service_role ALL on every public table and
 * sequence. That overrides every revoke from service_role in the migrations; turn it off to test those.
 * `before`: stop before the migration whose file name ends with this suffix (to apply it to a database with data).
 */
export async function freshDb(opts: { beforeMigrations?: string; grantAllToServiceRole?: boolean; before?: string } = {}): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  if (opts.beforeMigrations) await db.exec(opts.beforeMigrations);
  for (const sql of migrationSql(opts.before)) await db.exec(sql);
  if (opts.grantAllToServiceRole ?? true) {
    await db.exec("grant all on all tables in schema public to service_role; grant all on all sequences in schema public to service_role;");
  }
  return db;
}

let n = 0;
export const uid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

export async function addUser(db: { exec: (s: string) => Promise<unknown> }, id = uid()) {
  await db.exec(`insert into auth.users (id, email) values ('${id}', '${id}@example.com')`);
  return id;
}

/** Run fn as a Supabase API role with a given JWT subject (RLS applies). */
export async function asRole<T>(db: PGlite, role: "anon" | "authenticated" | "service_role", sub: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

/** A live Supabase session (with one refresh token), as GoTrue would create on login. */
export async function addSession(db: { exec: (s: string) => Promise<unknown> }, userId: string, id = uid()) {
  await db.exec(`insert into auth.sessions (id, user_id) values ('${id}', '${userId}'); insert into auth.refresh_tokens (session_id) values ('${id}')`);
  return id;
}
