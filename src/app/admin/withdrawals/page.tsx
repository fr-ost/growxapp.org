import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, fmtDate } from "@/components/admin/admin-nav";
import { FlagBadges, WITHDRAWAL_STATUS_LABELS, explorerUrl, networkLabel, shortAddress, usd, withdrawalTone } from "@/components/admin/referral-view";
import { WithdrawalActions, WithdrawalFlash, type WithdrawalActionView } from "@/components/admin/referrals-admin";
import { AppShell, Panel } from "@/components/app-shell";
import { IconSend } from "@/components/icons";
import { Badge, Notice } from "@/components/ui/primitives";
import { REFERRAL, REFERRAL_MIGRATION } from "@/config/referrals";
import { isAdmin } from "@/lib/admin/auth";
import { AdminRpcError, adminListWithdrawals, parseWithdrawalFilter, WITHDRAWAL_FILTERS, type AdminWithdrawalList, type AdminWithdrawalRow, type WithdrawalFilter } from "@/lib/admin/referrals";
import { pageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/require-user";

export const metadata = pageMetadata({ title: "Admin: withdrawals", description: "GrowX administration.", path: "/admin/withdrawals", noindex: true });
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

const FILTER_LABELS: Record<WithdrawalFilter, string> = {
  all: "All",
  open: "Open",
  pending: "Pending",
  processing: "Processing",
  paid: "Paid",
  rejected: "Rejected",
  canceled: "Canceled",
};

const countFor = (f: WithdrawalFilter, c: AdminWithdrawalList["counts"]) =>
  f === "all" ? c.pending + c.processing + c.paid + c.rejected + c.canceled : f === "open" ? c.pending + c.processing : c[f];

const isFuture = (iso: string | null) => !!iso && new Date(iso).getTime() > Date.now();

type Loaded = { ok: true; list: AdminWithdrawalList } | { ok: false; notInstalled: boolean };

/**
 * Referral balance withdrawals, paid by hand (docs/REFERRALS.md sections 1.8 and 7). Pending: Start payout (after the
 * new-address wait) or Reject. Processing: only now the full address and amount appear, then Mark paid with the
 * transaction hash, Release (no funds sent) or Reject. A request rejected or canceled after its payout started can be
 * recorded as paid when funds were sent after all. Every action is checked again and audited in the database.
 */
export default async function AdminWithdrawalsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const user = await requireUser("/admin/withdrawals");
  if (!(await isAdmin(user.id))) notFound();
  const sp = await searchParams;
  const status = parseWithdrawalFilter(sp.status);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const loaded: Loaded = await adminListWithdrawals(createAdminClient(), user.id, { status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }).then(
    (list) => ({ ok: true as const, list }),
    (e: unknown) => ({ ok: false as const, notInstalled: e instanceof AdminRpcError && e.code === "PGRST202" }),
  );
  const link = (o: { status?: WithdrawalFilter; page?: number }) => {
    const p = new URLSearchParams();
    const s = o.status ?? status;
    if (s !== "open") p.set("status", s);
    if (o.page && o.page > 1) p.set("page", String(o.page));
    const q = p.toString();
    return `/admin/withdrawals${q ? `?${q}` : ""}`;
  };

  return (
    <AppShell email={user.email} admin active="/admin">
      <AdminHeader title="Withdrawals" current="/admin/withdrawals">
        Referral balance payouts in USDT or USDC, sent by hand. Start a payout before sending, then record the transaction hash.
      </AdminHeader>

      <Panel title="Payout requests" icon={<IconSend size={17} />}>
        {!loaded.ok ? (
          loaded.notInstalled ? (
            <Notice tone="warn">Withdrawals are not available yet: apply {REFERRAL_MIGRATION} first.</Notice>
          ) : (
            <Notice tone="error">Withdrawals could not be loaded.</Notice>
          )
        ) : (
          <WithdrawalFlash>
            <WithdrawalList list={loaded.list} status={status} page={page} link={link} viewerId={user.id} />
          </WithdrawalFlash>
        )}
      </Panel>
    </AppShell>
  );
}

