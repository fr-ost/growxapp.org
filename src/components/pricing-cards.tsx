import { BuyButtons } from "@/components/billing/buy-buttons";
import { LifetimePrice } from "@/components/billing/lifetime-price";
import { IconCheck } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { TRIAL_DAYS, YEARLY_PER_MONTH, formatUsd, pricingTiers, yearlySavings } from "@/config/pricing";
import type { ProductId } from "@/lib/billing/catalog";

/** 12 Monthly payments against one Yearly payment, from the configured prices (tests/pricing-savings.test.ts). */
const save = yearlySavings();

const perks: Record<string, string[]> = {
  FREE: ["Slow auto follow, about 100 a day", "Schedule up to 10 posts at a time", "Who followed back & Growth Score", "Who unfollowed you (7 days)", "Fresh posts to reply to & cleanup scan"],
  PRO_MONTHLY: ["Everything in Free", "Balanced, Turbo & X Premium paces", "GrowX AI writer & AI Reply Assistant", "Unlimited scheduling & evergreen", "Full analytics & follower history", "Bulk unfollow & auto cleanup"],
  PRO_YEARLY: ["Everything in Premium", `About ${YEARLY_PER_MONTH} per month`, "One payment for 365 days"],
  PRO_LIFETIME: ["Everything in Premium", "Pay once", "No renewal payments"],
};

/**
 * The four plans. The Yearly card is solid red and says what it saves against 12 Monthly payments: real numbers only,
 * computed from the prices. There is no sales data behind a "most popular" claim, so nothing claims it.
 */
export function PricingCards() {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
      {pricingTiers.map((t) => {
        const hot = !!t.highlight;
        return (
          <li key={t.id} className={`flex flex-col rounded-3xl p-6 ${hot ? "on-ink bg-accent text-white" : "border border-hairline-strong bg-white"}`}>
            <h3 className="text-lg font-bold">{t.name}</h3>
            {t.id === "PRO_LIFETIME" ? (
              <LifetimePrice />
            ) : (
              <p className="mt-4">
                <span className="block font-display text-[2.75rem] font-extrabold leading-none">{t.priceLabel}</span>{" "}
                <span className={`mt-1.5 block font-semibold ${hot ? "" : "text-text-2"}`}>{t.cadence}</span>
              </p>
            )}
            {hot ? (
              <>
                <p className="mt-3 self-start rounded-full bg-white px-3 py-1 text-sm font-bold text-accent-ink">Best value, save {save.pct}%</p>
                <p className="mt-3 text-[0.9375rem]">
                  You save {formatUsd(save.savedCents)} a year. 12 Monthly payments cost {formatUsd(save.yearOfMonthlyCents)}.
                </p>
              </>
            ) : null}
            <p className={`mt-3 text-[0.9375rem] ${hot ? "" : "text-text-2"}`}>{t.blurb}</p>
            <ul className={`mb-8 mt-5 space-y-2.5 border-t pt-5 text-[0.9375rem] ${hot ? "border-white/35" : "border-hairline text-text-2"}`}>
              {(perks[t.id] ?? []).map((p) => (
                <li key={p} className="flex gap-2.5">
                  <IconCheck size={18} className={`mt-0.5 shrink-0 ${hot ? "text-white" : "text-accent"}`} /> {p}
                </li>
              ))}
            </ul>
            <div className="mt-auto">
              {t.id === "FREE" ? (
                <>
                  <LinkButton href="/signup" variant="dark" className="w-full">
                    Start free
                  </LinkButton>
                  <p className="mt-2.5 text-center text-sm text-text-2">Then try Premium free for {TRIAL_DAYS} days. No credit card.</p>
                </>
              ) : (
                <BuyButtons product={t.id as ProductId} variant={hot ? "white" : "secondary"} />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
