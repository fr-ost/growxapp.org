import "server-only";

/** Shared PostgREST error handling for the referral service modules. Logs carry codes and statuses only. */

export type RpcFailure = "not_installed" | "unavailable";

/** PGRST202 (function missing) and PGRST205 (table missing): the referral migration is not applied yet. */
export function isNotInstalled(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "PGRST205" || /could not find the (function|table)/i.test(error.message ?? "");
}

export function rpcFailure(event: string, error: { code?: string | null; message?: string | null }): RpcFailure {
  if (isNotInstalled(error)) return "not_installed";
  console.error(JSON.stringify({ event, code: error.code ?? "unknown" }));
  return "unavailable";
}

export function logReferral(event: string, fields: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ event, ...fields }));
}
