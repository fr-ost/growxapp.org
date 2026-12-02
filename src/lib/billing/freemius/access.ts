import "server-only";
import { isAdmin } from "@/lib/admin/auth";
import { freemiusStatus } from "@/lib/billing/config";

export type CardAccess = "allowed" | "unavailable" | "testers_only";

/**
 * Who may pay by card right now. In sandbox mode the checkout accepts test cards, and a test purchase grants real
 * Premium on this site, so only administrators may use it until FREEMIUS_SANDBOX=false.
 */
export async function cardAccess(userId: string): Promise<CardAccess> {
  const s = freemiusStatus();
  if (!s.available) return "unavailable";
  if (s.sandbox && !(await isAdmin(userId))) return "testers_only";
  return "allowed";
}

export const CARD_UNAVAILABLE_MESSAGE = "Card payment is not available right now. You can pay with crypto.";
