/**
 * Most extra X account slots one GrowX account can buy (10). Counts active paid slots plus slot payments still open;
 * refunded slots and slots an administrator gifted do not count. Enforced by POST /api/x-accounts/slots/checkout
 * (src/lib/x-accounts/purchase-limit.ts) and by create_checkout_order in the database, which repeats the 10
 * (supabase/migrations/20261130160017_slot_purchase_limit.sql): change both together, with a new migration.
 * The slot price and the 2 free slots are in src/config/pricing.ts.
 * Kept out of pricing.ts so a change here does not move the /pricing page date (scripts/page-dates.mjs).
 */
export const MAX_PURCHASED_X_ACCOUNT_SLOTS = 10;
