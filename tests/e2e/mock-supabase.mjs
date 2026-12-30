// Minimal Supabase (GoTrue + PostgREST) mock for local end-to-end testing.
import http from "node:http";
import { createHash, randomUUID } from "node:crypto";
const PORT = Number(process.env.PORT || 54321);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const users = new Map(); // email -> user
const tokens = new Map(); // token -> email
const xprofiles = new Map(); // uid -> row
const trials = new Map(); // uid -> row
const trialNames = new Set();
// Permanent X account bindings (public.x_account_bindings), keyed by normalized username: global uniqueness.
const xbindings = new Map();
const releasedBindings = []; const xEvents = []; let bindSeq = 0;
const xDisplay = (v) => { const t = String(v ?? "").replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "").replace(/^@/, ""); return /^[A-Za-z0-9_]{1,15}$/.test(t) ? t : null; };
function registerX({ p_user, p_username }) {
  const d = xDisplay(p_username); if (!d) return { status: "invalid_username" };
  const norm = d.toLowerCase(); const cur = xbindings.get(norm);
  if (cur) return cur.user_id === p_user ? { status: "already_linked", normalized_username: norm } : { status: "taken" };
  const used = [...xbindings.values()].filter((b) => b.user_id === p_user).length;
  const allowed = allowedSlots(p_user);
  if (used >= allowed) return { status: "no_slot", used, allowed };
  const now = new Date().toISOString();
  xbindings.set(norm, { id: `dddddddd-0000-4000-8000-${String(++bindSeq).padStart(12, "0")}`, user_id: p_user, username: d, normalized_username: norm, status: "active", linked_by: "self", confirmed_at: now, created_at: now, released_at: null, released_by: null, release_reason: null });
  xEvents.unshift({ id: xEvents.length + 1, user_id: p_user, action: "linked", username: d, normalized_username: norm, actor: "self", reason: null, created_at: now });
  const t = trials.get(p_user);
  if (t && t.x_username_normalized == null && t.status === "active" && Date.parse(t.expires_at) > Date.now()) {
    if (trialNames.has(norm)) Object.assign(t, { status: "revoked", revoked_reason: "x_account_trial_used" });
    else { t.x_username_normalized = norm; trialNames.add(norm); }
  }
  return { status: "linked", binding_id: "b-" + norm, username: d, normalized_username: norm, used: used + 1, allowed };
}
let n = 0;
let sn = 0;
const log = [];
// Sessions as GoTrue keeps them (auth.sessions), and the server-side active-session slots (public.active_sessions).
const sessions = new Map(); // session id -> user id
const active = new Map(); // `${userId}:${slot}` -> session id
const sid = () => `aaaaaaaa-0000-4000-8000-${String(++sn).padStart(12, "0")}`;

