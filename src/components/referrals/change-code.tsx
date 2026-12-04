"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { changeReferralCodeAction, type ReferralFormState } from "@/app/dashboard/referral-actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import { normalizeReferralCode } from "@/lib/referrals/code";

const initial: ReferralFormState = {};

function ConfirmButton({ code }: { code: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? <Spinner /> : null}
      {pending ? "Saving..." : `Change to ${code}`}
    </Button>
  );
}

/**
 * The one-time custom code (docs/REFERRALS.md sections 1.1 and 6): type a code, confirm, done. Rendered whether or
 * not a change is still allowed, so the result stays visible after the page refreshes. The server decides.
 */
export function ChangeCode({ canChange, current, autoCode }: { canChange: boolean; current: string; autoCode: string }) {
  const [state, action] = useActionState(changeReferralCodeAction, initial);
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    // A result arrived: close the form after a change, keep it open (with the typed code) after a refusal.
    setSeen(state);
    setConfirming(null);
    if (state.ok) setEditing(false);
  }

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeReferralCode(input);
    if (!code) return setError("Use 4 to 16 letters or digits.");
    if (code === current) return setError("That is already your code.");
    setError(null);
    setConfirming(code);
  };

  return (
    <div className="space-y-3">
      {state.message && !editing ? <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice> : null}
      {canChange && !editing ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            setEditing(true);
            setError(null);
          }}
        >
          Change code
        </Button>
      ) : null}
      {canChange && editing ? (
        confirming ? (
          <form action={action} className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4" role="dialog" aria-labelledby="code-confirm-title">
            <input type="hidden" name="code" value={confirming} />
            <p id="code-confirm-title" className="font-bold">
              Change your code to {confirming}?
            </p>
            <p className="text-sm text-text-2">
              You can change your code only once. Your link becomes the one with {confirming}; links with {autoCode} keep working.
            </p>
            {state.message && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
            <div className="flex flex-wrap gap-3">
              <ConfirmButton code={confirming} />
              <Button type="button" variant="ghost" onClick={() => setConfirming(null)}>
                Go back
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={review} className="space-y-3" noValidate>
            {state.message && !state.ok ? <Notice tone="error">{state.message}</Notice> : null}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field
                label="New code"
                id="new_referral_code"
                className="flex-1"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={40}
                hint="4 to 16 letters or digits. You can change it once."
                error={error ?? undefined}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <div className="flex gap-2">
                <Button type="submit">Review</Button>
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </form>
        )
      ) : null}
    </div>
  );
}
