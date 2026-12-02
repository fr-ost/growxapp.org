import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-nav";
import { GrantGift, GrantSlotGift } from "@/components/admin/gifts-admin";
import { AppShell, Panel } from "@/components/app-shell";
import { IconAt, IconClock, IconGift } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { isAdmin } from "@/lib/admin/auth";
import { loadGifts, loadSlotGifts } from "@/lib/admin/data";
import { giftSummary } from "@/lib/admin/gift-history";
import { pageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/require-user";

export const metadata = pageMetadata({ title: "Admin: gifts", description: "GrowX administration.", path: "/admin/gifts", noindex: true });
export const dynamic = "force-dynamic";

/** Give Premium or extra X account slots. The lists, revocations and the log live on the gift history page. */
export default async function AdminGiftsPage() {
  const user = await requireUser("/admin/gifts");
  if (!(await isAdmin(user.id))) notFound();
  const admin = createAdminClient();
  const [gifts, slotGifts] = await Promise.all([loadGifts(admin).catch(() => null), loadSlotGifts(admin).catch(() => null)]);
  const s = giftSummary(gifts, slotGifts);
  const cards: { label: string; value: string; sub?: string; href: string }[] = [
    { label: "Premium gifts running", value: gifts ? String(s.premiumActive) : "-", sub: gifts ? `${s.premiumExpired} expired` : undefined, href: "/admin/gifts/history?tab=premium" },
    { label: "Slot gifts active", value: slotGifts ? String(s.slotsActive) : "-", sub: slotGifts ? `${s.slotsActiveTotal} extra slot${s.slotsActiveTotal === 1 ? "" : "s"} in total` : undefined, href: "/admin/gifts/history?tab=slots" },
    { label: "Revoked", value: String(s.revoked), sub: "Premium and slot gifts", href: "/admin/gifts/history?tab=revoked" },
    { label: "Logged changes", value: String(s.events), sub: "grants, extensions, revocations", href: "/admin/gifts/history?tab=activity" },
  ];

  return (
    <AppShell email={user.email} admin active="/admin">
      <AdminHeader title="Gifts" current="/admin/gifts">
        Give Premium or extra X account slots for free. Gifts never touch payments, and every change is recorded with your account and the time.
      </AdminHeader>

      <Panel
        title="Gift summary"
        icon={<IconClock size={17} />}
        action={
          <LinkButton href="/admin/gifts/history" variant="secondary" size="sm" data-testid="gift-history-link">
            Gift history
          </LinkButton>
        }
      >
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="gift-summary">
          {cards.map((c) => (
            <li key={c.label}>
              <Link href={c.href} className="block h-full rounded-xl border border-border px-4 py-3 hover:border-accent/40">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted">{c.label}</span>
                <span className="mt-1 block text-xl font-bold tabular-nums text-text">{c.value}</span>
                {c.sub ? <span className="mt-0.5 block text-xs text-text-2">{c.sub}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-text-2">
          Extend or revoke a gift, see revoked gifts and the full log on the <Link href="/admin/gifts/history" className="font-semibold text-accent-ink hover:underline">gift history</Link> page.
        </p>
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Gift Premium" icon={<IconGift size={17} />}>
          <p className="mb-4 text-sm text-text-2">Find the user by email, pick how long, confirm. The expiry is computed on the server; the user&apos;s paid plan, if any, is not affected.</p>
          {gifts ? <GrantGift /> : <Notice tone="error">Gifts could not be loaded. Check that the admin migration is applied (/api/health).</Notice>}
        </Panel>
        <Panel title="Gift extra X account slots" icon={<IconAt size={17} />} id="slot-gifts">
          <p className="mb-4 text-sm text-text-2">
            Every account includes 2 X account slots. Gifted slots add to those and to any purchased ones, right away. They are free, never expire, and never touch payments or purchased slots. Revoking lowers the limit for new links only: linked X accounts stay linked.
          </p>
          {slotGifts ? (
            <GrantSlotGift />
          ) : (
            <Notice tone="warn">Slot gifts are not available yet: apply the migration supabase/migrations/20261128191234_admin_slot_gifts.sql first.</Notice>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
