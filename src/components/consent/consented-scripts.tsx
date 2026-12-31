"use client";

import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import { useState } from "react";
import { useConsent } from "@/components/consent/use-consent";
import { isAutomatedVisit } from "@/lib/automated-visit";
import { consentNow, type Choice } from "@/lib/consent";

/**
 * Which of Google's two scripts may load: gtag.js (Google Ads) once advertising is allowed, Tag Manager once either is, with
 * Consent Mode limiting its tags. Where both load, Tag Manager comes second: it loads Google Ads by itself for every Ads ID
 * it finds in the page, so whenever it was first the Ads script was downloaded twice.
 */
export const googleScripts = ({ ads, analytics }: Choice, adsTagDone: boolean) => ({ adsTag: ads, tagManager: ads ? adsTagDone : analytics });

/** The page gets the Ads ID together with gtag.js. Conversions that are reported earlier wait in dataLayer and still count. */
export function ConsentedGoogleScripts({ aw, gtm }: { aw: string | null; gtm: string | null }) {
  /** gtag.js is there, or will not come (an ad blocker, no Ads ID): Tag Manager's turn. */
  const [adsTagDone, setAdsTagDone] = useState(!aw);
  const load = googleScripts(useConsent(), adsTagDone);
  return (
    <>
      {aw && load.adsTag ? (
        <Script
          id="google-ads-tag"
          src={`https://www.googletagmanager.com/gtag/js?id=${aw}`}
          strategy="lazyOnload"
          onLoad={() => {
            window.gtag?.("config", aw);
            setAdsTagDone(true);
          }}
          onError={() => setAdsTagDone(true)}
        />
      ) : null}
      {gtm && load.tagManager ? <Script id="google-tag-manager" src={`https://www.googletagmanager.com/gtm.js?id=${gtm}`} strategy="lazyOnload" /> : null}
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
