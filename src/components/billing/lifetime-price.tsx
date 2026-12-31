"use client";

import { EARLY_BIRD_LIMIT, getTier, monthsOfMonthly } from "@/config/pricing";
import { useBillingOptions } from "./use-billing-options";

/**
 * Lifetime price block. While early-bird spots remain the regular price is struck through and the
 * early price is shown with a progress bar of claimed spots. The numbers come from the server
 * (verified purchases in the database); nothing here is invented or animated to create urgency.
 */
export function LifetimePrice() {
  const tier = getTier("PRO_LIFETIME");
  const opts = useBillingOptions();
  const eb = opts?.earlyBird;
  const total = eb?.total ?? EARLY_BIRD_LIMIT;
  const remaining = eb?.remaining ?? null;
  const showEarly = eb?.state === "available" && tier.earlyBird;
  const claimed = remaining === null ? null : total - remaining;
  const pct = claimed === null ? 0 : Math.min(100, Math.round((claimed / total) * 100));

  return (
    <div>
      <p className="mt-4">
        <span className="flex flex-wrap items-baseline gap-x-2 font-display text-[2.75rem] font-extrabold leading-none">
          {showEarly ? (
            <>
              <s className="font-sans text-xl font-bold text-muted tabular-nums decoration-2" aria-label={`Regular price ${tier.priceLabel}`}>{tier.priceLabel}</s> {tier.earlyBird!.priceLabel}
            </>
          ) : (
            tier.priceLabel
          )}
        </span>{" "}
        <span className="mt-1.5 block font-semibold text-text-2">{tier.cadence}</span>
      </p>
      <p className="mt-3 text-[0.9375rem]">
        Costs about {monthsOfMonthly((showEarly ? tier.earlyBird?.priceCents : tier.priceCents) ?? 0)} months of Monthly. Every month after is free.
      </p>

      {showEarly ? (
        <div className="mt-4 rounded-2xl bg-tint p-4">
          <p className="text-sm font-semibold text-accent-ink">
            Early-bird price for the first {total} buyers
          </p>
          {remaining !== null ? (
            <>
              <div
                className="mt-2.5 h-2 overflow-clip rounded-full bg-white"
                role="progressbar"
                aria-label="Early-bird spots taken"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={claimed ?? 0}
              >
                <div className="bg-accent h-full rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-xs font-semibold text-text-2 tabular-nums">
                {remaining} of {total} spots left<span className="font-normal">, then {tier.priceLabel}</span>
              </p>
            </>
          ) : null}
        </div>
      ) : eb?.state === "temporarily_unavailable" ? (
        <p className="mt-4 rounded-2xl bg-tint p-4 text-sm text-text-2">
          Early-bird spots ({tier.earlyBird?.priceLabel}) are all reserved by people checking out right now. If a payment is not completed they open up again, so check back shortly.
        </p>
      ) : null}
    </div>
  );
}
