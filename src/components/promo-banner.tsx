import { DashboardOptIn } from "@/components/dashboard-opt-in";
import { LinkButton } from "@/components/ui/button";
import { PROMO, PROMO_PRICE, PROMO_REGULAR_PRICE } from "@/config/promo";
import s from "./promo-banner.module.css";

/** A firework: two rings of rays and a ring of dots, each of them one dashed circle. */
function Firework({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="-50 -50 100 100" fill="none" stroke="currentColor" className={`${s.firework} ${className}`}>
      <circle r="18" strokeWidth="12" pathLength="12" strokeDasharray=".16 .84" strokeDashoffset=".08" />
      <circle r="34" strokeWidth="12" pathLength="12" strokeDasharray=".09 .91" strokeDashoffset=".045" />
      <circle r="45.5" strokeWidth="5" pathLength="12" strokeDasharray="0 1" strokeLinecap="round" />
    </svg>
  );
}

/** The coupon on the dashboard, with the marketing consent box below it. Who sees it: showPromo (src/config/promo.ts). */
export function PromoBanner({ optedIn }: { optedIn: boolean }) {
  return (
    <section aria-labelledby="promo-title" data-testid="promo-banner" className="overflow-hidden rounded-3xl bg-accent-soft">
      <div className={`on-ink ${s.night} grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_14rem] md:items-center md:gap-12`}>
        <Firework className={s.gold} />
        <Firework className={s.pink} />
        <div className="min-w-0">
          <p className={`font-semibold ${s.greeting}`}>{PROMO.greeting}</p>
          <h2 id="promo-title" className="mt-1 text-3xl font-extrabold sm:text-4xl">
            {PROMO.percentOff}% off Premium Lifetime
          </h2>
          <p className="mt-3">
            Pay {PROMO_PRICE} once instead of {PROMO_REGULAR_PRICE}. Lifetime plan only, until <span className="whitespace-nowrap">{PROMO.lastDay}</span>.
          </p>
          <p className="mt-2 text-sm text-white/85">
            At checkout, choose Pay by card and enter the code under &ldquo;Have a promotional code?&rdquo;. It does not work for crypto payments.
          </p>
        </div>
        <div className="grid gap-5">
          <div className={s.ticket}>
            <p className={s.label}>Your code</p>
            <p className={`font-display select-all ${s.code}`}>{PROMO.code}</p>
          </div>
          <LinkButton href="/checkout?plan=PRO_LIFETIME" variant="white" className="w-full">
            Get Lifetime
          </LinkButton>
        </div>
      </div>
      <DashboardOptIn optedIn={optedIn} />
    </section>
  );
}
