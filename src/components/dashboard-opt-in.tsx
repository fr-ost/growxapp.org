"use client";

import { useActionState, useState } from "react";
import { marketingOptInAction, type FormState } from "@/app/dashboard/actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { OPT_IN_FIELD, OPT_IN_LABEL } from "@/lib/marketing/opt-in";

const initial: FormState = {};

/**
 * The marketing consent box for people who already have an account (the same wording and record as on /signup). It starts
 * unticked and nothing is saved until they tick it and press Save. Not shown once they have agreed. It sits in the coupon
 * banner while there is one, and otherwise in a `card` of its own.
 */
export function DashboardOptIn({ optedIn, card = false }: { optedIn: boolean; card?: boolean }) {
  const [state, action, pending] = useActionState(marketingOptInAction, initial);
  const [checked, setChecked] = useState(false);
  if (optedIn && !state.ok) return null;
  const strip = card ? "" : "px-6 py-4 sm:px-8"; // the strip under the coupon; the card has its own space
  const content = state.ok ? (
    <p role="status" className={`text-sm font-semibold text-ok ${strip}`}>
      {state.message}
    </p>
  ) : (
    <form action={action} className={`flex flex-wrap items-center gap-x-4 gap-y-3 ${strip}`}>
      <label className="flex min-w-0 cursor-pointer items-start gap-2.5 text-sm text-text-2">
        <input
          type="checkbox"
          name={OPT_IN_FIELD}
          value="1"
          autoComplete="off"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-accent"
        />
        <span>{OPT_IN_LABEL}</span>
      </label>
      <Button type="submit" size="sm" variant="secondary" disabled={!checked || pending} aria-busy={pending}>
        {pending ? <Spinner /> : null} Save
      </Button>
      {state.message ? (
        <p role="alert" className="w-full text-sm text-danger">
          {state.message}
        </p>
      ) : null}
    </form>
  );
  if (!card) return content;
  return (
    <section aria-label="Newsletter" data-testid="newsletter-box" className="rounded-2xl border border-hairline bg-white px-5 py-4 sm:px-6">
      {content}
    </section>
  );
}
