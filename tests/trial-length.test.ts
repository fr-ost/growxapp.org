import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { TRIAL_DAYS } from "@/config/pricing";

/**
 * The trial is 14 days for accounts created from 29 Nov 2026 (each trial stores its own end date, so older trials keep
 * their 30 days). Every page must advertise the same length: no stale "30-day trial", and every "N-day Premium trial"
 * (GrowX's own wording; competitors' trials are written differently) says TRIAL_DAYS.
 */
function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}
const files = sources(path.join(process.cwd(), "src")).map((f) => ({ f, text: readFileSync(f, "utf8") }));

describe("trial length in the copy", () => {
  it("is 14 days for new trials", () => {
    expect(TRIAL_DAYS).toBe(14);
  });

  it("no page still offers a 30-day trial", () => {
    const stale = files.filter(({ text }) => /30-day (Premium )?trial|30-Day Trial|free for 30 days|Premium feature for 30 days/.test(text)).map(({ f }) => f);
    expect(stale).toEqual([]);
  });

  it("every 'N-day Premium trial' matches TRIAL_DAYS", () => {
    const wrong: string[] = [];
    for (const { f, text } of files)
      for (const m of text.matchAll(/(\d+)-day Premium trial/g)) if (Number(m[1]) !== TRIAL_DAYS) wrong.push(`${f}: ${m[0]}`);
    expect(wrong).toEqual([]);
  });
});
