import "server-only";
import { Freemius } from "@freemius/sdk";
import { getFreemiusSettings, type Env } from "@/lib/billing/config";

let cached: { key: string; client: Freemius } | null = null;

/**
 * The Freemius SDK client (server only: it holds the secret key and the API token). Throws when the keys are missing;
 * callers check freemiusStatus() first and answer 503 instead.
 */
export function getFreemius(env: Env = process.env): Freemius {
  const s = getFreemiusSettings(env);
  if (!s.productId || !s.apiKey || !s.secretKey || !s.publicKey) throw new Error("freemius_not_configured");
  const key = `${s.productId}:${s.apiKey}:${s.secretKey}:${s.publicKey}`;
  if (cached?.key !== key) cached = { key, client: new Freemius({ productId: s.productId, apiKey: s.apiKey, secretKey: s.secretKey, publicKey: s.publicKey }) };
  return cached.client;
}

/** Sandbox checkout mode (test cards). Separate from NODE_ENV on purpose (see getFreemiusSettings). */
export const freemiusSandbox = (env: Env = process.env) => getFreemiusSettings(env).sandbox;
