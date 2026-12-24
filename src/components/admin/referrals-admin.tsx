"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Spinner } from "@/components/auth-form";
import { CopyButton } from "@/components/tools/ui";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { isPayoutNetwork } from "@/config/referrals";
import { validateTxHash } from "@/lib/referrals/address";
import { networkLabel, usd } from "./referral-view";

const input = "h-10 w-full rounded-lg border border-border-strong bg-white px-3 text-sm focus:border-accent focus:outline-none";

type Json = { status?: string; error?: { message?: string }; [k: string]: unknown };

async function post(url: string, body: unknown): Promise<{ ok: boolean; json: Json }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
    return { ok: res.ok, json: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, json: { error: { message: "Network error." } } };
  }
}

const reasonOk = (r: string) => r.trim().length >= 3 && r.trim().length <= 500;
const hashOk = (network: string, h: string) => isPayoutNetwork(network) && validateTxHash(network, h).ok;

/** What the withdrawal controls need; the full address is only sent while the request is processing. */
export interface WithdrawalActionView {
  id: string;
  status: "pending" | "processing" | "paid" | "rejected" | "canceled";
  network: string;
  amountMinor: number;
  availableMinor: number;
  /** Full address (EIP-55 for EVM), present only while processing. */
  displayAddress: string | null;
  startedAt: string | null;
  /** Rejected or canceled after a start: "Record as paid" is allowed (admin_correct_withdrawal's rule). */
  correctable: boolean;
  /** The new-address wait has not ended yet (computed on the server). */
  onHold: boolean;
  holdUntilLabel: string | null;
  /** The request belongs to the viewing admin: start, release, mark paid, reject and record as paid are all refused. */
  isSelf: boolean;
  /** The requester's account was deleted: the balance is forfeited, so no payout starts (reject closes the request). */
  accountDeleted?: boolean;
}

type Mode = "start" | "approve" | "release" | "reject" | "correct";

const SUCCESS: Record<Mode, string> = {
  start: "Payout started. Send the funds by hand, then mark it paid with the transaction hash.",
  approve: "Marked as paid.",
  release: "Released: the request is pending again.",
  reject: "Rejected: the amount is back in the user's balance.",
  correct: "Recorded as paid. The amount was debited from the user's balance again.",
};

/**
 * Statuses that mean the server's request is no longer what this page rendered (another administrator acted, the user
 * canceled, the account was deleted or the hold is still running): the page reloads so the row shows its real status and
 * controls (for example Record as paid on a request rejected or canceled after its payout started), and stale controls go away.
 */
const STALE_VIEW = new Set(["state_changed", "not_pending", "not_processing", "not_correctable", "account_deleted", "on_hold"]);

/**
 * What one action's response means for the controls: the message, whether the page reloads and whether the controls
 * close. Pure, so it can be tested without a browser.
 */
export function withdrawalActionOutcome(mode: Mode, r: { ok: boolean; json: Json }): { tone: "success" | "error"; text: string; refresh: boolean; close: boolean } {
  if (r.ok) return { tone: "success", text: `${SUCCESS[mode]} Recorded in the audit log.`, refresh: true, close: true };
  const status = typeof r.json.status === "string" ? r.json.status : "";
  const server = r.json.error?.message;
  if (!STALE_VIEW.has(status)) return { tone: "error", text: server ?? "The change was not saved.", refresh: false, close: false };
  let text = `${server ?? "This request changed. Review it again."} The list now shows its current status.`;
  // Funds may already be on their way: say how to book them if the request ended up rejected or canceled.
  if (mode === "approve" && status === "not_processing")
    text += " If you already sent the funds and the request is now rejected or canceled, record them with Record as paid on that request (All tab).";
  return { tone: "error", text, refresh: true, close: true };
}

/**
 * Keeps the last stale-view message above the list: the reload can remove the row from a filtered tab (Pending,
 * Processing, Open), which would unmount its controls and lose a message kept there.
 */
const FlashContext = createContext<((f: { id: string; text: string } | null) => void) | null>(null);

export function WithdrawalFlash({ children }: { children: ReactNode }) {
  const [flash, setFlash] = useState<{ id: string; text: string } | null>(null);
  const show = useCallback((f: { id: string; text: string } | null) => setFlash(f), []);
  return (
    <FlashContext.Provider value={show}>
      {flash ? (
        <div data-testid="withdrawal-flash" role="alert" className="mb-4">
          <Notice tone="warn">{flash.text}</Notice>
        </div>
      ) : null}
      {children}
    </FlashContext.Provider>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
    </label>
  );
}

/**
 * The payout controls of one withdrawal request (docs/REFERRALS.md section 7): Start payout and Reject while pending;
 * the address and amount with Copy buttons, Mark paid, Release and Reject while processing; Record as paid for a request
 * rejected or canceled after its payout started. Every action asks for an explicit confirmation; the server checks everything again.
 */
