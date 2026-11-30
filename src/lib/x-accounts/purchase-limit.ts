import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_PURCHASED_X_ACCOUNT_SLOTS } from "@/config/x-account-slots";

export type SlotPurchaseCheck =
  | { ok: true; owned: number; open: number }
  | { ok: false; reason: "limit_reached" | "limit_with_open_orders"; owned: number; open: number }
  | { ok: false; reason: "error" };

/**
 * Whether an account may start one more extra X account slot purchase. An account can buy at most
 * MAX_PURCHASED_X_ACCOUNT_SLOTS slots, counting its active paid slots (refunded or charged-back ones are revoked and do
 * not count) plus slot payments still open (unpaid and not expired), so several open payments cannot add up past the
 * limit. Slots an administrator gifted are not purchases and never count. Reads only, through the service client.
 * This check gives the clear message; create_checkout_order applies the same limit in the database, under a lock, so
 * simultaneous requests cannot pass it (supabase/migrations/20261130160017_slot_purchase_limit.sql).
 */
export async function checkSlotPurchase(admin: SupabaseClient, userId: string, now = new Date()): Promise<SlotPurchaseCheck> {
  const [grants, orders] = await Promise.all([
    admin.from("account_slot_grants").select("slots").eq("user_id", userId).eq("status", "active"),
    admin
      .from("checkout_orders")
      .select("id")
      .eq("user_id", userId)
      .eq("product", "X_ACCOUNT_SLOT")
      .in("status", ["created", "pending"])
      .or(`reservation_expires_at.is.null,reservation_expires_at.gt."${now.toISOString()}"`),
  ]);
  if (grants.error || orders.error) return { ok: false, reason: "error" };
  const owned = ((grants.data ?? []) as { slots: number | null }[]).reduce((n, r) => n + Number(r.slots ?? 0), 0);
  const open = (orders.data ?? []).length;
  if (owned >= MAX_PURCHASED_X_ACCOUNT_SLOTS) return { ok: false, reason: "limit_reached", owned, open };
  if (owned + open >= MAX_PURCHASED_X_ACCOUNT_SLOTS) return { ok: false, reason: "limit_with_open_orders", owned, open };
  return { ok: true, owned, open };
}
