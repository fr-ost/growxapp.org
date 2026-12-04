"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface ReferralCodeContext {
  /** What the referral code box holds right now (shared by the email form and Continue with Google). */
  code: string;
  setCode: (v: string) => void;
  /** A field error returned by the Google form, shown on the shared box until the code is edited. */
  error: string | undefined;
  setError: (v: string | undefined) => void;
  /** The server's pre-fill the box started with ("" when none resolved or the check was unavailable). */
  initial: string;
}

const Ctx = createContext<ReferralCodeContext | null>(null);

/**
 * /signup only (docs/REFERRALS.md section 5.4): the email form's "Referral code (optional)" box and the Google form
 * are two separate forms, so this shares the box's value. The Google form posts it as a hidden `referral_code`.
 * `initial` is the server's pre-fill (?ref, then gx_ref, the first code that resolves).
 */
export function ReferralCodeProvider({ initial, children }: { initial?: string | null; children: ReactNode }) {
  const start = initial ?? "";
  const [code, setCodeState] = useState(start);
  const [error, setError] = useState<string | undefined>(undefined);
  const value = useMemo<ReferralCodeContext>(
    () => ({
      code,
      setCode: (v: string) => {
        setCodeState(v);
        setError(undefined);
      },
      error,
      setError,
      initial: start,
    }),
    [code, error, start],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The shared referral code box, or null outside a ReferralCodeProvider (the /login page). */
export function useReferralCode(): ReferralCodeContext | null {
  return useContext(Ctx);
}

/**
 * The hidden inputs the Google form posts (renders nothing outside a provider): `referral_code` (the box now) and
 * `referral_prefill` (what the box started with). An empty box deletes gx_ref only when it started pre-filled, so an
 * empty box caused by an unavailable pre-fill check never drops the attribution /r or ?ref stored (section 5.4).
 */
export function ReferralCodeHiddenInput() {
  const ctx = useReferralCode();
  if (!ctx) return null;
  return (
    <>
      <input type="hidden" name="referral_code" value={ctx.code} />
      <input type="hidden" name="referral_prefill" value={ctx.initial} />
    </>
  );
}
