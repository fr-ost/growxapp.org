import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { freemiusStatus } from "@/lib/billing/config";
import { handleFreemiusWebhook } from "@/lib/billing/freemius/webhook";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Freemius webhook (license, subscription and payment events). Signature-verified by the SDK; see lib/billing/freemius/webhook.ts. */
export async function POST(request: NextRequest) {
  if (!freemiusStatus().available) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  try {
    return await handleFreemiusWebhook(request, createAdminClient());
  } catch (e) {
    console.error(JSON.stringify({ event: "freemius_webhook_failed", message: e instanceof Error ? e.message.slice(0, 160) : "unknown" }));
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