let seeding = true; // users made at start-up are existing accounts (before the automatic trial); later ones are new
function mkUser(email, confirmed) {
  const u = { id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`, aud: "authenticated", role: "authenticated", email,
    email_confirmed_at: confirmed ? new Date().toISOString() : null, created_at: seeding ? "2026-10-01T10:00:00.000Z" : new Date().toISOString(),
    app_metadata: { provider: "email", providers: ["email"] }, user_metadata: {}, identities: [{ id: "i", provider: "email" }] };
  users.set(email, u); return u;
}
/** A login creates a NEW session; a refresh keeps the session id (like GoTrue). */
function session(u, existing) {
  const id = existing ?? sid();
  if (!existing) { sessions.set(id, u.id); u.last_sign_in_at = new Date().toISOString(); }
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const t = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: u.id, email: u.email, aud: "authenticated", role: "authenticated", exp, iat: exp - 3600, session_id: id })}.sig`;
  tokens.set(t, u.email);
  return { access_token: t, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: `r_${id}`, user: u };
}
const revokeSession = (id) => sessions.delete(id);
const slotKey = (user, client, strict) => `${user}:${strict ? "account" : client}`;
const rpcSessions = {
  register({ p_user, p_session, p_client, p_strict }) {
    if (sessions.get(p_session) !== p_user) return { status: "session_not_found" };
    const key = slotKey(p_user, p_client, p_strict);
    const old = active.get(key);
    for (const [k, v] of active) if (v === p_session && k !== key) active.delete(k);
    active.set(key, p_session);
    let revoked = 0;
    if (p_strict) { for (const [id, u] of [...sessions]) if (u === p_user && id !== p_session) { revokeSession(id); revoked++; } }
    else if (old && old !== p_session && revokeSession(old)) revoked = 1;
    return { status: "active", revoked };
  },
  check({ p_user, p_session, p_client, p_strict }) {
    const exists = sessions.get(p_session) === p_user;
    if ([...active].some(([k, v]) => v === p_session && k.startsWith(p_user))) return exists ? "active" : "revoked";
    if (active.has(slotKey(p_user, p_client, p_strict))) return "revoked";
    if (!exists) return "revoked";
    active.set(slotKey(p_user, p_client, p_strict), p_session);
    return "active";
  },
  release({ p_user, p_session }) {
    let had = false;
    for (const [k, v] of [...active]) if (v === p_session && k.startsWith(p_user)) { active.delete(k); had = true; }
    if (sessions.get(p_session) === p_user) revokeSession(p_session);
    return had;
  },
};
mkUser("demo@example.com", true);
mkUser("unconfirmed@example.com", false);
mkUser("other@example.com", true);
mkUser("brokendb@example.com", true); // simulates a project without migrations
mkUser("nopay@example.com", true); // only the payments table is missing
const ADMIN_USER = mkUser("admin@example.com", true); // listed in public.admins
const SUPPORT_TARGET = mkUser("support-target@example.com", false); // admin console: confirm email, suspend / unsuspend, sign out everywhere
// Continue with Google: an existing password account (with an X account linked earlier) and an unconfirmed one.
const PW_FIRST = mkUser("pw-first@example.com", true);
mkUser("unconfirmed-google@example.com", false);
// Referral program (docs/REFERRALS.md 9.4): an account for which every referral RPC is missing (PGRST202: panels hidden),
// and a referrer with a verified friend, matured commission and one paid payout (so the same address has no new-address wait).
const NOREF = mkUser("noref@example.com", true);
const REFERRER = mkUser("referrer@example.com", true);
const REF_FRIEND = mkUser("ref-friend@example.com", true);
const adminActions = []; // public.admin_actions (append-only)
// public.user_countries: the admin console's country column. Only the server writes it (on Vercel); seeded for one account.
const userCountries = new Map([[SUPPORT_TARGET.id, { country: "BD", first_seen_at: "2026-11-30T08:00:00Z", last_seen_at: "2026-12-01T09:30:00Z" }]]);
const userById = (id) => [...users.values()].find((u) => u.id === id) ?? null;
const banned = (u) => !!u.banned_until && new Date(u.banned_until).getTime() > Date.now();
// ---- admin state (public.admins, premium_gifts + events, early_bird_settings + events)
const adminIds = new Set([ADMIN_USER.id]);
// One confirmed early-bird payment of the admin account (for invoices).
const INVOICE_PAYMENT_ID = "eeeeeeee-0000-4000-8000-000000000001";
const mockPayments = [{ id: INVOICE_PAYMENT_ID, user_id: ADMIN_USER.id, provider: "nowpayments", provider_payment_id: "5599001", product: "PRO_LIFETIME_EARLY", amount_minor: 2999, currency: "USD", status: "succeeded", refunded_minor: 0, asset: "bnbbsc", order_id: null, created_at: "2026-10-18T15:50:00Z", updated_at: "2026-10-18T15:51:00Z" },
  { id: "eeeeeeee-0000-4000-8000-000000000002", user_id: SUPPORT_TARGET.id, provider: "nowpayments", provider_payment_id: "5599002", product: "PRO_MONTHLY", amount_minor: 499, currency: "USD", status: "refunded", refunded_minor: 499, asset: "bnbbsc", order_id: null, created_at: "2026-10-02T09:00:00Z", updated_at: "2026-10-03T09:00:00Z" }]; // kept without its buyer once the account is deleted
const paymentsFor = (url, userId) => { const id = (url.searchParams.get("id") || "").replace("eq.", ""); return mockPayments.filter((p) => (!userId || p.user_id === userId) && (!id || p.id === id)); };
const gifts = []; const giftEvents = []; const ebEvents = [];
// public.account_slot_gifts + events: extra X account slots gifted by an admin (capacity = 2 + active gifts here).
const slotGifts = []; const slotGiftEvents = [];
function allowedSlots(userId) { return 2 + slotGifts.filter((g) => g.user_id === userId && g.status === "active").reduce((n, g) => n + g.slots, 0); }
const eb = { enabled: true, cap: 100, alloc: 100, sold: 37, updated_at: new Date().toISOString() };
const ebStatus = () => ({ state: !eb.enabled ? "off" : eb.sold >= eb.cap ? "sold_out" : "available", enabled: eb.enabled, sold: eb.sold, open_reservations: 0, sales_cap: eb.cap, campaign_allocation: eb.alloc, remaining: Math.max(0, eb.cap - eb.sold), updated_at: eb.updated_at });
const emailOf = (id) => [...users.values()].find((u) => u.id === id)?.email ?? null;
const DUR = { "7d": 7, "30d": 30, "90d": 90, "1y": 365 };
const adminRpc = {
  admin_stats: () => {
    const all = [...users.values()];
    const day = (d) => d.toISOString().slice(0, 10);
    const signups = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 86400000); return { day: day(d), count: all.filter((u) => u.created_at.slice(0, 10) === day(d)).length }; });
    const ok = mockPayments.filter((x) => x.status === "succeeded");
    const gross = ok.reduce((n, x) => n + x.amount_minor, 0);
    return { users_total: all.length, users_7d: all.length, users_30d: all.length, unconfirmed: all.filter((u) => !u.email_confirmed_at).length, suspended: all.filter(banned).length, admins: adminIds.size,
      trials_active: trials.size, trials_total: trials.size, paid_active: 0, lifetime: 0, gifts_active: gifts.filter((g) => g.status === "active").length, payments_succeeded: ok.length, payments_30d: ok.length,
      revenue: { USD: { gross, refunded: 0, net: gross } }, revenue_30d: { USD: gross }, orders_open: 0, orders_refund_required: 0, x_accounts_active: xbindings.size, sessions_active: active.size, signups_14d: signups };
  },
  admin_list_users: ({ p_query, p_filter, p_limit, p_offset }) => {
    const q = String(p_query || "").trim().toLowerCase(); const x = q.replace(/^@/, "");
    const rows = [...users.values()].map((u) => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: null, email_confirmed_at: u.email_confirmed_at, banned_until: u.banned_until ?? null,
      providers: u.app_metadata.providers, trial_active: trials.has(u.id), trial_used: trials.has(u.id), paid_active: false,
      gift_active: gifts.some((g) => g.user_id === u.id && g.status === "active"), payments: mockPayments.filter((pp) => pp.user_id === u.id && pp.status === "succeeded").length,
      x_accounts: [...xbindings.values()].filter((b) => b.user_id === u.id).map((b) => b.username), is_admin: adminIds.has(u.id),
      bonus_active: extensions.has(u.id) && Date.parse(extensions.get(u.id).starts_at) <= Date.now() && Date.parse(extensions.get(u.id).expires_at) > Date.now() }))
      .filter((r) => !q || r.email.includes(q) || r.id === q || [...xbindings.values()].some((b) => b.user_id === r.id && b.normalized_username.includes(x)))
      .filter((r) => ({ all: true, premium: r.paid_active || r.gift_active || (r.bonus_active && !r.trial_active), trial: r.trial_active && !r.gift_active, free: !r.trial_active && !r.gift_active && !r.bonus_active, paid: r.payments > 0, gift: r.gift_active,
        unconfirmed: !r.email_confirmed_at, suspended: !!r.banned_until && new Date(r.banned_until) > new Date(), admins: r.is_admin })[p_filter || "all"])
      .reverse();
    return { status: "ok", total: rows.length, limit: p_limit, offset: p_offset, rows: rows.slice(p_offset, p_offset + p_limit) };
  },
  admin_revoke_sessions: ({ p_admin, p_user, p_reason }) => {
    if (!String(p_reason || "").trim()) return { status: "error", code: "reason_required" };
    if (p_user === p_admin) return { status: "error", code: "self" };
    let n = 0; for (const [id, uid] of [...sessions]) if (uid === p_user) { sessions.delete(id); n++; }
    let m = 0; for (const k of [...active.keys()]) if (k.startsWith(p_user)) { active.delete(k); m++; }
    adminActions.unshift({ id: adminActions.length + 1, admin_id: p_admin, target_user_id: p_user, action: "revoke_sessions", reason: p_reason, details: { auth_sessions: n, active_slots: m }, created_at: new Date().toISOString() });
    return { status: "ok", sessions: n };
  },
  admin_delete_check: ({ p_admin, p_user }) => userById(p_user)
    ? { status: "ok", blocks: [p_user === p_admin ? "self" : adminIds.has(p_user) ? "target_is_admin" : null, withdrawals.some((w) => w.user_id === p_user && ["pending", "processing"].includes(w.status)) ? "payout_open" : null].filter(Boolean) }
    : { status: "user_not_found" },
  admin_delete_user: ({ p_admin, p_user, p_email, p_reason }) => {
    const check = adminRpc.admin_delete_check({ p_admin, p_user });
    if (check.status !== "ok") return check;
    if (check.blocks.length) return { status: "blocked", blocks: check.blocks };
    if (String(p_email).trim().toLowerCase() !== emailOf(p_user)) return { status: "email_mismatch" };
    users.delete(emailOf(p_user)); trials.delete(p_user);
    for (const [id, uid] of [...sessions]) if (uid === p_user) revokeSession(id);
    for (const [k, b] of [...xbindings]) if (b.user_id === p_user) xbindings.delete(k);
    for (const pay of mockPayments) if (pay.user_id === p_user) pay.user_id = null;
    for (const a of adminActions) if (a.target_user_id === p_user) a.reason = null;
    logAdmin(p_admin, p_user, "delete_account", p_reason, {});
    return { status: "deleted" };
  },
  admin_log_action: ({ p_admin, p_target, p_action, p_reason, p_details }) => {
    adminActions.unshift({ id: adminActions.length + 1, admin_id: p_admin, target_user_id: p_target, action: p_action, reason: p_reason, details: p_details ?? {}, created_at: new Date().toISOString() });
    return { status: "ok", id: adminActions.length };
  },
  admin_find_user: ({ p_email }) => { const u = users.get(String(p_email).trim().toLowerCase()); return u ? { status: "ok", user_id: u.id, email: u.email, created_at: u.created_at } : { status: "not_found" }; },
  admin_grant_gift: ({ p_admin, p_user, p_duration, p_reason }) => {
    if (gifts.some((g) => g.user_id === p_user && g.status === "active" && (!g.expires_at || Date.parse(g.expires_at) > Date.now()))) return { status: "active_gift_exists" };
    const now = new Date(); const g = { id: `9${String(gifts.length + 1).padStart(7, "0")}-0000-4000-8000-000000000000`, user_id: p_user, granted_by: p_admin, duration: p_duration, starts_at: now.toISOString(), expires_at: p_duration === "lifetime" ? null : new Date(now.getTime() + DUR[p_duration] * 864e5).toISOString(), status: "active", reason: p_reason, revoked_at: null, revoked_by: null, revoke_reason: null, created_at: now.toISOString() };
    gifts.unshift(g); giftEvents.unshift({ id: giftEvents.length + 1, user_id: p_user, admin_id: p_admin, action: "grant", duration: p_duration, prev_expires_at: null, new_expires_at: g.expires_at, reason: p_reason, created_at: g.created_at });
    return { status: "granted", gift_id: g.id, expires_at: g.expires_at };
  },
  admin_revoke_gift: ({ p_admin, p_gift, p_reason }) => { const g = gifts.find((x) => x.id === p_gift); if (!g) return { status: "not_found" }; if (g.status === "revoked") return { status: "already_revoked" }; Object.assign(g, { status: "revoked", revoked_at: new Date().toISOString(), revoked_by: p_admin, revoke_reason: p_reason }); giftEvents.unshift({ id: giftEvents.length + 1, user_id: g.user_id, admin_id: p_admin, action: "revoke", duration: g.duration, prev_expires_at: g.expires_at, new_expires_at: g.expires_at, reason: p_reason, created_at: g.revoked_at }); return { status: "revoked" }; },
  admin_extend_gift: () => ({ status: "extended", expires_at: null }),
  admin_grant_slot_gift: ({ p_admin, p_user, p_slots, p_reason }) => {
    if (!Number.isInteger(p_slots) || p_slots < 1 || p_slots > 20) return { status: "invalid_slots" };
    if (!userById(p_user)) return { status: "user_not_found" };
    const g = { id: `8${String(slotGifts.length + 1).padStart(7, "0")}-0000-4000-8000-000000000000`, user_id: p_user, granted_by: p_admin, slots: p_slots, status: "active", reason: p_reason, revoked_at: null, revoked_by: null, revoke_reason: null, created_at: new Date().toISOString() };
    slotGifts.unshift(g); slotGiftEvents.unshift({ id: slotGiftEvents.length + 1, user_id: p_user, admin_id: p_admin, action: "grant", slots: p_slots, reason: p_reason, created_at: g.created_at });
    return { status: "granted", gift_id: g.id, allowed_slots: allowedSlots(p_user) };
  },
  admin_revoke_slot_gift: ({ p_admin, p_gift, p_reason }) => {
    const g = slotGifts.find((x) => x.id === p_gift); if (!g) return { status: "not_found" }; if (g.status === "revoked") return { status: "already_revoked" };
    Object.assign(g, { status: "revoked", revoked_at: new Date().toISOString(), revoked_by: p_admin, revoke_reason: p_reason });
    slotGiftEvents.unshift({ id: slotGiftEvents.length + 1, user_id: g.user_id, admin_id: p_admin, action: "revoke", slots: g.slots, reason: p_reason, created_at: g.revoked_at });
    return { status: "revoked", allowed_slots: allowedSlots(g.user_id) };
  },
  admin_set_early_bird: ({ p_admin, p_remaining, p_enabled, p_reason, p_expected_updated_at }) => {
    if (p_expected_updated_at && p_expected_updated_at !== eb.updated_at) return { status: "stale" };
    if (eb.sold + p_remaining > eb.alloc) return { status: "exceeds_allocation", max_remaining: eb.alloc - eb.sold };
    ebEvents.unshift({ id: ebEvents.length + 1, admin_id: p_admin, action: "set_inventory", sold_at_change: eb.sold, prev_enabled: eb.enabled, new_enabled: p_enabled, prev_remaining: Math.max(0, eb.cap - eb.sold), new_remaining: p_remaining, prev_allocation: eb.alloc, new_allocation: eb.alloc, reason: p_reason, created_at: new Date().toISOString() });
    Object.assign(eb, { cap: eb.sold + p_remaining, enabled: p_enabled, updated_at: new Date().toISOString() });
    return { status: "saved" };
  },
  admin_increase_early_bird_allocation: () => ({ status: "saved" }),
  admin_change_x_account: ({ p_admin, p_binding_id, p_action, p_reason, p_new_username }) => {
    if (String(p_reason || "").trim().length < 10) return { status: "reason_required" };
    const cur = [...xbindings.values()].find((b) => b.id === p_binding_id);
    if (!cur) return releasedBindings.some((b) => b.id === p_binding_id) ? { status: "not_active" } : { status: "not_found" };
    const actor = `support:${emailOf(p_admin)}`;
    let d = null;
    if (p_action === "replace") { d = xDisplay(p_new_username); if (!d) return { status: "invalid_username" }; if (xbindings.has(d.toLowerCase())) return { status: d.toLowerCase() === cur.normalized_username ? "unchanged" : "taken" }; }
    xbindings.delete(cur.normalized_username);
    releasedBindings.push({ ...cur, status: "released", released_at: new Date().toISOString(), released_by: actor, release_reason: p_reason });
    xEvents.unshift({ id: xEvents.length + 1, user_id: cur.user_id, action: "released", username: cur.username, actor, reason: p_reason, created_at: new Date().toISOString() });
    if (d) {
      const now = new Date().toISOString();
      xbindings.set(d.toLowerCase(), { ...cur, id: `dddddddd-0000-4000-8000-${String(++bindSeq).padStart(12, "0")}`, username: d, normalized_username: d.toLowerCase(), linked_by: actor, confirmed_at: now, created_at: now });
      xEvents.unshift({ id: xEvents.length + 1, user_id: cur.user_id, action: "linked", username: d, actor, reason: p_reason, created_at: now });
    }
    return { status: d ? "replaced" : "released" };
  },
};

