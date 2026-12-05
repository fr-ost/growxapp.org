import "server-only";
import { REFERRAL } from "@/config/referrals";
import { jsonResponse } from "@/lib/api/guards";
import { AdminRpcError, type AdminActionResult } from "./referrals";

/**
 * Status -> HTTP mapping for the referral and withdrawal admin routes (docs/REFERRALS.md section 7): 200 for success
 * statuses; 404 not_found; 403 self; 400 invalid_tx_hash and reason_required; 409 for state conflicts. The body is
 * `{ status, ...fields }`, and failures also carry the usual `{ error: { code, message } }`.
 */
const MESSAGES: Record<string, [number, string]> = {
  not_found: [404, "Not found."],
  self: [403, "Admins cannot act on their own account's requests or referrals."],
  invalid_tx_hash: [400, "Check the transaction hash: it is not valid for this network."],
  reason_required: [400, "Give a reason (3 to 500 characters)."],
  not_pending: [409, "This request is no longer pending: it was started, settled or canceled since this page loaded."],
  not_processing: [409, "This request is no longer being paid: another administrator released, rejected or paid it."],
  state_changed: [409, "This request changed: another administrator acted on it. Review it again before rejecting."],
  account_deleted: [409, "This account was deleted: its balance is forfeited. Reject the request instead."],
  on_hold: [409, `This address is new: the payout can start after the ${REFERRAL.newAddressHoldHours}-hour wait.`],
  tx_hash_used: [409, "This transaction hash is already recorded for another payout."],
  not_correctable: [409, "This request can no longer be recorded as paid: it may already be recorded as paid. Only a request rejected or canceled after its payout started can be."],
  already_canceled: [409, "This referral is already canceled."],
  already_rejected: [409, "This referral was already not counted."],
};

export function adminActionResponse(r: AdminActionResult, success: readonly string[]): Response {
  if (success.includes(r.status)) return jsonResponse(r);
  const [http, message] = MESSAGES[r.status] ?? [400, "The change was not saved."];
  return jsonResponse({ ...r, error: { code: r.status, message } }, http);
}

export function adminRpcErrorResponse(e: unknown): Response {
  const forbidden = e instanceof AdminRpcError && e.code === "42501";
  if (!forbidden) console.error(JSON.stringify({ event: "admin_referral_action_failed", code: e instanceof AdminRpcError ? e.code : "unknown" }));
  return forbidden
    ? jsonResponse({ status: "not_found", error: { code: "not_found", message: MESSAGES.not_found[1] } }, 404)
    : jsonResponse({ status: "unavailable", error: { code: "unavailable", message: "The change was not saved." } }, 503);
}
