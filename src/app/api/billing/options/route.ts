import { NextResponse } from "next/server";
import { EARLY_BIRD_LIMIT } from "@/config/pricing";
import { PURCHASABLE_PRODUCT_IDS } from "@/lib/billing/catalog";
import { freemiusStatus, nowPaymentsStatus } from "@/lib/billing/config";
import { getEarlyBird, type EarlyBird } from "@/lib/billing/early-bird";
import { getSupabaseServiceKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Public. What the pricing UI may offer right now: availability plus the early-bird counter
 * (real data from the database). No keys, price ids or user information. Card checkout counts only once it is live
 * (FREEMIUS_SANDBOX=false): in sandbox mode only administrators see it, on the checkout page.
 */
export async function GET() {
  const crypto = nowPaymentsStatus();
  const fs = freemiusStatus();
  const cardLive = fs.available && !fs.sandbox;
  const cardProducts = cardLive ? PURCHASABLE_PRODUCT_IDS.filter((p) => fs.billables.includes(p)) : [];
  let earlyBird: EarlyBird = { state: "off", total: EARLY_BIRD_LIMIT, remaining: null };
  if ((crypto.available || cardLive) && getSupabaseServiceKey()) earlyBird = await getEarlyBird(createAdminClient());

  return NextResponse.json(
    {
      crypto: { available: crypto.available, environment: crypto.environment, products: crypto.products, prepaid: true },
      card: { available: cardLive, products: cardProducts },
      earlyBird,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
