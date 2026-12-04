import Link from "next/link";
import type { ReactNode } from "react";
import { OpenWithdrawalsBadge } from "./open-withdrawals";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/gifts", label: "Gifts" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/x-accounts", label: "X accounts" },
  { href: "/admin/early-bird", label: "Early bird" },
  { href: "/admin/referrals", label: "Referrals" },
  { href: "/admin/withdrawals", label: "Withdrawals" },
  { href: "/admin/audit", label: "Audit log" },
] as const;

export type AdminTab = (typeof TABS)[number]["href"];

/**
 * Section tabs shared by every admin page. Sub-pages (a user, the gift history) mark their parent section. The
 * Withdrawals tab carries the number of open requests (pending + processing) when any wait.
 */
export function AdminNav({ current }: { current: AdminTab }) {
  return (
    <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === current ? "page" : undefined}
          className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
            t.href === current ? "border-ink bg-ink text-white" : "border-hairline-strong bg-white text-text-2 hover:border-accent/40 hover:text-accent-ink"
          }`}
        >
          {t.label}
          {t.href === "/admin/withdrawals" ? <OpenWithdrawalsBadge /> : null}
        </Link>
      ))}
    </nav>
  );
}

/** Page title, an optional one-line description and the section tabs. */
export function AdminHeader({ title, current, back, children }: { title: string; current: AdminTab; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <div className="animate-fade-up space-y-4">
      <div>
        {back ? (
          <Link href={back.href} className="text-sm font-semibold text-accent-ink hover:underline">
            ← {back.label}
          </Link>
        ) : null}
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        {children ? <p className="mt-1 text-text-2">{children}</p> : null}
      </div>
      <AdminNav current={current} />
    </div>
  );
}

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso)) + " UTC" : "-";
export const fmtMoney = (minor: number | null | undefined, currency = "USD") => (minor === null || minor === undefined ? "-" : `${(minor / 100).toFixed(2)} ${currency}`);
