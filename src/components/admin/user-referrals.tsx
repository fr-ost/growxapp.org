import Link from "next/link";
import type { ReactNode } from "react";
import { fmtDate } from "./admin-nav";
import {
  BONUS_SOURCE_LABELS,
  FlagBadges,
  LEDGER_KIND_LABELS,
  REFERRAL_STATUS_LABELS,
  REWARD_NOTE_LABELS,
  WITHDRAWAL_STATUS_LABELS,
  explorerUrl,
  networkLabel,
  referralTone,
  shortAddress,
  usd,
  withdrawalTone,
} from "./referral-view";
import { CancelReferral } from "./referrals-admin";
import { Badge, Notice } from "@/components/ui/primitives";
import { REFERRAL_MIGRATION } from "@/config/referrals";
import type { AdminUserReferrals } from "@/lib/admin/referrals";

/** What the user page loaded for the panel: loaded outside loadUserDetail so a failure never hides the page. */
export type UserReferralsLoad = { status: "ok"; data: AdminUserReferrals | null } | { status: "not_installed" } | { status: "error" };

const str = (v: unknown) => (typeof v === "string" ? v : v === null || v === undefined ? null : String(v));
const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0));
const isFuture = (iso: string | null) => !!iso && new Date(iso).getTime() > Date.now();

const H = ({ children }: { children: ReactNode }) => <h3 className="mb-2 mt-6 text-sm font-bold uppercase tracking-wider text-muted">{children}</h3>;
const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The "Referrals and balance" panel of the admin user page (docs/REFERRALS.md section 7), from admin_user_referrals:
 * codes, who referred this account, the friends it referred, balance, ledger, withdrawals and bonus days. Admins see full
 * detail; none of this reaches a referrer.
 */
