"use client";

import { useActionState, useState } from "react";
import { marketingOptInAction, type FormState } from "@/app/dashboard/actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { OPT_IN_FIELD, OPT_IN_LABEL } from "@/lib/marketing/opt-in";

const initial: FormState = {};

/**
 * The marketing consent box for people who already have an account (the same wording and record as on /signup). It starts
 * unticked and nothing is saved until they tick it and press Save. Not shown once they have agreed.
 */
export function DashboardOptIn({ optedIn }: { optedIn: boolean }) {
  const [state, action, pending] = useActionState(marketingOptInAction, initial);
  const [checked, setChecked] = useState(false);
  if (state.ok) {
    return (
      <p role="status" className="text-sm font-semibold text-ok md:col-span-2">
        {state.message}
      </p>
    );
  }
  if (optedIn) return null;
  return (
    <form action={action} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-accent/15 pt-4 md:col-span-2">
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
}