const send = (res, status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(body === undefined ? "" : JSON.stringify(body)); };
// NOTE: like a worst-case GoTrue, an already-issued access token is still accepted here after its session was revoked:
// the application's own active-session check is what must reject it.
const authUser = (req) => { const m = (req.headers.authorization || "").match(/^Bearer (.+)$/); const e = m && tokens.get(m[1]); return e ? users.get(e) : null; };
const sessionOfToken = (req) => { const m = (req.headers.authorization || "").match(/^Bearer (.+)$/); try { return m ? JSON.parse(Buffer.from(m[1].split(".")[1], "base64url").toString()).session_id : null; } catch { return null; } };

registerX({ p_user: PW_FIRST.id, p_username: "LinkedEarlier" });
seeding = false;

/** public.start_account_trial: a trial without an X account (bound at once to the first linked one, if any). */
function startAccountTrial({ p_user, p_days }) {
  const u = userById(p_user);
  if (!u) return { status: "no_account" };
  if (!u.email_confirmed_at) return { status: "email_not_verified" };
  if (trials.has(u.id)) return { status: "already_used" };
  const first = [...xbindings.values()].filter((b) => b.user_id === u.id).sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  const norm = first ? first.normalized_username : null;
  if (norm && trialNames.has(norm)) return { status: "x_account_trial_used" };
  const started = new Date();
  const row = { id: "t" + u.id, user_id: u.id, x_username_normalized: norm, started_at: started.toISOString(), expires_at: new Date(started.getTime() + p_days * 864e5).toISOString(), status: "active", revoked_reason: null };
  trials.set(u.id, row); if (norm) trialNames.add(norm);
  return { status: "started", started_at: row.started_at, expires_at: row.expires_at, x_username: norm };
}

// ---- Affiliate (referral) program (supabase/migrations/*_referrals.sql and *_affiliate_commission_only.sql), in memory.
// Same names, params and statuses. Commission only; a referral with reward_days_promised (made before that) brings days.
const REF = { commission_bps: 1000, commission_months: 12, pending_days: 14, attach_window_days: 7,
  min_withdrawal_minor: 1000, new_address_hold_hours: 24, networks: ["tron_usdt", "bsc_usdt", "base_usdc", "sol_usdt", "eth_usdt"], plans: { PRO_MONTHLY: 30, PRO_YEARLY: 365 } };
const DAY = 864e5;
const refCodes = new Map(); // code -> { user_id, kind, created_at }
const referrals = new Map(); // friend id -> row
const ledger = []; let ledgerSeq = 0;
const withdrawals = []; let wdSeq = 0;
const extensions = new Map(); // user id -> { starts_at, expires_at, updated_at }
const extEvents = [];
const AUTO_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const RESERVED = /GROWX|XFOLLOW|^(ADMIN|SUPPORT|STAFF|PRODUCTHUNT|TWITTER|TEST)$/;
const normCode = (c) => { const v = String(c ?? "").replace(/\s+/g, "").toUpperCase(); return /^[A-Z0-9]{4,16}$/.test(v) ? v : null; };
const seenToken = (id) => createHash("sha256").update(`growx-seen:${id}`).digest("hex").slice(0, 16);
const emailKey = (e) => { const v = String(e ?? "").trim().toLowerCase(); const at = v.lastIndexOf("@"); if (at < 0) return null; let [l, d] = [v.slice(0, at), v.slice(at + 1)]; if (d === "googlemail.com") d = "gmail.com"; l = l.split("+")[0]; if (d === "gmail.com") l = l.replaceAll(".", ""); return `${l}@${d}`; };
const day = (t) => (t ? new Date(t).toISOString().slice(0, 10) : null);
const iso = (ms) => new Date(ms).toISOString();
const ageDays = (u) => (Date.now() - Date.parse(u.created_at)) / DAY;
function ensureCode(userId) {
  const cur = [...refCodes].find(([, c]) => c.user_id === userId && c.kind === "auto");
  if (cur) return cur[0];
  for (;;) { const code = "GX" + Array.from({ length: 4 }, () => AUTO_CHARS[Math.floor(Math.random() * AUTO_CHARS.length)]).join(""); if (!refCodes.has(code)) { refCodes.set(code, { user_id: userId, kind: "auto", created_at: new Date().toISOString() }); return code; } }
}
const codeOf = (userId) => { const c = [...refCodes].filter(([, v]) => v.user_id === userId); return (c.find(([, v]) => v.kind === "custom") ?? c.find(([, v]) => v.kind === "auto"))?.[0] ?? null; };
function addLedger(user_id, kind, amount_minor, ref, available_at = new Date().toISOString(), extra = {}) {
  if (ledger.some((l) => l.kind === kind && l.ref === ref)) return null;
  const row = { id: ++ledgerSeq, user_id, kind, amount_minor, available_at, ref, created_at: new Date().toISOString(), ...extra };
  ledger.push(row); return row;
}
function balanceOf(userId) {
  const now = Date.now(); let pending = 0, available = 0, next = null;
  for (const l of ledger.filter((x) => x.user_id === userId)) { if (Date.parse(l.available_at) > now) { pending += l.amount_minor; if (!next || l.available_at < next) next = l.available_at; } else available += l.amount_minor; }
  return { pending_minor: pending, available_minor: available, next_available_at: next };
}
const lifetimeOf = (userId) => gifts.some((g) => g.user_id === userId && g.status === "active" && !g.expires_at);
/** premium_base_end: the coverage end without bonus (trial or a running gift); "infinity" for lifetime. */
function baseEnd(userId) {
  if (lifetimeOf(userId)) return Infinity;
  const ends = [];
  const t = trials.get(userId); if (t && t.status === "active" && Date.parse(t.expires_at) > Date.now()) ends.push(Date.parse(t.expires_at));
  for (const g of gifts) if (g.user_id === userId && g.status === "active" && g.expires_at && Date.parse(g.expires_at) > Date.now()) ends.push(Date.parse(g.expires_at));
  return ends.length ? Math.max(...ends) : null;
}
function premiumExtend(userId, days, source, ref) {
  const replay = extEvents.find((e) => e.source === source && e.ref === ref); if (replay) return replay.new_expires_at;
  const base = baseEnd(userId); if (base === Infinity) return null;
  const cur = extensions.get(userId); const now = Date.now();
  const unused = cur ? Math.max(Date.parse(cur.expires_at) - Math.max(Date.parse(cur.starts_at), now), 0) : 0;
  const start = Math.max(now, base ?? now); const end = start + unused + days * DAY;
  const row = { starts_at: iso(start), expires_at: iso(end), updated_at: iso(now) };
  extEvents.unshift({ id: extEvents.length + 1, user_id: userId, source, days, prev_starts_at: cur?.starts_at ?? null, prev_expires_at: cur?.expires_at ?? null, new_starts_at: row.starts_at, new_expires_at: row.expires_at, base_end: base === null ? null : iso(base), cause: null, ref, created_at: iso(now) });
  extensions.set(userId, row); return row.expires_at;
}
function premiumClawback(userId, days, ref) {
  const cur = extensions.get(userId); const now = Date.now();
  if (!cur) return 0;
  const floor = Math.max(Date.parse(cur.starts_at), now); const unused = Math.max(Date.parse(cur.expires_at) - floor, 0);
  const remove = Math.min(unused, days * DAY);
  const row = { ...cur, expires_at: iso(Date.parse(cur.expires_at) - remove), updated_at: iso(now) };
  extEvents.unshift({ id: extEvents.length + 1, user_id: userId, source: "clawback", days: -days, prev_starts_at: cur.starts_at, prev_expires_at: cur.expires_at, new_starts_at: row.starts_at, new_expires_at: row.expires_at, base_end: null, cause: null, ref, created_at: iso(now) });
  extensions.set(userId, row); return Math.round((remove / DAY) * 100) / 100;
}
/** referral_attach: the shared refusals, then the row. Returns the status. */
function refAttach(userId, rawCode, device, source) {
  const code = normCode(rawCode); if (!code) return "invalid_code";
  const c = refCodes.get(code); const owner = c && userById(c.user_id); if (!owner) return "not_found";
  const u = userById(userId);
  if (owner.id === userId) return "self";
  if (ageDays(u) > REF.attach_window_days) return "not_new";
  if (referrals.has(userId)) return "already_referred";
  if (emailKey(owner.email) === emailKey(u.email)) return "same_email";
  if ((device ?? []).includes(seenToken(owner.id))) return "same_device";
  if (referrals.get(owner.id)?.referrer_id === userId) return "cycle";
  referrals.set(userId, { referred_user_id: userId, referrer_id: owner.id, code, source, status: "pending", status_reason: null, created_at: new Date().toISOString(), verified_at: null, verified_username: null, reward_days_promised: 0, reward_days: 0, reward_note: null, decided_at: null, decided_by: null, decision_reason: null });
  return "attached";
}
const hasXAccount = (userId) => [...xbindings.values(), ...releasedBindings].some((b) => b.user_id === userId) || xEvents.some((e) => e.user_id === userId && e.action === "linked");
function lateEntry(u) {
  const until = iso(Date.parse(u.created_at) + REF.attach_window_days * DAY);
  const reason = referrals.has(u.id) ? "already_referred" : ageDays(u) > REF.attach_window_days ? "too_late" : hasXAccount(u.id) ? "has_x_account" : null;
  return { open: reason === null, until, reason };
}
const mask = (email) => { const e = String(email ?? ""); const at = e.indexOf("@"); return at > 0 ? `${e[0]}•••@${e[at + 1] ?? ""}•••` : "Friend"; };
const daysEarned = (userId) => extEvents.filter((e) => e.user_id === userId && e.source === "referral_reward").reduce((n, e) => n + e.days, 0);
const wdRow = (w) => ({ id: w.id, amount_minor: w.amount_minor, network: w.network, address: w.address, status: w.status, first_address: w.first_address, hold_until: w.hold_until, created_at: w.created_at, decided_at: w.decided_at, tx_hash: w.tx_hash, reject_reason: w.reject_reason });
const commissionOf = (referrerId, friendId) => ledger.filter((l) => l.user_id === referrerId && (l.kind === "commission" || l.kind === "commission_reversal") && (!friendId || l.friend === friendId)).reduce((n, l) => n + l.amount_minor, 0);
const isEvm = (n) => ["bsc_usdt", "base_usdc", "eth_usdt"].includes(n);
const ADDR = { evm: /^0x[0-9a-fA-F]{40}$/, tron_usdt: /^T[1-9A-HJ-NP-Za-km-z]{33}$/, sol_usdt: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/ };
const TX = { evm: /^0x[0-9a-fA-F]{64}$/, tron_usdt: /^(0x)?[0-9a-fA-F]{64}$/, sol_usdt: /^[1-9A-HJ-NP-Za-km-z]{64,88}$/ };
const fmt = (n) => (isEvm(n) ? "evm" : n);
const flagsOf = (userId) => { const u = userById(userId); const f = []; if (u && ageDays(u) < 30) f.push({ code: "new_account", detail: { created_at: u.created_at } }); if (balanceOf(userId).available_minor < 0) f.push({ code: "negative_balance", detail: { available_minor: balanceOf(userId).available_minor } }); if (u && banned(u)) f.push({ code: "suspended", detail: { banned_until: u.banned_until } }); return f; };
const logAdmin = (p_admin, target, action, reason, details) => adminActions.unshift({ id: adminActions.length + 1, admin_id: p_admin, target_user_id: target, action, reason, details, created_at: new Date().toISOString() });
const reasonOk = (r) => { const t = String(r ?? "").trim(); return t.length >= 3 && t.length <= 500; };

