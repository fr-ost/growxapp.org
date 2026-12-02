import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, fmtDate } from "@/components/admin/admin-nav";
import { GiftList, SlotGiftList } from "@/components/admin/gifts-admin";
import { AppShell, Panel } from "@/components/app-shell";
import { IconClock } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Badge, Notice } from "@/components/ui/primitives";
import { isAdmin } from "@/lib/admin/auth";
import { loadGifts, loadSlotGifts } from "@/lib/admin/data";
import { durationLabel, slotsLabel } from "@/lib/admin/durations";
import { HISTORY_TABS, HISTORY_TAB_LABELS, activityEntries, matchesRecipient, parseHistoryTab, revokedEntries, type HistoryTab } from "@/lib/admin/gift-history";
import { pageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/require-user";

export const metadata = pageMetadata({ title: "Admin: gift history", description: "GrowX administration.", path: "/admin/gifts/history", noindex: true });
export const dynamic = "force-dynamic";

const expiry = (iso: string | null) => (iso ? fmtDate(iso) : "lifetime");
const sub = "mb-2 text-sm font-bold uppercase tracking-wider text-muted";

/** Gift history, one kind per tab: Premium gifts (extend, revoke), slot gifts (revoke), everything revoked, and the log. */
export default async function AdminGiftHistoryPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const user = await requireUser("/admin/gifts/history");
  if (!(await isAdmin(user.id))) notFound();
  const sp = await searchParams;
  const tab = parseHistoryTab(sp.tab);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 200) : "";
  const admin = createAdminClient();
  const [gifts, slotGifts] = await Promise.all([loadGifts(admin).catch(() => null), loadSlotGifts(admin).catch(() => null)]);

  const premium = (gifts?.gifts ?? []).filter((g) => g.status !== "revoked" && matchesRecipient(g.recipient, q));
  const running = premium.filter((g) => g.status === "active");
  const expired = premium.filter((g) => g.status === "expired");
  const slots = (slotGifts?.gifts ?? []).filter((g) => g.status === "active" && matchesRecipient(g.recipient, q));
  const revoked = revokedEntries(gifts, slotGifts, durationLabel, slotsLabel).filter((e) => matchesRecipient(e.recipient, q));
  const activity = activityEntries(gifts, slotGifts, durationLabel, slotsLabel, expiry).filter((e) => matchesRecipient(e.recipient, q));
  const counts: Record<HistoryTab, number> = { premium: premium.length, slots: slots.length, revoked: revoked.length, activity: activity.length };
  const href = (t: HistoryTab, query = q) => `/admin/gifts/history?tab=${t}${query ? `&q=${encodeURIComponent(query)}` : ""}`;

  return (
    <AppShell email={user.email} admin active="/admin">
      <AdminHeader title="Gift history" current="/admin/gifts" back={{ href: "/admin/gifts", label: "Gifts" }}>
        Premium gifts, slot gifts, revocations and every change, each on its own tab.
      </AdminHeader>

      <Panel
        title={HISTORY_TAB_LABELS[tab]}
        icon={<IconClock size={17} />}
        action={
          <LinkButton href="/admin/gifts" variant="secondary" size="sm">
            New gift
          </LinkButton>
        }
      >
        <nav aria-label="Gift history sections" className="-mx-1 mb-4 flex flex-wrap gap-2 border-b border-border px-1 pb-4">
          {HISTORY_TABS.map((t) => (
            <Link
              key={t}
              href={href(t)}
              aria-current={t === tab ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${t === tab ? "border-accent bg-accent text-white" : "border-border-strong bg-white text-text-2 hover:border-accent/40"}`}
            >
              {HISTORY_TAB_LABELS[t]}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${t === tab ? "bg-white/20" : "bg-surface-2"}`}>{counts[t]}</span>
            </Link>
          ))}
        </nav>

        <form method="get" action="/admin/gifts/history" role="search" className="mb-5 flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="tab" value={tab} />
          <label className="sr-only" htmlFor="gift_history_q">Filter by recipient email</label>
          <input
            id="gift_history_q"
            name="q"
            defaultValue={q}
            placeholder="Filter by recipient email"
            className="h-10 w-full rounded-lg border border-border-strong bg-white px-3 text-sm focus:border-accent focus:outline-none"
          />
          <button type="submit" className="h-10 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-2">Filter</button>
          {q ? (
            <Link href={href(tab, "")} className="inline-flex h-10 items-center px-2 text-sm font-semibold text-accent-ink hover:underline">
              Clear
            </Link>
          ) : null}
        </form>
        {q ? <p className="mb-4 text-sm text-text-2">Showing gifts for recipients matching &ldquo;{q}&rdquo;.</p> : null}

        {tab === "premium" ? (
          gifts ? (
            <div className="space-y-8">
              <section>
                <h3 className={sub}>Running ({running.length})</h3>
                <GiftList gifts={running} label="Running Premium gifts" empty={q ? "No running gifts match." : "No Premium gifts running."} />
              </section>
              <section>
                <h3 className={sub}>Expired ({expired.length})</h3>
                <GiftList gifts={expired} label="Expired Premium gifts" empty={q ? "No expired gifts match." : "No expired gifts."} />
              </section>
              <p className="text-xs text-muted">Revoked gifts are on the Revoked tab. Revoking a gift never affects the user&apos;s paid plan.</p>
            </div>
          ) : (
            <Notice tone="error">Gifts could not be loaded. Check that the admin migration is applied (/api/health).</Notice>
          )
        ) : null}

        {tab === "slots" ? (
          slotGifts ? (
            <div className="space-y-4">
              <SlotGiftList gifts={slots} label="Active slot gifts" empty={q ? "No active slot gifts match." : "No active slot gifts."} />
              <p className="text-xs text-muted">Revoking lowers the limit for new links only: X accounts already linked stay linked. Revoked slot gifts are on the Revoked tab.</p>
            </div>
          ) : (
            <Notice tone="warn">Slot gifts are not available yet: apply the migration supabase/migrations/20261128191234_admin_slot_gifts.sql first.</Notice>
          )
        ) : null}

        {tab === "revoked" ? (
          revoked.length ? (
            <ul className="divide-y divide-border" aria-label="Revoked gifts">
              {revoked.map((e) => (
                <li key={e.key} className="space-y-0.5 py-3 text-sm" data-testid="revoked-row">
                  <p className="font-semibold">
                    <Badge tone="neutral">{e.kind}</Badge>{" "}
                    <Link href={`/admin/users/${e.userId}`} className="text-accent-ink hover:underline">{e.recipient ?? "(deleted account)"}</Link> · {e.what}
                  </p>
                  <p className="text-text-2">Revoked {fmtDate(e.revokedAt)} by {e.revokedBy ?? "?"}{e.revokeReason ? ` (${e.revokeReason})` : ""}</p>
                  <p className="text-muted">Granted {fmtDate(e.grantedAt)} by {e.grantedBy ?? "?"}{e.reason ? ` · Reason: ${e.reason}` : ""}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{q ? "No revoked gifts match." : "Nothing has been revoked."}</p>
          )
        ) : null}

        {tab === "activity" ? (
          activity.length ? (
            <ul className="divide-y divide-border" aria-label="Gift activity log">
              {activity.map((e) => (
                <li key={e.key} className="py-2.5 text-sm">
                  <p>
                    <Badge tone="neutral">{e.kind}</Badge> <strong>{e.action}</strong> {e.what} for {e.recipient ?? "?"} by {e.admin ?? "?"}
                  </p>
                  <p className="mt-0.5 text-xs text-text-2">
                    {fmtDate(e.createdAt)}
                    {e.change ? ` · ${e.change}` : ""}
                    {e.reason ? ` · "${e.reason}"` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{q ? "No activity matches." : "No gift activity yet."}</p>
          )
        ) : null}
      </Panel>
    </AppShell>
  );
}