function WithdrawalList({ list, status, page, link, viewerId }: { list: AdminWithdrawalList; status: WithdrawalFilter; page: number; link: (o: { status?: WithdrawalFilter; page?: number }) => string; viewerId: string }) {
  const pages = Math.max(1, Math.ceil(list.total / PAGE_SIZE));
  const open = list.counts.pending + list.counts.processing;
  return (
    <div className="space-y-4">
      {open > 0 ? (
        <Notice tone="warn">
          {open} open {open === 1 ? "request" : "requests"}: {list.counts.pending} pending, {list.counts.processing} being paid. A request is debited from the balance when it is made; a rejection returns the amount.
        </Notice>
      ) : null}
      <nav aria-label="Withdrawal status" className="-mx-1 flex flex-wrap gap-2 border-b border-border px-1 pb-4">
        {WITHDRAWAL_FILTERS.map((f) => (
          <Link
            key={f}
            href={link({ status: f, page: 1 })}
            aria-current={f === status ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${f === status ? "border-accent bg-accent text-white" : "border-border-strong bg-white text-text-2 hover:border-accent/40"}`}
          >
            {FILTER_LABELS[f]}
            <span className={`rounded-full px-1.5 text-xs tabular-nums ${f === status ? "bg-white/20" : "bg-surface-2"}`}>{countFor(f, list.counts)}</span>
          </Link>
        ))}
      </nav>
      {list.rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm" data-testid="withdrawals-table">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr className="border-b border-border">
                <th className="py-2 pr-3 font-semibold">User</th>
                <th className="py-2 pr-3 font-semibold">Amount</th>
                <th className="py-2 pr-3 font-semibold">Network</th>
                <th className="py-2 pr-3 font-semibold">Address</th>
                <th className="py-2 pr-3 font-semibold">Requested</th>
                <th className="py-2 pr-3 font-semibold">Hold</th>
                <th className="py-2 pr-3 font-semibold">Started by</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold">Flags</th>
              </tr>
            </thead>
            {list.rows.map((w) => (
              <WithdrawalRow key={w.id} w={w} viewerId={viewerId} />
            ))}
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">No requests{status !== "all" ? ` with status "${FILTER_LABELS[status].toLowerCase()}"` : ""}.</p>
      )}
      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={link({ page: page - 1 })} className="font-semibold text-accent-ink hover:underline">← Newer</Link> : <span />}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages ? <Link href={link({ page: page + 1 })} className="font-semibold text-accent-ink hover:underline">Older →</Link> : <span />}
        </nav>
      ) : null}
      <p className="text-xs text-muted">
        Minimum {usd(REFERRAL.minWithdrawalCents)}. A first payout to an address on a network waits {REFERRAL.newAddressHoldHours} hours. Admins cannot start, release, mark paid, reject or record as paid their own request. Do not start payouts for suspended accounts.
      </p>
    </div>
  );
}

function WithdrawalRow({ w, viewerId }: { w: AdminWithdrawalRow; viewerId: string }) {
  const onHold = w.status === "pending" && isFuture(w.holdUntil);
  const explorer = w.txHash ? explorerUrl(w.network, w.txHash) : null;
  const view: WithdrawalActionView = {
    id: w.id,
    status: w.status,
    network: w.network,
    amountMinor: w.amountMinor,
    availableMinor: w.availableMinor,
    displayAddress: w.status === "processing" ? w.displayAddress : null,
    startedAt: w.startedAt,
    correctable: w.correctable,
    onHold,
    holdUntilLabel: w.holdUntil ? fmtDate(w.holdUntil) : null,
    isSelf: w.userId === viewerId,
    accountDeleted: w.accountDeleted,
  };
  const hasActions = w.status === "pending" || w.status === "processing" || w.correctable;
  return (
    <tbody className="border-b border-border" data-testid="withdrawal-row" data-status={w.status}>
      <tr>
        <td className="py-2.5 pr-3">
          <Link href={`/admin/users/${w.userId}`} className="font-semibold text-accent-ink hover:underline">{w.email ?? w.userId}</Link>
          <span className="block text-xs text-text-2">Available {usd(w.availableMinor)}</span>
        </td>
        <td className="py-2.5 pr-3 font-semibold tabular-nums">{usd(w.amountMinor)}</td>
        <td className="py-2.5 pr-3">{networkLabel(w.network)}</td>
        <td className="py-2.5 pr-3 font-mono text-xs" title={w.status === "processing" ? w.displayAddress : undefined}>{shortAddress(w.displayAddress)}</td>
        <td className="py-2.5 pr-3 text-text-2">{fmtDate(w.createdAt)}</td>
        <td className="py-2.5 pr-3 text-text-2">{onHold ? `until ${fmtDate(w.holdUntil)}` : w.firstAddress && w.status === "pending" ? "Ended" : "-"}</td>
        <td className="py-2.5 pr-3 text-text-2">{w.startedByEmail ? <>{w.startedByEmail}<span className="block text-xs">{fmtDate(w.startedAt)}</span></> : "-"}</td>
        <td className="py-2.5 pr-3">
          <Badge tone={withdrawalTone(w.status)}>{WITHDRAWAL_STATUS_LABELS[w.status] ?? w.status}</Badge>
          {w.decidedAt ? <span className="block text-xs text-text-2">{fmtDate(w.decidedAt)}{w.decidedByEmail ? ` by ${w.decidedByEmail}` : ""}</span> : null}
        </td>
        <td className="py-2.5"><FlagBadges flags={w.flags} empty={<span className="text-text-2">-</span>} /></td>
      </tr>
      {w.txHash || w.rejectReason || hasActions ? (
        <tr>
          <td colSpan={9} className="pb-4 pr-3">
            <div className="space-y-2">
              {w.txHash ? (
                <p className="text-xs text-text-2">
                  Transaction:{" "}
                  {explorer ? (
                    <a href={explorer} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-accent-ink hover:underline">{w.txHash}</a>
                  ) : (
                    <span className="break-all font-mono">{w.txHash}</span>
                  )}
                </p>
              ) : null}
              {w.rejectReason ? <p className="text-xs text-text-2">Rejection reason: &quot;{w.rejectReason}&quot;{w.status === "rejected" && w.startedAt ? " (rejected after the payout started)" : ""}</p> : null}
              {hasActions ? <WithdrawalActions w={view} /> : null}
            </div>
          </td>
        </tr>
      ) : null}
    </tbody>
  );
}
