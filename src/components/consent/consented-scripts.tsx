"use client";

import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import { useConsent } from "@/components/consent/use-consent";
import { isAutomatedVisit } from "@/lib/automated-visit";
import { consentNow } from "@/lib/consent";

/** gtag.js (Google Ads) once advertising is allowed; Tag Manager once either is, with Consent Mode limiting its tags. */
export function ConsentedGoogleScripts({ aw, gtm }: { aw: string | null; gtm: string | null }) {
  const { ads, analytics } = useConsent();
  return (
    <>
      {aw && ads ? <Script id="google-ads-tag" src={`https://www.googletagmanager.com/gtag/js?id=${aw}`} strategy="lazyOnload" /> : null}
      {gtm && (ads || analytics) ? <Script id="google-tag-manager" src={`https://www.googletagmanager.com/gtm.js?id=${gtm}`} strategy="lazyOnload" /> : null}
    </>
  );
}

/**
 * Vercel Web Analytics sets no cookies, but it still waits for the analytics choice and stops when it is withdrawn.
 * Page views and events from browsers that say they are automated are dropped. That does not catch every bot (see
 * src/lib/automated-visit.ts), and those visitors still get the whole site: only the numbers change.
 */
export function ConsentedAnalytics() {
  return useConsent().analytics ? <Analytics beforeSend={(e) => (consentNow().analytics && !isAutomatedVisit() ? e : null)} /> : null;
}
