"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Badge, Notice } from "@/components/ui/primitives";

interface PortalSubscription {
  licenseId: string;
  planTitle: string;
  renewalAmount: number;
  currency: string;
  isActive: boolean;
  renewalDate: string | null;
  cancelledAt?: string | null;
  cancelRenewalUrl: string;
}
interface PortalPayment {
  id: string;
  planTitle: string;
  gross: number;
  currency: string;
  createdAt: string;
  type?: string;
  invoiceUrl: string;
}
interface PortalData {
  subscriptions: { primary: PortalSubscription | null; active: PortalSubscription[]; past: PortalSubscription[] };
  payments: PortalPayment[] | null;
}

const ENDPOINT = "/api/billing/card/portal";
const date = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }) : "-";
const money = (amount: number, currency: string) => `${Math.abs(amount).toFixed(2)} ${currency.toUpperCase()}`;

async function fetchPortal(): Promise<PortalData> {
  const res = await fetch(`${ENDPOINT}?action=portal_data`, { cache: "no-store" });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as PortalData;
}

/**
 * Card billing (Freemius, merchant of record): the signed-in user's card subscriptions with a cancel-renewal action, and
 * their card payments with the invoice Freemius issues. Data and every action go through this site's portal endpoint,
 * which identifies the user by the session and verifies each signed action.
 */
export function CardBilling() {
  const router = useRouter();
  const [data, setData] = useState<PortalData | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  // Initial load inside the effect (with a cancel flag); reload() is only called from user actions.
  useEffect(() => {
    let stop = false;
    fetchPortal().then(
      (d) => {
        if (!stop) setData(d);
      },
      () => {
        if (!stop) setFailed(true);
      },
    );
    return () => {
      stop = true;
    };
  }, []);
  const reload = async () => {
    try {
      setData(await fetchPortal());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  const cancelRenewal = async (s: PortalSubscription) => {
    if (!window.confirm(`Cancel the renewal of ${s.planTitle}? Premium stays active until ${date(s.renewalDate)}, and nothing more is charged.`)) return;
    setBusy(s.licenseId);
    setMessage(null);
    try {
      const res = await fetch(s.cancelRenewalUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setMessage({ tone: "success", text: `Renewal canceled. Premium stays active until ${date(s.renewalDate)}.` });
      await reload();
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Could not cancel the renewal. Please try again, or contact support." });
    }
    setBusy(null);
  };

  if (failed) {
    return (
      <Notice tone="error" title="Card billing could not be loaded">
        Please try again in a moment. <button type="button" className="font-semibold underline" onClick={() => { setFailed(false); void reload(); }}>Retry</button>
      </Notice>
    );
  }
  if (!data) return <p className="flex items-center gap-2 text-sm text-text-2" role="status"><Spinner /> <span>Loading card billing…</span></p>;

  const subs = data.subscriptions.active;
  const payments = data.payments ?? [];
  return (
    <div className="space-y-5">
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      {subs.length > 0 ? (
        <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Card subscriptions">
          {subs.map((s) => {
            const canceled = !!s.cancelledAt;
            return (
              <li key={s.licenseId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <span className="font-semibold">{s.planTitle}</span>
                  <span className="text-muted">
                    {" "}· {canceled ? `ends ${date(s.renewalDate)} (renewal canceled)` : `renews ${date(s.renewalDate)} for ${money(s.renewalAmount, s.currency)}`}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <Badge tone={canceled ? "neutral" : "ok"}>{canceled ? "Not renewing" : "Renewing"}</Badge>
                  {!canceled ? (
                    <Button size="sm" variant="ghost" onClick={() => void cancelRenewal(s)} disabled={busy !== null}>
                      {busy === s.licenseId ? <Spinner /> : null} Cancel renewal
                    </Button>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-text-2">No renewing card subscription.</p>
      )}
      {payments.length > 0 ? (
        <ul className="divide-y divide-border" aria-label="Card payments">
          {payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
              <span className="font-semibold">{p.planTitle}</span>
              <span className="flex flex-wrap items-center gap-3 text-text-2">
                {p.type && p.type !== "payment" ? <Badge tone="neutral">{p.type === "refund" ? "Refund" : "Dispute"}</Badge> : null}
                {money(p.gross, p.currency)}
                <span className="text-muted">{date(p.createdAt)}</span>
                <a href={p.invoiceUrl} target="_blank" rel="noopener" className="font-semibold text-accent underline-offset-2 hover:underline">Invoice (PDF)</a>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted">
        Card payments are sold and invoiced by Freemius, our reseller and merchant of record. Canceling a renewal keeps Premium until the end of the period already paid.
      </p>
    </div>
  );
}
