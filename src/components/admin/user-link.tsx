import Link from "next/link";
import { DELETED_ACCOUNT } from "@/lib/admin/deletion";

/** An account in an admin list: its email, linked to its admin page. A deleted account has neither. */
export function UserLink({ id, email, className = "font-semibold" }: { id: string | null; email: string | null; className?: string }) {
  if (!id || !email) return <span className="text-text-2">{DELETED_ACCOUNT}</span>;
  return <Link href={`/admin/users/${id}`} className={`text-accent-ink hover:underline ${className}`.trim()}>{email}</Link>;
}
