"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { buyPlanWithBalanceAction, type ReferralFormState } from "@/app/dashboard/referral-actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { formatUsd } from "@/config/pricing";
import type { BalancePlan } from "@/config/referrals";
import { useFocusAfterRender } from "@/components/ui/use-focus-after-render";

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
 * What BuyWithBalance shows for a given state. Pure (tested). The last result shows on top while no confirm step is
 * open; inside a confirm step a refusal shows only when it belongs to that step's purchase (same request id: a retry of
 * the same purchase keeps its id), never in a step opened afterwards for another (or the same) plan.
 */
export function buyView(p: { confirm: { plan: BalancePlan; requestId: string } | null; state: ReferralFormState }) {
  const tone = p.state.ok ? ("success" as const) : ("error" as const);
  return {
    topNotice: p.state.message && (p.state.ok || !p.confirm) ? { tone, text: p.state.message } : null,
    confirmError:
      p.confirm && !p.state.ok && p.state.message && (p.state.subject === undefined || p.state.subject === p.confirm.requestId) ? p.state.message : null,
  };
}

const TITLE = "buy-confirm-title";
const buttonId = (plan: BalancePlan) => `buy-balance-${plan.toLowerCase()}`;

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
  const focusAfterRender = useFocusAfterRender();
  if (state !== seen) {
    setSeen(state);
    if (state.ok) {
      setConfirm(null);
      focusAfterRender("#buy-balance-result");
    }
  }

  if (lifetime) return <p className="text-sm text-text-2">You already have Premium for life, so there is nothing to buy. You can withdraw your balance below.</p>;

  const view = buyView({ confirm, state });
  const plans: BalancePlan[] = ["PRO_MONTHLY", "PRO_YEARLY"];
  return (
    <div className="space-y-3" data-testid="buy-with-balance">
      {view.topNotice ? (
        <div id="buy-balance-result" tabIndex={-1} className="outline-none">
          <Notice tone={view.topNotice.tone}>{view.topNotice.text}</Notice>
        </div>
      ) : null}
      {confirm ? (
        <BuyConfirmStep
          plan={confirm.plan}
          requestId={confirm.requestId}
          price={prices[confirm.plan]}
          error={view.confirmError}
          action={action}
          onBack={() => {
            setConfirm(null);
            // back to the Buy button that opened the step
            focusAfterRender(`#${buttonId(confirm.plan)}`);
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-3">
          {plans.map((plan) => {
            const covered = prices[plan] > 0 && availableMinor >= prices[plan];
            return (
              <Button
                key={plan}
                id={buttonId(plan)}
                type="button"
                variant="secondary"
                disabled={!covered}
                onClick={() => {
                  setConfirm({ plan, requestId: newRequestId() });
                  focusAfterRender(`#${TITLE}`);
                }}
              >
                Buy {PLAN_NAME[plan]} with balance ({formatUsd(prices[plan])})
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** The confirm step: an inline group labelled by its title, which takes focus when it opens. Exported for the markup tests. */
export function BuyConfirmStep({
  plan,
  requestId,
  price,
  error,
  action,
  onBack,
}: {
  plan: BalancePlan;
  requestId: string;
  price: number;
  error: string | null;
  action: (fd: FormData) => void;
  onBack: () => void;
}) {
  return (
    <form action={action} className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4" role="group" aria-labelledby={TITLE}>
      <input type="hidden" name="product" value={plan} />
      <input type="hidden" name="request_id" value={requestId} />
      <p id={TITLE} tabIndex={-1} className="text-sm font-semibold outline-none">
        Buy Premium {PLAN_NAME[plan]} for {formatUsd(price)} from your balance? This is a one-time purchase and final. The days are added after your current
        plan or trial ends.
      </p>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-3">
        <BuyButton plan={plan} price={price} />
        <Button type="button" variant="ghost" onClick={onBack}>
          Go back
        </Button>
      </div>
    </form>
  );
}
