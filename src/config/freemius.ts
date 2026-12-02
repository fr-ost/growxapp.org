import type { BillableId } from "@/lib/billing/catalog";

/**
 * Card payments through Freemius (merchant of record). Plan and pricing ids are public identifiers of the GrowX product
 * in the Freemius Developer Dashboard (product 46819); they are the same in sandbox and live mode. A product whose plan
 * is not set here cannot be bought by card (crypto still works). Keys live only in server env vars
 * (FREEMIUS_PRODUCT_ID, FREEMIUS_PUBLIC_KEY, FREEMIUS_SECRET_KEY, FREEMIUS_API_KEY, FREEMIUS_SANDBOX).
 */
export { FREEMIUS_PRODUCT } from "./card-live";

export interface FreemiusPlan {
  planId: string;
  pricingId: string;
  /** The plan name in the Freemius dashboard (Plans), for humans and for the plan lookup script. */
  name: string;
}

export const FREEMIUS_PLANS: Record<BillableId, FreemiusPlan | null> = {
  PRO_MONTHLY: { planId: "83159", pricingId: "125961", name: "Premium Monthly" },
  PRO_YEARLY: { planId: "83154", pricingId: "125956", name: "Premium Yearly" },
  PRO_LIFETIME: { planId: "83158", pricingId: "125960", name: "Premium Lifetime" },
  PRO_LIFETIME_EARLY: { planId: "83174", pricingId: "125980", name: "Premium Lifetime Early Bird" },
  // Crypto only: Freemius's minimum order is $2.99, above the $0.99 slot price. The Freemius plan "Extra X Account Slot"
  // (83175, $2.99) is deliberately not used; a purchase of it is logged as freemius_unmapped_plan and grants nothing.
  X_ACCOUNT_SLOT: null,
};

/** The GrowX product a Freemius plan id sells, or null for a plan this site does not know. */
export function productForFreemiusPlan(planId: string | number | null | undefined): BillableId | null {
  if (planId === null || planId === undefined) return null;
  const id = String(planId);
  for (const [product, plan] of Object.entries(FREEMIUS_PLANS) as [BillableId, FreemiusPlan | null][]) if (plan?.planId === id) return product;
  return null;
}
