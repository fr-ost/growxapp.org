import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { AppShell, Panel } from "@/components/app-shell";
import { CardBilling } from "@/components/billing/card-billing";
import { StartTrialForm } from "@/components/dashboard-forms";
import { DataIssue } from "@/components/data-issue";
import { IconAt, IconCheck, IconDollar, IconMail, IconStar, IconUser } from "@/components/icons";
import { PlanSummary, formatDate } from "@/components/plan-summary";
import { CwsButton } from "@/components/cws-link";
import { activationNotice, lateEntryLine, usdMinor } from "@/components/referrals/format";
import { LateEntryBox } from "@/components/referrals/late-entry";
import { REFERRAL_LOAD_ERROR } from "@/components/referrals/panels";
import { DashboardOptIn } from "@/components/dashboard-opt-in";
import { PromoBanner } from "@/components/promo-banner";
import { LinkButton } from "@/components/ui/button";
import { Badge, Notice } from "@/components/ui/primitives";
import { XAccountsManager } from "@/components/x-accounts-manager";
import { TRIAL_DAYS, X_ACCOUNT_SLOT_PRICE_LABEL } from "@/config/pricing";
import { promoActive, showPromo } from "@/config/promo";
import { site } from "@/config/site";
import { getBillable, isBillableId } from "@/lib/billing/catalog";
import { freemiusStatus, nowPaymentsStatus } from "@/lib/billing/config";
import { getEarlyBird } from "@/lib/billing/early-bird";
import { FREEMIUS_PLANS } from "@/config/freemius";
import { logDbIssue, toDbIssue, type DbIssue } from "@/lib/db/errors";
import { COLUMNS } from "@/lib/db/queries";
import { tryLoadEntitlement } from "@/lib/entitlement/load";
import { getSupabaseServiceKey } from "@/lib/env";
import { hasOptedIn } from "@/lib/marketing/opt-in";
import { pageMetadata } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/require-user";
import { loadXAccounts } from "@/lib/x-accounts";
import { isAdmin } from "@/lib/admin/auth";
import { signInMethods } from "@/lib/auth/flow";
import { INVOICE_STATUSES, invoiceNumber, issuesOwnInvoice } from "@/lib/invoices";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { REFERRAL_COOKIE } from "@/lib/referrals/cookies";
import { getReferralOverview } from "@/lib/referrals/service";
import { dashboardSafetyNet } from "./safety-net";

export const metadata = pageMetadata({ title: "Dashboard", description: "Your GrowX account, plan, X accounts and payments.", path: "/dashboard", noindex: true });
export const dynamic = "force-dynamic";

const PRODUCT_NAME = (p: string) => (isBillableId(p) ? getBillable(p).name : p);
const PAYMENT_LABEL: Record<string, { text: string; tone: "ok" | "warn" | "neutral" }> = {
  succeeded: { text: "Paid", tone: "ok" },
  pending: { text: "Pending", tone: "neutral" },
  confirming: { text: "Confirming", tone: "neutral" },
  partially_paid: { text: "Partially paid", tone: "warn" },
  failed: { text: "Failed", tone: "warn" },
  expired: { text: "Expired", tone: "warn" },
  refunded: { text: "Refunded", tone: "neutral" },
  disputed: { text: "Disputed", tone: "warn" },
};
const money = (minor: number, cur: string) => `${(minor / 100).toFixed(2)} ${cur}`;
const serverNow = () => Date.now();

