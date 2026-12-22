import { CONSENT_COOKIE, CONSENT_DAYS } from "@/config/consent";

/**
 * Cookie consent for the whole site. Nothing that measures or advertises loads until this says so:
 * - a saved choice (gx_consent cookie) always wins, in every country;
 * - without one, visitors where consent is required (/api/consent-region) are asked and count as "no" until they answer;
 *   if the region cannot be found out they are asked too;
 * - everyone else counts as "yes" and can change it under Cookie settings in the footer.
 */
export interface Choice {
  ads: boolean;
  analytics: boolean;
}
export interface ConsentState extends Choice {
  /** loading: not known yet. ask: show the banner. set: the visitor chose. free: no consent needed here. */
  status: "loading" | "ask" | "set" | "free";
  /** The settings were opened from the footer. */
  open: boolean;
}

const NONE: ConsentState = { status: "loading", ads: false, analytics: false, open: false };
let state: ConsentState = NONE;
let started = false;
const listeners = new Set<() => void>();

function set(next: Partial<ConsentState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function parseConsent(cookie: string): Choice | null {
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=a([01])m([01])(?:;|$)`));
  return m ? { ads: m[1] === "1", analytics: m[2] === "1" } : null;
}

/** Google Consent Mode v2 signals for a choice. */
export const consentSignals = ({ ads, analytics }: Choice) => ({
  ad_storage: ads ? "granted" : "denied",
  ad_user_data: ads ? "granted" : "denied",
  ad_personalization: ads ? "granted" : "denied",
  analytics_storage: analytics ? "granted" : "denied",
});

const secure = () => (location.protocol === "https:" ? "; Secure" : "");

/** Google's own first-party cookies: _gcl_* (ads) and _ga* (analytics). They may sit on the host or the parent domain. */
function dropCookies(re: RegExp) {
  const domains = ["", `; Domain=${location.hostname}`, `; Domain=.${location.hostname.replace(/^www\./, "")}`];
  for (const c of document.cookie.split(/;\s*/)) {
    const name = c.split("=")[0];
    if (re.test(name)) for (const d of domains) document.cookie = `${name}=; Max-Age=0; Path=/${d}`;
  }
}

/** Saves the visitor's choice and applies it at once. */
export function chooseConsent(choice: Choice): void {
  document.cookie = `${CONSENT_COOKIE}=a${+choice.ads}m${+choice.analytics}; Max-Age=${CONSENT_DAYS * 86400}; Path=/; SameSite=Lax${secure()}`;
  window.gtag?.("consent", "update", consentSignals(choice));
  if (!choice.ads) {
    dropCookies(/^_gcl_|^_gac_/);
    try {
      sessionStorage.removeItem("gx_ad");
    } catch {
      // storage blocked: nothing was kept
    }
  }
  if (!choice.analytics) dropCookies(/^_ga(_|$)|^_gid$/);
  set({ ...choice, status: "set", open: false });
}

export const openConsentSettings = () => set({ open: true });
export const closeConsentSettings = () => set({ open: false });

async function start() {
  const saved = parseConsent(document.cookie);
  if (saved) return set({ ...saved, status: "set" });
  let required = true;
  try {
    const r = await fetch("/api/consent-region", { signal: AbortSignal.timeout(4000) });
    if (r.ok) required = ((await r.json()) as { required?: boolean }).required !== false;
  } catch {
    // not known: ask
  }
  // The visitor may have chosen in Cookie settings while this was loading.
  if (state.status !== "loading") return;
  set(required ? { status: "ask" } : { status: "free", ads: true, analytics: true });
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  if (!started) {
    started = true;
    void start();
  }
  return () => void listeners.delete(listener);
}
export const consentNow = (): ConsentState => state;
export const consentOnServer = (): ConsentState => NONE;
