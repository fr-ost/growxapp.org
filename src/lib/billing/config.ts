import { FREEMIUS_PLANS, FREEMIUS_PRODUCT } from "@/config/freemius";
import { PRODUCT_IDS, type BillableId, type ProductId } from "./catalog";

export type Env = Record<string, string | undefined>;
export type ProviderEnvironment = "sandbox" | "production";

const val = (v: string | undefined) => v?.trim() || undefined;

/**
 * Live is the default environment (NOWPAYMENTS_ENV=sandbox opts into NOWPayments' sandbox).
 * Taking real payments additionally needs the explicit approval flag BILLING_LIVE_APPROVED=true.
 */
function resolveEnvironment(raw: string | undefined, env: Env): { environment: ProviderEnvironment; liveBlocked: boolean } {
  const environment: ProviderEnvironment = raw === "sandbox" ? "sandbox" : "production";
  const liveBlocked = environment === "production" && env.BILLING_LIVE_APPROVED !== "true";
  return { environment, liveBlocked };
}

export interface ProviderStatus {
  available: boolean;
  environment: ProviderEnvironment;
  /** Product ids purchasable with this provider right now. */
  products: ProductId[];
  /** Names of missing/invalid settings (never values). */
  problems: string[];
}

// ----------------------------------------------------------- NOWPayments
export interface NowPaymentsConfig {
  environment: ProviderEnvironment;
  liveBlocked: boolean;
  apiKey: string | undefined;
  ipnSecret: string | undefined;
  baseUrl: string;
}

export function getNowPaymentsConfig(env: Env = process.env): NowPaymentsConfig {
  const { environment, liveBlocked } = resolveEnvironment(env.NOWPAYMENTS_ENV, env);
  return {
    environment,
    liveBlocked,
    apiKey: val(env.NOWPAYMENTS_API_KEY),
    ipnSecret: val(env.NOWPAYMENTS_IPN_SECRET),
    baseUrl: environment === "sandbox" ? "https://api-sandbox.nowpayments.io/v1" : "https://api.nowpayments.io/v1",
  };
}

export function nowPaymentsStatus(env: Env = process.env): ProviderStatus {
  const c = getNowPaymentsConfig(env);
  const problems: string[] = [];
  if (!c.apiKey) problems.push("NOWPAYMENTS_API_KEY");
  if (!c.ipnSecret) problems.push("NOWPAYMENTS_IPN_SECRET");
  if (c.liveBlocked) problems.push("BILLING_LIVE_APPROVED (live mode not approved)");
  const available = problems.length === 0;
  const products = PRODUCT_IDS.filter((p) => p !== "PRO_LIFETIME_EARLY"); // early bird is applied by the server to PRO_LIFETIME
  return { available, environment: c.environment, products: available ? [...products] : [], problems };
}

// ------------------------------------------------------------- Freemius
export interface FreemiusSettings {
  productId: string | undefined;
  apiKey: string | undefined;
  secretKey: string | undefined;
  publicKey: string | undefined;
  /**
   * Sandbox checkout (test cards, no money) unless FREEMIUS_SANDBOX is exactly "false". Deliberately independent of
   * NODE_ENV: the site runs with NODE_ENV=production while card payments are still being tested.
   */
  sandbox: boolean;
  /** Live card payments additionally need BILLING_LIVE_APPROVED=true (the same approval flag as crypto). */
  liveBlocked: boolean;
}

export function getFreemiusSettings(env: Env = process.env): FreemiusSettings {
  const sandbox = env.FREEMIUS_SANDBOX?.trim() !== "false";
  return {
    productId: val(env.FREEMIUS_PRODUCT_ID),
    apiKey: val(env.FREEMIUS_API_KEY),
    secretKey: val(env.FREEMIUS_SECRET_KEY),
    publicKey: val(env.FREEMIUS_PUBLIC_KEY),
    sandbox,
    liveBlocked: !sandbox && env.BILLING_LIVE_APPROVED !== "true",
  };
}

export interface FreemiusStatus {
  available: boolean;
  sandbox: boolean;
  /** Everything a card order can be for right now (products with a Freemius plan, including the early bird and slots). */
  billables: BillableId[];
  /** Names of missing/invalid settings (never values). */
  problems: string[];
}

/** Whether card checkout can run. In sandbox mode it is limited to administrators by the routes (test cards grant Premium). */
export function freemiusStatus(env: Env = process.env): FreemiusStatus {
  const s = getFreemiusSettings(env);
  const problems: string[] = [];
  if (!s.productId) problems.push("FREEMIUS_PRODUCT_ID");
  else if (s.productId !== FREEMIUS_PRODUCT) problems.push("FREEMIUS_PRODUCT_ID (not the product of src/config/freemius.ts)");
  if (!s.apiKey) problems.push("FREEMIUS_API_KEY");
  if (!s.secretKey) problems.push("FREEMIUS_SECRET_KEY");
  if (!s.publicKey) problems.push("FREEMIUS_PUBLIC_KEY");
  if (s.liveBlocked) problems.push("BILLING_LIVE_APPROVED (live card payments not approved)");
  const available = problems.length === 0;
  const billables = (Object.keys(FREEMIUS_PLANS) as BillableId[]).filter((id) => FREEMIUS_PLANS[id] !== null);
  return { available, sandbox: s.sandbox, billables: available ? billables : [], problems };
}

/** Card payments open to every customer: configured and live (not sandbox). Static pages use this at build time. */
export const cardPaymentsLive = (env: Env = process.env) => {
  const s = freemiusStatus(env);
  return s.available && !s.sandbox;
};
