import "server-only";
import { idToNumber, parseDateTime, type PaymentEntity } from "@freemius/sdk";
import { getFreemius } from "./client";

export type FreemiusPayment = PaymentEntity;

const PAGE_SIZE = 50;
const MAX_PAGES = 10;
const EXPLICIT_ZONE = /(?:[zZ]|[+-]\d\d:?\d\d)$/;

/**
 * A raw Freemius API timestamp as a Date. payments.json sends "YYYY-MM-DD HH:MM:SS" in UTC with no zone, which
 * `new Date()` would read as the server's local time; this uses the SDK's own UTC parser (the one behind
 * purchase.created). A string that already carries an explicit zone (ISO with Z or an offset) is parsed as is. Anything
 * else is null, never read as local time.
 */
export function freemiusTime(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const d = parseDateTime(value) ?? (EXPLICIT_ZONE.test(value) ? new Date(value) : null);
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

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
