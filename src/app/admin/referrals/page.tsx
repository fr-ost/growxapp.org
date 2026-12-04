import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, fmtDate } from "@/components/admin/admin-nav";
import { FlagBadges, REFERRAL_STATUS_LABELS, REWARD_NOTE_LABELS, referralTone, usd } from "@/components/admin/referral-view";
import { CancelReferral } from "@/components/admin/referrals-admin";
import { AppShell, Panel } from "@/components/app-shell";
import { IconAlert, IconChart, IconStar, IconUsers } from "@/components/icons";
import { Badge, Notice } from "@/components/ui/primitives";
import { REFERRAL } from "@/config/referrals";
import { isAdmin } from "@/lib/admin/auth";
import {
  AdminRpcError,
  adminReferralOverview,
  cryptoSandboxMode,
  parseReferralFilter,
  REFERRAL_FILTERS,
  type AdminReferralOverview,
  type AdminReferralRow,
  type ReferralFilter,
} from "@/lib/admin/referrals";
import { pageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/require-user";

export const metadata = pageMetadata({ title: "Admin: referrals", description: "GrowX administration.", path: "/admin/referrals", noindex: true });
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const MIGRATION = "supabase/migrations/20261204150000_referrals.sql";

const FILTER_LABELS: Record<ReferralFilter, string> = { all: "All", pending: "Pending", verified: "Verified", rejected: "Not counted", canceled: "Canceled" };

type SP = Promise<{ status?: string; q?: string; page?: string }>;
type Loaded = { ok: true; data: AdminReferralOverview } | { ok: false; notInstalled: boolean };

const sandboxMode = () => {
  try {
    return cryptoSandboxMode();
  } catch {
    return false;
  }
};

/**
 * The referral program for administrators (docs/REFERRALS.md section 7): totals, top referrers with fraud flags, every
 * referral with the referrer's flags and a Cancel action (reason required), and the latest internal errors. Admins see
 * full detail here; none of it reaches a referrer.
 */
export default async function AdminReferralsPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser("/admin/referrals");
  if (!(await isAdmin(user.id))) notFound();
  const sp = await searchParams;
  const status = parseReferralFilter(sp.status);
  const q = (sp.q ?? "").trim().slice(0, 320);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const loaded: Loaded = await adminReferralOverview(createAdminClient(), user.id, { status, query: q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }).then(
    (data) => ({ ok: true as const, data }),
    (e: unknown) => ({ ok: false as const, notInstalled: e instanceof AdminRpcError && e.code === "PGRST202" }),
  );
  const link = (o: { status?: ReferralFilter; q?: string; page?: number }) => {
    const p = new URLSearchParams();
    const s = o.status ?? status;
    const qq = o.q ?? q;
    if (s !== "all") p.set("status", s);
    if (qq) p.set("q", qq);
    if (o.page && o.page > 1) p.set("page", String(o.page));
    const str = p.toString();
    return `/admin/referrals${str ? `?${str}` : ""}`;
  };

  return (
    <AppShell email={user.email} admin active="/admin">
      <AdminHeader title="Referrals" current="/admin/referrals">
        Codes, referred friends, reward days and commission. Cancel a referral for abuse; payouts are on the Withdrawals tab.
      </AdminHeader>

      {sandboxMode() ? <Notice tone="warn">Crypto is in sandbox mode: sandbox payments never earn commission.</Notice> : null}

      {!loaded.ok ? (
        loaded.notInstalled ? (
          <Notice tone="warn">The referral program is not available yet: apply the migration {MIGRATION} first.</Notice>
        ) : (
          <Notice tone="error">Referral details could not be loaded.</Notice>
        )
      ) : (
        <>
          <Panel title="Totals" icon={<IconChart size={17} />}>
            <Stats data={loaded.data} />
          </Panel>

          <Panel title="Top referrers" icon={<IconStar size={17} />}>
            {loaded.data.topReferrers.length ? (
              <ul className="divide-y divide-border text-sm" aria-label="Top referrers">
                {loaded.data.topReferrers.map((t) => (
                  <li key={t.userId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <Link href={`/admin/users/${t.userId}`} className="font-semibold text-accent-ink hover:underline">{t.email ?? t.userId}</Link>
                      <FlagBadges flags={t.flags} />
                    </span>
                    <span className="text-text-2">
                      {t.referrals} referred · {t.verified} verified · {usd(Number(t.commissionMinor ?? 0))} commission
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No referrers yet.</p>
            )}
          </Panel>

          <Panel title="Referrals" icon={<IconUsers size={17} />}>
            <ReferralList data={loaded.data} status={status} q={q} page={page} link={link} viewerId={user.id} />
          </Panel>

          <Panel title="Latest issues" icon={<IconAlert size={17} />}>
            <p className="mb-3 text-sm text-text-2">Errors the referral code logged instead of failing billing, linking or sign-in. Ids and error codes only.</p>
            {loaded.data.issues.length ? (
              <ul className="divide-y divide-border text-sm" aria-label="Referral issues">
                {loaded.data.issues.map((i) => (
                  <li key={i.id} className="py-2">
                    <p>
                      <strong>{i.context}</strong>
                      {i.sqlstate ? <span className="ml-2 font-mono text-xs text-text-2">{i.sqlstate}</span> : null}
                      {i.ref ? <span className="ml-2 break-all font-mono text-xs text-text-2">{i.ref}</span> : null}
                    </p>
                    <p className="mt-0.5 text-xs text-text-2">{fmtDate(i.createdAt)}{i.message ? ` · ${i.message}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No issues logged.</p>
            )}
          </Panel>
        </>
      )}
    </AppShell>
  );
}

function Stats({ data }: { data: AdminReferralOverview }) {
  const s = data.stats;
  const n = (v: unknown) => Number(v ?? 0);
  const cards: [string, string, string?][] = [
    ["Referrals", String(n(s.referrals)), `${n(s.codes)} codes`],
    ["Pending", String(n(s.pending)), "waiting for a first linked X account"],
    ["Verified", String(n(s.verified)), `${n(s.rejected)} not counted · ${n(s.canceled)} canceled`],
    ["Reward days granted", String(n(s.daysGranted)), `${REFERRAL.rewardDays} per referral, up to ${REFERRAL.capDays} per referrer`],
    ["Commission", usd(n(s.commissionMinor)), `${usd(n(s.reversedMinor))} reversed`],
    ["Balances", usd(n(s.availableMinor)), `available · ${usd(n(s.pendingMinor))} pending`],
    ["Paid out", usd(n(s.paidOutMinor))],
    ["Open withdrawals", String(n(s.openWithdrawals)), `${usd(n(s.openWithdrawalsMinor))} · ${n(s.processingWithdrawals)} being paid`],
  ];
  return (
    <div className="space-y-4">
      {n(s.openWithdrawals) > 0 ? (
        <Notice tone="warn">
          {n(s.openWithdrawals)} withdrawal {n(s.openWithdrawals) === 1 ? "request waits" : "requests wait"}. <Link href="/admin/withdrawals" className="font-semibold underline">See withdrawals</Link>.
        </Notice>
      ) : null}
      {n(s.issues) > 0 ? <Notice tone="warn">{n(s.issues)} {n(s.issues) === 1 ? "issue was" : "issues were"} logged. See the latest issues below.</Notice> : null}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="referral-stats">
        {cards.map(([k, v, sub]) => (
          <div key={k} className="rounded-xl border border-border px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{v}</dd>
            {sub ? <dd className="mt-0.5 text-xs text-text-2">{sub}</dd> : null}
          </div>
        ))}
      </dl>
    </div>
  );
}

function ReferralList({ data, status, q, page, link, viewerId }: { data: AdminReferralOverview; status: ReferralFilter; q: string; page: number; link: (o: { status?: ReferralFilter; q?: string; page?: number }) => string; viewerId: string }) {
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  return (
    <div className="space-y-4">
      <form method="get" action="/admin/referrals" className="flex flex-col gap-2 sm:flex-row" role="search">
        <label className="sr-only" htmlFor="admin_referral_q">Search referrals</label>
        <input
          id="admin_referral_q"
          name="q"
          defaultValue={q}
          placeholder="Referrer or friend email, or code"
          className="h-10 w-full rounded-lg border border-border-strong bg-white px-3 text-sm focus:border-accent focus:outline-none"
        />
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <button type="submit" className="h-10 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-2">Search</button>
      </form>
      <div className="flex flex-wrap gap-2" aria-label="Referral status">
        {REFERRAL_FILTERS.map((f) => (
          <Link
            key={f}
            href={link({ status: f, page: 1 })}
            aria-current={f === status ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${f === status ? "border-accent bg-accent text-white" : "border-border-strong bg-white text-text-2 hover:border-accent/40"}`}
          >
            {FILTER_LABELS[f]}
          </Link>
        ))}
      </div>
      {data.rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm" data-testid="referrals-table">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr className="border-b border-border">
                <th className="py-2 pr-3 font-semibold">Friend</th>
                <th className="py-2 pr-3 font-semibold">Referrer</th>
                <th className="py-2 pr-3 font-semibold">Code</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Joined</th>
                <th className="py-2 pr-3 font-semibold">Reward</th>
                <th className="py-2 pr-3 font-semibold">Commission</th>
                <th className="py-2 pr-3 font-semibold">Referrer flags</th>
                <th className="py-2 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.rows.map((r) => (
                <ReferralRow key={r.referredUserId} r={r} viewerId={viewerId} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">No referrals{q || status !== "all" ? " match" : " yet"}.</p>
      )}
      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={link({ page: page - 1 })} className="font-semibold text-accent-ink hover:underline">← Newer</Link> : <span />}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages ? <Link href={link({ page: page + 1 })} className="font-semibold text-accent-ink hover:underline">Older →</Link> : <span />}
        </nav>
      ) : null}
      <p className="text-xs text-muted">
        Canceling takes the referral&apos;s reward days back from the referrer&apos;s remaining bonus days (never into the past) and reverses its remaining commission. The {REFERRAL.capDays}-day limit is not given back.
      </p>
    </div>
  );
}

function ReferralRow({ r, viewerId }: { r: AdminReferralRow; viewerId: string }) {
  const cancelable = (r.status === "pending" || r.status === "verified") && r.referredUserId !== viewerId && r.referrerId !== viewerId;
  const friend = r.referredEmail ?? r.referredUserId;
  return (
    <tr data-testid="referral-row" data-status={r.status}>
      <td className="py-2.5 pr-3">
        <Link href={`/admin/users/${r.referredUserId}`} className="font-semibold text-accent-ink hover:underline">{friend}</Link>
        <span className="block text-xs text-text-2">{r.source === "late" ? "Entered on the dashboard" : "At sign-up"}</span>
      </td>
      <td className="py-2.5 pr-3">
        <Link href={`/admin/users/${r.referrerId}`} className="text-accent-ink hover:underline">{r.referrerEmail ?? r.referrerId}</Link>
      </td>
      <td className="py-2.5 pr-3 font-mono text-xs">{r.code}</td>
      <td className="py-2.5 pr-3">
        <Badge tone={referralTone(r.status)}>{REFERRAL_STATUS_LABELS[r.status] ?? r.status}</Badge>
        {r.status === "rejected" && r.statusReason === "x_account_used_before" ? <span className="block text-xs text-text-2">X account used before</span> : null}
        {r.verifiedAt ? <span className="block text-xs text-text-2">verified {fmtDate(r.verifiedAt)}</span> : null}
      </td>
      <td className="py-2.5 pr-3 text-text-2">{fmtDate(r.createdAt)}</td>
      <td className="py-2.5 pr-3 text-text-2">
        {r.rewardDays ? `+${r.rewardDays} days` : "-"}
        {r.rewardNote ? <span className="block text-xs">{REWARD_NOTE_LABELS[r.rewardNote] ?? r.rewardNote}</span> : null}
      </td>
      <td className="py-2.5 pr-3 tabular-nums">{usd(Number(r.commissionMinor ?? 0))}</td>
      <td className="py-2.5 pr-3"><FlagBadges flags={r.referrerFlags} empty={<span className="text-text-2">-</span>} /></td>
      <td className="py-2.5">{cancelable ? <CancelReferral friendId={r.referredUserId} friendLabel={friend} /> : <span className="text-text-2">-</span>}</td>
    </tr>
  );
}
