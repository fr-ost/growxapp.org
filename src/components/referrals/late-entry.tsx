"use client";

import { useActionState, useState } from "react";
import { applyReferralCodeAction, type ReferralFormState } from "@/app/dashboard/referral-actions";
import { Spinner } from "@/components/auth-form";
import { IconUsers } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";

const initial: ReferralFormState = {};

/**
 * Late entry (docs/REFERRALS.md sections 5.6 and 6): a referral code entered on the dashboard within the window and
 * before any X account is linked, so the person who invited this account gets their commission. Rendered at the same
 * place whether or not the window is open, so the result message stays visible after the page refreshes and the window
 * closes (an accepted code closes it).
 */
export function LateEntryBox({ open, line, prefill }: { open: boolean; line: string; prefill: string | null }) {
  const [state, action, pending] = useActionState(applyReferralCodeAction, initial);
  // Controlled, so a refused code stays in the box for correction (React resets uncontrolled fields after an action).
  const [code, setCode] = useState(prefill ?? "");
  if (!open && !state.message) return null;
  return (
    <section className="animate-fade-up rounded-2xl border border-accent/30 bg-accent-soft/40 p-5 shadow-hair sm:p-6" aria-labelledby="late-entry-title" data-testid="late-entry">
      <h2 id="late-entry-title" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
        <IconUsers size={17} /> Have a referral code?
      </h2>
      {state.message ? (
        <div className="mt-3">
          <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>
        </div>
      ) : null}
      {open ? (
        <form action={action} className="mt-3 space-y-3" noValidate>
          <p className="text-sm text-text-2">{line}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field
              label="Referral code"
              id="referral_code"
              className="flex-1"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={40}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending} aria-busy={pending}>
              {pending ? <Spinner /> : null}
              {pending ? "Checking..." : "Apply code"}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
