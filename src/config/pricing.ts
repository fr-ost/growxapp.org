import { byCard } from "@/config/payment-copy";

/** "$15.89" from cents. */
export const formatUsd = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/**
 * Premium Yearly, in cents ($14.99 until 22 Dec 2026). The label, the price per month and the saving are all computed
 * from it. Card payments are charged by Freemius at the price set there, so change it in the Freemius dashboard too
 * (docs/FREEMIUS.md, "Changing a price").
 */
const YEARLY_CENTS = 1999;
/** Yearly divided by 12, rounded to the cent ("$1.67"). */
export const YEARLY_PER_MONTH = formatUsd(Math.round(YEARLY_CENTS / 12));

/**
 * Single source of truth for pricing (display + the trusted server catalog in
 * src/lib/billing/catalog.ts). Whether checkout is actually available is a
 * server-side decision made from provider configuration, not a constant here.
 */
export type PaidPlanId = "PRO_MONTHLY" | "PRO_YEARLY" | "PRO_LIFETIME";
export type PricingTierId = "FREE" | "PRO_MONTHLY" | "PRO_YEARLY" | "PRO_LIFETIME";

export interface PricingTier {
  id: PricingTierId;
  /** Entitlement plan this tier maps to once purchased. */
  entitlementPlan: "FREE" | PaidPlanId;
  name: string;
  /** Price in USD cents; null for free. */
  priceCents: number | null;
  currency: "USD";
  interval: "month" | "year" | "once" | null;
  priceLabel: string;
  cadence: string;
  blurb: string;
  /** Lifetime tier only: early-bird price for the first `earlyBird.limit` successful purchases (enforced in the database). */
  earlyBird?: { priceCents: number; priceLabel: string; limit: number };
  highlight?: boolean;
}

export const pricingTiers: readonly PricingTier[] = [
  {
    id: "FREE",
    entitlementPlan: "FREE",
    name: "Free",
    priceCents: 0,
    currency: "USD",
    interval: null,
    priceLabel: "$0",
    cadence: "forever",
    blurb: "Grow, post and track on X. Free forever.",
  },
  {
    id: "PRO_MONTHLY",
    entitlementPlan: "PRO_MONTHLY",
    name: "Premium Monthly",
    priceCents: 299,
    currency: "USD",
    interval: "month",
    priceLabel: "$2.99",
    cadence: "for 30 days",
    blurb: byCard("30 days of Premium, prepaid. No automatic renewal.", "Monthly Premium: renews by card until you cancel, or 30 days prepaid in crypto."),
  },
  {
    id: "PRO_YEARLY",
    entitlementPlan: "PRO_YEARLY",
    name: "Premium Yearly",
    priceCents: YEARLY_CENTS,
    currency: "USD",
    interval: "year",
    priceLabel: formatUsd(YEARLY_CENTS),
    cadence: "for 365 days",
    blurb: byCard(
      `365 days of Premium for about ${YEARLY_PER_MONTH} a month, prepaid. No automatic renewal.`,
      `Yearly Premium for about ${YEARLY_PER_MONTH} a month: renews by card until you cancel, or 365 days prepaid in crypto.`,
    ),
    highlight: true,
  },
  {
    id: "PRO_LIFETIME",
    entitlementPlan: "PRO_LIFETIME",
    name: "Premium Lifetime",
    priceCents: 5999,
    currency: "USD",
    interval: "once",
    priceLabel: "$59.99",
    cadence: "one-time",
    blurb: "Pay once. No renewal.",
    earlyBird: { priceCents: 2999, priceLabel: "$29.99", limit: 100 },
  },
] as const;

/**
 * What each plan gets, in plain words. The /pricing plans table, the JSON-LD offers and llms.txt all read these (with
 * the tiers above), so the page and the structured data can never drift apart.
 */
export const PLAN_SUMMARY: Record<PricingTierId, string> = {
  FREE: "Free forever: auto follow at the Slow pace (about 100 a day), up to 10 scheduled posts, analytics for your latest 30 posts, who followed back and 7 days of follower history.",
  PRO_MONTHLY: byCard("Premium for 30 days, prepaid in crypto. Does not renew automatically.", "Premium monthly: renews by card until you cancel, or 30 days prepaid in crypto that never renew."),
  PRO_YEARLY: byCard("Premium for 365 days, prepaid in crypto. Does not renew automatically.", "Premium yearly: renews by card until you cancel, or 365 days prepaid in crypto that never renew."),
  PRO_LIFETIME: byCard("Premium for life, one payment in crypto.", "Premium for life, one payment by card or crypto."),
};

/** A tier's summary, with the early-bird price where it applies. */
export function planSummary(t: PricingTier): string {
  const early = t.earlyBird ? ` Early-bird price ${t.earlyBird.priceLabel} for the first ${t.earlyBird.limit} lifetime buyers.` : "";
  return `${PLAN_SUMMARY[t.id]}${early}`;
}

/** How long a plan lasts, for the plans table. */
export const PLAN_LENGTH: Record<PricingTierId, string> = {
  FREE: "Forever",
  PRO_MONTHLY: "30 days",
  PRO_YEARLY: "365 days",
  PRO_LIFETIME: "Lifetime",
};

/** Early-bird lifetime price: the first EARLY_BIRD_LIMIT successful lifetime purchases pay this instead of the regular price. */
export const EARLY_BIRD_LIMIT = 100;

/**
 * Length of the free Premium trial for NEW accounts (14 days since 29 Nov 2026; it was 30). Every trial stores its own
 * expires_at when it starts (public.start_account_trial / start_trial receive p_days = TRIAL_DAYS), so trials that
 * started before the change keep their 30 days.
 */
export const TRIAL_DAYS = 14;

/** X accounts every GrowX account can link for free (mirrors public.x_account_base_slots() in the database). */
export const BASE_X_ACCOUNT_SLOTS = 2;
/** One extra X account slot: one-time, never renews. */
export const X_ACCOUNT_SLOT_PRICE_CENTS = 99;
export const X_ACCOUNT_SLOT_PRICE_LABEL = "$0.99";

export function getTier(id: PricingTierId): PricingTier {
  const tier = pricingTiers.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown pricing tier: ${id}`);
  return tier;
}

/**
 * What a year of Monthly costs (12 payments) and what Yearly saves against it, from the prices above. The percentage is
 * rounded down, so the page never claims more than the real saving.
 */
export function yearlySavings() {
  const monthly = getTier("PRO_MONTHLY").priceCents ?? 0;
  const yearly = getTier("PRO_YEARLY").priceCents ?? 0;
  const yearOfMonthlyCents = monthly * 12;
  const savedCents = yearOfMonthlyCents - yearly;
  return { yearOfMonthlyCents, savedCents, pct: Math.floor((savedCents / yearOfMonthlyCents) * 100) };
}

/** How many Monthly payments a one-time price is worth, rounded ("about 20 months of Monthly"). */
export function monthsOfMonthly(cents: number): number {
  return Math.round(cents / (getTier("PRO_MONTHLY").priceCents ?? 1));
}
