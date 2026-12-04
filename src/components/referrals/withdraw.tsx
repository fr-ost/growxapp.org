"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { cancelWithdrawalAction, requestWithdrawalAction, type ReferralFormState } from "@/app/dashboard/referral-actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { Badge, Notice } from "@/components/ui/primitives";
import { formatUsd } from "@/config/pricing";
import { PAYOUT_NETWORKS, type PayoutNetworkId } from "@/config/referrals";
import { validatePayoutAddress } from "@/lib/referrals/address";
import { formatDeadline, usdMinor } from "./format";
import { useFocusAfterRender } from "@/components/ui/use-focus-after-render";

const initial: ReferralFormState = {};

export interface OpenWithdrawal {
  id: string;
  amountMinor: number;
  network: PayoutNetworkId;
  displayAddress: string;
  status: "pending" | "processing";
  /** The new-address wait has not passed yet (decided by the server clock). */
  holdActive: boolean;
  holdUntil: string | null;
}

/**
 * "12", "12.5", "12.50" or "$12" to cents; null otherwise. A single decimal comma ("25,50", what comma-decimal keypads
 * type) reads as a point; "1,000" stays invalid (three decimals), so a thousands separator is never misread. The
 * confirm step always posts the amount as "25.50", which the server parses the same way.
 */
export function parseDollars(raw: string): number | null {
  let v = raw.trim().replace(/^\$/, "");
  if (!v.includes(".") && (v.match(/,/g) ?? []).length === 1) v = v.replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return null;
  const [whole, frac = ""] = v.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

/**
 * The client checks before the confirm step. Pure (tested). An amount that does not parse gets its own line; the
 * server's invalid_amount and below_minimum keep "The minimum is ..." (section 6 action messages).
 */
export function reviewErrors(p: { amount: string; network: PayoutNetworkId | null; address: string; availableMinor: number; minCents: number }): {
  amount?: string;
  network?: string;
  address?: string;
} {
  const next: { amount?: string; network?: string; address?: string } = {};
  const cents = parseDollars(p.amount);
  if (cents === null) next.amount = "Enter an amount like 12.50.";
  else if (cents < p.minCents) next.amount = `The minimum is ${formatUsd(p.minCents)}.`;
  else if (cents > p.availableMinor) next.amount = "That is more than your available balance.";
  if (!p.network) next.network = "Choose a network.";
  else if (!validatePayoutAddress(p.network, p.address).ok) next.address = "Check the address: it is not a valid address for this network.";
  return next;
}

function SubmitButton({ idle, busy, variant = "primary" }: { idle: string; busy: string; variant?: "primary" | "secondary" | "ghost" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending} aria-busy={pending}>
      {pending ? <Spinner /> : null}
      {pending ? busy : idle}
    </Button>
  );
}

/** The open request: pending can be canceled; processing ("Being paid") cannot. */
function OpenRequest({ w, holdHours, cancel }: { w: OpenWithdrawal; holdHours: number; cancel: (fd: FormData) => void }) {
  const network = PAYOUT_NETWORKS.find((n) => n.id === w.network);
  const held = w.status === "pending" && w.holdActive;
  return (
    <div className="space-y-3 rounded-xl border border-border p-4" data-testid="open-withdrawal">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {formatUsd(w.amountMinor)} <span className="font-normal text-text-2">on {network?.label ?? w.network}</span>
        </span>
        <Badge tone={w.status === "processing" ? "accent" : "neutral"}>{w.status === "processing" ? "Being paid" : "Pending"}</Badge>
      </div>
      <p className="break-all font-mono text-xs text-text-2">{w.displayAddress}</p>
      {held ? (
        <p className="text-sm text-text-2">
          New addresses wait {holdHours} hours before the payout can be sent ({formatDeadline(w.holdUntil)}).
        </p>
      ) : null}
      {w.status === "processing" ? (
        <p className="text-sm text-text-2">Being paid: it can no longer be canceled.</p>
      ) : (
        <form action={cancel}>
          <input type="hidden" name="id" value={w.id} />
          <SubmitButton idle="Cancel request" busy="Canceling..." variant="secondary" />
        </form>
      )}
    </div>
  );
}

/**
 * Payout requests (docs/REFERRALS.md sections 1.8 and 6): amount, network, address, then a confirm step that repeats
 * the amount, the network and the FULL address. One open request at a time. Rendered whether or not a request is open,
 * so the result message stays visible after the page refreshes.
 */
