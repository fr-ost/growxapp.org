import { execFileSync, spawnSync } from "node:child_process";
import { chownSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { Pool } from "pg";
import { SUPABASE_STUBS, migrationSql } from "./pg";

/** Finds a local PostgreSQL server install (Debian/Ubuntu layout). Returns null when unavailable. */
export function findPostgresBin(): string | null {
  const root = "/usr/lib/postgresql";
  if (!existsSync(root)) return null;
  const versions = readdirSync(root).sort((a, b) => Number(b) - Number(a));
  for (const v of versions) {
    const bin = path.join(root, v, "bin");
    if (existsSync(path.join(bin, "initdb")) && existsSync(path.join(bin, "pg_ctl"))) return bin;
  }
  return null;
}

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => resolve(port));
    });
    s.on("error", reject);
  });

export interface RealPg {
  pool: Pool;
  stop: () => Promise<void>;
}

/** Starts a throwaway PostgreSQL server (as `postgres` when running as root), applies every migration, returns a pool. */
export async function startRealPg(): Promise<RealPg> {
  const bin = findPostgresBin();
  if (!bin) throw new Error("no postgres");
  const root = process.getuid?.() === 0;
  const base = mkdtempSync("/var/tmp/growx-pg-");
  if (root) chownSync(base, Number(execFileSync("id", ["-u", "postgres"]).toString()), -1);
  const run = (cmd: string, args: string[]) => {
    const [c, a] = root ? ["runuser", ["-u", "postgres", "--", path.join(bin, cmd), ...args]] : [path.join(bin, cmd), args];
    const r = spawnSync(c as string, a as string[], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr}`);
  };
  const data = path.join(base, "data");
  const port = await freePort();
  run("initdb", ["-D", data, "-A", "trust", "-U", "postgres"]);
  run("pg_ctl", ["-D", data, "-o", `-p ${port} -k ${base} -c listen_addresses=127.0.0.1 -c fsync=off -c max_connections=200`, "-l", path.join(base, "log"), "-w", "start"]);

  const pool = new Pool({ host: "127.0.0.1", port, user: "postgres", database: "postgres", max: 60 });
  await pool.query(SUPABASE_STUBS);
  for (const sql of migrationSql()) await pool.query(sql);
  await pool.query("grant all on all tables in schema public to service_role; grant all on all sequences in schema public to service_role;");

  return {
    pool,
    stop: async () => {
      await pool.end();
      try {
        run("pg_ctl", ["-D", data, "stop", "-m", "immediate"]);
      } finally {
        rmSync(base, { recursive: true, force: true });
      }
    },
  };
}

/**
 * Splits a SQL file into its top-level statements (outside quotes, dollar quotes and comments), the way a migration
 * runner that sends one statement per protocol message has to.
 */
export function splitSqlStatements(sql: string): string[] {
  const out: string[] = [];
  let start = 0;
  let i = 0;
  const isIdent = (ch: string | undefined) => !!ch && /[A-Za-z0-9_$]/.test(ch);
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "-" && sql[i + 1] === "-") {
      const nl = sql.indexOf("\n", i);
      i = nl < 0 ? sql.length : nl + 1;
    } else if (ch === "/" && sql[i + 1] === "*") {
      let depth = 1;
      i += 2;
      while (i < sql.length && depth > 0) {
        if (sql[i] === "/" && sql[i + 1] === "*") {
          depth++;
          i += 2;
        } else if (sql[i] === "*" && sql[i + 1] === "/") {
          depth--;
          i += 2;
        } else i++;
      }
    } else if (ch === "'" || ch === '"') {
      i++;
      while (i < sql.length) {
        if (sql[i] === ch && sql[i + 1] === ch) i += 2;
        else if (sql[i] === ch) break;
        else i++;
      }
      i++;
    } else if (ch === "$" && !isIdent(sql[i - 1])) {
      const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (!m) {
        i++;
        continue;
      }
      const end = sql.indexOf(m[0], i + m[0].length);
      if (end < 0) throw new Error(`unterminated dollar quote ${m[0]}`);
      i = end + m[0].length;
    } else if (ch === ";") {
      const stmt = sql.slice(start, i).trim();
      if (stmt) out.push(stmt);
      start = ++i;
    } else i++;
  }
  const rest = sql.slice(start).replace(/--[^\n]*/g, "").trim();
  if (rest) out.push(sql.slice(start).trim());
  return out;
}

export interface PipelineResult {
  /** The error that ended the pipeline (code and message), if any. */
  error: { code: string; message: string } | null;
  notices: { code: string; message: string }[];
  /** The text of the first column of every data row, in order. */
  rows: (string | null)[];
}

/**
 * Sends `statements` over a fresh connection as ONE extended-protocol pipeline: Parse/Bind/Execute per statement and a
 * single Sync at the end, with no BEGIN. This is how the Supabase CLI applies a migration file (pgconn ExecBatch, an
 * implicit transaction that is NOT a transaction block), unlike pool.query, which sends one simple Query.
 * Trust authentication only (the throwaway server of startRealPg).
 */
export async function execPipeline(
  cfg: { host?: string; port?: number; user?: string; database?: string },
  statements: string[],
): Promise<PipelineResult> {
  const { connect } = await import("node:net");
  const enc = (s: string) => Buffer.concat([Buffer.from(s, "utf8"), Buffer.from([0])]);
  const i16 = (n: number) => {
    const b = Buffer.alloc(2);
    b.writeInt16BE(n);
    return b;
  };
  const i32 = (n: number) => {
    const b = Buffer.alloc(4);
    b.writeInt32BE(n);
    return b;
  };
  const msg = (type: string, ...parts: Buffer[]) => {
    const body = Buffer.concat(parts);
    return Buffer.concat([Buffer.from(type), i32(body.length + 4), body]);
  };
  const startup = (() => {
    const body = Buffer.concat([i32(196608), enc("user"), enc(cfg.user ?? "postgres"), enc("database"), enc(cfg.database ?? "postgres"), Buffer.from([0])]);
    return Buffer.concat([i32(body.length + 4), body]);
  })();
  const pipeline = Buffer.concat([
    ...statements.flatMap((s) => [
      msg("P", enc(""), enc(s), i16(0)),
      msg("B", enc(""), enc(""), i16(0), i16(0), i16(0)),
      msg("E", enc(""), i32(0)),
    ]),
    msg("S"),
  ]);
  const fields = (body: Buffer) => {
    const f: Record<string, string> = {};
    let j = 0;
    while (j < body.length && body[j] !== 0) {
      const k = body.indexOf(0, j + 1);
      f[String.fromCharCode(body[j])] = body.toString("utf8", j + 1, k);
      j = k + 1;
    }
    return { code: f.C, message: f.M };
  };

  return new Promise<PipelineResult>((resolve, reject) => {
    const sock = connect(cfg.port ?? 5432, cfg.host ?? "127.0.0.1");
    const result: PipelineResult = { error: null, notices: [], rows: [] };
    let buf = Buffer.alloc(0);
    let phase: "startup" | "pipeline" = "startup";
    sock.on("connect", () => sock.write(startup));
    sock.on("error", reject);
    sock.on("data", (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 5) {
        const len = buf.readInt32BE(1);
        if (buf.length < len + 1) break;
        const type = String.fromCharCode(buf[0]);
        const body = buf.subarray(5, len + 1);
        buf = buf.subarray(len + 1);
        if (type === "R" && body.readInt32BE(0) !== 0) {
          sock.destroy();
          return reject(new Error("execPipeline supports trust authentication only"));
        }
        if (type === "E") {
          const e = fields(body);
          if (phase === "startup") {
            sock.destroy();
            return reject(new Error(e.message));
          }
          result.error ??= e;
        } else if (type === "N") result.notices.push(fields(body));
        else if (type === "D") {
          const l = body.readInt32BE(2);
          result.rows.push(l < 0 ? null : body.toString("utf8", 6, 6 + l));
        } else if (type === "Z") {
          if (phase === "startup") {
            phase = "pipeline";
            sock.write(pipeline);
          } else {
            sock.end(msg("X"));
            return resolve(result);
          }
        }
      }
    });
  });
}