export function UserReferralsPanel({ load, userId, viewerId }: { load: UserReferralsLoad; userId: string; viewerId: string }) {
  if (load.status === "not_installed") return <Notice tone="warn">The referral program is not available yet: apply {REFERRAL_MIGRATION} first.</Notice>;
  if (load.status === "error") return <Notice tone="error">Referral details could not be loaded.</Notice>;
  const r = load.data;
  if (!r) return <Empty>No referral details for this account.</Empty>;

  const by = r.referredBy;
  const byCancelable = !!by && (by.status === "pending" || by.status === "verified") && userId !== viewerId && by.referrerId !== viewerId;

  return (
    <div data-testid="user-referrals">
      <Facts
        rows={[
          ["Codes", r.codes.length ? r.codes.map((c) => `${c.code}${c.kind === "custom" ? " (custom)" : ""}`).join(", ") : "None yet (created when the dashboard first shows it)"],
          ["Balance", <span key="bal">{usd(r.balance.availableMinor)} available · {usd(r.balance.pendingMinor)} pending</span>],
          [
            "Referred by",
            by ? (
              <span key="by" className="space-y-1">
                <span className="block">
                  <Link href={`/admin/users/${by.referrerId}`} className="text-accent-ink hover:underline">{by.email ?? by.referrerId}</Link> with <span className="font-mono">{by.code}</span>{" "}
                  <Badge tone={referralTone(by.status)}>{REFERRAL_STATUS_LABELS[by.status] ?? by.status}</Badge>
                </span>
                <span className="block text-xs text-text-2">
                  joined {fmtDate(by.createdAt)}{by.verifiedAt ? ` · verified ${fmtDate(by.verifiedAt)}` : ""}{by.rewardDays ? ` · referrer earned ${by.rewardDays} days` : ""}
                </span>
              </span>
            ) : (
              "Nobody"
            ),
          ],
          [
            "Bonus days",
            r.bonus && r.bonus.pausedDays != null ? (
              <span key="bonus" data-testid="bonus-paused">
                Paused while lifetime is active ({r.bonus.pausedDays} days banked)
              </span>
            ) : r.bonus ? (
              <span key="bonus">
                {fmtDate(r.bonus.startsAt)} → {fmtDate(r.bonus.expiresAt)}
                {isFuture(r.bonus.startsAt) ? <span className="block text-xs text-text-2">Waiting behind the current plan, trial or gift.</span> : null}
              </span>
            ) : (
              "None"
            ),
          ],
          ["Referrer flags", <FlagBadges key="flags" flags={r.flags} empty="None" />],
        ]}
      />
      {byCancelable ? (
        <div className="mt-4">
          <CancelReferral friendId={userId} friendLabel="this account" />
        </div>
      ) : null}

      <H>Friends referred ({r.friends.length})</H>
      {r.friends.length ? (
        <ul className="divide-y divide-border text-sm" aria-label="Friends referred">
          {r.friends.map((f) => (
            <li key={f.userId} className="flex flex-wrap justify-between gap-2 py-2">
              <span>
                <Link href={`/admin/users/${f.userId}`} className="font-semibold text-accent-ink hover:underline">{f.email ?? f.userId}</Link>{" "}
                <Badge tone={referralTone(f.status)}>{REFERRAL_STATUS_LABELS[f.status] ?? f.status}</Badge>
              </span>
              <span className="text-text-2">
                {f.rewardDays || f.rewardNote ? `${f.rewardDays ? `+${f.rewardDays} days` : "no days"}${f.rewardNote ? ` (${REWARD_NOTE_LABELS[f.rewardNote] ?? f.rewardNote})` : ""} · ` : ""}
                {usd(num(f.commissionMinor))} commission · joined {fmtDate(f.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No friends referred.</Empty>
      )}

      <H>Withdrawals</H>
      {r.withdrawals.length ? (
        <ul className="divide-y divide-border text-sm" aria-label="User withdrawals">
          {r.withdrawals.map((w, i) => {
            const status = str(w.status) ?? "";
            const network = str(w.network) ?? "";
            const tx = str(w.txHash);
            const explorer = tx ? explorerUrl(network, tx) : null;
            return (
              <li key={str(w.id) ?? i} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <strong>{usd(num(w.amountMinor))}</strong> · {networkLabel(network)} · <span className="font-mono text-xs">{shortAddress(w.displayAddress)}</span>{" "}
                  <Badge tone={withdrawalTone(status)}>{WITHDRAWAL_STATUS_LABELS[status] ?? status}</Badge>
                  {str(w.rejectReason) ? <span className="block text-xs text-text-2">Reason: &quot;{str(w.rejectReason)}&quot;</span> : null}
                </span>
                <span className="text-text-2">
                  {fmtDate(str(w.createdAt))}
                  {explorer ? <> · <a href={explorer} target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">transaction</a></> : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>No withdrawal requests.</Empty>
      )}
      {r.withdrawals.some((w) => w.status === "pending" || w.status === "processing") ? (
        <p className="mt-2 text-sm"><Link href="/admin/withdrawals" className="font-semibold text-accent-ink hover:underline">Handle open requests on the Withdrawals tab →</Link></p>
      ) : null}

      <H>Balance ledger (latest 50)</H>
      {r.ledger.length ? (
        <ul className="divide-y divide-border text-sm" aria-label="Balance ledger">
          {r.ledger.map((l, i) => {
            const amount = num(l.amountMinor);
            const availableAt = str(l.availableAt);
            return (
              <li key={str(l.id) ?? i} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{LEDGER_KIND_LABELS[str(l.kind) ?? ""] ?? str(l.kind)}</span>
                <span className="text-text-2">
                  <strong className={amount < 0 ? "text-warn" : "text-ok"}>{amount > 0 ? "+" : ""}{usd(amount)}</strong> · {fmtDate(str(l.createdAt))}
                  {isFuture(availableAt) ? ` · available ${fmtDate(availableAt)}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>No ledger lines.</Empty>
      )}

      <H>Bonus day changes (latest 20)</H>
      {r.bonusEvents.length ? (
        <ul className="divide-y divide-border text-sm" aria-label="Bonus day changes">
          {r.bonusEvents.map((e, i) => {
            const days = e.days === null || e.days === undefined ? null : num(e.days);
            return (
              <li key={str(e.id) ?? i} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  {BONUS_SOURCE_LABELS[str(e.source) ?? ""] ?? str(e.source)}
                  {days !== null ? ` ${days > 0 ? "+" : ""}${days} days` : ""}
                </span>
                <span className="text-text-2">
                  {fmtDate(str(e.newStartsAt))} → {fmtDate(str(e.newExpiresAt))} · {fmtDate(str(e.createdAt))}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>No bonus days yet.</Empty>
      )}
    </div>
  );
}