export function Withdraw({
  open,
  availableMinor,
  minCents,
  holdHours,
  networks,
  paidHoldKeys,
}: {
  open: OpenWithdrawal | null;
  availableMinor: number;
  minCents: number;
  holdHours: number;
  networks: PayoutNetworkId[];
  /** `network:canonicalAddress` of every paid request (an address paid before has no wait). */
  paidHoldKeys: string[];
}) {
  const [state, action] = useActionState(requestWithdrawalAction, initial);
  const [cancelState, cancelAction] = useActionState(cancelWithdrawalAction, initial);
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState<PayoutNetworkId | null>(null);
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<{ amount?: string; network?: string; address?: string }>({});
  const [confirm, setConfirm] = useState<{ cents: number; network: PayoutNetworkId; address: string; display: string; first: boolean } | null>(null);
  // The newest result of either form is the one shown.
  const [seen, setSeen] = useState({ state, cancelState });
  const [latest, setLatest] = useState<ReferralFormState>(initial);
  const focusAfterRender = useFocusAfterRender();
  if (state !== seen.state) {
    setSeen({ state, cancelState });
    setLatest(state);
    setConfirm(null);
    if (state.ok) {
      setAmount("");
      setAddress("");
      setNetwork(null);
    }
    // The focused Request payout button is gone: focus the result.
    focusAfterRender("#withdraw-result");
  } else if (cancelState !== seen.cancelState) {
    setSeen({ state, cancelState });
    setLatest(cancelState);
    focusAfterRender("#withdraw-result");
  }

  const choices = PAYOUT_NETWORKS.filter((n) => networks.includes(n.id));

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    const next = reviewErrors({ amount, network, address, availableMinor, minCents });
    setErrors(next);
    // Focus the first invalid control (its error is linked to it), or the confirm step's title.
    if (next.amount) return focusAfterRender("#withdraw_amount");
    if (next.network) return focusAfterRender('input[name="withdraw_network"]');
    if (next.address) return focusAfterRender("#withdraw_address");
    const cents = parseDollars(amount);
    const checked = network ? validatePayoutAddress(network, address) : null;
    if (cents === null || !network || !checked?.ok) return;
    setConfirm({ cents, network, address: checked.address, display: checked.display, first: !paidHoldKeys.includes(`${network}:${checked.address}`) });
    focusAfterRender("#withdraw-confirm-title");
  };

  const message = latest.message ? (
    <div id="withdraw-result" tabIndex={-1} className="outline-none">
      <Notice tone={latest.ok ? "success" : "error"}>{latest.message}</Notice>
    </div>
  ) : null;
  const errorList = [errors.amount, errors.network, errors.address].filter(Boolean);
  if (open) {
    return (
      <div className="space-y-3">
        {message}
        <OpenRequest w={open} holdHours={holdHours} cancel={cancelAction} />
      </div>
    );
  }
  if (availableMinor < minCents) {
    return (
      <div className="space-y-3">
        {message}
        <p className="text-sm text-text-2">You can request a payout once your available balance is at least {formatUsd(minCents)}.</p>
      </div>
    );
  }
  if (confirm) {
    const label = PAYOUT_NETWORKS.find((n) => n.id === confirm.network)?.label ?? confirm.network;
    return (
      <form action={action} className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4" role="group" aria-labelledby="withdraw-confirm-title" data-testid="withdraw-confirm">
        <input type="hidden" name="amount" value={(confirm.cents / 100).toFixed(2)} />
        <input type="hidden" name="network" value={confirm.network} />
        <input type="hidden" name="address" value={confirm.address} />
        <p id="withdraw-confirm-title" tabIndex={-1} className="font-bold outline-none">
          Send {formatUsd(confirm.cents)} as {label}?
        </p>
        <dl className="space-y-2 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Network</dt>
            <dd className="mt-0.5 font-semibold">{label}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Address</dt>
            <dd className="mt-0.5 break-all font-mono text-sm font-semibold">{confirm.display}</dd>
          </div>
        </dl>
        <Notice tone="warn">Send only to an address on this network. Blockchain transfers cannot be reversed, and funds sent to a wrong address or network are lost.</Notice>
        <p className="text-sm text-text-2">Network fees are on us.</p>
        {confirm.first ? <p className="text-sm text-text-2">New addresses wait {holdHours} hours before the payout can be sent.</p> : null}
        <div className="flex flex-wrap gap-3">
          <SubmitButton idle="Request payout" busy="Sending..." />
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setConfirm(null);
              focusAfterRender("#withdraw-review");
            }}
          >
            Go back
          </Button>
        </div>
      </form>
    );
  }
  return (
    <form onSubmit={review} className="space-y-4" noValidate data-testid="withdraw-form">
      {message}
      {/* One announcement for the client checks; each error is also linked to its control, which takes focus. */}
      <p role="alert" className="sr-only" data-testid="withdraw-review-errors">
        {errorList.length ? `Check the form: ${errorList.join(" ")}` : ""}
      </p>
      <Field
        label="Amount (USD)"
        id="withdraw_amount"
        inputMode="decimal"
        autoComplete="off"
        placeholder={(minCents / 100).toFixed(2)}
        hint={`From ${formatUsd(minCents)} up to your available ${usdMinor(availableMinor)}.`}
        error={errors.amount}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <fieldset aria-describedby={errors.network ? "withdraw_network-error" : undefined}>
        <legend className="mb-1.5 block text-sm font-semibold text-text">Network</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((n) => (
            <label
              key={n.id}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--accent-ring)] ${network === n.id ? "border-accent bg-accent-soft text-accent" : "border-border-strong"}`}
            >
              <input type="radio" className="sr-only" name="withdraw_network" value={n.id} checked={network === n.id} onChange={() => setNetwork(n.id)} />
              {n.label}
            </label>
          ))}
        </div>
        {errors.network ? (
          <p id="withdraw_network-error" className="mt-1.5 text-sm font-medium text-danger">
            {errors.network}
          </p>
        ) : null}
      </fieldset>
      <Field
        label="Receiving address"
        id="withdraw_address"
        autoComplete="off"
        spellCheck={false}
        className="[&_input]:font-mono"
        error={errors.address}
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />
      <Button id="withdraw-review" type="submit">
        Review payout
      </Button>
    </form>
  );
}
