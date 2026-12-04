import "server-only";
import { cache } from "react";
import { adminListWithdrawals } from "@/lib/admin/referrals";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/user";

/**
 * Open withdrawal requests (pending + processing) for the Withdrawals tab badge and the overview card. One RPC per
 * request (React cache), null when it cannot be read (the referral migration is not applied yet, or the viewer is not an
 * admin: the database checks public.admins again and refuses).
 */
export const loadOpenWithdrawals = cache(async (adminId: string): Promise<{ pending: number; processing: number; open: number } | null> => {
  try {
    const { counts } = await adminListWithdrawals(createAdminClient(), adminId, { status: "open", limit: 1, offset: 0 });
    return { pending: counts.pending, processing: counts.processing, open: counts.pending + counts.processing };
  } catch {
    return null;
  }
});

/** The count beside the Withdrawals tab; nothing when no request waits or the count is unavailable. */
export async function OpenWithdrawalsBadge() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return null;
  const counts = await loadOpenWithdrawals(user.id);
  if (!counts?.open) return null;
  const label = `${counts.open} open ${counts.open === 1 ? "request" : "requests"}`;
  return (
    <span
      className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-warn-soft px-1.5 text-xs font-bold text-warn ring-1 ring-warn/30"
      title={label}
      data-testid="open-withdrawals-badge"
    >
      <span aria-hidden="true">{counts.open}</span>
      <span className="sr-only">{`, ${label}`}</span>
    </span>
  );
}
