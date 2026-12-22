"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useConsent } from "@/components/consent/use-consent";
import { Button } from "@/components/ui/button";
import { chooseConsent, closeConsentSettings, openConsentSettings, type Choice } from "@/lib/consent";

/**
 * The cookie banner (only where consent is required) and the settings behind "Cookie settings" in the footer (everywhere).
 * Not a modal: the page stays usable. Accept and reject look the same on purpose.
 */
export function ConsentBanner() {
  const consent = useConsent();
  if (consent.open) return <Settings current={consent} canClose={consent.status !== "ask"} />;
  if (consent.status !== "ask") return null;
  return (
    <Panel label="Cookie consent">
      <p className="text-sm leading-relaxed text-text-2">
        With your OK, GrowX uses cookies to measure visits and the results of its ads.{" "}
        <Link href="/privacy#cookies" className="font-semibold text-accent-ink underline underline-offset-4">
          Cookie details
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <AcceptReject />
      </div>
      <button type="button" onClick={openConsentSettings} className="mt-2 w-full rounded-full py-1.5 text-sm font-semibold text-text-2 underline underline-offset-4 hover:text-text">
        Manage choices
      </button>
    </Panel>
  );
}

function AcceptReject() {
  return (
    <>
      <Button type="button" variant="dark" size="sm" onClick={() => chooseConsent({ ads: false, analytics: false })}>
        Reject all
      </Button>
      <Button type="button" variant="dark" size="sm" onClick={() => chooseConsent({ ads: true, analytics: true })}>
        Accept all
      </Button>
    </>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={label}
      data-consent=""
      className="fixed inset-x-3 bottom-3 z-40 max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl border border-hairline-strong bg-white p-4 shadow-[var(--shadow-float)] sm:right-auto sm:w-80"
    >
      {children}
    </section>
  );
}

function Settings({ current, canClose }: { current: Choice; canClose: boolean }) {
  // Both start off until the visitor turns them on; someone who already has them on sees them on.
  const [choice, setChoice] = useState<Choice>({ ads: current.ads, analytics: current.analytics });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    heading.current?.focus();
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeConsentSettings();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Panel label="Cookie settings">
      <h2 ref={heading} tabIndex={-1} className="text-base font-bold outline-none">
        Cookie settings
      </h2>
      <p className="mt-1 text-sm text-text-2">Cookies for signing in and for referral links are always on.</p>
      <div className="mt-3 divide-y divide-hairline border-y border-hairline">
        <Toggle label="Analytics" hint="Counts visits and what people use on the site." on={choice.analytics} set={(analytics) => setChoice({ ...choice, analytics })} />
        <Toggle label="Advertising" hint="Tells Google Ads which ads lead to installs, sign-ups and purchases." on={choice.ads} set={(ads) => setChoice({ ...choice, ads })} />
      </div>
      <Button type="button" variant="secondary" size="sm" className="mt-3 w-full" onClick={() => chooseConsent(choice)}>
        Save choices
      </Button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <AcceptReject />
      </div>
      <button type="button" onClick={closeConsentSettings} className="mt-2 w-full rounded-full py-1.5 text-sm font-semibold text-text-2 underline underline-offset-4 hover:text-text">
        {canClose ? "Close without changes" : "Back"}
      </button>
    </Panel>
  );
}

function Toggle({ label, hint, on, set }: { label: string; hint: string; on: boolean; set: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex w-full items-center justify-between gap-4 py-3 text-left">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-text-2">{hint}</span>
      </span>
      <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full ${on ? "bg-accent" : "bg-border-strong"}`}>
        <span className={`absolute left-1 top-1 size-4 rounded-full bg-white shadow-sm ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

/** The footer entry that lets every visitor see or change their choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      Cookie settings
    </button>
  );
}
