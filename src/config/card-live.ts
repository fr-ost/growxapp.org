/** The GrowX product in the Freemius Developer Dashboard. */
export const FREEMIUS_PRODUCT = "46819";

/**
 * Whether card payments (Freemius) are open to every customer: configured for this product, live mode
 * (FREEMIUS_SANDBOX=false) and live billing approved (BILLING_LIVE_APPROVED=true). Pure and import-free, because
 * next.config.ts evaluates it at build time to set NEXT_PUBLIC_CARD_PAYMENTS for the public wording
 * (src/config/payment-copy.ts). Must agree with freemiusStatus() (tests/freemius-copy.test.ts checks it).
 */
export function cardPaymentsLiveFrom(env: Record<string, string | undefined>): boolean {
  const v = (k: string) => env[k]?.trim();
  return (
    v("FREEMIUS_PRODUCT_ID") === FREEMIUS_PRODUCT &&
    !!v("FREEMIUS_API_KEY") &&
    !!v("FREEMIUS_SECRET_KEY") &&
    !!v("FREEMIUS_PUBLIC_KEY") &&
    v("FREEMIUS_SANDBOX") === "false" &&
    env.BILLING_LIVE_APPROVED === "true"
  );
}
