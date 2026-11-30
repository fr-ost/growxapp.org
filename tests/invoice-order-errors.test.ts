import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const createNowInvoice = vi.fn();
vi.mock("@/lib/origin", () => ({ requestOrigin: async () => "https://www.growxapp.org" }));
vi.mock("@/lib/billing/nowpayments", async (orig) => ({ ...(await orig<typeof import("@/lib/billing/nowpayments")>()), createNowInvoice: (i: unknown) => createNowInvoice(i) }));
const { startInvoiceCheckout } = await import("@/lib/billing/invoice");

const refusingDb = (code: string) => {
  const rpc = vi.fn(async (fn: string) => (fn === "create_checkout_order" ? { data: { status: "error", code }, error: null } : { data: null, error: null }));
  return { admin: { rpc } as unknown as SupabaseClient, rpc };
};

beforeEach(() => vi.clearAllMocks());

describe("startInvoiceCheckout: order refusals from the database", () => {
  it("slot_limit_reached (the database's 10 slot limit) is a 409 with a clear message; no invoice, nothing else called", async () => {
    const { admin, rpc } = refusingDb("slot_limit_reached");
    const res = await startInvoiceCheckout(admin, "u-1", "X_ACCOUNT_SLOT");
    expect(res.status).toBe(409);
    expect((await res.json()).error).toEqual({
      code: "slot_limit_reached",
      message: "You have reached the limit of 10 extra X account slots for this account (open slot payments count too).",
    });
    expect(createNowInvoice).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("create_checkout_order", expect.objectContaining({ p_user_id: "u-1", p_product: "X_ACCOUNT_SLOT", p_amount_minor: 99 }));
  });

  it("too_many_open_orders keeps its 409, and an unknown code is a generic 500", async () => {
    let res = await startInvoiceCheckout(refusingDb("too_many_open_orders").admin, "u-1", "X_ACCOUNT_SLOT");
    expect([res.status, (await res.json()).error.code]).toEqual([409, "too_many_open_orders"]);
    res = await startInvoiceCheckout(refusingDb("something_new").admin, "u-1", "X_ACCOUNT_SLOT");
    expect(res.status).toBe(500);
    expect(createNowInvoice).not.toHaveBeenCalled();
  });
});