function Step({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white transition-colors ${done ? "bg-ok" : "bg-white text-transparent ring-2 ring-border-strong"}`}>
        <IconCheck size={15} />
      </span>
      <span className={`min-w-0 pt-1 text-sm font-semibold ${done ? "text-muted line-through decoration-muted/50" : "text-text"}`}>{children}</span>
    </li>
  );
}

/** The referral code left by a /r/ link or ?ref (gx_ref), to pre-fill the late-entry box. Read only, never written here. */
async function referralCookie(): Promise<string | null> {
  try {
    return normalizeReferralCode((await cookies()).get(REFERRAL_COOKIE)?.value ?? null);
  } catch {
    return null;
  }
}

/** The one signed-in page: plan + trial, X accounts, payments and account settings. */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ password?: string; checkout?: string; referral?: string }> }) {
  const user = await requireUser("/dashboard");
  const sp = await searchParams;
  const supabase = await createClient();

  // Independent loads: one failing section never blanks the others.
  const loadOverview = () => getReferralOverview(user.id).catch(() => ({ status: "unavailable" as const }));
  const [loadedEnt, xAccounts, xProfile, payments, subs, orders, slotHistory, admin, trialRow, loadedReferral, refCookie] = await Promise.all([
    tryLoadEntitlement(supabase, user.id),
    loadXAccounts(supabase, user.id).catch(() => null),
    supabase.from("x_profiles").select(COLUMNS.x_profiles).eq("user_id", user.id).maybeSingle(),
    supabase.from("payments").select(COLUMNS.payments).eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("subscriptions").select(COLUMNS.subscription_details).eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("checkout_orders").select(COLUMNS.checkout_orders).eq("user_id", user.id).in("status", ["created", "pending", "refund_required"]).order("created_at", { ascending: false }).limit(10),
    supabase.from("account_slot_grants").select(COLUMNS.slot_grant_history).eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    isAdmin(user.id),
    // The trial's X binding (select * keeps working before and after the automatic-trial migration).
    supabase.from("trials").select("*").eq("user_id", user.id).maybeSingle(),
    // Referral program (service role, never throws): not_installed hides it, other failures show a line in the panels.
    loadOverview(),
    referralCookie(),
  ]);
  // Safety net: a new account whose trial didn't start at sign-in gets it now (and may attach its sign-up code), so
  // the entitlement and the referral overview are reloaded and its referral status feeds the one-time notice.
  let ent = loadedEnt;
  let referral = loadedReferral;
  let safetyNetReferral: string | null = null;
  if (ent.entitlement && !ent.entitlement.trial.used) {
    const net = await dashboardSafetyNet(user, { entitlement: () => tryLoadEntitlement(supabase, user.id), overview: loadOverview });
    if (net.started) {
      ent = net.entitlement;
      referral = net.overview;
      safetyNetReferral = net.referral;
    }
  }
  const trial = (trialRow.data ?? null) as { status?: string; x_username_normalized?: string | null; revoked_reason?: string | null } | null;

  const issues: DbIssue[] = [...ent.issues];
  for (const [source, r] of [["payments", payments], ["subscriptions", subs]] as const) {
    if (r.error) {
      const i = toDbIssue(source, r.error);
      logDbIssue(i, r.error);
      issues.push(i);
    }
  }
  if (!xAccounts) issues.push({ kind: "unknown", code: null, source: "x_account_bindings" });

  const entitlement = ent.entitlement;
  const emailConfirmed = !!user.email_confirmed_at;
  const linked = xAccounts?.linkedXAccounts ?? [];
  // No X account needed: the trial is bound to the first X account the account links (the first autopilot run).
  const canStartTrial = !!entitlement && !entitlement.trial.used && emailConfirmed;
  const trialX = trial?.x_username_normalized
    ? (linked.find((a) => a.normalizedUsername === trial.x_username_normalized)?.username ?? trial.x_username_normalized)
    : null;
  // The old self-reported trial username, offered only as a starting value for linking (never linked without confirmation).
  const oldTrialName = (xProfile.data as { x_username?: string } | null)?.x_username ?? null;
  // Google sign-in links to the same account as the email address (one account per email), so list every way in.
  const methods = signInMethods(user.app_metadata, user.user_metadata);
  const now = serverNow();
  const openOrders = (orders.data ?? []).filter((o) => o.status === "refund_required" || !o.reservation_expires_at || Date.parse(o.reservation_expires_at) > now);
  const name = user.email?.split("@")[0] ?? "there";
  // Card payments (Freemius): open to everyone once live; in sandbox mode (test cards) to administrators only.
  const card = freemiusStatus();
  const cardOpen = card.available && (!card.sandbox || admin);
  // The coupon banner: the early-bird setting is read only while a coupon runs.
  const earlyBirdOn = promoActive(now) && cardOpen && !!getSupabaseServiceKey() && (await getEarlyBird(createAdminClient())).state === "available";
  const promo = showPromo({ now, plan: entitlement?.plan ?? null, cardOpen: cardOpen && FREEMIUS_PLANS.PRO_LIFETIME !== null, earlyBirdOn });
  const hasCardBilling = card.available && ((payments.data ?? []).some((p) => p.provider === "freemius") || (subs.data ?? []).some((s) => s.provider === "freemius"));
  // A card subscription that renews by itself: bonus days wait behind it.
  const cardRenewing = (subs.data ?? []).some(
    (s) => s.provider === "freemius" && s.status === "active" && !s.access_revoked_at && !s.cancel_at_period_end && (!s.current_period_end || Date.parse(s.current_period_end) > now),
  );
  // Referral program: hidden entirely until the migration is applied (not_installed).
  const referralShown = referral.status !== "not_installed";
  const overview = referral.status === "ok" ? referral.overview : null;
  const lateOpen = !!overview?.lateEntry.open;
  const notice = referralShown ? activationNotice(sp.referral ?? safetyNetReferral, lateOpen ? (overview?.lateEntry.until ?? null) : null, !!overview?.referred) : null;

  return (
    <AppShell email={user.email} admin={admin}>
      {sp.password === "updated" ? <Notice tone="success">Your password was updated.</Notice> : null}
      {sp.checkout === "return" ? (
        <Notice tone="info" title="Thanks! We're confirming your payment">
          Your plan updates only after the payment provider confirms the payment. Refresh in a moment if it hasn&apos;t changed yet.
        </Notice>
      ) : null}
      {notice ? (
        <div data-testid="referral-notice">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      ) : null}
      <DataIssue title="Some of your account data could not be loaded" issues={issues} />

      {promo ? <PromoBanner optedIn={hasOptedIn(user.user_metadata)} /> : null}

      <section className="bg-brand animate-fade-up relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_30px_60px_-30px_rgba(159,18,57,0.8)] sm:p-8">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-white/80">Dashboard</p>
            <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Welcome, {name}</h1>
            <p className="mt-2 text-white/85">
              {entitlement?.isPremium ? "Premium is active on your account." : `You're on the Free plan. Try Premium free for ${TRIAL_DAYS} days.`}
            </p>
          </div>
          <ol className="space-y-2.5 rounded-2xl bg-white p-5 text-text shadow-lg md:min-w-72">
            <Step done={emailConfirmed}>Confirm your email</Step>
            <Step done={!!entitlement?.trial.used || !!entitlement?.isPremium}>Premium trial</Step>
            <Step done={linked.length > 0}>Run the autopilot (links your X account)</Step>
          </ol>
        </div>
      </section>

      {promo ? null : <DashboardOptIn card optedIn={hasOptedIn(user.user_metadata)} />}

      {overview ? <LateEntryBox open={lateOpen} line={lateEntryLine(overview.lateEntry.until)} prefill={refCookie} /> : null}

      <Panel title="Your plan" icon={<IconStar size={17} />} action={<LinkButton href="/pricing" variant="ghost" size="sm">View plans</LinkButton>}>
        {entitlement ? <PlanSummary e={entitlement} bonusWaitsForCard={cardRenewing} /> : <p className="text-sm text-text-2">Your plan could not be loaded right now.</p>}

        {entitlement && !entitlement.trial.used && !entitlement.isPremium ? (
          <div className="mt-5 space-y-3 border-t border-border pt-5">
            <p className="font-semibold">Free {TRIAL_DAYS}-day Premium trial</p>
            <p className="text-sm text-text-2">
              All Premium features for {TRIAL_DAYS} days. No card, no commitment. It&apos;s linked to the first X account you run the autopilot
              with; one trial per account and per X account.
            </p>
            {!emailConfirmed ? <Notice tone="warn">Confirm your email address first (check your inbox).</Notice> : null}
            <StartTrialForm disabled={!canStartTrial} />
          </div>
        ) : null}
        {entitlement?.trial.active ? (
          <div className="mt-5">
            <Notice tone="success" title="Your trial is active">
              Premium until {formatDate(entitlement.trial.expiresAt)}.{" "}
              {trialX ? <>Linked to @{trialX}.</> : <>It&apos;s linked to the first X account you run the autopilot with in the extension.</>}
            </Notice>
          </div>
        ) : null}
        {trial?.status === "revoked" && trial.revoked_reason === "x_account_trial_used" ? (
          <div className="mt-5">
            <Notice tone="warn" title="Your trial ended">
              The first X account you linked had already used a free trial with another GrowX account. There is one trial per X account.
            </Notice>
          </div>
        ) : null}

        {subs.data && subs.data.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-t border-border">
            {subs.data.map((s) => {
              const lifetime = s.plan === "PRO_LIFETIME";
              const revoked = !!s.access_revoked_at;
              const ended = s.current_period_end && Date.parse(s.current_period_end) <= now;
              const live = !revoked && s.status === "active" && !ended;
              const label = revoked ? (s.revoked_reason === "chargeback" ? "Removed (chargeback)" : "Removed (refund)") : s.status === "canceled" ? "Canceled" : ended ? "Expired" : "Active";
              const byCard = s.provider === "freemius";
              const when = lifetime ? "never expires" : !s.current_period_end ? "" : byCard && live ? `${s.cancel_at_period_end ? "ends" : "renews"} ${formatDate(s.current_period_end)} (card)` : `paid through ${formatDate(s.current_period_end)}`;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-semibold">
                    {PRODUCT_NAME(s.plan)}
                    <span className="font-normal text-muted"> · {when}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Badge tone={live ? "ok" : "neutral"}>{label}</Badge>
                    {s.provider === "nowpayments" && !lifetime && !revoked ? <LinkButton href="/pricing" variant="ghost" size="sm">{live ? "Add time" : "Renew"}</LinkButton> : null}
                    {byCard && !lifetime && live && hasCardBilling ? <LinkButton href="#card-billing" variant="ghost" size="sm">Manage</LinkButton> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </Panel>

      <Panel title="X accounts" icon={<IconAt size={17} />}>
        {xAccounts ? (
          <>
            <XAccountsManager summary={xAccounts} priceLabel={X_ACCOUNT_SLOT_PRICE_LABEL} checkoutAvailable={nowPaymentsStatus().available} cardAvailable={cardOpen && FREEMIUS_PLANS.X_ACCOUNT_SLOT !== null} suggestion={oldTrialName} />
            {slotHistory.data && slotHistory.data.length > 0 ? (
              <ul className="mt-5 space-y-1 border-t border-border pt-4 text-sm text-text-2">
                {slotHistory.data.map((g) => (
                  <li key={g.id} className="flex flex-wrap items-center gap-3">
                    Extra slot bought {formatDate(g.created_at)}
                    {g.status === "active" ? <Badge tone="ok">Active</Badge> : <Badge tone="neutral">{g.revoked_reason === "chargeback" ? "Removed (chargeback)" : "Removed (refund)"}</Badge>}
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-text-2">Your X accounts could not be loaded right now.</p>
        )}
      </Panel>

      <Panel title="Payments & invoices" icon={<IconMail size={17} />}>
        {openOrders.length > 0 ? (
          <ul className="mb-5 space-y-3">
            {openOrders.map((o) => (
              <li key={o.id}>
                <Notice tone={o.status === "refund_required" ? "warn" : "info"} title={PRODUCT_NAME(o.product)}>
                  {o.status === "refund_required" ? (
                    "We received a payment that could not be activated automatically. Contact support and we will fix it or refund you."
                  ) : (
                    <>Waiting for the payment to be confirmed. Nothing is activated until it is. <a className="font-semibold underline" href={`/checkout/${o.id}`}>View status</a></>
                  )}
                </Notice>
              </li>
            ))}
          </ul>
        ) : null}
        {payments.error ? (
          <p className="text-sm text-text-2">Payments could not be loaded right now.</p>
        ) : payments.data && payments.data.length > 0 ? (
          <ul className="divide-y divide-border">
            {payments.data.map((p) => {
              const st = PAYMENT_LABEL[p.status] ?? { text: p.status, tone: "neutral" as const };
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="font-semibold">{PRODUCT_NAME(p.product)}</span>
                  <span className="flex flex-wrap items-center gap-3 text-text-2">
                    {money(Number(p.amount_minor), p.currency)}
                    {Number(p.refunded_minor) > 0 ? <span className="text-muted">(refunded {money(Number(p.refunded_minor), p.currency)})</span> : null}
                    <Badge tone={st.tone}>{st.text}</Badge>
                    <span className="text-muted">{formatDate(p.created_at)}</span>
                    {(INVOICE_STATUSES as readonly string[]).includes(p.status) ? (
                      issuesOwnInvoice(p.provider) ? (
                        <a href={`/invoices/${p.id}`} className="font-semibold text-accent underline-offset-2 hover:underline" data-testid="invoice-link">
                          Invoice {invoiceNumber(p.id, p.created_at)}
                        </a>
                      ) : hasCardBilling ? (
                        <a href="#card-billing" className="font-semibold text-accent underline-offset-2 hover:underline">Invoice from Freemius</a>
                      ) : null
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">No payments yet.</p>
        )}
      </Panel>

      {hasCardBilling ? (
        <div id="card-billing" className="scroll-mt-24">
          <Panel title="Card billing" icon={<IconMail size={17} />}>
            <CardBilling />
          </Panel>
        </div>
      ) : null}

      {referralShown ? (
        // The affiliate link, sign-ups, balance, buying with the balance and payouts all live on /earn.
        <Panel title="Earn" icon={<IconDollar size={17} />} id="earn" action={<LinkButton href="/earn" size="sm">Open Earn</LinkButton>}>
          {overview ? (
            <div data-testid="earn-summary">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  ["Your code", overview.code],
                  ["Signed up", String(overview.stats.signedUp)],
                  ["Commission earned", usdMinor(overview.stats.commissionTotalMinor)],
                  ["Available", usdMinor(overview.balance.availableMinor)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-border px-4 py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="mt-1 break-all text-lg font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm text-text-2">
                Earn {overview.settings.commissionBps / 100}% of what people pay when they sign up with your link. Your link, balance and payouts are on the Earn page.
              </p>
            </div>
          ) : (
            <p className="text-sm text-text-2">{REFERRAL_LOAD_ERROR}</p>
          )}
        </Panel>
      ) : null}

      <Panel title="Account" icon={<IconUser size={17} />}>
        <dl className="grid gap-5 sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Email</dt>
            <dd className="mt-1.5 break-all font-semibold">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Email status</dt>
            <dd className="mt-1.5">{emailConfirmed ? <Badge tone="ok">Confirmed</Badge> : <Badge tone="warn">Not confirmed</Badge>}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Member since</dt>
            <dd className="mt-1.5 font-semibold">{formatDate(user.created_at)?.replace(/,? \d{1,2}:\d{2}.*$/, "")}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <span className="text-sm text-text-2" data-testid="sign-in-methods">
            You sign in with {methods.labels.join(" or ")}.
          </span>
          {/* A Google-only account has no password yet: the reset email lets it add one (same account). */}
          <LinkButton href="/forgot-password" variant="secondary" size="sm">
            {methods.password ? "Change password" : "Set a password"}
          </LinkButton>
          <CwsButton campaign="dashboard" content="inline-cta">
            Get the extension
          </CwsButton>
        </div>
        <p className="mt-4 text-sm text-muted">To delete your account, email {site.supportEmail} from the address on your account.</p>
      </Panel>
    </AppShell>
  );
}
