"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { OPT_IN_FIELD } from "@/lib/marketing/opt-in";

interface MarketingOptInContext {
  checked: boolean;
  setChecked: (v: boolean) => void;
}

const Ctx = createContext<MarketingOptInContext | null>(null);

/**
 * /signup only: one optional consent box for both ways to sign up. The email form and the Google form are separate
 * forms, so this shares the tick and each posts it as a hidden input. It always starts unticked.
 */
export function MarketingOptInProvider({ children }: { children: ReactNode }) {
  const [checked, setChecked] = useState(false);
  const value = useMemo(() => ({ checked, setChecked }), [checked]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The box itself. It sits above Continue with Google, which leaves the page, so people see it before either button. */
export function MarketingOptInBox() {
  const ctx = useContext(Ctx);
  if (!ctx) return null;
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-text-2">
      <input
        type="checkbox"
        id="marketing_opt_in_box"
        autoComplete="off"
        checked={ctx.checked}
        onChange={(e) => ctx.setChecked(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-accent"
      />
      <span>Send me GrowX tips and offers by email. I can unsubscribe at any time.</span>
    </label>
  );
}

/** Posted by the surrounding form only while the box is ticked (renders nothing outside a provider, e.g. on /login). */
export function MarketingOptInHiddenInput() {
  return useContext(Ctx)?.checked ? <input type="hidden" name={OPT_IN_FIELD} value="1" /> : null;
}
