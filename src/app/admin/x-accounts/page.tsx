import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-nav";
import { XAccountsAdmin } from "@/components/admin/x-accounts-admin";
import { AppShell, Panel } from "@/components/app-shell";
import { IconAt } from "@/components/icons";
import { isAdmin } from "@/lib/admin/auth";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/lib/supabase/require-user";

export const metadata = pageMetadata({ title: "Admin: X accounts", description: "GrowX administration.", path: "/admin/x-accounts", noindex: true });
export const dynamic = "force-dynamic";

/** Correct or unlink a user's linked X username. Every change is checked and recorded on the server. */
export default async function AdminXAccountsPage() {
  const user = await requireUser("/admin/x-accounts");
  if (!(await isAdmin(user.id))) notFound();

  return (
    <AppShell email={user.email} admin active="/admin">
      <AdminHeader title="X accounts" current="/admin/x-accounts">
        Change or unlink any user&apos;s linked X username. A new name must not be linked to another account; every change is recorded with your account and the reason.
      </AdminHeader>
      <Panel title="Find a user's X accounts" icon={<IconAt size={17} />}>
        <XAccountsAdmin />
      </Panel>
    </AppShell>
  );
}
