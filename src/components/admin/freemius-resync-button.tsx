"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Re-reads one Freemius card payment from Freemius (amount, refunds) through the normal sync. Shown on a Freemius
 * payment whose amount is missing. The server takes only the payment id, so nothing here can set an amount.
 */
export function FreemiusResyncButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/payments/freemius-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId }),
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (res.ok) router.refresh();
      else setError(json.error?.message ?? "The sync did not complete.");
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="ml-2 inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="rounded-full border border-border-strong bg-white px-2.5 py-0.5 text-xs font-semibold text-accent-ink hover:border-accent/40 disabled:opacity-60"
        data-testid="freemius-resync"
      >
        {busy ? "Syncing..." : "Re-sync from Freemius"}
      </button>
      {error ? <span className="text-xs text-danger" role="alert">{error}</span> : null}
    </span>
  );
}
