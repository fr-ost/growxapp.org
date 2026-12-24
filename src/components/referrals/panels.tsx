import { IconSend, IconUsers } from "@/components/icons";
import { CopyButton } from "@/components/tools/ui";
import { ExternalButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { formatUsd, getTier } from "@/config/pricing";
import { PAYOUT_NETWORKS, commissionCents, txExplorerUrl } from "@/config/referrals";
import { referralLink, xShareUrl } from "@/lib/referrals/share";
import type { ReferralOverview } from "@/lib/referrals/service";
import { BuyWithBalance } from "./buy-with-balance";
import { ChangeCode } from "./change-code";
import { LEDGER_LABEL, WITHDRAWAL_LABEL, formatDay, formatDeadline, friendStatusLabel, ledgerLinePending, shortAddress, signedUsd, usdMinor } from "./format";
import { Withdraw, type OpenWithdrawal } from "./withdraw";

/** Shown inside a panel when the referral details could not be read (any status but ok and not_installed). */
export const REFERRAL_LOAD_ERROR = "Referral details could not be loaded right now.";

const statClass = "rounded-xl border border-border px-4 py-3";
const dtClass = "text-xs font-semibold uppercase tracking-wider text-muted";

/** The "Your affiliate link" panel body (docs/REFERRALS.md section 6). Never shows a person's purchases or per-person money. */
export function ReferFriends({ o }: { o: ReferralOverview }) {
  const s = o.settings;
  const link = referralLink(o.code);
  const yearly = getTier("PRO_YEARLY");
  return (
    <div className="space-y-5" data-testid="refer-friends">
      <p className="text-sm text-text-2">
        Share your link. When someone signs up with it, you earn {s.commissionBps / 100}% of every payment they make in their first {s.commissionMonths} months, renewals
        included. For example, {yearly.name} ({yearly.priceLabel}) earns you {formatUsd(commissionCents(yearly.priceCents ?? 0))}. They get the same trial and the same
        prices as everyone else.
      </p>
      {o.bonusPausedDays && o.bonusPausedDays > 0 ? (
        <p className="text-sm text-text-2" data-testid="bonus-paused">
          {Math.ceil(o.bonusPausedDays)} bonus days are paused while your lifetime plan is active. If the lifetime plan ends, they come back in full.
        </p>
      ) : null}

      <div className="space-y-3 rounded-xl border border-border p-4">
        <div>
          <p className={dtClass}>Your link</p>
          <p className="mt-1 break-all font-mono text-sm font-semibold" data-testid="referral-link">
            {link}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton value={link} label="Copy link" />
          <ExternalButton href={xShareUrl(link)} variant="secondary" size="sm">
            <IconSend size={15} /> Share on X
          </ExternalButton>
        </div>
        <p className="text-xs text-muted">
          Share on X opens a draft post on X (Twitter). Nothing is posted until you post it. Wherever you share your link, say that you earn a commission.
        </p>
        <div className="border-t border-border pt-3">
          <p className={dtClass}>Your code</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono text-lg font-bold" data-testid="referral-code">
              {o.code}
            </span>
            <CopyButton value={o.code} label="Copy" />
          </div>
          {o.customCode && o.customCode !== o.autoCode ? <p className="mt-1 text-xs text-muted">Links with {o.autoCode} keep working too.</p> : null}
          <div className="mt-3">
            <ChangeCode canChange={o.canChangeCode} current={o.code} autoCode={o.autoCode} />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3" data-testid="referral-stats">
          {[
            ["Signed up", String(o.stats.signedUp)],
            ["Verified", String(o.stats.verified)],
            ["Commission earned", formatUsd(o.stats.commissionTotalMinor)],
          ].map(([k, v]) => (
            <div key={k} className={`${statClass} max-sm:last:col-span-2`}>
              <dt className={dtClass}>{k}</dt>
              <dd className="mt-1 text-lg font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted">
          Verified: they linked an X account that is new to GrowX. You earn from the moment your code is on their account, also before that. If the first X account they
          link was already used with GrowX, they do not count and the commission is taken back.
        </p>
        {o.stats.daysEarned > 0 ? (
          <p className="text-xs text-muted" data-testid="days-earned">
            You also earned {o.stats.daysEarned} Premium days from people who joined before the program became commission only. You keep them.
          </p>
        ) : null}
      </div>

      {o.friends.length > 0 ? (
        <ul className="divide-y divide-border rounded-xl border border-border" aria-label="People who signed up with your link">
          {o.friends.map((f, i) => (
            <li key={`${f.label}-${f.joinedOn}-${i}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="font-semibold">{f.label}</span>
              <span className="flex flex-wrap items-center gap-3 text-text-2">
                <span className="text-muted">Joined {formatDay(f.joinedOn)}</span>
                <span className={`font-semibold ${f.status === "verified" ? "text-ok" : f.status === "pending" ? "text-text-2" : "text-warn"}`}>{friendStatusLabel(f)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nobody has signed up with your link yet.</p>
      )}

      {o.referred ? (
        <p className="text-sm text-text-2">
          <IconUsers size={14} className="mr-1 inline" />
          You joined with code {o.referred.code}.
        </p>
      ) : null}
    </div>
  );
}

/** The "Balance" panel body: pending and available, buy Premium with balance, payouts and recent ledger lines. */
export function BalancePanel({ o, now }: { o: ReferralOverview; now: number }) {
  const s = o.settings;
  const openRow = o.openWithdrawalId ? o.withdrawals.find((w) => w.id === o.openWithdrawalId && (w.status === "pending" || w.status === "processing")) : undefined;
  const open: OpenWithdrawal | null = openRow
    ? {
        id: openRow.id,
        amountMinor: openRow.amountMinor,
        network: openRow.network,
        displayAddress: openRow.displayAddress,
        status: openRow.status === "processing" ? "processing" : "pending",
        holdActive: openRow.firstAddress && !!openRow.holdUntil && Date.parse(openRow.holdUntil) > now,
        holdUntil: openRow.holdUntil,
      }
    : null;
  const paidHoldKeys = o.withdrawals.filter((w) => w.status === "paid").map((w) => `${w.network}:${w.address}`);
  const history = o.withdrawals.filter((w) => w.id !== open?.id);
  return (
    <div className="space-y-6" data-testid="referral-balance">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className={statClass}>
          <dt className={dtClass}>Available</dt>
          <dd className="mt-1 text-2xl font-bold" data-testid="balance-available">
            {usdMinor(o.balance.availableMinor)}
          </dd>
        </div>
        <div className={statClass}>
          <dt className={dtClass}>Pending</dt>
          <dd className="mt-1 text-2xl font-bold">{usdMinor(o.balance.pendingMinor)}</dd>
          {o.balance.nextAvailableAt ? <p className="mt-0.5 text-xs text-muted">Next amount becomes available {formatDeadline(o.balance.nextAvailableAt)}.</p> : null}
        </div>
      </dl>
      <p className="text-sm text-text-2">
        Commission stays pending for {s.pendingDays} days after each purchase, then becomes available. Your balance is credit with GrowX, in US dollars.
      </p>

      <div className="space-y-3 border-t border-border pt-5">
        <h3 className="font-semibold">Buy Premium with your balance</h3>
        <BuyWithBalance prices={o.prices} availableMinor={o.balance.availableMinor} lifetime={o.lifetime} />
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <h3 className="font-semibold">Withdraw</h3>
        <Withdraw
          open={open}
          availableMinor={o.balance.availableMinor}
          minCents={s.minWithdrawalCents}
          holdHours={s.newAddressHoldHours}
          networks={s.networks}
          paidHoldKeys={paidHoldKeys}
        />
      </div>

      {history.length > 0 ? (
        <div className="space-y-2 border-t border-border pt-5">
          <h3 className="font-semibold">Payout history</h3>
          <ul className="divide-y divide-border" data-testid="withdrawal-history">
            {history.map((w) => {
              const st = WITHDRAWAL_LABEL[w.status] ?? { text: w.status, tone: "neutral" as const };
              const network = PAYOUT_NETWORKS.find((n) => n.id === w.network);
              return (
                <li key={w.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="font-semibold">
                    {formatUsd(w.amountMinor)} <span className="font-normal text-muted">· {network?.label ?? w.network}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-3 text-text-2">
                    <span className="font-mono text-xs" title={w.displayAddress}>
                      {shortAddress(w.displayAddress)}
                    </span>
                    <Badge tone={st.tone}>{st.text}</Badge>
                    <span className="text-muted">{formatDay(w.createdAt)}</span>
                    {w.status === "paid" && w.txHash && network ? (
                      <a href={txExplorerUrl(w.network, w.txHash) ?? undefined} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline-offset-2 hover:underline">
                        View transaction
                      </a>
                    ) : null}
                  </span>
                  {w.status === "rejected" && w.rejectReason ? <p className="w-full text-text-2">Reason: {w.rejectReason}</p> : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {o.ledger.length > 0 ? (
        <div className="space-y-2 border-t border-border pt-5">
          <h3 className="font-semibold">Recent balance activity</h3>
          <ul className="divide-y divide-border" data-testid="balance-ledger">
            {o.ledger.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="font-semibold">{LEDGER_LABEL[l.kind] ?? l.kind}</span>
                <span className="flex flex-wrap items-center gap-3 text-text-2">
                  <span className={l.amountMinor < 0 ? "" : "text-ok"}>{signedUsd(l.amountMinor)}</span>
                  <span className="text-muted">{formatDay(l.createdOn)}</span>
                  {ledgerLinePending(l, now) ? <span className="text-muted">available {formatDay(l.availableOn)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