export function WithdrawalActions({ w }: { w: WithdrawalActionView }) {
  const router = useRouter();
  const flash = useContext(FlashContext);
  const [mode, setMode] = useState<Mode | null>(null);
  const [reason, setReason] = useState("");
  const [txHash, setTxHash] = useState("");
  const [noFunds, setNoFunds] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const amount = usd(w.amountMinor);
  const network = networkLabel(w.network);

  const reset = () => {
    setMode(null);
    setReason("");
    setTxHash("");
    setNoFunds(false);
    setConfirming(false);
  };
  const open = (m: Mode) => {
    setMsg(null);
    if (mode === m) reset();
    else {
      reset();
      setMode(m);
    }
  };

  const run = async () => {
    if (!mode) return;
    setBusy(true);
    const body =
      mode === "start"
        ? { action: "start" }
        : mode === "approve"
          ? { action: "approve", txHash: txHash.trim() }
          : mode === "correct"
            ? { action: "correct", txHash: txHash.trim(), reason: reason.trim() }
            : mode === "reject"
              ? // the status this admin acted on: 'processing' only gets here with "No funds were sent" ticked (ready)
                { action: "reject", reason: reason.trim(), expected: w.status === "processing" ? "processing" : "pending" }
              : { action: mode, reason: reason.trim() };
    const r = await post(`/api/admin/withdrawals/${w.id}`, body);
    const out = withdrawalActionOutcome(mode, r);
    if (out.refresh && !r.ok && flash) {
      // the view was stale: the message goes above the list, since the reload can take this row off a filtered tab
      flash({ id: w.id, text: `${amount} on ${network}: ${out.text}` });
      setMsg(null);
    } else {
      if (r.ok) flash?.(null); // a later success clears an older stale-view message
      setMsg({ tone: out.tone, text: out.text });
    }
    if (out.close) reset();
    else setConfirming(false);
    if (out.refresh) router.refresh();
    setBusy(false);
  };

  const hashValid = hashOk(w.network, txHash);
  const ready =
    mode === "start"
      ? !w.onHold && !w.isSelf && !w.accountDeleted
      : mode === "approve"
        ? hashValid
        : mode === "correct"
          ? hashValid && reasonOk(reason)
          : mode === "release" || mode === "reject"
            ? reasonOk(reason) && (w.status !== "processing" || noFunds)
            : false;

  const question: Record<Mode, ReactNode> = {
    start: <>You will send <strong>{amount}</strong> on <strong>{network}</strong> by hand. The user can no longer cancel.</>,
    approve: <>Record <strong>{amount}</strong> on <strong>{network}</strong> as paid with this transaction? This cannot be undone.</>,
    release: <>Put this request back to pending? Only do this when no funds were sent.</>,
    reject: <>Reject this request? <strong>{amount}</strong> returns to the user&apos;s balance.</>,
    correct: <>Record this {w.status === "canceled" ? "canceled" : "rejected"} request as paid? <strong>{amount}</strong> is debited from the user&apos;s balance again, which can make it negative.</>,
  };
  const confirmLabel: Record<Mode, string> = { start: "Start payout", approve: "Mark paid", release: "Release", reject: "Reject", correct: "Record as paid" };

  const buttons: { m: Mode; label: string; show: boolean }[] = [
    { m: "start", label: "Start payout", show: w.status === "pending" && !w.isSelf && !w.accountDeleted },
    { m: "approve", label: "Mark paid", show: w.status === "processing" && !w.isSelf },
    { m: "release", label: "Release", show: w.status === "processing" && !w.isSelf },
    { m: "reject", label: "Reject", show: (w.status === "pending" || w.status === "processing") && !w.isSelf },
    { m: "correct", label: "Record as paid", show: w.correctable && !w.isSelf },
  ];
  const visible = buttons.filter((b) => b.show);

  return (
    <div className="space-y-3" data-testid="withdrawal-actions">
      {w.status === "processing" && w.displayAddress ? (
        <div className="grid gap-3 rounded-xl border border-accent/30 bg-accent-soft/40 p-4 sm:grid-cols-[auto_1fr]" data-testid="payout-details">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Send exactly</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-lg font-bold tabular-nums">
              {amount} <span className="text-sm font-medium text-text-2">({network})</span>
              <CopyButton value={(w.amountMinor / 100).toFixed(2)} label="Copy amount" />
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">To this address</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className="break-all font-mono text-sm" data-testid="payout-address">{w.displayAddress}</span>
              <CopyButton value={w.displayAddress} label="Copy address" />
            </p>
          </div>
          <p className="text-xs text-text-2 sm:col-span-2">
            We pay the network fee: the user receives the full amount. Available balance after this request: {usd(w.availableMinor)}.
          </p>
        </div>
      ) : null}
      {w.isSelf && (w.status === "pending" || w.status === "processing" || w.correctable) ? (
        <Notice tone="info">This is your own request. Another administrator must handle it. While it is pending you can cancel it from your dashboard.</Notice>
      ) : null}
      {w.accountDeleted && w.status === "pending" && !w.isSelf ? (
        <Notice tone="warn">This account was deleted: its balance is forfeited. Reject the request instead of paying it.</Notice>
      ) : null}
      {w.status === "pending" && w.onHold && !w.accountDeleted ? (
        <p className="text-sm text-text-2">New address: the payout can start after {w.holdUntilLabel ?? "the wait"}.</p>
      ) : null}
      {visible.length ? (
        <div className="flex flex-wrap gap-2">
          {visible.map((b) => (
            <Button key={b.m} size="sm" variant={mode === b.m ? "primary" : "secondary"} onClick={() => open(b.m)} disabled={b.m === "start" && w.onHold}>
              {b.label}
            </Button>
          ))}
        </div>
      ) : null}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {mode ? (
        <div className={`space-y-3 rounded-xl border p-4 ${mode === "reject" || mode === "correct" ? "border-danger/30 bg-danger-soft/40" : "border-border"}`} data-testid={`withdrawal-${mode}`}>
          {mode === "approve" || mode === "correct" ? (
            <Field label={`Transaction hash (${network})`}>
              <input value={txHash} onChange={(e) => setTxHash(e.target.value)} maxLength={200} className={`${input} font-mono`} aria-label="Transaction hash" spellCheck={false} autoComplete="off" />
              {txHash.trim() && !hashValid ? <span className="mt-1 block text-xs text-danger">This is not a valid transaction hash for {network}.</span> : null}
            </Field>
          ) : null}
          {mode === "release" || mode === "reject" || mode === "correct" ? (
            <Field label={mode === "reject" ? "Reason (shown to the user, recorded in the audit log)" : "Reason (recorded in the audit log)"}>
              <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className={input} aria-label="Reason" />
            </Field>
          ) : null}
          {(mode === "release" || mode === "reject") && w.status === "processing" ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={noFunds} onChange={(e) => setNoFunds(e.target.checked)} className="size-4 accent-accent" />
              No funds were sent
            </label>
          ) : null}
          {confirming ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm">{question[mode]}</span>
              <Button size="sm" onClick={run} disabled={busy || !ready}>{busy ? <Spinner /> : null} Confirm: {confirmLabel[mode]}</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
            </div>
          ) : (
            <Button size="sm" onClick={() => setConfirming(true)} disabled={!ready}>{confirmLabel[mode]}…</Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Cancel a referral for abuse (reason required): its remaining commission is reversed, and Premium days it gave the
 * referrer under the old program are taken back from their remaining bonus days.
 */
export function CancelReferral({ friendId, friendLabel }: { friendId: string; friendLabel: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const run = async () => {
    setBusy(true);
    const r = await post(`/api/admin/referrals/${friendId}`, { action: "cancel", reason: reason.trim() });
    if (r.ok) {
      const days = Number(r.json.daysRemoved ?? 0);
      const reversed = Number(r.json.reversedMinor ?? 0);
      setMsg({ tone: "success", text: `Referral canceled: ${usd(reversed)} commission reversed${days ? `, ${days} bonus day${days === 1 ? "" : "s"} taken back` : ""}. Recorded in the audit log.` });
      setOpen(false);
      setReason("");
      setConfirming(false);
      router.refresh();
    } else {
      setMsg({ tone: "error", text: r.json.error?.message ?? "The change was not saved." });
      setConfirming(false);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2" data-testid="cancel-referral">
      {!open ? (
        <Button size="sm" variant="secondary" onClick={() => { setMsg(null); setOpen(true); }}>Cancel referral</Button>
      ) : (
        <div className="space-y-3 rounded-xl border border-danger/30 bg-danger-soft/40 p-3">
          <Field label="Reason (recorded in the audit log)">
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className={input} aria-label="Reason" />
          </Field>
          {confirming ? (
            <div className="space-y-2">
              <p className="text-sm">
                Cancel the referral of <strong>{friendLabel}</strong>? Its remaining commission is reversed. Premium days it gave the referrer under the old program are taken back too.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={run} disabled={busy || !reasonOk(reason)}>{busy ? <Spinner /> : null} Confirm: Cancel referral</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>Back</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setConfirming(true)} disabled={!reasonOk(reason)}>Cancel referral…</Button>
              <Button size="sm" variant="ghost" onClick={() => { setOpen(false); setReason(""); }}>Close</Button>
            </div>
          )}
        </div>
      )}
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
    </div>
  );
}
