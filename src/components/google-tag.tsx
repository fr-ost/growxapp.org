import Script from "next/script";
import { ConsentedGoogleScripts } from "@/components/consent/consented-scripts";
import { CONSENT_COOKIE, CONSENT_REGIONS } from "@/config/consent";
import { site } from "@/config/site";

const AW_ID = /^[A-Z]{1,3}-[A-Z0-9]+$/;
const GTM_ID = /^GTM-[A-Z0-9]+$/;

/**
 * Google tag (gtag.js, Google Ads) and Google Tag Manager. Rendered only on the production deployment, so previews and
 * local runs send nothing.
 * Consent (src/lib/consent.ts): the inline snippet sets Google Consent Mode v2 defaults first (denied in the EEA, UK and
 * Switzerland, granted elsewhere) and applies a saved choice; the scripts themselves load only once consent allows it.
 * One small inline snippet runs after hydration: it creates dataLayer and gtag() once for both, so conversion events
 * queue at once. It must not name the Ads ID: Tag Manager loads Google Ads for an ID it finds, also when the visitor allowed
 * analytics only. gtag.js and then the Tag Manager container (gtm.js) load when the browser is idle (lazyOnload), which also
 * keeps them out of the <head> preloads.
 * Tags added inside the Tag Manager container must not repeat what the site already sends (the Google Ads tag and the
 * Purchase conversion), or they are counted twice.
 */
export function GoogleTag() {
  if (process.env.VERCEL_ENV !== "production") return null;
  const aw = AW_ID.test(site.googleTagId) ? site.googleTagId : null;
  const gtm = GTM_ID.test(site.googleTagManagerId) ? site.googleTagManagerId : null;
  if (!aw && !gtm) return null;
  return (
    <>
      <Script id="google-tag" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
(function(){
function s(a,m){return {ad_storage:a,ad_user_data:a,ad_personalization:a,analytics_storage:m}}
var d=s('denied','denied');d.region=${JSON.stringify(CONSENT_REGIONS)};d.wait_for_update=500;
gtag('consent','default',d);gtag('consent','default',s('granted','granted'));
var c=document.cookie.match(/(?:^|;\\s*)${CONSENT_COOKIE}=a([01])m([01])(?:;|$)/);
if(c)gtag('consent','update',s(c[1]==='1'?'granted':'denied',c[2]==='1'?'granted':'denied'));
})();
gtag('js', new Date());`}
      </Script>
      <ConsentedGoogleScripts aw={aw} gtm={gtm} />
    </>
  );
}
