/** The follow paces of the extension, exactly as in docs/PRODUCT_FACTS.md: Slow is free, the rest are Premium. */
export type PaceId = "slow" | "balanced" | "turbo" | "xpremium";

export const PACE_PRESETS: readonly {
  id: PaceId;
  name: string;
  /** Seconds between follows [min, max]. */
  delay: readonly [number, number];
  /** The break: after this many follows, for about this many minutes. */
  restEvery: number;
  restMinutes: number;
  perHour: number;
  /** Approximate daily cap. */
  perDay: number;
  premium: boolean;
  note: string;
}[] = [
  { id: "slow", name: "Slow", delay: [50, 120], restEvery: 10, restMinutes: 20, perHour: 14, perDay: 100, premium: false, note: "new accounts and accounts that are warming up" },
  { id: "balanced", name: "Balanced", delay: [30, 75], restEvery: 18, restMinutes: 14, perHour: 28, perDay: 280, premium: true, note: "most accounts" },
  { id: "turbo", name: "Turbo", delay: [18, 45], restEvery: 25, restMinutes: 10, perHour: 40, perDay: 390, premium: true, note: "older accounts with a clean record" },
  { id: "xpremium", name: "X Premium", delay: [12, 32], restEvery: 35, restMinutes: 8, perHour: 60, perDay: 800, premium: true, note: "accounts with X Premium" },
] as const;
