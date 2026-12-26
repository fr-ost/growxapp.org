import { DashboardOptIn } from "@/components/dashboard-opt-in";
import { LinkButton } from "@/components/ui/button";
import { PROMO, PROMO_PRICE, PROMO_REGULAR_PRICE } from "@/config/promo";

/** The coupon on the dashboard, with the marketing consent box beside it. Who sees it: showPromo (src/config/promo.ts). */
export function PromoBanner({ optedIn }: { optedIn: boolean }) {
  return (
    <section
      aria-labelledby="promo-title"
      data-testid="promo-banner"
      className="animate-fade-up grid gap-5 rounded-2xl border border-accent/25 bg-accent-soft p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-center"
    >
      <div className="min-w-0">
        <h2 id="promo-title" className="font-display text-xl font-extrabold tracking-tight">
          {PROMO.percentOff}% off Premium Lifetime with code{" "}
          <span className="select-all rounded-md border border-dashed border-accent/50 bg-white px-2 py-0.5 font-mono text-accent-ink">{PROMO.code}</span>
        </h2>
        <p className="mt-2 text-sm text-text-2">
          Pay {PROMO_PRICE} once instead of {PROMO_REGULAR_PRICE}. Lifetime plan only, until {PROMO.lastDay}.
        </p>
        <p className="mt-1 text-sm text-text-2">
          At checkout, choose Pay by card and enter the code under &ldquo;Have a promotional code?&rdquo;. It does not work for crypto payments.
        </p>
      </div>
      <LinkButton href="/checkout?plan=PRO_LIFETIME" className="w-full md:w-auto">
        Get Lifetime
      </LinkButton>
      <DashboardOptIn optedIn={optedIn} />
    </section>
  );
}
