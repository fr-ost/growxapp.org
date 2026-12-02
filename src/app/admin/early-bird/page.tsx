import { notFound } from "next/navigation";
import { AdminHeader, fmtDate } from "@/components/admin/admin-nav";
import { AllocationIncrease, EarlyBirdEditor } from "@/components/admin/early-bird-admin";
import { AppShell, Panel } from "@/components/app-shell";
import { IconClock, IconStar } from "@/components/icons";
import { Notice } from "@/components/ui/primitives";
import { getTier } from "@/config/pricing";
import { isAdmin } from "@/lib/admin/auth";
import { loadEarlyBirdAdmin } from "@/lib/admin/data";
import { pageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/require-user";

export const metadata = pageMetadata({ title: "Admin: early bird", description: "GrowX administration.", path: "/admin/early-bird", noindex: true });
export const dynamic = "force-dynamic";

const money = (minor: number | null) => (minor === null ? "-" : `$${(minor / 100).toFixed(2)}`);
const sub = "mb-2 text-sm font-bold uppercase tracking-wider text-muted";

/** The Lifetime early-bird offer: live numbers, the editor, the allocation and their history. */
export default async function AdminEarlyBirdPage() {
  const user = await requireUser("/admin/early-bird");
  if (!(await isAdmin(user.id))) notFound();
  const eb = await loadEarlyBirdAdmin(createAdminClient()).catch(() => null);
  const lifetime = getTier("PRO_LIFETIME");

  return (
    <AppShell email={user.email} admin active="/admin">
      <AdminHeader title="Lifetime Early Bird" current="/admin/early-bird">
        The discounted Lifetime price for the first buyers. Card and crypto share one count; every change is recorded with your account, the old and new value and the reason.
      </AdminHeader>

      {eb ? (
        <>
          <Panel title="Offer" icon={<IconStar size={17} />}>
            <div className="space-y-6">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="early-bird-stats">
                {[
                  ["Regular Lifetime", lifetime.priceLabel],
                  ["Early Bird price", lifetime.earlyBird?.priceLabel ?? "-"],
                  ["Campaign allocation", String(eb.status.campaign_allocation)],
                  ["Successful purchases", String(eb.status.sold)],
                  ["Spots remaining", String(eb.status.remaining)],
                  ["Pending reservations", String(eb.status.open_reservations)],
                  ["Offer status", eb.status.enabled ? "Enabled" : "Disabled"],
                  ["Customers see", eb.status.state === "available" ? lifetime.earlyBird?.priceLabel ?? "-" : eb.status.state === "unavailable" ? `${lifetime.priceLabel} (all spots reserved)` : lifetime.priceLabel],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-border px-4 py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="mt-1 text-lg font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
              {process.env.EARLY_ADOPTER_ENABLED === "false" ? (
                <Notice tone="warn">EARLY_ADOPTER_ENABLED=false is set in this deployment: everyone pays {lifetime.priceLabel} regardless of the settings below.</Notice>
              ) : null}
              <EarlyBirdEditor remaining={eb.status.remaining} enabled={eb.status.enabled} sold={eb.status.sold} allocation={eb.status.campaign_allocation} updatedAt={eb.status.updated_at} />
              <AllocationIncrease allocation={eb.status.campaign_allocation} />
            </div>
          </Panel>

          <Panel title="History" icon={<IconClock size={17} />}>
            <div className="grid gap-8 lg:grid-cols-2">
              <section>
                <h3 className={sub}>Inventory history</h3>
                {eb.events.length ? (
                  <ul className="space-y-1.5 text-xs text-text-2" aria-label="Inventory history">
                    {eb.events.map((e) => (
                      <li key={e.id}>
                        {fmtDate(e.createdAt)} · {e.admin} ·{" "}
                        {e.action === "increase_allocation"
                          ? `allocation ${e.prevAllocation} → ${e.newAllocation}`
                          : `remaining ${e.prevRemaining} → ${e.newRemaining}, ${e.prevEnabled ? "enabled" : "disabled"} → ${e.newEnabled ? "enabled" : "disabled"}`}{" "}
                        (sold at the time: {e.soldAtChange}){e.reason ? ` · "${e.reason}"` : ""}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">No changes yet.</p>
                )}
              </section>
              <section>
                <h3 className={sub}>Recent early-bird purchases</h3>
                {eb.sales.length ? (
                  <ul className="space-y-1.5 text-xs text-text-2" aria-label="Early-bird purchases">
                    {eb.sales.map((s) => (
                      <li key={s.slot}>#{s.slot} · {fmtDate(s.claimedAt)} · {s.buyer ?? "?"} · {money(s.amountMinor)} · payment {s.paymentStatus ?? "?"}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">No early-bird purchases yet.</p>
                )}
              </section>
            </div>
          </Panel>
        </>
      ) : (
        <Notice tone="error">The early-bird settings could not be loaded. Check that the admin migration is applied (/api/health).</Notice>
      )}
    </AppShell>
  );
}
