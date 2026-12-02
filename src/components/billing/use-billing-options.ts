"use client";

import { useEffect, useState } from "react";
import type { ProductId } from "@/lib/billing/catalog";

export interface BillingOptions {
  crypto: { available: boolean; environment: "sandbox" | "production"; products: ProductId[]; prepaid: boolean };
  /** Card checkout open to every visitor (live mode only; in sandbox only administrators see it, on the checkout page). */
  card?: { available: boolean; products: ProductId[] };
  earlyBird: { state: "available" | "temporarily_unavailable" | "sold_out" | "off"; total: number; remaining: number | null };
}

let cache: Promise<BillingOptions | null> | null = null;
const load = () =>
  (cache ??= fetch("/api/billing/options", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<BillingOptions>) : null))
    .catch(() => null));

/** undefined = loading, null = failed to load, otherwise the options. Availability only; never prices or counts. */
export function useBillingOptions(): BillingOptions | null | undefined {
  const [opts, setOpts] = useState<BillingOptions | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    load().then((o) => alive && setOpts(o));
    return () => {
      alive = false;
    };
  }, []);
  return opts;
}
