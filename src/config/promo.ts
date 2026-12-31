import { formatUsd, pricingTiers } from "@/config/pricing";

/**
 * The coupon shown on the dashboard (src/components/promo-banner.tsx). The discount itself lives in the Freemius
 * dashboard (Coupons): this only advertises it, so code, percent and dates here must match it. Freemius takes the code
 * on its own checkout (card or PayPal), and the crypto checkout has no codes. The banner stops by itself at `endsAt`.
 */
export const PROMO = {
  greeting: "Happy New Year 2027",
  code: "NEW27",
  percentOff: 27,
  /** The first moment after the last valid day (UTC). */
  endsAt: "2027-01-09T00:00:00Z",
  lastDay: "January 8, 2027",
} as const;

export const promoActive = (now: number): boolean => now < Date.parse(PROMO.endsAt);

const LIFETIME_CENTS = pricingTiers.find((t) => t.id === "PRO_LIFETIME")!.priceCents!;
export const PROMO_REGULAR_PRICE = formatUsd(LIFETIME_CENTS);
/** The price with the code, rounded to the cent like the Freemius checkout does (seen there on 2026-12-26: 10% off was $53.99). */
export const PROMO_PRICE = formatUsd(LIFETIME_CENTS - Math.round((LIFETIME_CENTS * PROMO.percentOff) / 100));

/**
 * Who sees it. `plan` is the account's effective plan, or null when it could not be loaded (then nothing is offered).
 * The code is for the regular Lifetime plan by card, so it is not shown to Lifetime owners, while card payment is
 * closed, or while the cheaper early-bird plan (another Freemius plan) is on sale.
 */
export function showPromo(o: { now: number; plan: string | null; cardOpen: boolean; earlyBirdOn: boolean }): boolean {
  return promoActive(o.now) && o.cardOpen && !o.earlyBirdOn && o.plan !== null && o.plan !== "PRO_LIFETIME";
}
