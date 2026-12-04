"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { changeReferralCodeAction, type ReferralFormState } from "@/app/dashboard/referral-actions";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { useFocusAfterRender } from "@/components/ui/use-focus-after-render";

const initial: ReferralFormState = {};

/**
 * What ChangeCode shows for a given state. Pure (tested). `open` is the editor (input form or confirm step); when it is
 * closed for any reason, including a refusal that arrives together with canChange turning false (already_changed from
 * another tab), the result shows on top, so a message is never hidden with the editor. A refusal shows only with the
 * code it was about: inside the confirm step for that code, or under the input while it still holds that code.
 */
export function changeCodeView(p: { canChange: boolean; editing: boolean; confirming: string | null; input: string; state: ReferralFormState }) {
  const open = p.canChange && p.editing;
  const refusal = !p.state.ok && p.state.message ? p.state.message : null;
  const about = (code: string | null) => p.state.subject === undefined || p.state.subject === code;
  return {
    open,
    topNotice: !open && p.state.message ? { tone: p.state.ok ? ("success" as const) : ("error" as const), text: p.state.message } : null,
    confirmError: open && p.confirming && refusal && about(p.confirming) ? refusal : null,
    formError: open && !p.confirming && refusal && about(normalizeReferralCode(p.input)) ? refusal : null,
  };
}

const TITLE = "code-confirm-title";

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
  const focusAfterRender = useFocusAfterRender();
  if (state !== seen) {
    // A result arrived: close the form after a change, keep it open (with the typed code) after a refusal.
    setSeen(state);
    setConfirming(null);
    if (state.ok) setEditing(false);
    // The focused confirm button is gone: focus the refused code, or the result once the editor is closed.
    focusAfterRender(!state.ok && canChange && editing ? "#new_referral_code" : "#code-change-result");
  }

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeReferralCode(input);
    if (!code) {
      setError("Use 4 to 16 letters or digits.");
      return focusAfterRender("#new_referral_code");
    }
    if (code === current) {
      setError("That is already your code.");
      return focusAfterRender("#new_referral_code");
    }
    setError(null);
    setConfirming(code);
    focusAfterRender(`#${TITLE}`);
  };

  const view = changeCodeView({ canChange, editing, confirming, input, state });
  return (
    <div className="space-y-3">
      {view.topNotice ? (
        <div id="code-change-result" tabIndex={-1} className="outline-none">
          <Notice tone={view.topNotice.tone}>{view.topNotice.text}</Notice>
        </div>
      ) : null}
      {canChange && !editing ? (
        <Button
          id="code-change-open"
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            setEditing(true);
            setError(null);
            focusAfterRender("#new_referral_code");
          }}
        >
          Change code
        </Button>
      ) : null}
      {view.open ? (
        confirming ? (
          <ConfirmStep code={confirming} autoCode={autoCode} error={view.confirmError} action={action} onBack={() => {
            setConfirming(null);
            focusAfterRender("#code-change-review");
          }} />
        ) : (
          <form onSubmit={review} className="space-y-3" noValidate>
            {view.formError ? <Notice tone="error">{view.formError}</Notice> : null}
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
                <Button id="code-change-review" type="submit">
                  Review
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    focusAfterRender("#code-change-open");
                  }}
                >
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

/**
 * The confirm step: an inline group (not a modal dialog), labelled by its title, which takes focus when it opens.
 * Exported for the markup tests.
 */
export function ConfirmStep({
  code,
  autoCode,
  error,
  action,
  onBack,
}: {
  code: string;
  autoCode: string;
  error: string | null;
  action: (fd: FormData) => void;
  onBack: () => void;
}) {
  return (
    <form action={action} className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4" role="group" aria-labelledby={TITLE}>
      <input type="hidden" name="code" value={code} />
      <p id={TITLE} tabIndex={-1} className="font-bold outline-none">
        Change your code to {code}?
      </p>
      <p className="text-sm text-text-2">
        You can change your code only once. Your link becomes the one with {code}; links with {autoCode} keep working.
      </p>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-3">
        <ConfirmButton code={code} />
        <Button type="button" variant="ghost" onClick={onBack}>
          Go back
        </Button>
      </div>
    </form>
  );
}
