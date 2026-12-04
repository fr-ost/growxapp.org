"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { buyPlanWithBalanceAction, type ReferralFormState } from "@/app/dashboard/referral-actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { formatUsd } from "@/config/pricing";
import type { BalancePlan } from "@/config/referrals";

const initial: ReferralFormState = {};
const PLAN_NAME: Record<BalancePlan, string> = { PRO_MONTHLY: "Monthly", PRO_YEARLY: "Yearly" };

/** A random v4 uuid (crypto.randomUUID needs a secure context; getRandomValues does not). */
export function newRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function BuyButton({ plan, price }: { plan: BalancePlan; price: number }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? <Spinner /> : null}
      {pending ? "Buying..." : `Buy ${PLAN_NAME[plan]} for ${formatUsd(price)}`}
    </Button>
  );
}

/**
 * Premium bought with the available balance (docs/REFERRALS.md sections 1.7 and 6). The request id is made when the
 * confirm step opens, kept when the server refuses (a retry is the same purchase), and dropped after a purchase, so a
 * double submit buys once.
 */
export function BuyWithBalance({
  prices,
  availableMinor,
  lifetime,
}: {
  prices: Record<BalancePlan, number>;
  availableMinor: number;
  lifetime: boolean;
}) {
  const [state, action] = useActionState(buyPlanWithBalanceAction, initial);
  const [confirm, setConfirm] = useState<{ plan: BalancePlan; requestId: string } | null>(null);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setConfirm(null);
  }

  if (lifetime) return <p className="text-sm text-text-2">Lifetime accounts earn commission only.</p>;

  const plans: BalancePlan[] = ["PRO_MONTHLY", "PRO_YEARLY"];
  return (
    <div className="space-y-3" data-testid="buy-with-balance">
      {state.message && (state.ok || !confirm) ? <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice> : null}
      {confirm ? (
        <form action={action} className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4" role="dialog" aria-labelledby="buy-confirm-title">
          <input type="hidden" name="product" value={confirm.plan} />
          <input type="hidden" name="request_id" value={confirm.requestId} />
          <p id="buy-confirm-title" className="text-sm font-semibold">
            Buy Premium {PLAN_NAME[confirm.plan]} for {formatUsd(prices[confirm.plan])} from your balance? This is a one-time purchase and final. The days are added
            after your current plan or trial ends.
          </p>
          {state.message && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
          <div className="flex flex-wrap gap-3">
            <BuyButton plan={confirm.plan} price={prices[confirm.plan]} />
            <Button type="button" variant="ghost" onClick={() => setConfirm(null)}>
              Go back
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-3">
          {plans.map((plan) => {
            const covered = prices[plan] > 0 && availableMinor >= prices[plan];
            return (
              <Button key={plan} type="button" variant="secondary" disabled={!covered} onClick={() => setConfirm({ plan, requestId: newRequestId() })}>
                Buy {PLAN_NAME[plan]} with balance ({formatUsd(prices[plan])})
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}