/** Service-role referral API functions (docs/REFERRALS.md 4.5 to 4.9). */
const referralRpc = {
  referral_settings: () => REF,
  referral_lookup: ({ p_code }) => { const c = normCode(p_code); if (!c) return { status: "invalid" }; const row = refCodes.get(c); return row && userById(row.user_id) && !RESERVED.test(c) ? { status: "ok", code: c } : { status: "not_found" }; },
  referral_start_trial: ({ p_user, p_days, p_referral_days, p_code, p_device }) => {
    const u = userById(p_user);
    if (trials.has(p_user)) return { status: "already_used", referral: "not_new" };
    if (!u) return { status: "no_account", referral: "skipped" };
    if (!u.email_confirmed_at) return { status: "email_not_verified", referral: "skipped" };
    const own = referrals.get(p_user);
    const referral = own && ["pending", "verified"].includes(own.status) ? "attached" : p_code ? refAttach(p_user, p_code, p_device, "signup") : "skipped";
    return { ...startAccountTrial({ p_user, p_days: referral === "attached" ? p_referral_days : p_days }), referral };
  },
  referral_apply_code: ({ p_user, p_code, p_device }) => {
    const u = userById(p_user); if (!u) return { status: "no_account" };
    if (hasXAccount(p_user)) return { status: "has_x_account" };
    const st = refAttach(p_user, p_code, p_device, "late");
    return { status: st === "not_new" ? "too_late" : st };
  },
  referral_set_code: ({ p_user, p_code }) => {
    if (!userById(p_user)) return { status: "no_account" };
    const c = normCode(p_code); if (!c) return { status: "invalid_code" };
    if (RESERVED.test(c) || /^GX[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/.test(c)) return { status: "blocked" };
    if ([...refCodes.values()].some((v) => v.user_id === p_user && v.kind === "custom")) return { status: "already_changed" };
    if (codeOf(p_user) === c) return { status: "same_code" };
    if (refCodes.has(c)) return { status: "taken" };
    ensureCode(p_user); refCodes.set(c, { user_id: p_user, kind: "custom", created_at: new Date().toISOString() });
    return { status: "changed", code: c };
  },
  referral_verify: ({ p_user }) => {
    const r = referrals.get(p_user); if (!r) return { status: "no_referral" };
    if (r.status !== "pending") return { status: r.status === "verified" ? "already_verified" : r.status };
    const u = userById(p_user); if (!u?.email_confirmed_at) return { status: "email_not_verified" };
    const first = [...xbindings.values(), ...releasedBindings].filter((b) => b.user_id === p_user && b.linked_by === "self").sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    if (!first) return { status: "waiting" };
    const used = [...xbindings.values(), ...releasedBindings].some((b) => b.normalized_username === first.normalized_username && b.user_id !== p_user) || [...trials.values()].some((t) => t.user_id !== p_user && t.x_username_normalized === first.normalized_username);
    const now = new Date().toISOString();
    if (used) { Object.assign(r, { status: "rejected", status_reason: "x_account_used_before", decided_at: now }); return { status: "rejected" }; }
    let days = 0, note = null;
    const promised = r.reward_days_promised; // 0 since the program became commission only
    if (promised > 0) {
      if (!userById(r.referrer_id)) note = "referrer_deleted";
      else if (baseEnd(r.referrer_id) === Infinity) note = "lifetime";
      else { const left = 90 - daysEarned(r.referrer_id); if (left <= 0) note = "cap_reached"; else { days = Math.min(promised, left); note = premiumExtend(r.referrer_id, days, "referral_reward", `reward:${p_user}`) === null ? ((days = 0), "lifetime") : days < promised ? "partial" : "granted"; } }
    }
    Object.assign(r, { status: "verified", verified_at: now, verified_username: first.normalized_username, reward_days: days, reward_note: note });
    return { status: "verified", reward_days: days, reward_note: note };
  },
  referral_overview: ({ p_user }) => {
    const u = userById(p_user); if (!u) return { status: "no_account" };
    const auto = ensureCode(p_user);
    const custom = [...refCodes].find(([, v]) => v.user_id === p_user && v.kind === "custom")?.[0] ?? null;
    const mine = referrals.get(p_user);
    const friends = [...referrals.values()].filter((r) => r.referrer_id === p_user).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const ext = extensions.get(p_user);
    const mineW = withdrawals.filter((w) => w.user_id === p_user).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return {
      status: "ok", code: custom ?? auto, auto_code: auto, custom_code: custom, can_change_code: !custom,
      referred: mine ? { code: mine.code, joined_on: day(mine.created_at), status: mine.status } : null,
      late_entry: lateEntry(u), lifetime: lifetimeOf(p_user),
      bonus: ext && Date.parse(ext.expires_at) > Date.now() ? { starts_at: ext.starts_at, expires_at: ext.expires_at } : null,
      bonus_paused_days: null,
      stats: { signed_up: friends.length, pending: friends.filter((f) => f.status === "pending").length, verified: friends.filter((f) => f.status === "verified").length,
        not_counted: friends.filter((f) => f.status === "rejected").length, canceled: friends.filter((f) => f.status === "canceled").length,
        days_earned: daysEarned(p_user), commission_total_minor: commissionOf(p_user) },
      friends: friends.slice(0, 50).map((f) => ({ label: mask(emailOf(f.referred_user_id)), joined_on: day(f.created_at), status: f.status, verified_on: day(f.verified_at), reward_days: f.reward_days, reward_note: f.reward_note })),
      balance: balanceOf(p_user),
      ledger: ledger.filter((l) => l.user_id === p_user).slice(-30).reverse().map((l) => ({ id: l.id, kind: l.kind, amount_minor: l.amount_minor, created_on: day(l.created_at), available_on: day(l.available_at), pending: Date.parse(l.available_at) > Date.now() })),
      withdrawals: mineW.slice(0, 20).map(wdRow),
      open_withdrawal_id: mineW.find((w) => w.status === "pending" || w.status === "processing")?.id ?? null,
      settings: REF,
    };
  },
  referral_request_withdrawal: ({ p_user, p_amount_minor, p_network, p_address }) => {
    if (!userById(p_user)) return { status: "no_account" };
    if (!Number.isInteger(p_amount_minor) || p_amount_minor <= 0) return { status: "invalid_amount" };
    if (p_amount_minor < REF.min_withdrawal_minor) return { status: "below_minimum" };
    if (!REF.networks.includes(p_network)) return { status: "invalid_network" };
    const raw = String(p_address ?? "").trim();
    if (!ADDR[fmt(p_network)].test(raw)) return { status: "invalid_address" };
    if (withdrawals.some((w) => w.user_id === p_user && (w.status === "pending" || w.status === "processing"))) return { status: "already_open" };
    if (balanceOf(p_user).available_minor < p_amount_minor) return { status: "insufficient_balance" };
    const address = isEvm(p_network) ? raw.toLowerCase() : raw;
    const hold_key = `${p_network}:${address}`;
    const first = !withdrawals.some((w) => w.user_id === p_user && w.status === "paid" && w.hold_key === hold_key);
    const now = Date.now();
    const w = { id: `cccccccc-0000-4000-8000-${String(++wdSeq).padStart(12, "0")}`, user_id: p_user, amount_minor: p_amount_minor, network: p_network, address, address_key: isEvm(p_network) ? `evm:${address}` : hold_key, hold_key,
      status: "pending", first_address: first, hold_until: iso(first ? now + REF.new_address_hold_hours * 3600e3 : now), created_at: iso(now), started_at: null, started_by: null, decided_at: null, decided_by: null, tx_hash: null, reject_reason: null };
    withdrawals.push(w); addLedger(p_user, "withdrawal", -p_amount_minor, `wd:${w.id}`);
    return { status: "requested", id: w.id, hold_until: w.hold_until, first_address: first };
  },
  referral_cancel_withdrawal: ({ p_user, p_id }) => {
    const w = withdrawals.find((x) => x.id === p_id && x.user_id === p_user); if (!w) return { status: "not_found" };
    if (w.status === "processing") return { status: "processing" };
    if (w.status !== "pending") return { status: "not_pending" };
    Object.assign(w, { status: "canceled", decided_at: new Date().toISOString() }); addLedger(p_user, "withdrawal_return", w.amount_minor, `wdr:${w.id}`);
    return { status: "canceled" };
  },
  referral_buy_plan: ({ p_user, p_product, p_price_minor, p_request_id }) => {
    if (!userById(p_user)) return { status: "no_account" };
    const ref = `plan:${p_user}:${p_request_id}`;
    if (ledger.some((l) => l.kind === "plan_purchase" && l.ref === ref)) { const e = extEvents.find((x) => x.source === "balance_purchase" && x.ref === ref); return { status: "already_purchased", expires_at: e?.new_expires_at ?? null, days: e?.days ?? null }; }
    const days = REF.plans[p_product]; if (!days || !(p_price_minor > 0) || !p_request_id) return { status: "invalid_product" };
    if (lifetimeOf(p_user)) return { status: "lifetime" };
    if (balanceOf(p_user).available_minor < p_price_minor) return { status: "insufficient_balance" };
    const expires = premiumExtend(p_user, days, "balance_purchase", ref); if (expires === null) return { status: "lifetime" };
    addLedger(p_user, "plan_purchase", -p_price_minor, ref);
    return { status: "purchased", expires_at: expires, days };
  },
};
/** admin_correct_withdrawal's rule: rejected or canceled after a start (ever_started survives a release, like the 'started' withdrawal_event). */
const correctable = (w) => (w.status === "rejected" || w.status === "canceled") && (!!w.started_at || !!w.ever_started);
const wdAdminRow = (w) => ({ ...wdRow(w), user_id: w.user_id, email: emailOf(w.user_id), started_at: w.started_at, started_by_email: emailOf(w.started_by), decided_by_email: emailOf(w.decided_by),
  correctable: correctable(w), account_deleted: !userById(w.user_id),
  available_minor: balanceOf(w.user_id).available_minor, flags: [...(userById(w.user_id) ? [] : [{ code: "account_deleted", detail: "The account was deleted; its balance is forfeited. Reject the request" }]), ...flagsOf(w.user_id), ...(w.first_address ? [{ code: "new_address", detail: {} }] : []), ...(withdrawals.some((x) => x.user_id !== w.user_id && x.address_key === w.address_key) ? [{ code: "shared_address", detail: {} }] : [])] });
/** Admin referral functions (docs/REFERRALS.md 4.10); dispatched through adminRpc (p_admin must be an admin). */
Object.assign(adminRpc, {
  admin_list_withdrawals: ({ p_status, p_limit, p_offset }) => {
    const pick = { all: () => true, open: (w) => w.status === "pending" || w.status === "processing" }[p_status] ?? ((w) => w.status === p_status);
    const rows = withdrawals.filter(pick).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const count = (s) => withdrawals.filter((w) => w.status === s).length;
    return { status: "ok", total: rows.length, counts: { pending: count("pending"), processing: count("processing"), paid: count("paid"), rejected: count("rejected"), canceled: count("canceled") }, rows: rows.slice(p_offset, p_offset + p_limit).map(wdAdminRow) };
  },
  admin_start_withdrawal: ({ p_admin, p_id }) => {
    const w = withdrawals.find((x) => x.id === p_id); if (!w) return { status: "not_found" };
    if (w.status !== "pending") return { status: "not_pending" };
    if (w.user_id === p_admin) return { status: "self" };
    if (!userById(w.user_id)) return { status: "account_deleted" };
    if (Date.parse(w.hold_until) > Date.now()) return { status: "on_hold", hold_until: w.hold_until };
    Object.assign(w, { status: "processing", started_at: new Date().toISOString(), started_by: p_admin, ever_started: true });
    logAdmin(p_admin, w.user_id, "withdrawal_start", null, { withdrawal_id: w.id, amount_minor: w.amount_minor, network: w.network });
    return { status: "started", network: w.network, address: w.address, amount_minor: w.amount_minor, available_minor: balanceOf(w.user_id).available_minor };
  },
  admin_release_withdrawal: ({ p_admin, p_id, p_reason }) => {
    if (!reasonOk(p_reason)) return { status: "reason_required" };
    const w = withdrawals.find((x) => x.id === p_id); if (!w) return { status: "not_found" };
    if (w.user_id === p_admin) return { status: "self" };
    if (w.status !== "processing") return { status: "not_processing" };
    Object.assign(w, { status: "pending", started_at: null, started_by: null });
    logAdmin(p_admin, w.user_id, "withdrawal_release", p_reason.trim(), { withdrawal_id: w.id, amount_minor: w.amount_minor, network: w.network });
    return { status: "released" };
  },
  admin_approve_withdrawal: ({ p_admin, p_id, p_tx_hash }) => {
    const w = withdrawals.find((x) => x.id === p_id); if (!w) return { status: "not_found" };
    if (w.status !== "processing") return { status: "not_processing" };
    if (w.user_id === p_admin) return { status: "self" };
    const h = String(p_tx_hash ?? "").trim(); if (!TX[fmt(w.network)].test(h)) return { status: "invalid_tx_hash" };
    if (withdrawals.some((x) => x.tx_hash && x.tx_hash.toLowerCase() === h.toLowerCase())) return { status: "tx_hash_used" };
    Object.assign(w, { status: "paid", tx_hash: h, decided_at: new Date().toISOString(), decided_by: p_admin });
    logAdmin(p_admin, w.user_id, "withdrawal_paid", null, { withdrawal_id: w.id, amount_minor: w.amount_minor, network: w.network, tx_hash: h });
    return { status: "paid" };
  },
  admin_reject_withdrawal: ({ p_admin, p_id, p_reason, p_expected_status }) => {
    if (!reasonOk(p_reason)) return { status: "reason_required" };
    const w = withdrawals.find((x) => x.id === p_id); if (!w) return { status: "not_found" };
    if (w.user_id === p_admin) return { status: "self" };
    if (w.status !== "pending" && w.status !== "processing") return { status: "not_pending" };
    if (w.status !== p_expected_status) return { status: "state_changed", current: w.status };
    Object.assign(w, { status: "rejected", reject_reason: p_reason.trim(), decided_at: new Date().toISOString(), decided_by: p_admin });
    addLedger(w.user_id, "withdrawal_return", w.amount_minor, `wdr:${w.id}`);
    logAdmin(p_admin, w.user_id, "withdrawal_reject", p_reason.trim(), { withdrawal_id: w.id, amount_minor: w.amount_minor, network: w.network });
    return { status: "rejected" };
  },
  admin_correct_withdrawal: ({ p_admin, p_id, p_tx_hash, p_reason }) => {
    if (!reasonOk(p_reason)) return { status: "reason_required" };
    const w = withdrawals.find((x) => x.id === p_id); if (!w) return { status: "not_found" };
    if (!correctable(w)) return { status: "not_correctable" };
    if (w.user_id === p_admin) return { status: "self" };
    const h = String(p_tx_hash ?? "").trim(); if (!TX[fmt(w.network)].test(h)) return { status: "invalid_tx_hash" };
    if (withdrawals.some((x) => x.tx_hash && x.tx_hash.toLowerCase() === h.toLowerCase())) return { status: "tx_hash_used" };
    Object.assign(w, { status: "paid", tx_hash: h, decided_at: new Date().toISOString(), decided_by: p_admin });
    addLedger(w.user_id, "withdrawal_correction", -w.amount_minor, `wdc:${w.id}`);
    logAdmin(p_admin, w.user_id, "withdrawal_correct", p_reason.trim(), { withdrawal_id: w.id, amount_minor: w.amount_minor, network: w.network, tx_hash: h });
    return { status: "corrected" };
  },
  admin_cancel_referral: ({ p_admin, p_referred, p_reason }) => {
    if (!reasonOk(p_reason)) return { status: "reason_required" };
    const r = referrals.get(p_referred); if (!r) return { status: "not_found" };
    if (r.status === "canceled") return { status: "already_canceled" };
    if (r.status === "rejected") return { status: "already_rejected" };
    if (p_admin === p_referred || p_admin === r.referrer_id) return { status: "self" };
    const days = r.status === "verified" && r.reward_days > 0 ? premiumClawback(r.referrer_id, r.reward_days, `clawback:${p_referred}`) : 0;
    const left = commissionOf(r.referrer_id, p_referred);
    if (left > 0) addLedger(r.referrer_id, "commission_reversal", -left, `rev:cancel:${p_referred}`, new Date().toISOString(), { friend: p_referred });
    Object.assign(r, { status: "canceled", status_reason: "admin", decided_at: new Date().toISOString(), decided_by: p_admin, decision_reason: p_reason.trim() });
    logAdmin(p_admin, p_referred, "referral_cancel", p_reason.trim(), { referrer_id: r.referrer_id, days_removed: days, reversed_minor: Math.max(left, 0) });
    return { status: "canceled", days_removed: days, reversed_minor: Math.max(left, 0) };
  },
  admin_referral_overview: ({ p_status, p_query, p_limit, p_offset }) => {
    const q = String(p_query ?? "").trim().toLowerCase();
    const all = [...referrals.values()];
    const rows = all.filter((r) => p_status === "all" || r.status === p_status)
      .filter((r) => !q || [emailOf(r.referred_user_id), emailOf(r.referrer_id), r.code].some((v) => String(v ?? "").toLowerCase().includes(q)))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const sumKind = (k) => ledger.filter((l) => l.kind === k).reduce((n, l) => n + l.amount_minor, 0);
    const open = withdrawals.filter((w) => w.status === "pending" || w.status === "processing");
    const referrers = [...new Set(all.map((r) => r.referrer_id))];
    return {
      status: "ok",
      stats: { codes: refCodes.size, referrals: all.length, pending: all.filter((r) => r.status === "pending").length, verified: all.filter((r) => r.status === "verified").length,
        rejected: all.filter((r) => r.status === "rejected").length, canceled: all.filter((r) => r.status === "canceled").length, days_granted: extEvents.filter((e) => e.source === "referral_reward").reduce((n, e) => n + e.days, 0),
        commission_minor: sumKind("commission"), reversed_minor: -sumKind("commission_reversal"), pending_minor: [...new Set(ledger.map((l) => l.user_id))].reduce((n, id) => n + balanceOf(id).pending_minor, 0),
        available_minor: [...new Set(ledger.map((l) => l.user_id))].reduce((n, id) => n + balanceOf(id).available_minor, 0), paid_out_minor: withdrawals.filter((w) => w.status === "paid").reduce((n, w) => n + w.amount_minor, 0),
        open_withdrawals: open.length, open_withdrawals_minor: open.reduce((n, w) => n + w.amount_minor, 0), processing_withdrawals: open.filter((w) => w.status === "processing").length, issues: 0 },
      total: rows.length,
      rows: rows.slice(p_offset, p_offset + p_limit).map((r) => ({ referred_user_id: r.referred_user_id, referred_email: emailOf(r.referred_user_id), referrer_id: r.referrer_id, referrer_email: emailOf(r.referrer_id), code: r.code, source: r.source,
        status: r.status, status_reason: r.status_reason, created_at: r.created_at, verified_at: r.verified_at, reward_days: r.reward_days, reward_note: r.reward_note, commission_minor: commissionOf(r.referrer_id, r.referred_user_id), referrer_flags: flagsOf(r.referrer_id) })),
      top_referrers: referrers.map((id) => ({ user_id: id, email: emailOf(id), referrals: all.filter((r) => r.referrer_id === id).length, verified: all.filter((r) => r.referrer_id === id && r.status === "verified").length, commission_minor: commissionOf(id), flags: flagsOf(id) })),
      issues: [],
    };
  },
  admin_user_referrals: ({ p_user }) => {
    if (!userById(p_user)) return { status: "user_not_found" };
    const by = referrals.get(p_user); const ext = extensions.get(p_user);
    return {
      status: "ok",
      codes: [...refCodes].filter(([, v]) => v.user_id === p_user).map(([code, v]) => ({ code, kind: v.kind })),
      referred_by: by ? { referrer_id: by.referrer_id, email: emailOf(by.referrer_id), code: by.code, status: by.status, created_at: by.created_at, verified_at: by.verified_at, reward_days: by.reward_days } : null,
      friends: [...referrals.values()].filter((r) => r.referrer_id === p_user).map((r) => ({ user_id: r.referred_user_id, email: emailOf(r.referred_user_id), status: r.status, created_at: r.created_at, verified_at: r.verified_at, reward_days: r.reward_days, reward_note: r.reward_note, commission_minor: commissionOf(p_user, r.referred_user_id) })),
      balance: { pending_minor: balanceOf(p_user).pending_minor, available_minor: balanceOf(p_user).available_minor },
      ledger: ledger.filter((l) => l.user_id === p_user).slice(-50).reverse().map((l) => { const row = { ...l }; delete row.friend; return row; }),
      withdrawals: withdrawals.filter((w) => w.user_id === p_user).slice(-20).reverse(),
      bonus: ext ? { starts_at: ext.starts_at, expires_at: ext.expires_at, paused_days: null } : null,
      bonus_events: extEvents.filter((e) => e.user_id === p_user).slice(0, 20),
      flags: flagsOf(p_user),
    };
  },
});

// Seed: the referrer's code, a verified friend from before the commission-only program (7 bonus days), matured commission
// and one paid payout to TRON_SEED.
const TRON_SEED = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
refCodes.set("GX7K2Q", { user_id: REFERRER.id, kind: "auto", created_at: "2026-10-01T10:00:00.000Z" });
referrals.set(REF_FRIEND.id, { referred_user_id: REF_FRIEND.id, referrer_id: REFERRER.id, code: "GX7K2Q", source: "signup", status: "verified", status_reason: null, created_at: "2026-10-01T10:05:00.000Z",
  verified_at: "2026-10-02T09:00:00.000Z", verified_username: "ref_friend_x", reward_days_promised: 7, reward_days: 7, reward_note: "granted", decided_at: null, decided_by: null, decision_reason: null });
extEvents.unshift({ id: 1, user_id: REFERRER.id, source: "referral_reward", days: 7, prev_starts_at: null, prev_expires_at: null, new_starts_at: "2026-10-02T09:00:00.000Z", new_expires_at: "2026-10-09T09:00:00.000Z", base_end: null, cause: null, ref: `reward:${REF_FRIEND.id}`, created_at: "2026-10-02T09:00:00.000Z" });
addLedger(REFERRER.id, "commission", 3500, "com:1", "2026-10-20T10:00:00.000Z", { friend: REF_FRIEND.id });
withdrawals.push({ id: `cccccccc-0000-4000-8000-${String(++wdSeq).padStart(12, "0")}`, user_id: REFERRER.id, amount_minor: 1000, network: "tron_usdt", address: TRON_SEED, address_key: `tron_usdt:${TRON_SEED}`, hold_key: `tron_usdt:${TRON_SEED}`,
  status: "paid", first_address: true, hold_until: "2026-10-22T10:00:00.000Z", created_at: "2026-10-21T10:00:00.000Z", started_at: "2026-10-22T11:00:00.000Z", started_by: ADMIN_USER.id, decided_at: "2026-10-22T11:30:00.000Z", decided_by: ADMIN_USER.id, tx_hash: "b".repeat(64), reject_reason: null });
addLedger(REFERRER.id, "withdrawal", -1000, `wd:${withdrawals[0].id}`, "2026-10-21T10:00:00.000Z");

// ---- Google OAuth through Supabase (PKCE), as GoTrue does it: /authorize -> Google -> /callback -> redirect_to?code=
const s256 = (v) => createHash("sha256").update(v).digest("base64url");
const oauthFlows = new Map(); // flow id -> { redirectTo, challenge }
const authCodes = new Map(); // auth code -> { email, challenge, at, used }
// Supabase's Redirect URLs allow list for this mock: the app under test and the extension.
const REDIRECTS = [/^http:\/\/localhost:3113\//, /^https:\/\/ofiancichfcakbdgekhcahflpoglfgbh\.chromiumapp\.org\//];
const withQuery = (target, params) => { const u = new URL(target); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v); return u.toString(); };
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const redirectTo = (res, location) => { res.writeHead(302, { location }); res.end(); };
/** What GoTrue does when Google returns a verified email: a new user, or the Google identity linked to the existing one. */
function googleSignIn(email) {
  const now = new Date().toISOString();
  const data = { iss: "https://accounts.google.com", sub: `g-${email}`, provider_id: `g-${email}`, email, email_verified: true, name: "Google Person", full_name: "Google Person", avatar_url: "https://lh3.googleusercontent.com/a/mock", picture: "https://lh3.googleusercontent.com/a/mock" };
  let u = users.get(email);
  if (!u) {
    u = mkUser(email, true);
    u.noPassword = true;
    u.app_metadata = { provider: "google", providers: ["google"] };
    u.identities = [{ id: data.sub, provider: "google", identity_data: data, created_at: now, last_sign_in_at: now }];
    u.user_metadata = { ...data };
    return u;
  }
  const g = u.identities.find((i) => i.provider === "google");
  if (g) { g.last_sign_in_at = now; return u; }
  const identity = { id: data.sub, provider: "google", identity_data: data, created_at: now, last_sign_in_at: now };
  if (!u.email_confirmed_at) {
    // unconfirmed account: its unverified password and identities are removed (pre-account-takeover protection)
    u.email_confirmed_at = now; u.noPassword = true; u.identities = [identity];
    u.app_metadata = { provider: "google", providers: ["google"] };
  } else {
    u.identities = [...u.identities, identity];
    u.app_metadata = { ...u.app_metadata, providers: [...u.app_metadata.providers, "google"] };
  }
  u.user_metadata = { ...data, ...u.user_metadata };
  return u;
}

http.createServer(async (req, res) => {
  let raw = ""; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : {};
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  log.push(`${req.method} ${p}${url.search}${p.includes("_active_session") ? " " + raw : ""}`);
  if (p === "/__log") return send(res, 200, log);
  if (p === "/__state") return send(res, 200, { sessions: [...sessions], active: [...active] });
  if (p === "/auth/v1/health") return send(res, 200, { name: "GoTrue" });
  if (p === "/__age") { // pretend time has passed for one account (its creation, identities and last sign-in)
    const u = users.get(String(url.searchParams.get("email") || "").toLowerCase()); const ms = Number(url.searchParams.get("seconds") || 0) * 1000;
    const back = (t) => (t ? new Date(Date.parse(t) - ms).toISOString() : t);
    if (u) { u.created_at = back(u.created_at); u.last_sign_in_at = back(u.last_sign_in_at); for (const i of u.identities) { i.created_at = back(i.created_at); i.last_sign_in_at = back(i.last_sign_in_at); } }
    return send(res, u ? 200 : 404, {});
  }
  if (p === "/__users") { const u = users.get(String(url.searchParams.get("email") || "").toLowerCase()); return send(res, 200, u ? { count: [...users.values()].filter((x) => x.email === u.email).length, id: u.id, providers: u.app_metadata.providers, confirmed: !!u.email_confirmed_at } : { count: 0 }); }
  if (p === "/auth/v1/settings") {
    if (!req.headers.apikey) return send(res, 401, { message: "No API key found in request" });
    return send(res, 200, { external: { email: true, phone: false, google: true, github: false }, disable_signup: false, mailer_autoconfirm: false, phone_autoconfirm: false, saml_enabled: false });
  }
  if (p === "/auth/v1/authorize") {
    const q = url.searchParams; const to = q.get("redirect_to") || "";
    if (q.get("provider") !== "google") return send(res, 400, { code: 400, error_code: "validation_failed", msg: "Unsupported provider: provider is not enabled" });
    if (!REDIRECTS.some((r) => r.test(to))) return send(res, 400, { msg: "redirect_to is not in the mock's Redirect URLs" });
    if (!q.get("code_challenge") || q.get("code_challenge_method")?.toLowerCase() !== "s256") return send(res, 400, { msg: "PKCE (S256) required" });
    const flow = randomUUID();
    oauthFlows.set(flow, { redirectTo: to, challenge: q.get("code_challenge") });
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><meta charset="utf-8"><title>Choose an account</title><h1>Choose an account</h1><p>to continue to GrowX (prompt: <span id="prompt">${esc(q.get("prompt") ?? "")}</span>)</p>
<form action="/__google/continue" method="get"><input type="hidden" name="flow" value="${flow}"><label>Email <input id="google-email" name="email" type="email"></label> <button id="google-continue">Continue</button></form>
<p><a id="google-cancel" href="/__google/continue?flow=${flow}&amp;cancel=1">Cancel</a></p>`);
  }
  if (p === "/__google/continue") {
    const id = url.searchParams.get("flow") || ""; const f = oauthFlows.get(id);
    if (!f) return send(res, 400, { msg: "unknown or used flow" });
    oauthFlows.delete(id);
    if (url.searchParams.get("cancel")) return redirectTo(res, withQuery(f.redirectTo, { error: "access_denied", error_description: "The user denied the request" }));
    const email = String(url.searchParams.get("email") || "").trim().toLowerCase();
    if (!email) return send(res, 400, { msg: "email required" });
    const u = googleSignIn(email);
    if (banned(u)) return redirectTo(res, withQuery(f.redirectTo, { error: "access_denied", error_code: "user_banned", error_description: "User is banned" }));
    const code = randomUUID();
    authCodes.set(code, { email, challenge: f.challenge, at: Date.now(), used: false });
    return redirectTo(res, withQuery(f.redirectTo, { code }));
  }
  if (p === "/auth/v1/signup" && req.method === "POST") {
    if (users.has(body.email)) {
      // GoTrue keeps the FIRST sign-up's metadata and only re-sends the confirmation (confirmation_sent_at moves on).
      const ex = users.get(body.email);
      if (!ex.email_confirmed_at) ex.confirmation_sent_at = new Date().toISOString();
      return send(res, 200, { ...ex, identities: [] });
    }
    const u = mkUser(body.email, body.email.startsWith("instant"));
    u.user_metadata = { ...(body.data ?? {}) };
    u.confirmation_sent_at = u.email_confirmed_at ? null : u.created_at;
    return send(res, 200, u.email_confirmed_at ? session(u) : u);
  }
  if (p === "/auth/v1/admin/users") { // every account, newest first; GoTrue leaves the identities out of this list
    if (!(req.headers.authorization || "").includes("service-key")) return send(res, 401, { msg: "not admin" });
    const per = Number(url.searchParams.get("per_page") || 50); const from = (Number(url.searchParams.get("page") || 1) - 1) * per;
    return send(res, 200, { aud: "authenticated", users: [...users.values()].reverse().slice(from, from + per).map((x) => ({ ...x, identities: null })) });
  }
  const adminUser = p.match(/^\/auth\/v1\/admin\/users\/([0-9a-f-]{36})$/);
  if (adminUser) {
    if (!(req.headers.authorization || "").includes("service-key")) return send(res, 401, { msg: "not admin" });
    const tu = userById(adminUser[1]);
    if (!tu) return send(res, 404, { code: 404, error_code: "user_not_found", msg: "User not found" });
    if (req.method === "PUT") {
      if (body.ban_duration) tu.banned_until = body.ban_duration === "none" ? null : new Date(Date.now() + 100 * 365 * 86400000).toISOString();
      if (body.email_confirm && !tu.email_confirmed_at) tu.email_confirmed_at = new Date().toISOString();
      if (body.app_metadata && typeof body.app_metadata === "object") tu.app_metadata = { ...tu.app_metadata, ...body.app_metadata }; // GoTrue merges app_metadata
      if (body.email && body.email !== tu.email) { if (users.has(body.email)) return send(res, 422, { error_code: "email_exists", msg: "taken" }); users.delete(tu.email); tu.email = body.email; users.set(tu.email, tu); }
    }
    return send(res, 200, tu);
  }
  if (p === "/auth/v1/token") {
    const gt = url.searchParams.get("grant_type");
    if (gt === "refresh_token") {
      const id = String(body.refresh_token).slice(2); // a revoked session's refresh tokens are gone (ON DELETE CASCADE)
      const uid = sessions.get(id); const u = uid && [...users.values()].find((x) => x.id === uid);
      return u ? send(res, 200, session(u, id)) : send(res, 400, { error_code: "refresh_token_not_found", msg: "bad" });
    }
    if (gt === "pkce") {
      if (!body.auth_code || !body.code_verifier) return send(res, 400, { code: 400, error_code: "validation_failed", msg: "invalid request: both auth code and code verifier should be non-empty" });
      const c = authCodes.get(body.auth_code);
      if (!c || c.used) return send(res, 404, { code: 404, error_code: "flow_state_not_found", msg: "invalid flow state, no valid flow state found" });
      if (Date.now() - c.at > 5 * 60_000) return send(res, 400, { code: 400, error_code: "flow_state_expired", msg: "flow state has expired" });
      if (s256(body.code_verifier) !== c.challenge) return send(res, 400, { code: 400, error_code: "bad_code_verifier", msg: "code challenge does not match previously saved code verifier" });
      c.used = true;
      const gu = users.get(c.email);
      if (banned(gu)) return send(res, 400, { code: 400, error_code: "user_banned", msg: "User is banned" });
      return send(res, 200, session(gu));
    }
    const u = users.get(body.email);
    if (!u || u.noPassword || body.password !== "correct-horse-1") return send(res, 400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
    if (!u.email_confirmed_at) return send(res, 400, { code: 400, error_code: "email_not_confirmed", msg: "Email not confirmed" });
    if (banned(u)) return send(res, 400, { code: 400, error_code: "user_banned", msg: "User is banned" });
    return send(res, 200, session(u));
  }
  if (p === "/auth/v1/user") {
    const u = authUser(req); if (!u) return send(res, 401, { code: 401, error_code: "bad_jwt", msg: "invalid JWT" });
    if (req.method === "PUT") { // updateUser: a password (no email identity is added, as in GoTrue) and user_metadata
      if (body.password) u.noPassword = false;
      if (body.data) u.user_metadata = { ...u.user_metadata, ...body.data };
    }
    return send(res, 200, u);
  }
  if (p === "/auth/v1/logout") { const id = sessionOfToken(req); if (id && url.searchParams.get("scope") === "global") { const u = authUser(req); for (const [k, v] of [...sessions]) if (u && v === u.id) revokeSession(k); } else if (id) revokeSession(id); return send(res, 204); }
  if (p === "/auth/v1/recover") return send(res, 200, {});

  // PostgREST
  const u = authUser(req);
  const isService = (req.headers.authorization || "").includes("service-key");
  if (p === "/rest/v1/rpc/early_adopter_available") return isService ? send(res, 200, true) : send(res, 401, { code: "42501", message: "permission denied" });
  if (p === "/rest/v1/rpc/early_adopter_state") return isService ? send(res, 200, "available") : send(res, 401, { code: "42501", message: "permission denied" });
  const rpcName = p.startsWith("/rest/v1/rpc/") ? p.slice("/rest/v1/rpc/".length) : null;
  if (rpcName === "early_bird_status") return isService ? send(res, 200, ebStatus()) : send(res, 401, { code: "42501", message: "permission denied" });
  if (rpcName && adminRpc[rpcName]) {
    if (!isService) return send(res, 401, { code: "42501", message: "permission denied" });
    if (!adminIds.has(body.p_admin)) return send(res, 403, { code: "42501", message: "not_admin" });
    return send(res, 200, adminRpc[rpcName](body));
  }
  if (rpcName === "register_active_session" || rpcName === "check_active_session" || rpcName === "release_active_session") {
    if (!isService) return send(res, 401, { code: "42501", message: "permission denied" });
    return send(res, 200, rpcName === "register_active_session" ? rpcSessions.register(body) : rpcName === "check_active_session" ? rpcSessions.check(body) : rpcSessions.release(body));
  }
  if (rpcName === "x_account_base_slots") return isService ? send(res, 200, 2) : send(res, 401, { code: "42501", message: "permission denied" });
  if (rpcName === "record_user_country") return isService ? send(res, 200, "ignored") : send(res, 401, { code: "42501", message: "permission denied for function record_user_country" });
  if (rpcName === "start_account_trial") return isService ? send(res, 200, startAccountTrial(body)) : send(res, 401, { code: "42501", message: "permission denied for function start_account_trial" });
  if (rpcName === "register_x_account") return isService ? send(res, 200, registerX(body)) : send(res, 401, { code: "42501", message: "permission denied for function register_x_account" });
  if (rpcName && referralRpc[rpcName]) {
    if (!isService) return send(res, 401, { code: "42501", message: `permission denied for function ${rpcName}` });
    // noref@ (and brokendb@, a project without migrations): the referral migration is missing.
    if (body.p_user === NOREF.id || emailOf(body.p_user)?.startsWith("brokendb")) return send(res, 404, { code: "PGRST202", message: `Could not find the function public.${rpcName} in the schema cache` });
    return send(res, 200, referralRpc[rpcName](body));
  }
  if (p === "/rest/v1/rpc/start_trial") {
    if (!isService) return send(res, 401, { code: "42501", message: "permission denied for function start_trial" });
    const uid = body.p_user_id;
    const xp = xprofiles.get(uid);
    if (!xp) return send(res, 400, { code: "P0001", message: "x_username_required" });
    if (trials.has(uid)) return send(res, 409, { code: "23505", message: 'duplicate key value violates unique constraint "trials_user_id_key"' });
    const norm = xp.x_username.toLowerCase();
    if (trialNames.has(norm)) return send(res, 409, { code: "23505", message: 'duplicate key value violates unique constraint "trials_x_username_key"' });
    const started = new Date(); const row = { id: "t" + uid, user_id: uid, x_username_normalized: norm, started_at: started.toISOString(), expires_at: new Date(started.getTime() + body.p_days * 864e5).toISOString(), status: "active" };
    trials.set(uid, row); trialNames.add(norm); return send(res, 200, row);
  }
  // Any other function: PostgREST's "not found" (a missing migration), never the auth fallthrough below.
  if (rpcName) return send(res, 404, { code: "PGRST202", message: `Could not find the function public.${rpcName} in the schema cache` });
  const table = p.replace("/rest/v1/", "");
  // trial: the server copies the first linked X account into x_profiles (service role upsert)
  if (isService && table === "x_profiles" && req.method === "POST") { for (const r of Array.isArray(body) ? body : [body]) xprofiles.set(r.user_id, { user_id: r.user_id, x_username: r.x_username }); return send(res, 201); }
  if (isService && req.method === "GET") {
    const eqId = (url.searchParams.get("user_id") || "").replace("eq.", "");
    if (table === "admins") return send(res, 200, adminIds.has(eqId) ? [{ user_id: eqId }] : []);
    if (table === "user_countries") { const ids = (url.searchParams.get("user_id") || "").replace(/^eq\./, "").replace(/^in\.\(|\)$/g, "").split(",").filter(Boolean); return send(res, 200, ids.filter((id) => userCountries.has(id)).map((id) => ({ user_id: id, ...userCountries.get(id) }))); }
    if (table === "premium_gifts") return send(res, 200, eqId ? gifts.filter((g) => g.user_id === eqId) : gifts);
    if (table === "premium_gift_events") return send(res, 200, giftEvents);
    if (table === "account_slot_gifts") return send(res, 200, eqId ? slotGifts.filter((g) => g.user_id === eqId) : slotGifts);
    if (table === "account_slot_gift_events") return send(res, 200, slotGiftEvents);
    if (table === "early_bird_events") return send(res, 200, ebEvents);
    if (table === "x_account_bindings") return send(res, 200, [...xbindings.values(), ...releasedBindings].filter((b) => b.user_id === eqId));
    if (table === "x_account_binding_events") return send(res, 200, eqId ? xEvents.filter((e) => e.user_id === eqId) : xEvents.filter((e) => String(e.actor).startsWith("support:")));
    if (table === "admin_actions") { const t = (url.searchParams.get("target_user_id") || "").replace("eq.", ""); return send(res, 200, adminActions.filter((a) => !t || a.target_user_id === t)); }
    if (table === "trials") return send(res, 200, trials.has(eqId) ? [trials.get(eqId)] : []);
    if (table === "premium_extensions") return send(res, 200, extensions.has(eqId) ? [{ user_id: eqId, ...extensions.get(eqId) }] : []);
    if (table === "active_sessions") return send(res, 200, [...active].filter(([k]) => k.startsWith(eqId)).map(([k]) => ({ slot: k.split(":")[1], activated_at: new Date().toISOString() })));
    if (table === "payments") return send(res, 200, paymentsFor(url, eqId || null));
    if (table === "profiles") { const ids = (url.searchParams.get("id") || "").replace(/^eq\./, "").replace(/^in\.\(|\)$/g, "").split(",").filter(Boolean); return send(res, 200, ids.filter(userById).map((id) => ({ id, email: emailOf(id) }))); }
    return send(res, 200, []); // health-check probes and empty tables
  }
  if (!u) return send(res, 401, { code: "PGRST301", message: "JWT required" });
  const missing = (t) => send(res, 404, { code: "PGRST205", message: `Could not find the table 'public.${t}' in the schema cache` });
  if (u.email.startsWith("brokendb")) return missing(table);
  if (u.email.startsWith("nopay") && table === "payments") return missing(table);
  const eqUser = (url.searchParams.get("user_id") || "").replace("eq.", "");
  if (eqUser && eqUser !== u.id) return send(res, 200, []); // RLS
  if (table === "trials") return send(res, 200, trials.has(u.id) ? [trials.get(u.id)] : []);
  if (table === "premium_extensions") return send(res, 200, extensions.has(u.id) ? [{ starts_at: extensions.get(u.id).starts_at, expires_at: extensions.get(u.id).expires_at }] : []);
  if (table === "payments") return send(res, 200, paymentsFor(url, u.id));
  if (["subscriptions", "checkout_orders", "subscription_details", "account_slot_grants"].includes(table)) return send(res, 200, []);
  if (table === "premium_gifts") return send(res, 200, gifts.filter((g) => g.user_id === u.id).map(({ status, duration, starts_at, expires_at }) => ({ status, duration, starts_at, expires_at })));
  if (table === "account_slot_gifts") return send(res, 200, slotGifts.filter((g) => g.user_id === u.id && g.status === "active").map(({ slots, status, created_at }) => ({ slots, status, created_at })));
  if (table === "x_account_bindings") {
    if (req.method !== "GET") return send(res, 403, { code: "42501", message: "permission denied for table x_account_bindings" });
    const mine = [...xbindings.values()].filter((b) => b.user_id === u.id);
    const lim = Number(url.searchParams.get("limit") || 0);
    return send(res, 200, lim ? mine.slice(0, lim) : mine);
  }
  if (table === "x_profiles") {
    if (req.method === "GET") return send(res, 200, xprofiles.has(u.id) ? [xprofiles.get(u.id)] : []);
    if (req.method === "POST") { if (body.user_id !== u.id) return send(res, 403, { code: "42501", message: "rls" }); xprofiles.set(u.id, { user_id: u.id, x_username: body.x_username }); return send(res, 201); }
    if (req.method === "PATCH") { xprofiles.set(u.id, { user_id: u.id, x_username: body.x_username }); return send(res, 204); }
  }
  send(res, 404, { message: "not mocked: " + p });
}).listen(PORT, () => console.log("mock supabase on", PORT));
