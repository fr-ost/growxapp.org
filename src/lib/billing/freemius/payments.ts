import "server-only";
import { idToNumber, type PaymentEntity } from "@freemius/sdk";
import { getFreemius } from "./client";

export type FreemiusPayment = PaymentEntity;

const PAGE_SIZE = 50;
const MAX_PAGES = 10;

/**
 * Every payment Freemius recorded for one Freemius user (charges, renewals, refunds, disputes), paged. Unlike the SDK's
 * retrievePayments (which returns [] on any failure, read as "no refunds"), this THROWS when Freemius answers anything
 * but 200 with a payments array, so the sync fails and the webhook is retried. Stops at the first short page (as the
 * SDK's iterateAll does), at most 10 pages, deduplicated by id; a 10th full page is logged and the sync goes on with
 * what it has (everything downstream is idempotent).
 */
export async function fetchFreemiusPayments(userId: string | number): Promise<FreemiusPayment[]> {
  const fs = getFreemius();
  const client = fs.api.__unstable_ApiClient;
  const productId = idToNumber(fs.api.productId);
  const user = idToNumber(userId);
  const seen = new Set<string>();
  const out: FreemiusPayment[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await client.GET("/products/{product_id}/users/{user_id}/payments.json", {
      params: { path: { product_id: productId, user_id: user }, query: { count: PAGE_SIZE, offset: page * PAGE_SIZE } },
    });
    const status = response.response?.status;
    const rows = (response.data as { payments?: unknown } | undefined)?.payments;
    if (status !== 200 || !Array.isArray(rows)) throw new Error(`freemius_payments_failed: ${status ?? "unknown"}`);
    for (const p of rows as FreemiusPayment[]) {
      const id = String(p?.id ?? "");
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(p);
    }
    if (rows.length < PAGE_SIZE) return out;
  }
  console.error(JSON.stringify({ event: "freemius_payments_page_cap", pages: MAX_PAGES }));
  return out;
}
