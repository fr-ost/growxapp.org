"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { DELETE_REASONS, blockText, type DeleteReason, type DeletionCheck } from "@/lib/admin/deletion";

const list = "list-disc space-y-1 pl-5";

/**
 * "Delete account" on the admin user page. The form says what goes and what stays, and the button works only once the
 * account's email is typed. The server and the database check everything again.
 */
export function DeleteAccount({ userId, email, check, warnings }: { userId: string; email: string | null; check: DeletionCheck; warnings: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState<DeleteReason>("user_request");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = email ?? userId; // an account without an email is confirmed with its id
  const matches = typed.trim().toLowerCase() === name.toLowerCase();

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    if (!matches || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/delete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: typed.trim(), reason }), cache: "no-store" });
      if (res.ok) return router.replace("/admin/users?deleted=1"); // stays busy until the list shows
      const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(json?.error?.message ?? "The account could not be deleted. Reload the page and try again.");
    } catch {
      setError("Network error. Reload the page to see if the account is still there.");
    }
    setBusy(false);
  };

  return (
    <section className="mt-6 border-t border-hairline pt-5" aria-labelledby="delete-account" data-testid="delete-account">
      <h3 id="delete-account" className="text-sm font-bold uppercase tracking-wider text-muted">Delete account</h3>
      {check.status === "not_installed" ? (
        <p className="mt-2 text-sm text-text-2">Deleting accounts is not switched on yet: the database change is not applied.</p>
      ) : check.status === "error" ? (
        <p className="mt-2 text-sm text-text-2">It could not be checked if this account can be deleted. Reload the page to try again.</p>
      ) : check.blocks.length ? (
        <div className="mt-2 text-sm text-text-2">
          <p>This account cannot be deleted yet:</p>
          <ul className={`mt-1 ${list}`}>{check.blocks.map((b) => <li key={b}>{blockText(b)}</li>)}</ul>
        </div>
      ) : !open ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-text-2">Deletes the account and its data forever. This cannot be undone.</p>
          <Button variant="secondary" className="border-danger/40 text-danger" onClick={() => setOpen(true)} data-testid="delete-open">Delete account…</Button>
        </div>
      ) : (
        <form onSubmit={remove} className="mt-3 space-y-4 rounded-xl border border-danger/30 bg-danger-soft/40 p-4 text-sm">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="font-semibold">Deleted forever</p>
              <ul className={`mt-1 text-text-2 ${list}`}>
                <li>Sign-in, email, profile and country</li>
                <li>Plan, trial and gifts</li>
                <li>Linked X accounts and their history</li>
                <li>What admins typed about this person</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold">Kept</p>
              <ul className={`mt-1 text-text-2 ${list}`}>
                <li>Payment, balance and payout records for accounting, without the email</li>
                <li>The X username that used the free trial, so it cannot get a second one</li>
              </ul>
            </div>
          </div>
          <p className="text-text-2">
            Freemius and NOWPayments keep their own payment records. If this address is in your newsletter contacts in Resend, remove it there too.
          </p>
          {warnings.length ? (
            <Notice tone="warn" title="Before you delete">
              <ul className={list}>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </Notice>
          ) : null}
          <fieldset>
            <legend className="mb-1 font-semibold">Reason (recorded in the audit log)</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {DELETE_REASONS.map((r) => (
                <label key={r.id} className="flex items-center gap-2">
                  <input type="radio" name="delete_reason" checked={reason === r.id} onChange={() => setReason(r.id)} className="size-4 accent-accent" />
                  {r.label}
                </label>
              ))}
            </div>
            {reason === "user_request" ? <p className="mt-2 text-text-2">Check that the request came from the account&apos;s own email address.</p> : null}
          </fieldset>
          <label className="block">
            <span className="mb-1 block font-semibold">Type <span className="break-all font-mono font-normal">{name}</span> to confirm</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={320}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-10 w-full rounded-lg border border-border-strong bg-white px-3 text-sm focus:border-accent focus:outline-none"
            />
          </label>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={!matches || busy} data-testid="delete-forever">{busy ? <Spinner /> : null} Delete forever</Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setTyped("");
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
