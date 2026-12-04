import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Production's migration history (checked read-only on 2026-12-04) differs from supabase/migrations: two versions
// were recorded from the extension repo and one repo file was run in the SQL Editor. Until that is reconciled, the
// docs must not send anyone to `supabase db push` on production (docs/SUPABASE_PRODUCTION.md).
const ROOT = path.resolve(__dirname, "..");
const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
const REMOTE_ONLY = ["20261110101224_device_limit_by_slots", "20261122130818_session_devices"];
const UNRECORDED = "20261014000100_active_sessions";

describe("production migration history in the docs", () => {
  const files = readdirSync(path.join(ROOT, "supabase/migrations"));
  const reconciled = REMOTE_ONLY.every((v) => files.includes(`${v}.sql`));

  it("names every remote-only version that has no file in supabase/migrations", () => {
    const doc = read("docs/SUPABASE_PRODUCTION.md");
    for (const v of REMOTE_ONLY) {
      if (existsSync(path.join(ROOT, "supabase/migrations", `${v}.sql`))) continue;
      expect(doc).toContain(v.replace("_", " "));
    }
    expect(doc).toContain(UNRECORDED);
  });

  it("no doc claims the local versions match or offers db push for production while the history is drifted", () => {
    if (reconciled) return;
    const prod = read("docs/SUPABASE_PRODUCTION.md");
    expect(prod).not.toMatch(/local file versions match the recorded versions/i);
    expect(prod).toMatch(/do not use `supabase db push` on production/i);
    expect(read("README.md")).toMatch(/Never `db push` to production/);
    expect(read("docs/X_ACCOUNTS.md")).not.toMatch(/that is cosmetic/);
    expect(read("docs/X_ACCOUNTS.md")).toMatch(/Never re-run `20261014000100_active_sessions\.sql` on production/);
    expect(read("docs/REFERRALS.md")).toMatch(/never `supabase db push`/);
  });
});
