-- Referral program: codes, referrals, the referrer's bonus days, commission, the balance ledger and withdrawals.
-- Contract: docs/REFERRALS.md (sections 3 and 4).
--
-- New tables and functions, plus these changes to existing objects:
--   * payments.sandbox (new column, default false). Existing Freemius sandbox rows (provider_status
--     'freemius:sandbox') are marked; every other existing row keeps false.
--   * an index on x_account_binding_events (normalized_username) for the "X account used before" check.
--   * admin_actions_action_check and admin_log_action's allowlist gain the six withdrawal/referral actions
--     (admin_log_action re-created with the SAME signature; body from 20261121052111_admin_console.sql).
--   * billing_apply re-created with the SAME signature and the full body of 20261202073931_freemius_provider.sql,
--     changed only in the payments upsert (stores the sticky payments.sandbox marker) and in the crypto lifetime
--     fulfilment (a second paid crypto lifetime order no longer fails on the one-row-per-user index: the payment is
--     recorded and the order is fulfilled by re-activating a refunded row, or flagged refund_required when the user
--     already owns lifetime or is chargeback-blocked).
--   * start_account_trial re-created with the SAME signature and body of 20261127185031_auto_trial.sql, plus the
--     growx.x_accounts:<u> advisory lock taken before growx.trial:<u> (lock order 4.2). It runs on every new
--     account's first activation.
--   * admin_list_users re-created with the SAME signature and body of 20261121052111_admin_console.sql, plus a
--     bonus_active column; the 'premium' filter now also counts active bonus days without a trial, and 'free'
--     excludes them.
--   * three AFTER triggers (subscriptions, trials, premium_gifts) that move unused bonus days behind the current
--     coverage, and two triggers (payments, payment_adjustments) that record or reverse commission for NOWPayments
--     payments.
--   * referrals and premium_extensions reference profiles (on delete cascade), which adds FK triggers on profiles.
-- Not changed: existing rows of subscriptions, trials, gifts, payments, orders and X account bindings; no subscription
-- or gift function is re-created, and start_account_trial is the only trial function re-created (see above). Money
-- and history tables have no foreign keys to profiles, so deleting an account never deletes financial records.
--
-- Apply: in ONE transaction. `supabase db push` / `migration up` / `db reset` send the file as one implicit
-- transaction (an extended-protocol batch with a single Sync), which is why section 0 uses set_config and a DO block
-- instead of top-level SET LOCAL / LOCK TABLE (those are refused there before PostgreSQL 18). By hand:
-- `psql -v ON_ERROR_STOP=1 --single-transaction -f <file>`, never plain `psql -f`, which keeps going after an error
-- in autocommit. Section 0 takes every lock this file needs on existing tables up front, with a lock_timeout, so a
-- busy table makes the apply fail within seconds and roll back cleanly instead of queueing traffic behind it. After
-- such a failure ('lock timeout' 55P03, or 'deadlock detected' 40P01 with a transaction that touched the tables in
-- another order) nothing changed: check that the migration is not recorded (list_migrations), then retry in a quiet
-- moment.
--
-- Locks (one order everywhere, section 4.2): growx.early_adopter, growx.x_accounts:<u>, growx.trial:<u>,
-- growx.gift:<u>, growx.referral_pair:<a>:<b>, growx.referral:<u> (always last).

-- ================================================================ 0. existing tables
-- Every lock on an existing table, taken here before any change (tests/referrals-concurrency.test.ts checks that no
-- later statement needs more). First EXCLUSIVE on payments, which stops FOR UPDATE and writes there but not plain
-- reads: billing_apply locks (refund, chargeback) or writes (payment) its payments row before it writes
-- payment_adjustments or subscriptions, so the apply waits for an in-flight billing_apply while holding nothing that
-- billing_apply still needs (its subscription path never touches payments). Then SHARE ROW
-- EXCLUSIVE on the other tables, which stops writers but not readers, so any wait for a busy table happens while every
-- reader still runs. Only then ACCESS EXCLUSIVE on payments and admin_actions (the column add and the constraint
-- swap), which waits only for in-flight reads. A deadlock is left only with a transaction that takes conflicting
-- locks on these tables in another order (for example reads payments or admin_actions, then writes another table
-- here); no code path found does that, and the apply would then fail with 40P01 and roll back. lock_timeout bounds
-- each wait: a blocked apply fails fast and rolls back, and nothing is changed.
-- set_config(..., true) and the locks taken inside DO last until the enclosing transaction ends. Unlike top-level SET
-- LOCAL and LOCK TABLE they also run in the Supabase CLI's implicit batch transaction. In a true autocommit apply
-- they protect nothing and nothing stops the rest of the file: always apply it in one transaction (see the header).
select pg_catalog.set_config('lock_timeout', '3s', true);
do $lock$
begin
  lock table public.payments in exclusive mode;
  lock table public.payment_adjustments, public.payments, public.subscriptions, public.trials, public.premium_gifts,
    public.profiles, public.x_account_binding_events, public.admin_actions in share row exclusive mode;
  lock table public.payments, public.admin_actions in access exclusive mode;
end
$lock$;

alter table public.payments add column if not exists sandbox boolean not null default false;
update public.payments set sandbox = true where provider_status = 'freemius:sandbox' and not sandbox;

create index if not exists x_account_binding_events_username_idx
  on public.x_account_binding_events (normalized_username);

alter table public.admin_actions drop constraint if exists admin_actions_action_check,
  add constraint admin_actions_action_check check (action in (
    'revoke_sessions', 'suspend', 'unsuspend', 'confirm_email', 'send_password_reset', 'change_email',
    'withdrawal_start', 'withdrawal_release', 'withdrawal_paid', 'withdrawal_reject', 'withdrawal_correct',
    'referral_cancel'));

-- ================================================================ 1. tables
create table if not exists public.referral_codes (
  code        text primary key check (code ~ '^[A-Z0-9]{4,16}$'),
  user_id     uuid not null,                                   -- no FK: a deleted account's codes stay taken
  kind        text not null check (kind in ('auto', 'custom')),
  created_at  timestamptz not null default now()
);
create unique index if not exists referral_codes_auto_key on public.referral_codes (user_id) where kind = 'auto';
create unique index if not exists referral_codes_custom_key on public.referral_codes (user_id) where kind = 'custom';
create index if not exists referral_codes_user_idx on public.referral_codes (user_id);

create table if not exists public.referrals (
  referred_user_id     uuid primary key references public.profiles (id) on delete cascade,
  referrer_id          uuid not null,                          -- no FK: the row survives the referrer's deletion
  code                 text not null,
  source               text not null check (source in ('signup', 'late')),
  status               text not null default 'pending' check (status in ('pending', 'verified', 'rejected', 'canceled')),
  status_reason        text,
  created_at           timestamptz not null default now(),
  verified_at          timestamptz,
  verified_binding_id  uuid,
  verified_username    text,
  reward_days          integer not null default 0 check (reward_days between 0 and 7),
  reward_note          text check (reward_note in ('granted', 'partial', 'cap_reached', 'lifetime', 'referrer_deleted')),
  decided_at           timestamptz,
  decided_by           uuid,
  decision_reason      text check (char_length(decision_reason) <= 500),
  constraint referrals_status_reason_check check (
    (status = 'rejected' and status_reason = 'x_account_used_before')
    or (status = 'canceled' and status_reason = 'admin')
    or (status in ('pending', 'verified') and status_reason is null)),
  constraint referrals_not_self check (referrer_id <> referred_user_id)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer_id, created_at desc);

create table if not exists public.referral_events (
  id                bigint generated always as identity primary key,
  referred_user_id  uuid,
  referrer_id       uuid,
  admin_id          uuid,                                      -- null for system
  action            text not null check (action in ('attached', 'verified', 'rejected', 'canceled')),
  detail            jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now()
);
create index if not exists referral_events_referred_idx on public.referral_events (referred_user_id, id desc);

create table if not exists public.referral_commissions (
  id                   bigint generated always as identity primary key,
  referrer_id          uuid not null,
  referred_user_id     uuid not null,
  provider             text not null check (provider in ('nowpayments', 'freemius')),
  charge_ref           text not null,
  payment_id           uuid,                                   -- no FK
  base_minor           bigint not null check (base_minor > 0),
  commission_minor     bigint not null check (commission_minor > 0),
  refunded_base_minor  bigint not null default 0,
  reversed_minor       bigint not null default 0,
  charged_at           timestamptz not null,
  available_at         timestamptz not null,
  created_at           timestamptz not null default now(),
  constraint referral_commissions_refunded_check check (refunded_base_minor between 0 and base_minor),
  constraint referral_commissions_reversed_check check (reversed_minor between 0 and commission_minor),
  constraint referral_commissions_charge_key unique (provider, charge_ref)
);
create index if not exists referral_commissions_referrer_idx on public.referral_commissions (referrer_id, created_at desc);
create index if not exists referral_commissions_referred_idx on public.referral_commissions (referred_user_id);

create table if not exists public.referral_reversals (
  id                 bigint generated always as identity primary key,
  provider           text not null check (provider in ('nowpayments', 'freemius')),
  reversal_ref       text not null,
  commission_id      bigint not null,                          -- no FK
  kind               text not null check (kind in ('refund', 'chargeback', 'void')),
  refund_base_minor  bigint not null default 0 check (refund_base_minor >= 0),
  amount_minor       bigint not null check (amount_minor >= 0),
  outcome            text not null check (outcome in ('reversed', 'nothing_left')),
  created_at         timestamptz not null default now(),
  constraint referral_reversals_ref_key unique (provider, reversal_ref, commission_id)
);

create table if not exists public.balance_ledger (
  id             bigint generated always as identity primary key,
  user_id        uuid not null,                                -- no FK: kept for accounting
  kind           text not null check (kind in ('commission', 'commission_reversal', 'withdrawal', 'withdrawal_return',
                                               'withdrawal_correction', 'plan_purchase')),
  amount_minor   bigint not null check (amount_minor <> 0),
  available_at   timestamptz not null,
  ref            text not null,
  commission_id  bigint,
  reversal_id    bigint,
  withdrawal_id  uuid,
  created_at     timestamptz not null default now(),
  constraint balance_ledger_sign_check check ((kind in ('commission', 'withdrawal_return')) = (amount_minor > 0)),
  constraint balance_ledger_ref_key unique (kind, ref)
);
create index if not exists balance_ledger_user_idx on public.balance_ledger (user_id, created_at desc);
create index if not exists balance_ledger_available_idx on public.balance_ledger (user_id, available_at);

create table if not exists public.withdrawal_requests (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null,                                -- no FK: kept for accounting
  amount_minor   bigint not null check (amount_minor >= 1000),
  network        text not null check (network in ('tron_usdt', 'bsc_usdt', 'base_usdc', 'sol_usdt', 'eth_usdt')),
  address        text not null,
  address_key    text not null,
  hold_key       text not null,
  status         text not null default 'pending' check (status in ('pending', 'processing', 'paid', 'rejected', 'canceled')),
  first_address  boolean not null,
  hold_until     timestamptz not null,
  created_at     timestamptz not null default now(),
  started_at     timestamptz,
  started_by     uuid,
  decided_at     timestamptz,
  decided_by     uuid,
  tx_hash        text,
  tx_key         text,
  reject_reason  text check (char_length(reject_reason) <= 500),
  constraint withdrawal_requests_paid_check check ((status = 'paid') = (tx_hash is not null and tx_key is not null)),
  constraint withdrawal_requests_processing_check check (status <> 'processing' or started_at is not null),
  constraint withdrawal_requests_rejected_check check (status <> 'rejected' or reject_reason is not null)
);
create unique index if not exists withdrawal_requests_open_key on public.withdrawal_requests (user_id) where status in ('pending', 'processing');
create unique index if not exists withdrawal_requests_tx_key on public.withdrawal_requests (tx_key) where tx_key is not null;
create index if not exists withdrawal_requests_address_idx on public.withdrawal_requests (address_key);
create index if not exists withdrawal_requests_hold_idx on public.withdrawal_requests (hold_key) where status = 'paid';
create index if not exists withdrawal_requests_status_idx on public.withdrawal_requests (status, created_at);
create index if not exists withdrawal_requests_user_idx on public.withdrawal_requests (user_id, created_at desc);

create table if not exists public.withdrawal_events (
  id             bigint generated always as identity primary key,
  withdrawal_id  uuid,
  user_id        uuid,
  admin_id       uuid,
  action         text not null check (action in ('requested', 'canceled', 'started', 'released', 'paid', 'rejected', 'corrected')),
  amount_minor   bigint,
  network        text,
  tx_hash        text,
  reason         text,
  created_at     timestamptz not null default now()
);
create index if not exists withdrawal_events_withdrawal_idx on public.withdrawal_events (withdrawal_id, id);

-- paused_unused: the unused bonus length banked while a lifetime plan or lifetime gift covers the account (the
-- segment is then empty, starts_at = expires_at, so wall-clock time never uses it up); null when not paused.
create table if not exists public.premium_extensions (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  starts_at      timestamptz not null,
  expires_at     timestamptz not null,
  paused_unused  interval,
  updated_at     timestamptz not null default now(),
  constraint premium_extensions_range_check check (expires_at >= starts_at),
  constraint premium_extensions_paused_check check (paused_unused is null or paused_unused >= interval '0')
);

create table if not exists public.premium_extension_events (
  id               bigint generated always as identity primary key,
  user_id          uuid,
  source           text not null check (source in ('referral_reward', 'balance_purchase', 'clawback', 'rebase')),
  days             integer,
  prev_starts_at   timestamptz,
  prev_expires_at  timestamptz,
  new_starts_at    timestamptz,
  new_expires_at   timestamptz,
  base_end         timestamptz,
  cause            text,
  ref              text,
  created_at       timestamptz not null default now()
);
create unique index if not exists premium_extension_events_ref_key on public.premium_extension_events (source, ref)
  where ref is not null and source <> 'rebase';
create index if not exists premium_extension_events_user_idx on public.premium_extension_events (user_id, created_at desc);

create table if not exists public.referral_issues (
  id          bigint generated always as identity primary key,
  context     text,
  ref         text,
  sqlstate    text,
  message     text,
  created_at  timestamptz not null default now()
);

-- RLS everywhere; browser roles read nothing except their own premium_extensions row. Writes go through the
-- SECURITY DEFINER functions below; the service role (admin pages) may only read.
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_events enable row level security;
alter table public.referral_commissions enable row level security;
alter table public.referral_reversals enable row level security;
alter table public.balance_ledger enable row level security;
alter table public.withdrawal_requests enable row level security;
alter table public.withdrawal_events enable row level security;
alter table public.premium_extensions enable row level security;
alter table public.premium_extension_events enable row level security;
alter table public.referral_issues enable row level security;
revoke all on public.referral_codes, public.referrals, public.referral_events, public.referral_commissions,
  public.referral_reversals, public.balance_ledger, public.withdrawal_requests, public.withdrawal_events,
  public.premium_extensions, public.premium_extension_events, public.referral_issues
  from anon, authenticated, service_role;
grant select on public.referral_codes, public.referrals, public.referral_events, public.referral_commissions,
  public.referral_reversals, public.balance_ledger, public.withdrawal_requests, public.withdrawal_events,
  public.premium_extensions, public.premium_extension_events, public.referral_issues
  to service_role;
grant select (user_id, starts_at, expires_at, updated_at) on public.premium_extensions to authenticated;
drop policy if exists premium_extensions_select_own on public.premium_extensions;
create policy premium_extensions_select_own on public.premium_extensions
  for select to authenticated using (user_id = (select auth.uid()));

-- Append-only history (same trigger function as the gift and admin audit logs).
drop trigger if exists referral_events_append_only on public.referral_events;
create trigger referral_events_append_only before update or delete on public.referral_events
  for each row execute function public.premium_gift_events_append_only();
drop trigger if exists referral_reversals_append_only on public.referral_reversals;
create trigger referral_reversals_append_only before update or delete on public.referral_reversals
  for each row execute function public.premium_gift_events_append_only();
drop trigger if exists balance_ledger_append_only on public.balance_ledger;
create trigger balance_ledger_append_only before update or delete on public.balance_ledger
  for each row execute function public.premium_gift_events_append_only();
drop trigger if exists withdrawal_events_append_only on public.withdrawal_events;
create trigger withdrawal_events_append_only before update or delete on public.withdrawal_events
  for each row execute function public.premium_gift_events_append_only();
drop trigger if exists premium_extension_events_append_only on public.premium_extension_events;
create trigger premium_extension_events_append_only before update or delete on public.premium_extension_events
  for each row execute function public.premium_gift_events_append_only();
drop trigger if exists referral_issues_append_only on public.referral_issues;
create trigger referral_issues_append_only before update or delete on public.referral_issues
  for each row execute function public.premium_gift_events_append_only();

-- ================================================================ 2. helpers (4.3)
-- The numbers of the program (section 2). src/config/referrals.ts mirrors them; tests/referrals-db.test.ts checks.
create or replace function public.referral_settings()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'reward_days', 7,
    'cap_days', 90,
    'friend_trial_days', 21,
    'commission_bps', 1000,
    'commission_months', 12,
    'pending_days', 14,
    'attach_window_days', 7,
    'min_withdrawal_minor', 1000,
    'new_address_hold_hours', 24,
    'networks', jsonb_build_array('tron_usdt', 'bsc_usdt', 'base_usdc', 'sol_usdt', 'eth_usdt'),
    'plans', jsonb_build_object('PRO_MONTHLY', 30, 'PRO_YEARLY', 365)
  )
$$;

create or replace function public.referral_normalize_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when v ~ '^[A-Z0-9]{4,16}$' then v end
    from (select upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')) as v) s
$$;

-- The single SQL source of the reserved lists (src/config/referrals.ts RESERVED_REFERRAL_NAMES and
-- RESERVED_REFERRAL_SUBSTRINGS mirror it exactly; the DB test compares both directions).
create or replace function public.referral_reserved_names()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'exact', jsonb_build_array(
      -- staff and system words
      'ADMIN', 'ADMINISTRATOR', 'SUPPORT', 'HELP', 'HELPDESK', 'STAFF', 'TEAM', 'OFFICIAL', 'MODERATOR', 'SYSTEM',
      'ROOT', 'OWNER', 'FOUNDER', 'BILLING', 'PAYMENT', 'PAYMENTS', 'PAYOUT', 'REFUND', 'SECURITY', 'ABUSE',
      'CONTACT', 'INFO', 'SALES', 'PRESS', 'NEWS', 'TEST', 'NULL', 'UNDEFINED', 'PREMIUM', 'TRIAL', 'FREE',
      -- brands
      'TWITTER', 'XCOM', 'XCORP', 'ELONMUSK', 'CHROME', 'GOOGLE', 'FREEMIUS', 'NOWPAYMENTS',
      -- directories, launch sites and other referrers that add their own ?ref=<site> source tag to outbound links
      -- (src/data/badges.ts, docs/BACKLINKS.md section 3, live listings). Adding a listing adds its tag here and in TS.
      'PRODUCTHUNT', 'TOOLFOUND', 'ALTERNATIVETO', 'SAASHUB', 'BETALIST', 'UNEED', 'MICROLAUNCH', 'FAZIER', 'PEERLIST',
      'INDIEHACKERS', 'SIDEPROJECTORS', 'LAUNCHINGNEXT', 'CRUNCHBASE', 'CAPTERRA', 'TAAFT', 'FUTURETOOLS', 'TOOLIFY',
      'FUTUREPEDIA', 'HACKERNEWS', 'REDDIT', 'NEWSLETTER'),
    'substrings', jsonb_build_array('GROWX', 'XFOLLOW')
  )
$$;

-- Exact reserved name, reserved substring, offensive substring, or the shape of an automatic code.
create or replace function public.referral_code_blocked(p_code text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select v is null
      or v = ''
      or (public.referral_reserved_names() -> 'exact') ? v
      or exists (select 1 from jsonb_array_elements_text(public.referral_reserved_names() -> 'substrings') s
                  where position(s in v) > 0)
      or exists (select 1 from unnest(array['FUCK', 'SHIT', 'CUNT', 'NIGGER', 'NIGGA', 'FAGGOT', 'BITCH', 'WHORE',
                                             'SLUT', 'PORN', 'NAZI', 'HITLER', 'PUSSY', 'ASSHOLE', 'RETARD', 'RAPIST',
                                             'PEDO', 'MOLEST', 'KKK', 'SEXCAM']) o
                  where position(o in v) > 0)
      or v ~ '^GX[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$'
    from (select upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')) as v) s
$$;

-- Lower case, googlemail.com read as gmail.com, +tag removed, dots removed for gmail.com.
create or replace function public.referral_email_key(p_email text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := lower(btrim(p_email));
  v_local text;
  v_domain text;
begin
  if v is null or position('@' in v) = 0 then
    return null;
  end if;
  v_local := substring(v from '^(.*)@[^@]*$');
  v_domain := substring(v from '@([^@]*)$');
  if v_domain = 'googlemail.com' then
    v_domain := 'gmail.com';
  end if;
  v_local := split_part(v_local, '+', 1);
  if v_domain = 'gmail.com' then
    v_local := replace(v_local, '.', '');
  end if;
  return v_local || '@' || v_domain;
end;
$$;

-- One-way token of an account signed in on a browser (the gx_seen cookie). TS seenToken() must match.
create or replace function public.referral_seen_token(p_user uuid)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(encode(sha256(convert_to('growx-seen:' || p_user::text, 'UTF8')), 'hex'), 16)
$$;

create or replace function public.referral_log_issue(p_context text, p_ref text, p_sqlstate text, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.referral_issues (context, ref, sqlstate, message)
  values (left(p_context, 100), left(p_ref, 200), left(p_sqlstate, 10), left(p_message, 500));
exception when others then
  null;   -- logging never breaks the caller
end;
$$;

-- The account's automatic code (GX + 4 characters), created when missing. Never raises.
create or replace function public.referral_ensure_code(p_user uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alpha constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_code text;
  v_try integer := 0;
begin
  if p_user is null then
    return null;
  end if;
  select code into v_code from public.referral_codes where user_id = p_user and kind = 'auto';
  if v_code is not null then
    return v_code;
  end if;
  while v_try < 200 loop
    v_try := v_try + 1;
    v_code := 'GX';
    for i in 1..4 loop
      v_code := v_code || substr(v_alpha, 1 + floor(random() * length(v_alpha))::integer, 1);
    end loop;
    insert into public.referral_codes (code, user_id, kind) values (v_code, p_user, 'auto')
    on conflict do nothing;
    -- Ours (just inserted, or a concurrent call of the same user won), else the code was taken: try another.
    select code into v_code from public.referral_codes where user_id = p_user and kind = 'auto';
    if v_code is not null then
      return v_code;
    end if;
  end loop;
  perform public.referral_log_issue('ensure_code', p_user::text, null, 'no free automatic code after 200 tries');
  return null;
exception when others then
  perform public.referral_log_issue('ensure_code', p_user::text, sqlstate, sqlerrm);
  return null;
end;
$$;

-- Compared with clock_timestamp(), not now(): a caller that waited for the referral lock has an older now() than the
-- debit (available_at = its writer's now()) the previous lock holder just committed, which must count at once.
create or replace function public.referral_balance_of(p_user uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_pending bigint;
  v_available bigint;
  v_next timestamptz;
begin
  select coalesce(sum(amount_minor) filter (where available_at > v_now), 0)::bigint,
         coalesce(sum(amount_minor) filter (where available_at <= v_now), 0)::bigint,
         min(available_at) filter (where available_at > v_now)
    into v_pending, v_available, v_next
    from public.balance_ledger where user_id = p_user;
  return jsonb_build_object('pending_minor', v_pending, 'available_minor', v_available, 'next_available_at', v_next);
end;
$$;

-- Fraud signals shown beside a referrer on the admin lists (never to users).
create or replace function public.referral_referrer_flags(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_flags jsonb := '[]'::jsonb;
  v_created timestamptz;
  v_day date;
  v_count integer;
  v_verified integer;
  v_inactive integer;
  v_available bigint;
  v_banned timestamptz;
begin
  select created_at into v_created from public.profiles where id = p_user;
  if v_created is not null and v_created > now() - interval '30 days' then
    v_flags := v_flags || jsonb_build_array(jsonb_build_object('code', 'new_account',
      'detail', 'Account created ' || to_char(v_created at time zone 'UTC', 'YYYY-MM-DD')));
  end if;

  select d, n into v_day, v_count
    from (select (created_at at time zone 'UTC')::date as d, count(*)::integer as n
            from public.referrals where referrer_id = p_user group by 1) x
   order by n desc, d desc limit 1;
  if coalesce(v_count, 0) >= 5 then
    v_flags := v_flags || jsonb_build_array(jsonb_build_object('code', 'burst',
      'detail', v_count || ' referrals attached on ' || to_char(v_day, 'YYYY-MM-DD')));
  end if;

  select count(*)::integer,
         count(*) filter (where coalesce(greatest(uc.last_seen_at, u.last_sign_in_at), '-infinity'::timestamptz)
                                <= r.verified_at + interval '2 days')::integer
    into v_verified, v_inactive
    from public.referrals r
    left join public.user_countries uc on uc.user_id = r.referred_user_id
    left join auth.users u on u.id = r.referred_user_id
   where r.referrer_id = p_user and r.status = 'verified' and r.verified_at < now() - interval '7 days';
  if v_verified >= 3 and v_inactive * 2 >= v_verified then
    v_flags := v_flags || jsonb_build_array(jsonb_build_object('code', 'inactive_friends',
      'detail', v_inactive || ' of ' || v_verified || ' verified friends not seen 2 days after verifying'));
  end if;

  v_available := (public.referral_balance_of(p_user) ->> 'available_minor')::bigint;
  if v_available < 0 then
    v_flags := v_flags || jsonb_build_array(jsonb_build_object('code', 'negative_balance',
      'detail', 'Available balance ' || v_available || ' cents'));
  end if;

  select banned_until into v_banned from auth.users where id = p_user;
  if v_banned is not null and v_banned > now() then
    v_flags := v_flags || jsonb_build_array(jsonb_build_object('code', 'suspended',
      'detail', 'Suspended until ' || to_char(v_banned at time zone 'UTC', 'YYYY-MM-DD')));
  end if;
  return v_flags;
end;
$$;

-- ================================================================ 3. bonus days (4.4)
-- Coverage end WITHOUT bonus days: 'infinity' for lifetime, else the latest end of an active trial, a running
-- monthly/yearly subscription or a started gift; null when nothing covers. Never reads premium_extensions.
create or replace function public.premium_base_end(p_user uuid)
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.subscriptions
              where user_id = p_user and plan = 'PRO_LIFETIME' and status = 'active' and access_revoked_at is null)
     or exists (select 1 from public.premium_gifts
                 where user_id = p_user and status = 'active' and expires_at is null and starts_at <= now()) then
    return 'infinity'::timestamptz;
  end if;
  return greatest(
    (select max(expires_at) from public.trials
      where user_id = p_user and status = 'active' and started_at <= now() and expires_at > now()),
    (select max(current_period_end) from public.subscriptions
      where user_id = p_user and status = 'active' and access_revoked_at is null
        and plan in ('PRO_MONTHLY', 'PRO_YEARLY') and current_period_end > now()),
    (select max(expires_at) from public.premium_gifts
      where user_id = p_user and status = 'active' and starts_at <= now() and expires_at > now()));
end;
$$;

-- Adds p_days of bonus days after the current coverage (with the unused bonus kept). Idempotent per (source, ref).
-- Returns the new end, or null for lifetime accounts (nothing written).
create or replace function public.premium_extend(p_user uuid, p_days integer, p_source text, p_ref text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prev timestamptz;
  v_row public.premium_extensions;
  v_base timestamptz;
  v_unused interval := interval '0';
  v_start timestamptz;
  v_end timestamptz;
begin
  if p_days is null or p_days < 1 or p_source not in ('referral_reward', 'balance_purchase') then
    raise exception 'invalid_extension' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || p_user::text, 0));
  if p_ref is not null then
    select new_expires_at into v_prev from public.premium_extension_events where source = p_source and ref = p_ref;
    if found then
      return v_prev;
    end if;
  end if;
  v_base := public.premium_base_end(p_user);
  if v_base = 'infinity'::timestamptz then
    return null;
  end if;
  select * into v_row from public.premium_extensions where user_id = p_user for update;
  if found then
    -- a pause left behind (its restore failed) is the true unused length, not the empty segment
    v_unused := coalesce(v_row.paused_unused, greatest(v_row.expires_at - greatest(v_row.starts_at, now()), interval '0'));
  end if;
  v_start := greatest(now(), coalesce(v_base, now()));
  v_end := v_start + v_unused + make_interval(days => p_days);
  insert into public.premium_extensions (user_id, starts_at, expires_at, paused_unused, updated_at)
  values (p_user, v_start, v_end, null, now())
  on conflict (user_id) do update set starts_at = excluded.starts_at, expires_at = excluded.expires_at, paused_unused = null,
                                      updated_at = now();
  insert into public.premium_extension_events (user_id, source, days, prev_starts_at, prev_expires_at, new_starts_at,
                                               new_expires_at, base_end, ref)
  values (p_user, p_source, p_days, v_row.starts_at, v_row.expires_at, v_start, v_end, v_base, p_ref);
  return v_end;
end;
$$;

-- Moves the unused bonus behind the current coverage (refunds, revocations, renewals, new periods, gifts).
-- Under lifetime coverage the unused length is paused (banked in paused_unused, the segment emptied) once; when the
-- coverage is finite again the banked length is placed after it, so a lifetime refund, chargeback or gift revocation
-- brings every unused day back however long the lifetime lasted. Both steps write a 'rebase' event.
create or replace function public.premium_extension_rebase(p_user uuid, p_cause text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.premium_extensions;
  v_base timestamptz;
  v_unused interval;
  v_start timestamptz;
  v_end timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || p_user::text, 0));
  select * into v_row from public.premium_extensions where user_id = p_user for update;
  if not found then
    return;
  end if;
  v_base := public.premium_base_end(p_user);
  if v_base = 'infinity'::timestamptz then
    if v_row.paused_unused is not null then
      return;   -- already paused: keep the length banked when lifetime began
    end if;
    v_unused := greatest(v_row.expires_at - greatest(v_row.starts_at, now()), interval '0');
    if v_unused = interval '0' then
      return;   -- nothing left to keep
    end if;
    update public.premium_extensions set starts_at = now(), expires_at = now(), paused_unused = v_unused, updated_at = now()
     where user_id = p_user;
    insert into public.premium_extension_events (user_id, source, days, prev_starts_at, prev_expires_at, new_starts_at,
                                                 new_expires_at, base_end, cause)
    values (p_user, 'rebase', null, v_row.starts_at, v_row.expires_at, now(), now(), v_base, p_cause || ':paused');
    return;
  end if;
  if v_row.paused_unused is not null then
    -- coverage is finite again: the banked length goes after it (cleared even when nothing is left)
    v_unused := v_row.paused_unused;
    v_start := greatest(now(), coalesce(v_base, now()));
    v_end := v_start + v_unused;
    update public.premium_extensions set starts_at = v_start, expires_at = v_end, paused_unused = null, updated_at = now()
     where user_id = p_user;
    insert into public.premium_extension_events (user_id, source, days, prev_starts_at, prev_expires_at, new_starts_at,
                                                 new_expires_at, base_end, cause)
    values (p_user, 'rebase', null, v_row.starts_at, v_row.starts_at + v_unused, v_start, v_end, v_base,
            p_cause || ':resumed');
    return;
  end if;
  v_unused := greatest(v_row.expires_at - greatest(v_row.starts_at, now()), interval '0');
  if v_unused = interval '0' then
    return;
  end if;
  v_start := greatest(now(), coalesce(v_base, now()));
  v_end := v_start + v_unused;
  if v_end = v_row.expires_at and v_start = greatest(v_row.starts_at, now()) then
    return;
  end if;
  update public.premium_extensions set starts_at = v_start, expires_at = v_end, updated_at = now()
   where user_id = p_user;
  insert into public.premium_extension_events (user_id, source, days, prev_starts_at, prev_expires_at, new_starts_at,
                                               new_expires_at, base_end, cause)
  values (p_user, 'rebase', null, v_row.starts_at, v_row.expires_at, v_start, v_end, v_base, p_cause);
end;
$$;

-- Removes up to p_days of whatever bonus remains (never into the past), from the paused length while lifetime covers.
-- Returns the days removed (2 decimals). For a paused row the event records the banked length as if placed at the
-- pause point (prev = starts_at + banked, new = starts_at + what is left), so a replay returns the same number.
create or replace function public.premium_clawback(p_user uuid, p_days integer, p_ref text)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prev public.premium_extension_events;
  v_row public.premium_extensions;
  v_base timestamptz;
  v_remove interval := interval '0';
  v_end timestamptz;
begin
  if p_days is null or p_days < 0 then
    raise exception 'invalid_extension' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || p_user::text, 0));
  if p_ref is not null then
    select * into v_prev from public.premium_extension_events where source = 'clawback' and ref = p_ref;
    if found then
      return round((extract(epoch from coalesce(v_prev.prev_expires_at - v_prev.new_expires_at, interval '0')) / 86400)::numeric, 2);
    end if;
  end if;
  v_base := public.premium_base_end(p_user);
  select * into v_row from public.premium_extensions where user_id = p_user for update;
  if found and v_row.paused_unused is not null then
    v_remove := least(v_row.paused_unused, make_interval(days => p_days));
    update public.premium_extensions set paused_unused = paused_unused - v_remove, updated_at = now() where user_id = p_user;
    insert into public.premium_extension_events (user_id, source, days, prev_starts_at, prev_expires_at, new_starts_at,
                                                 new_expires_at, base_end, ref, cause)
    values (p_user, 'clawback', -p_days, v_row.starts_at, v_row.starts_at + v_row.paused_unused, v_row.starts_at,
            v_row.starts_at + v_row.paused_unused - v_remove, v_base, p_ref, 'paused');
    return round((extract(epoch from v_remove) / 86400)::numeric, 2);
  elsif found then
    v_remove := least(greatest(v_row.expires_at - greatest(v_row.starts_at, now()), interval '0'), make_interval(days => p_days));
    v_end := greatest(v_row.expires_at - v_remove, least(greatest(v_row.starts_at, now()), v_row.expires_at));
    v_remove := v_row.expires_at - v_end;
    if v_remove > interval '0' then
      update public.premium_extensions set expires_at = v_end, updated_at = now() where user_id = p_user;
    end if;
  end if;
  insert into public.premium_extension_events (user_id, source, days, prev_starts_at, prev_expires_at, new_starts_at,
                                               new_expires_at, base_end, ref)
  values (p_user, 'clawback', -p_days, v_row.starts_at, v_row.expires_at, v_row.starts_at, coalesce(v_end, v_row.expires_at),
          v_base, p_ref);
  return round((extract(epoch from v_remove) / 86400)::numeric, 2);
end;
$$;

create or replace function public.premium_extension_rebase_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform public.premium_extension_rebase(new.user_id, tg_table_name || ':' || tg_op);
  exception when others then
    perform public.referral_log_issue('rebase:' || tg_table_name, new.user_id::text, sqlstate, sqlerrm);
  end;
  return null;
end;
$$;

drop trigger if exists subscriptions_premium_rebase on public.subscriptions;
create trigger subscriptions_premium_rebase
  after insert or update of status, plan, current_period_end, access_revoked_at on public.subscriptions
  for each row execute function public.premium_extension_rebase_trigger();
drop trigger if exists trials_premium_rebase on public.trials;
create trigger trials_premium_rebase
  after insert or update of status, expires_at on public.trials
  for each row execute function public.premium_extension_rebase_trigger();
drop trigger if exists premium_gifts_premium_rebase on public.premium_gifts;
create trigger premium_gifts_premium_rebase
  after insert or update of status, starts_at, expires_at on public.premium_gifts
  for each row execute function public.premium_extension_rebase_trigger();

-- ================================================================ 4. attach (4.5)
-- Attaches p_user to the owner of p_code. Returns the status (text). Inserting a referrals row happens under the
-- pair lock; it changes no money.
create or replace function public.referral_attach(p_user uuid, p_code text, p_device text[], p_source text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := public.referral_normalize_code(p_code);
  v_owner uuid;
  v_created timestamptz;
  v_window integer := (public.referral_settings() ->> 'attach_window_days')::integer;
  v_user_email text;
  v_owner_email text;
begin
  if p_source not in ('signup', 'late') then
    raise exception 'invalid_source' using errcode = '22023';
  end if;
  if v_code is null then
    return 'invalid_code';
  end if;
  select c.user_id, p.email into v_owner, v_owner_email
    from public.referral_codes c
    join public.profiles p on p.id = c.user_id
   where c.code = v_code and (c.kind = 'auto' or not public.referral_code_blocked(c.code));
  if v_owner is null then
    return 'not_found';
  end if;
  if v_owner = p_user then
    return 'self';
  end if;
  select created_at, email into v_created, v_user_email from public.profiles where id = p_user;
  if v_created is null or v_created < now() - make_interval(days => v_window) then
    return 'not_new';
  end if;
  if exists (select 1 from public.referrals where referred_user_id = p_user) then
    return 'already_referred';
  end if;
  if public.referral_email_key(v_user_email) is not null
     and public.referral_email_key(v_user_email) = public.referral_email_key(v_owner_email) then
    return 'same_email';
  end if;
  if public.referral_seen_token(v_owner) = any (coalesce(p_device, '{}'::text[])) then
    return 'same_device';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'growx.referral_pair:' || least(p_user, v_owner)::text || ':' || greatest(p_user, v_owner)::text, 0));
  if exists (select 1 from public.referrals where referred_user_id = p_user) then
    return 'already_referred';
  end if;
  if exists (select 1 from public.referrals where referred_user_id = v_owner and referrer_id = p_user) then
    return 'cycle';
  end if;
  insert into public.referrals (referred_user_id, referrer_id, code, source)
  values (p_user, v_owner, v_code, p_source);
  insert into public.referral_events (referred_user_id, referrer_id, action, detail)
  values (p_user, v_owner, 'attached', jsonb_build_object('code', v_code, 'source', p_source));
  return 'attached';
exception when unique_violation then
  return 'already_referred';
end;
$$;

create or replace function public.referral_lookup(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_code text := public.referral_normalize_code(p_code);
begin
  if v_code is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  if exists (select 1 from public.referral_codes c join public.profiles p on p.id = c.user_id
              where c.code = v_code and (c.kind = 'auto' or not public.referral_code_blocked(c.code))) then
    return jsonb_build_object('status', 'ok', 'code', v_code);
  end if;
  return jsonb_build_object('status', 'not_found');
end;
$$;

-- start_account_trial (20261127185031_auto_trial.sql), SAME signature and body, plus the account's x_accounts lock
-- taken before the trial lock (lock order 4.2). register_x_account holds only x_accounts, and its bind trigger finds
-- no trial row while a trial insert is uncommitted; holding both here makes "start a trial" and "link an X account"
-- wait for each other, so a trial is either bound by the trigger or sees the committed binding. Advisory locks
-- re-enter, so callers that already hold x_accounts (referral_start_trial, referral_apply_code) are unaffected.
create or replace function public.start_account_trial(p_user uuid, p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_confirmed timestamptz;
  v_norm text;
  v_row public.trials;
begin
  if p_days is null or p_days < 1 or p_days > 60 then
    raise exception 'invalid_trial_days' using errcode = 'P0001';
  end if;
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'no_account');
  end if;
  select email_confirmed_at into v_confirmed from auth.users where id = p_user;
  if v_confirmed is null then
    return jsonb_build_object('status', 'email_not_verified');
  end if;

  -- One start at a time per account, serialized with X account linking (the unique constraint is the final word).
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.trial:' || p_user::text, 0));
  if exists (select 1 from public.trials where user_id = p_user) then
    return jsonb_build_object('status', 'already_used');
  end if;

  -- An account that already linked an X account (for example on the website) is bound to its first one now.
  select normalized_username into v_norm
    from public.x_account_bindings
   where user_id = p_user and status = 'active'
   order by created_at asc, id asc
   limit 1;
  if v_norm is not null and exists (select 1 from public.trials where x_username_normalized = v_norm) then
    return jsonb_build_object('status', 'x_account_trial_used');
  end if;

  insert into public.trials (user_id, x_username_normalized, started_at, expires_at, status)
  values (p_user, v_norm, now(), now() + make_interval(days => p_days), 'active')
  returning * into v_row;

  return jsonb_build_object('status', 'started', 'started_at', v_row.started_at, 'expires_at', v_row.expires_at,
                            'x_username', v_row.x_username_normalized);
exception when unique_violation then
  -- a concurrent start won the race (or the username was bound a moment ago): nothing was created here
  return jsonb_build_object('status', 'already_used');
end;
$$;

-- First activation with a code: attaches only when the trial will start, then starts it (longer when attached).
create or replace function public.referral_start_trial(p_user uuid, p_days integer, p_referral_days integer, p_code text,
                                                       p_device text[] default '{}'::text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_confirmed timestamptz;
  v_norm text;
  v_ref text;
begin
  if p_days is null or p_days < 1 or p_days > 60 or p_referral_days is null or p_referral_days < 1 or p_referral_days > 60 then
    raise exception 'invalid_trial_days' using errcode = 'P0001';
  end if;
  -- x_accounts before trial (4.2): the binding pre-check below and start_account_trial must see a binding that a
  -- concurrent register_x_account commits, and that call's bind trigger must see the trial this call inserts.
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || coalesce(p_user::text, ''), 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.trial:' || coalesce(p_user::text, ''), 0));
  if exists (select 1 from public.trials where user_id = p_user) then
    return jsonb_build_object('status', 'already_used', 'referral', 'not_new');
  end if;
  -- start_account_trial's other refusals, BEFORE attaching (a code never sticks to an account whose trial won't start)
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'no_account', 'referral', 'skipped');
  end if;
  select email_confirmed_at into v_confirmed from auth.users where id = p_user;
  if v_confirmed is null then
    return jsonb_build_object('status', 'email_not_verified', 'referral', 'skipped');
  end if;
  select normalized_username into v_norm from public.x_account_bindings
   where user_id = p_user and status = 'active' order by created_at asc, id asc limit 1;
  if v_norm is not null and exists (select 1 from public.trials where x_username_normalized = v_norm) then
    return jsonb_build_object('status', 'x_account_trial_used', 'referral', 'skipped');
  end if;

  if exists (select 1 from public.referrals where referred_user_id = p_user and status in ('pending', 'verified')) then
    v_ref := 'attached';    -- attached earlier by late entry while the trial could not start
  elsif coalesce(btrim(p_code), '') = '' then
    v_ref := 'skipped';
  else
    begin
      v_ref := public.referral_attach(p_user, p_code, p_device, 'signup');
    exception when others then
      perform public.referral_log_issue('start_trial', p_user::text, sqlstate, sqlerrm);
      v_ref := 'error';
    end;
  end if;

  return public.start_account_trial(p_user, case when v_ref = 'attached' then p_referral_days else p_days end)
         || jsonb_build_object('referral', v_ref);
end;
$$;

-- Late entry on the dashboard (within attach_window_days of signing up, before any X account).
create or replace function public.referral_apply_code(p_user uuid, p_code text, p_device text[] default '{}'::text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_created timestamptz;
  v_days integer := (public.referral_settings() ->> 'friend_trial_days')::integer;
  v_status text;
  v_trial public.trials;
  v_exp timestamptz;
  v_res jsonb;
begin
  if p_user is null then
    return jsonb_build_object('status', 'no_account');
  end if;
  select created_at into v_created from public.profiles where id = p_user;
  if v_created is null then
    return jsonb_build_object('status', 'no_account');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.trial:' || p_user::text, 0));
  if exists (select 1 from public.x_account_bindings where user_id = p_user)
     or exists (select 1 from public.x_account_binding_events where user_id = p_user and action = 'linked') then
    return jsonb_build_object('status', 'has_x_account');
  end if;

  -- the account-age rule lives in referral_attach (not_new), reported here as too_late
  v_status := public.referral_attach(p_user, p_code, p_device, 'late');
  if v_status = 'not_new' then
    return jsonb_build_object('status', 'too_late');
  elsif v_status <> 'attached' then
    return jsonb_build_object('status', v_status);
  end if;

  if public.premium_base_end(p_user) = 'infinity'::timestamptz then
    return jsonb_build_object('status', 'attached', 'trial_expires_at', null, 'lifetime', true);
  end if;
  select * into v_trial from public.trials where user_id = p_user for update;
  if found then
    if v_trial.status = 'active' then
      -- last statement: the trial write fires the rebase trigger (referral lock of this user)
      update public.trials set expires_at = greatest(expires_at, started_at + make_interval(days => v_days))
       where id = v_trial.id returning expires_at into v_exp;
    end if;
  else
    v_res := public.start_account_trial(p_user, v_days);
    if v_res ->> 'status' = 'started' then
      v_exp := (v_res ->> 'expires_at')::timestamptz;
    end if;
  end if;
  return jsonb_build_object('status', 'attached', 'trial_expires_at', v_exp, 'lifetime', false);
end;
$$;

-- One custom code per account, once. The automatic code keeps working.
create or replace function public.referral_set_code(p_user uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := public.referral_normalize_code(p_code);
begin
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'no_account');
  end if;
  if v_code is null then
    return jsonb_build_object('status', 'invalid_code');
  end if;
  perform public.referral_ensure_code(p_user);
  if exists (select 1 from public.referral_codes where code = v_code and user_id = p_user) then
    return jsonb_build_object('status', 'same_code');
  end if;
  if exists (select 1 from public.referral_codes where user_id = p_user and kind = 'custom') then
    return jsonb_build_object('status', 'already_changed');
  end if;
  if public.referral_code_blocked(v_code) then
    return jsonb_build_object('status', 'blocked');
  end if;
  if exists (select 1 from public.referral_codes where code = v_code) then
    return jsonb_build_object('status', 'taken');
  end if;
  begin
    insert into public.referral_codes (code, user_id, kind) values (v_code, p_user, 'custom');
  exception when unique_violation then
    if exists (select 1 from public.referral_codes where user_id = p_user and kind = 'custom') then
      return jsonb_build_object('status', 'already_changed');
    end if;
    return jsonb_build_object('status', 'taken');
  end;
  return jsonb_build_object('status', 'changed', 'code', v_code);
end;
$$;

-- ================================================================ 5. commission (4.7)
-- p_charged_at is the purchase time (before_referral and the 12-month window are judged on it); the pending days run
-- from p_available_from when given (NOWPayments: the confirmation), else from the purchase time (never the future).
create or replace function public.referral_accrue(p_provider text, p_charge_ref text, p_payer uuid, p_payment_id uuid,
                                                  p_base_minor bigint, p_currency text, p_charged_at timestamptz,
                                                  p_available_from timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings jsonb := public.referral_settings();
  v_bps integer := (v_settings ->> 'commission_bps')::integer;
  v_commission bigint;
  v_referrer uuid;
  v_ref public.referrals;
  v_payer_created timestamptz;
  v_charged timestamptz := coalesce(p_charged_at, now());
  v_available timestamptz;
  v_id bigint;
begin
  if p_provider not in ('nowpayments', 'freemius') or coalesce(p_charge_ref, '') = '' then
    raise exception 'invalid_charge' using errcode = '22023';
  end if;
  if upper(coalesce(p_currency, '')) <> 'USD' then
    return jsonb_build_object('status', 'currency');
  end if;
  v_commission := floor(coalesce(p_base_minor, 0)::numeric * v_bps / 10000)::bigint;
  if coalesce(p_base_minor, 0) <= 0 or v_commission <= 0 then
    return jsonb_build_object('status', 'zero');
  end if;
  select referrer_id into v_referrer from public.referrals where referred_user_id = p_payer;
  if v_referrer is null then
    return jsonb_build_object('status', 'no_referral');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_referrer::text, 0));
  select * into v_ref from public.referrals where referred_user_id = p_payer for update;
  if not found then
    return jsonb_build_object('status', 'no_referral');
  end if;
  if v_ref.status not in ('pending', 'verified') or not exists (select 1 from public.profiles where id = v_ref.referrer_id) then
    return jsonb_build_object('status', 'not_eligible');
  end if;
  if v_charged < v_ref.created_at then
    return jsonb_build_object('status', 'before_referral');
  end if;
  select created_at into v_payer_created from public.profiles where id = p_payer;
  if v_charged >= v_payer_created + make_interval(months => (v_settings ->> 'commission_months')::integer) then
    return jsonb_build_object('status', 'outside_window');
  end if;
  if exists (select 1 from public.referral_commissions where provider = p_provider and charge_ref = p_charge_ref) then
    return jsonb_build_object('status', 'duplicate');
  end if;
  v_available := greatest(coalesce(p_available_from, least(v_charged, now()))
                          + make_interval(days => (v_settings ->> 'pending_days')::integer), now());
  insert into public.referral_commissions (referrer_id, referred_user_id, provider, charge_ref, payment_id, base_minor,
                                           commission_minor, charged_at, available_at)
  values (v_ref.referrer_id, p_payer, p_provider, p_charge_ref, p_payment_id, p_base_minor, v_commission, v_charged, v_available)
  on conflict (provider, charge_ref) do nothing
  returning id into v_id;
  if v_id is null then
    return jsonb_build_object('status', 'duplicate');
  end if;
  insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref, commission_id)
  values (v_ref.referrer_id, 'commission', v_commission, v_available, 'com:' || v_id, v_id);
  return jsonb_build_object('status', 'accrued', 'commission_id', v_id, 'commission_minor', v_commission);
end;
$$;

create or replace function public.referral_reverse(p_provider text, p_reversal_ref text, p_charge_ref text,
                                                   p_amount_minor bigint, p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_com public.referral_commissions;
  v_referrer uuid;
  v_refunded bigint;
  v_target bigint;
  v_delta bigint;
  v_rev_id bigint;
begin
  if p_kind is null or p_kind not in ('refund', 'chargeback', 'void') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  if coalesce(p_reversal_ref, '') = '' then
    raise exception 'invalid_reversal' using errcode = '22023';
  end if;
  select referrer_id into v_referrer from public.referral_commissions where provider = p_provider and charge_ref = p_charge_ref;
  if v_referrer is null then
    return jsonb_build_object('status', 'no_commission');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_referrer::text, 0));
  select * into v_com from public.referral_commissions where provider = p_provider and charge_ref = p_charge_ref for update;
  if exists (select 1 from public.referral_reversals
              where provider = p_provider and reversal_ref = p_reversal_ref and commission_id = v_com.id) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  v_refunded := v_com.refunded_base_minor;
  if p_kind = 'refund' then
    v_refunded := least(v_com.base_minor, v_com.refunded_base_minor + greatest(coalesce(p_amount_minor, 0), 0));
    v_target := case when v_refunded >= v_com.base_minor then v_com.commission_minor
                     else floor(v_com.commission_minor::numeric * v_refunded / v_com.base_minor)::bigint end;
    v_delta := greatest(v_target - v_com.reversed_minor, 0);
  else
    v_delta := v_com.commission_minor - v_com.reversed_minor;
  end if;

  insert into public.referral_reversals (provider, reversal_ref, commission_id, kind, refund_base_minor, amount_minor, outcome)
  values (p_provider, p_reversal_ref, v_com.id, p_kind, v_refunded - v_com.refunded_base_minor, v_delta,
          case when v_delta > 0 then 'reversed' else 'nothing_left' end)
  returning id into v_rev_id;
  update public.referral_commissions
     set refunded_base_minor = v_refunded, reversed_minor = reversed_minor + v_delta
   where id = v_com.id;
  if v_delta > 0 then
    insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref, commission_id, reversal_id)
    values (v_com.referrer_id, 'commission_reversal', -v_delta, greatest(v_com.available_at, now()), 'rev:' || v_rev_id,
            v_com.id, v_rev_id);
    return jsonb_build_object('status', 'reversed', 'amount_minor', v_delta);
  end if;
  return jsonb_build_object('status', 'nothing_left');
end;
$$;

-- Voids everything left of a friend's commission (rejection, admin cancellation). The caller holds the referrer's lock.
create or replace function public.referral_reverse_friend(p_referred uuid, p_ref text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_c record;
  v_r jsonb;
  v_total bigint := 0;
begin
  for v_c in select id, provider, charge_ref from public.referral_commissions where referred_user_id = p_referred order by id loop
    v_r := public.referral_reverse(v_c.provider, p_ref || ':' || v_c.id, v_c.charge_ref, 0, 'void');
    if v_r ->> 'status' = 'reversed' then
      v_total := v_total + (v_r ->> 'amount_minor')::bigint;
    end if;
  end loop;
  return v_total;
end;
$$;

-- NOWPayments: commission once, on the transition to succeeded, checked again at commit. The purchase time is when
-- the order was opened (or the payment first seen), so an invoice opened before a late-entry attach earns nothing
-- even when it confirms after it (1.6); the 14 pending days still run from the confirmation (now()).
create or replace function public.referral_payment_commission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay public.payments;
  v_order_status text;
  v_order_created timestamptz;
begin
  if tg_op = 'UPDATE' and old.status is not distinct from 'succeeded' then
    return null;
  end if;
  begin
    select * into v_pay from public.payments where id = new.id;
    if not found or v_pay.status <> 'succeeded' or v_pay.sandbox or v_pay.provider <> 'nowpayments' then
      return null;
    end if;
    if v_pay.order_id is not null then
      select status, created_at into v_order_status, v_order_created from public.checkout_orders where id = v_pay.order_id;
      if v_order_status = 'refund_required' then
        return null;
      end if;
    end if;
    perform public.referral_accrue('nowpayments', v_pay.provider_payment_id, v_pay.user_id, v_pay.id, v_pay.amount_minor,
                                   v_pay.currency, coalesce(least(v_order_created, v_pay.created_at), now()), now());
  exception when others then
    perform public.referral_log_issue('payment_commission', new.id::text, sqlstate, sqlerrm);
  end;
  return null;
end;
$$;

drop trigger if exists payments_referral_commission on public.payments;
create constraint trigger payments_referral_commission
  after insert or update of status on public.payments
  deferrable initially deferred
  for each row
  when (new.provider = 'nowpayments' and new.status = 'succeeded' and not new.sandbox)
  execute function public.referral_payment_commission();

create or replace function public.referral_adjustment_reversal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_charge text;
begin
  begin
    select provider_payment_id into v_charge from public.payments where id = new.payment_id;
    if v_charge is not null then
      perform public.referral_reverse('nowpayments', 'np:' || new.adjustment_id, v_charge, new.amount_minor, new.action);
    end if;
  exception when others then
    perform public.referral_log_issue('adjustment_reversal', new.adjustment_id, sqlstate, sqlerrm);
  end;
  return null;
end;
$$;

drop trigger if exists payment_adjustments_referral_reversal on public.payment_adjustments;
create trigger payment_adjustments_referral_reversal
  after insert on public.payment_adjustments
  for each row
  when (new.provider = 'nowpayments')
  execute function public.referral_adjustment_reversal();

-- Freemius: one call per Freemius payment of type 'payment' (live only), keyed fs:<payment id>.
-- unlinked | sandbox | refund_required (the license's order must be refunded) | referral_accrue's statuses.
create or replace function public.referral_freemius_charge(p_license text, p_charge_ref text, p_base_minor bigint,
                                                           p_currency text, p_charged_at timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay public.payments;
begin
  select * into v_pay from public.payments where provider = 'freemius' and provider_payment_id = p_license;
  if not found then
    return jsonb_build_object('status', 'unlinked');
  end if;
  if v_pay.sandbox then
    return jsonb_build_object('status', 'sandbox');
  end if;
  -- a sale GrowX must refund (for example an early bird bought after the spots were gone) earns nothing, as for crypto
  if v_pay.order_id is not null
     and exists (select 1 from public.checkout_orders where id = v_pay.order_id and status = 'refund_required') then
    return jsonb_build_object('status', 'refund_required');
  end if;
  return public.referral_accrue('freemius', p_charge_ref, v_pay.user_id, v_pay.id, p_base_minor, p_currency, p_charged_at);
end;
$$;

create or replace function public.referral_freemius_reversal(p_license text, p_reversal_ref text, p_charge_ref text,
                                                             p_amount_minor bigint, p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind is null or p_kind not in ('refund', 'chargeback') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  return public.referral_reverse('freemius', p_reversal_ref, p_charge_ref, p_amount_minor, p_kind);
end;
$$;

-- ================================================================ 6. verification (4.6)
create or replace function public.referral_verify(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings jsonb := public.referral_settings();
  v_ref public.referrals;
  v_confirmed timestamptz;
  v_binding uuid;
  v_norm text;
  v_used boolean;
  v_left integer;
  v_days integer := 0;
  v_note text;
  v_exp timestamptz;
begin
  select * into v_ref from public.referrals where referred_user_id = p_user;
  if not found then
    return jsonb_build_object('status', 'no_referral');
  elsif v_ref.status = 'verified' then
    return jsonb_build_object('status', 'already_verified');
  elsif v_ref.status in ('rejected', 'canceled') then
    return jsonb_build_object('status', v_ref.status);
  end if;

  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_user::text, 0));
  select email_confirmed_at into v_confirmed from auth.users where id = p_user;
  if v_confirmed is null then
    return jsonb_build_object('status', 'email_not_verified');
  end if;
  select id, normalized_username into v_binding, v_norm from public.x_account_bindings
   where user_id = p_user and linked_by = 'self' order by created_at asc, id asc limit 1;
  if v_binding is null then
    return jsonb_build_object('status', 'waiting');
  end if;
  v_used := exists (select 1 from public.x_account_binding_events
                     where normalized_username = v_norm and action = 'linked' and user_id is distinct from p_user)
         or exists (select 1 from public.trials where x_username_normalized = v_norm and user_id <> p_user);

  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_ref.referrer_id::text, 0));
  select * into v_ref from public.referrals where referred_user_id = p_user for update;
  if not found then
    return jsonb_build_object('status', 'no_referral');
  elsif v_ref.status = 'verified' then
    return jsonb_build_object('status', 'already_verified');
  elsif v_ref.status <> 'pending' then
    return jsonb_build_object('status', v_ref.status);
  end if;

  if v_used then
    update public.referrals set status = 'rejected', status_reason = 'x_account_used_before', decided_at = now()
     where referred_user_id = p_user;
    insert into public.referral_events (referred_user_id, referrer_id, action, detail)
    values (p_user, v_ref.referrer_id, 'rejected', jsonb_build_object('reason', 'x_account_used_before', 'binding_id', v_binding));
    perform public.referral_reverse_friend(p_user, 'reject:' || p_user::text);
    return jsonb_build_object('status', 'rejected');
  end if;

  if not exists (select 1 from public.profiles where id = v_ref.referrer_id) then
    v_note := 'referrer_deleted';
  elsif public.premium_base_end(v_ref.referrer_id) = 'infinity'::timestamptz then
    v_note := 'lifetime';
  else
    v_left := (v_settings ->> 'cap_days')::integer - coalesce((select sum(days) from public.premium_extension_events
                                                              where user_id = v_ref.referrer_id and source = 'referral_reward'), 0);
    if v_left <= 0 then
      v_note := 'cap_reached';
    else
      v_days := least((v_settings ->> 'reward_days')::integer, v_left);
      v_exp := public.premium_extend(v_ref.referrer_id, v_days, 'referral_reward', 'reward:' || p_user::text);
      if v_exp is null then
        v_days := 0;
        v_note := 'lifetime';
      else
        v_note := case when v_days = (v_settings ->> 'reward_days')::integer then 'granted' else 'partial' end;
      end if;
    end if;
  end if;

  update public.referrals
     set status = 'verified', verified_at = now(), verified_binding_id = v_binding, verified_username = v_norm,
         reward_days = v_days, reward_note = v_note
   where referred_user_id = p_user;
  insert into public.referral_events (referred_user_id, referrer_id, action, detail)
  values (p_user, v_ref.referrer_id, 'verified',
          jsonb_build_object('reward_days', v_days, 'reward_note', v_note, 'binding_id', v_binding));
  return jsonb_build_object('status', 'verified', 'reward_days', v_days, 'reward_note', v_note);
end;
$$;

-- ================================================================ 7. dashboard (4.9)
create or replace function public.referral_overview(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings jsonb := public.referral_settings();
  v_window integer := (v_settings ->> 'attach_window_days')::integer;
  v_created timestamptz;
  v_auto text;
  v_custom text;
  v_referred jsonb;
  v_is_referred boolean;
  v_has_x boolean;
  v_reason text;
  v_bonus jsonb;
  v_stats jsonb;
  v_friends jsonb;
  v_ledger jsonb;
  v_withdrawals jsonb;
  v_open uuid;
begin
  select created_at into v_created from public.profiles where id = p_user;
  if v_created is null then
    return jsonb_build_object('status', 'no_account');
  end if;
  v_auto := public.referral_ensure_code(p_user);
  select code into v_custom from public.referral_codes where user_id = p_user and kind = 'custom';

  select jsonb_build_object('code', r.code, 'joined_on', to_char(r.created_at at time zone 'UTC', 'YYYY-MM-DD'), 'status', r.status)
    into v_referred from public.referrals r where r.referred_user_id = p_user;
  v_is_referred := v_referred is not null;
  v_has_x := exists (select 1 from public.x_account_bindings where user_id = p_user)
          or exists (select 1 from public.x_account_binding_events where user_id = p_user and action = 'linked');
  v_reason := case when v_is_referred then 'already_referred'
                   when v_created < now() - make_interval(days => v_window) then 'too_late'
                   when v_has_x then 'has_x_account' end;

  select jsonb_build_object('starts_at', starts_at, 'expires_at', expires_at) into v_bonus
    from public.premium_extensions where user_id = p_user and expires_at > now();

  select jsonb_build_object(
           'signed_up', count(*),
           'pending', count(*) filter (where status = 'pending'),
           'verified', count(*) filter (where status = 'verified'),
           'not_counted', count(*) filter (where status = 'rejected'),
           'canceled', count(*) filter (where status = 'canceled'),
           'days_earned', coalesce((select sum(days) from public.premium_extension_events
                                     where user_id = p_user and source = 'referral_reward'), 0),
           'days_cap', (v_settings ->> 'cap_days')::integer,
           'commission_total_minor', coalesce((select sum(commission_minor - reversed_minor) from public.referral_commissions
                                                where referrer_id = p_user), 0))
    into v_stats from public.referrals where referrer_id = p_user;

  select coalesce(jsonb_agg(jsonb_build_object(
           'label', f.label, 'joined_on', to_char(f.created_at at time zone 'UTC', 'YYYY-MM-DD'), 'status', f.status,
           'verified_on', to_char(f.verified_at at time zone 'UTC', 'YYYY-MM-DD'),
           'reward_days', f.reward_days, 'reward_note', f.reward_note) order by f.created_at desc), '[]'::jsonb)
    into v_friends
    from (select r.created_at, r.status, r.verified_at, r.reward_days, r.reward_note,
                 case when coalesce(substring(lower(p.email) from '^(.+)@[^@]+$'), '') = '' then 'Friend'
                      else left(substring(lower(p.email) from '^(.+)@[^@]+$'), 1) || '•••@'
                           || left(substring(lower(p.email) from '@([^@]+)$'), 1) || '•••' end as label
            from public.referrals r left join public.profiles p on p.id = r.referred_user_id
           where r.referrer_id = p_user order by r.created_at desc limit 50) f;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', l.id, 'kind', l.kind, 'amount_minor', l.amount_minor,
           'created_on', to_char(l.created_at at time zone 'UTC', 'YYYY-MM-DD'),
           'available_on', to_char(l.available_at at time zone 'UTC', 'YYYY-MM-DD'),
           -- the Pending total's comparison (referral_balance_of), so a line is tagged pending exactly while it counts there
           'pending', l.available_at > clock_timestamp()) order by l.created_at desc, l.id desc), '[]'::jsonb)
    into v_ledger
    from (select * from public.balance_ledger where user_id = p_user order by created_at desc, id desc limit 30) l;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', w.id, 'amount_minor', w.amount_minor, 'network', w.network, 'address', w.address, 'status', w.status,
           'first_address', w.first_address, 'hold_until', w.hold_until, 'created_at', w.created_at,
           'decided_at', w.decided_at, 'tx_hash', w.tx_hash, 'reject_reason', w.reject_reason) order by w.created_at desc), '[]'::jsonb)
    into v_withdrawals
    from (select * from public.withdrawal_requests where user_id = p_user order by created_at desc limit 20) w;
  select id into v_open from public.withdrawal_requests where user_id = p_user and status in ('pending', 'processing');

  return jsonb_build_object(
    'status', 'ok',
    'code', coalesce(v_custom, v_auto),
    'auto_code', v_auto,
    'custom_code', v_custom,
    'can_change_code', v_custom is null,
    'referred', v_referred,
    'late_entry', jsonb_build_object('open', v_reason is null, 'until', v_created + make_interval(days => v_window),
                                     'reason', v_reason),
    'lifetime', coalesce(public.premium_base_end(p_user) = 'infinity'::timestamptz, false),
    'bonus', v_bonus,
    -- days banked while a lifetime covers the account (null when not paused); 'bonus' is null meanwhile
    'bonus_paused_days', (select round((extract(epoch from paused_unused) / 86400)::numeric, 2)
                            from public.premium_extensions where user_id = p_user and paused_unused is not null),
    'stats', v_stats,
    'friends', v_friends,
    'balance', public.referral_balance_of(p_user),
    'ledger', v_ledger,
    'withdrawals', v_withdrawals,
    'open_withdrawal_id', v_open,
    'settings', v_settings);
end;
$$;

create or replace function public.referral_request_withdrawal(p_user uuid, p_amount_minor bigint, p_network text, p_address text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings jsonb := public.referral_settings();
  v_addr text := btrim(coalesce(p_address, ''));
  v_evm boolean := p_network in ('bsc_usdt', 'base_usdc', 'eth_usdt');
  v_address_key text;
  v_hold_key text;
  v_first boolean;
  v_hold timestamptz;
  v_available bigint;
  v_id uuid;
begin
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'no_account');
  end if;
  if p_amount_minor is null or p_amount_minor <= 0 then
    return jsonb_build_object('status', 'invalid_amount');
  end if;
  if p_amount_minor < (v_settings ->> 'min_withdrawal_minor')::bigint then
    return jsonb_build_object('status', 'below_minimum');
  end if;
  if p_network is null or not ((v_settings -> 'networks') ? p_network) then
    return jsonb_build_object('status', 'invalid_network');
  end if;
  if v_evm then
    if v_addr !~ '^0x[0-9a-fA-F]{40}$' then
      return jsonb_build_object('status', 'invalid_address');
    end if;
    v_addr := lower(v_addr);
    v_address_key := 'evm:' || v_addr;
  elsif p_network = 'tron_usdt' then
    if v_addr !~ '^T[1-9A-HJ-NP-Za-km-z]{33}$' then
      return jsonb_build_object('status', 'invalid_address');
    end if;
    v_address_key := p_network || ':' || v_addr;
  else
    if v_addr !~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$' then
      return jsonb_build_object('status', 'invalid_address');
    end if;
    v_address_key := p_network || ':' || v_addr;
  end if;
  v_hold_key := p_network || ':' || v_addr;

  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || p_user::text, 0));
  if exists (select 1 from public.withdrawal_requests where user_id = p_user and status in ('pending', 'processing')) then
    return jsonb_build_object('status', 'already_open');
  end if;
  v_available := (public.referral_balance_of(p_user) ->> 'available_minor')::bigint;
  if v_available < p_amount_minor then
    return jsonb_build_object('status', 'insufficient_balance');
  end if;
  v_first := not exists (select 1 from public.withdrawal_requests where user_id = p_user and status = 'paid' and hold_key = v_hold_key);
  v_hold := case when v_first then now() + make_interval(hours => (v_settings ->> 'new_address_hold_hours')::integer) else now() end;
  begin
    insert into public.withdrawal_requests (user_id, amount_minor, network, address, address_key, hold_key, first_address, hold_until)
    values (p_user, p_amount_minor, p_network, v_addr, v_address_key, v_hold_key, v_first, v_hold)
    returning id into v_id;
  exception when unique_violation then
    return jsonb_build_object('status', 'already_open');
  end;
  insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref, withdrawal_id)
  values (p_user, 'withdrawal', -p_amount_minor, now(), 'wd:' || v_id, v_id);
  insert into public.withdrawal_events (withdrawal_id, user_id, action, amount_minor, network)
  values (v_id, p_user, 'requested', p_amount_minor, p_network);
  return jsonb_build_object('status', 'requested', 'id', v_id, 'hold_until', v_hold, 'first_address', v_first);
end;
$$;

create or replace function public.referral_cancel_withdrawal(p_user uuid, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_w public.withdrawal_requests;
begin
  select * into v_w from public.withdrawal_requests where id = p_id;
  if not found or v_w.user_id is distinct from p_user then
    return jsonb_build_object('status', 'not_found');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_w.user_id::text, 0));
  select * into v_w from public.withdrawal_requests where id = p_id for update;
  if v_w.status = 'processing' then
    return jsonb_build_object('status', 'processing');
  elsif v_w.status <> 'pending' then
    return jsonb_build_object('status', 'not_pending');
  end if;
  update public.withdrawal_requests set status = 'canceled', decided_at = now() where id = p_id and status = 'pending';
  insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref, withdrawal_id)
  values (v_w.user_id, 'withdrawal_return', v_w.amount_minor, now(), 'wdr:' || p_id, p_id);
  insert into public.withdrawal_events (withdrawal_id, user_id, action, amount_minor, network)
  values (p_id, v_w.user_id, 'canceled', v_w.amount_minor, v_w.network);
  return jsonb_build_object('status', 'canceled');
end;
$$;

-- Premium bought with the available balance (price from getBillable()). Final; no payment row, no commission.
create or replace function public.referral_buy_plan(p_user uuid, p_product text, p_price_minor bigint, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings jsonb := public.referral_settings();
  v_ref text := 'plan:' || coalesce(p_user::text, '') || ':' || coalesce(p_request_id::text, '');
  v_days integer;
  v_ev public.premium_extension_events;
  v_exp timestamptz;
begin
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'no_account');
  end if;
  -- global billing lock first (a concurrent lifetime fulfilment or card sync is seen exactly), then the user's
  perform pg_advisory_xact_lock(hashtextextended('growx.early_adopter', 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || p_user::text, 0));
  if p_request_id is not null and exists (select 1 from public.balance_ledger where kind = 'plan_purchase' and ref = v_ref) then
    select * into v_ev from public.premium_extension_events where source = 'balance_purchase' and ref = v_ref;
    return jsonb_build_object('status', 'already_purchased', 'expires_at', v_ev.new_expires_at, 'days', v_ev.days);
  end if;
  v_days := (v_settings -> 'plans' ->> p_product)::integer;
  if p_request_id is null or v_days is null or p_price_minor is null or p_price_minor <= 0 then
    return jsonb_build_object('status', 'invalid_product');
  end if;
  if public.premium_base_end(p_user) = 'infinity'::timestamptz then
    return jsonb_build_object('status', 'lifetime');
  end if;
  if exists (select 1 from public.subscriptions
              where user_id = p_user and provider in ('freemius', 'paddle') and status = 'active'
                and access_revoked_at is null and not cancel_at_period_end) then
    return jsonb_build_object('status', 'card_subscription_active');
  end if;
  if (public.referral_balance_of(p_user) ->> 'available_minor')::bigint < p_price_minor then
    return jsonb_build_object('status', 'insufficient_balance');
  end if;
  v_exp := public.premium_extend(p_user, v_days, 'balance_purchase', v_ref);
  if v_exp is null then
    return jsonb_build_object('status', 'lifetime');
  end if;
  insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref)
  values (p_user, 'plan_purchase', -p_price_minor, now(), v_ref);
  return jsonb_build_object('status', 'purchased', 'expires_at', v_exp, 'days', v_days);
end;
$$;

-- ================================================================ 8. admin (4.10)
-- Same signature and body as 20261121052111_admin_console.sql, with the six referral actions in the allowlist.
-- The withdrawal_* actions are logged even when the target's profile is gone: withdrawal_requests and
-- admin_actions.target_user_id have no FK (history survives deletion), and a reject or a correction on a deleted
-- account must still reach the audit log. The console actions keep not_found (their routes answer 404).
create or replace function public.admin_log_action(p_admin uuid, p_target uuid, p_action text, p_reason text, p_details jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_id bigint;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if p_action not in ('suspend', 'unsuspend', 'confirm_email', 'send_password_reset', 'change_email',
                      'withdrawal_start', 'withdrawal_release', 'withdrawal_paid', 'withdrawal_reject', 'withdrawal_correct',
                      'referral_cancel') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if v_reason is not null and length(v_reason) > 500 then raise exception 'reason_too_long' using errcode = '22023'; end if;
  if p_target is null
     or (p_action not in ('withdrawal_start', 'withdrawal_release', 'withdrawal_paid', 'withdrawal_reject', 'withdrawal_correct')
         and not exists (select 1 from public.profiles where id = p_target)) then
    return jsonb_build_object('status', 'not_found');
  end if;
  insert into public.admin_actions (admin_id, target_user_id, action, reason, details)
  values (p_admin, p_target, p_action, v_reason, coalesce(p_details, '{}'::jsonb))
  returning id into v_id;
  return jsonb_build_object('status', 'ok', 'id', v_id);
end;
$$;

create or replace function public.admin_list_withdrawals(p_admin uuid, p_status text, p_limit integer, p_offset integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := coalesce(nullif(p_status, ''), 'all');
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total integer;
  v_counts jsonb;
  v_rows jsonb;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_status not in ('all', 'open', 'pending', 'processing', 'paid', 'rejected', 'canceled') then
    raise exception 'invalid_filter' using errcode = '22023';
  end if;
  select jsonb_build_object(
           'pending', count(*) filter (where status = 'pending'),
           'processing', count(*) filter (where status = 'processing'),
           'paid', count(*) filter (where status = 'paid'),
           'rejected', count(*) filter (where status = 'rejected'),
           'canceled', count(*) filter (where status = 'canceled'))
    into v_counts from public.withdrawal_requests;

  with filtered as (
    select * from public.withdrawal_requests w
     where case v_status
             when 'all' then true
             when 'open' then w.status in ('pending', 'processing')
             else w.status = v_status
           end
  )
  select (select count(*) from filtered)::integer,
         coalesce((select jsonb_agg(jsonb_build_object(
                     'id', f.id, 'user_id', f.user_id, 'email', pu.email, 'amount_minor', f.amount_minor,
                     'network', f.network, 'address', f.address, 'status', f.status, 'first_address', f.first_address,
                     'hold_until', f.hold_until, 'created_at', f.created_at, 'started_at', f.started_at,
                     'started_by_email', ps.email, 'decided_at', f.decided_at, 'decided_by_email', pd.email,
                     'tx_hash', f.tx_hash, 'reject_reason', f.reject_reason,
                     -- admin_correct_withdrawal's rule: rejected or canceled after a start (release clears started_at)
                     'correctable', f.status in ('rejected', 'canceled')
                                    and (f.started_at is not null
                                         or exists (select 1 from public.withdrawal_events e
                                                     where e.withdrawal_id = f.id and e.action = 'started')),
                     'available_minor', (public.referral_balance_of(f.user_id) ->> 'available_minor')::bigint,
                     'account_deleted', pu.id is null,
                     'flags', case when pu.id is null then jsonb_build_array(jsonb_build_object('code', 'account_deleted',
                                     'detail', 'The account was deleted; its balance is forfeited. Reject the request')) else '[]'::jsonb end
                              || public.referral_referrer_flags(f.user_id)
                              || case when f.first_address then jsonb_build_array(jsonb_build_object('code', 'new_address',
                                        'detail', 'First payout to this address on this network')) else '[]'::jsonb end
                              || case when exists (select 1 from public.withdrawal_requests o
                                                    where o.address_key = f.address_key and o.user_id <> f.user_id)
                                      then jsonb_build_array(jsonb_build_object('code', 'shared_address',
                                        'detail', 'Another account requested a payout to this address')) else '[]'::jsonb end)
                     order by f.created_at desc, f.id)
                     from (select * from filtered order by created_at desc, id limit v_limit offset v_offset) f
                     left join public.profiles pu on pu.id = f.user_id
                     left join public.profiles ps on ps.id = f.started_by
                     left join public.profiles pd on pd.id = f.decided_by), '[]'::jsonb)
    into v_total, v_rows;
  return jsonb_build_object('status', 'ok', 'total', v_total, 'counts', v_counts, 'rows', v_rows);
end;
$$;

create or replace function public.admin_start_withdrawal(p_admin uuid, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_w public.withdrawal_requests;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into v_w from public.withdrawal_requests where id = p_id;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_w.user_id = p_admin then
    return jsonb_build_object('status', 'self');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_w.user_id::text, 0));
  select * into v_w from public.withdrawal_requests where id = p_id for update;
  if v_w.status <> 'pending' then
    return jsonb_build_object('status', 'not_pending');
  end if;
  -- a deleted account's balance is forfeited (1.11): no payout starts. Reject closes the request; approve and correct
  -- stay open because they book funds already sent.
  if not exists (select 1 from public.profiles where id = v_w.user_id) then
    return jsonb_build_object('status', 'account_deleted');
  end if;
  if v_w.hold_until > now() then
    return jsonb_build_object('status', 'on_hold', 'hold_until', v_w.hold_until);
  end if;
  update public.withdrawal_requests set status = 'processing', started_at = now(), started_by = p_admin
   where id = p_id and status = 'pending';
  insert into public.withdrawal_events (withdrawal_id, user_id, admin_id, action, amount_minor, network)
  values (p_id, v_w.user_id, p_admin, 'started', v_w.amount_minor, v_w.network);
  perform public.admin_log_action(p_admin, v_w.user_id, 'withdrawal_start', null,
                                  jsonb_build_object('withdrawal_id', p_id, 'amount_minor', v_w.amount_minor, 'network', v_w.network));
  return jsonb_build_object('status', 'started', 'network', v_w.network, 'address', v_w.address,
                            'amount_minor', v_w.amount_minor,
                            'available_minor', (public.referral_balance_of(v_w.user_id) ->> 'available_minor')::bigint);
end;
$$;

create or replace function public.admin_release_withdrawal(p_admin uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_w public.withdrawal_requests;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_reason is null or length(v_reason) < 3 or length(v_reason) > 500 then
    return jsonb_build_object('status', 'reason_required');
  end if;
  select * into v_w from public.withdrawal_requests where id = p_id;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_w.user_id = p_admin then
    return jsonb_build_object('status', 'self');   -- else: release, then cancel, while another admin is sending
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_w.user_id::text, 0));
  select * into v_w from public.withdrawal_requests where id = p_id for update;
  if v_w.status <> 'processing' then
    return jsonb_build_object('status', 'not_processing');
  end if;
  update public.withdrawal_requests set status = 'pending', started_at = null, started_by = null
   where id = p_id and status = 'processing';
  insert into public.withdrawal_events (withdrawal_id, user_id, admin_id, action, amount_minor, network, reason)
  values (p_id, v_w.user_id, p_admin, 'released', v_w.amount_minor, v_w.network, v_reason);
  perform public.admin_log_action(p_admin, v_w.user_id, 'withdrawal_release', v_reason, jsonb_build_object('withdrawal_id', p_id));
  return jsonb_build_object('status', 'released');
end;
$$;

-- tx hash per network: EVM ^0x[0-9a-fA-F]{64}$ (key lower), TRON ^(0x)?[0-9a-fA-F]{64}$ (key lower, no 0x),
-- Solana ^[1-9A-HJ-NP-Za-km-z]{64,88}$ (key exact). Inlined in the two functions that record a payout.
create or replace function public.admin_approve_withdrawal(p_admin uuid, p_id uuid, p_tx_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_w public.withdrawal_requests;
  v_hash text := btrim(coalesce(p_tx_hash, ''));
  v_key text;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into v_w from public.withdrawal_requests where id = p_id;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_w.user_id = p_admin then
    return jsonb_build_object('status', 'self');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_w.user_id::text, 0));
  select * into v_w from public.withdrawal_requests where id = p_id for update;
  if v_w.status <> 'processing' then
    return jsonb_build_object('status', 'not_processing');
  end if;
  v_key := case
    when v_w.network in ('bsc_usdt', 'base_usdc', 'eth_usdt') and v_hash ~ '^0x[0-9a-fA-F]{64}$' then lower(v_hash)
    when v_w.network = 'tron_usdt' and v_hash ~ '^(0x)?[0-9a-fA-F]{64}$' then lower(regexp_replace(v_hash, '^0x', ''))
    when v_w.network = 'sol_usdt' and v_hash ~ '^[1-9A-HJ-NP-Za-km-z]{64,88}$' then v_hash
  end;
  if v_key is null then
    return jsonb_build_object('status', 'invalid_tx_hash');
  end if;
  if exists (select 1 from public.withdrawal_requests where tx_key = v_key) then
    return jsonb_build_object('status', 'tx_hash_used');
  end if;
  begin
    update public.withdrawal_requests set status = 'paid', tx_hash = v_hash, tx_key = v_key, decided_at = now(), decided_by = p_admin
     where id = p_id and status = 'processing';
  exception when unique_violation then
    return jsonb_build_object('status', 'tx_hash_used');
  end;
  insert into public.withdrawal_events (withdrawal_id, user_id, admin_id, action, amount_minor, network, tx_hash)
  values (p_id, v_w.user_id, p_admin, 'paid', v_w.amount_minor, v_w.network, v_hash);
  perform public.admin_log_action(p_admin, v_w.user_id, 'withdrawal_paid', null,
                                  jsonb_build_object('withdrawal_id', p_id, 'amount_minor', v_w.amount_minor, 'network', v_w.network));
  return jsonb_build_object('status', 'paid');
end;
$$;

-- p_expected_status: the status the admin acted on ('processing' only with the "No funds were sent" confirmation).
drop function if exists public.admin_reject_withdrawal(uuid, uuid, text);
create or replace function public.admin_reject_withdrawal(p_admin uuid, p_id uuid, p_reason text, p_expected_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_w public.withdrawal_requests;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_reason is null or length(v_reason) < 3 or length(v_reason) > 500 then
    return jsonb_build_object('status', 'reason_required');
  end if;
  select * into v_w from public.withdrawal_requests where id = p_id;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_w.user_id = p_admin then
    return jsonb_build_object('status', 'self');   -- an admin's own pending request is canceled as a user
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_w.user_id::text, 0));
  select * into v_w from public.withdrawal_requests where id = p_id for update;
  if v_w.status not in ('pending', 'processing') then
    return jsonb_build_object('status', 'not_pending');
  end if;
  -- a stale view of a request another admin started (or released) since is refused and nothing is written, so a
  -- processing request is never rejected without the "No funds were sent" confirmation
  if p_expected_status is null or v_w.status <> p_expected_status then
    return jsonb_build_object('status', 'state_changed', 'current', v_w.status);
  end if;
  update public.withdrawal_requests set status = 'rejected', reject_reason = v_reason, decided_at = now(), decided_by = p_admin
   where id = p_id and status = v_w.status;
  insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref, withdrawal_id)
  values (v_w.user_id, 'withdrawal_return', v_w.amount_minor, now(), 'wdr:' || p_id, p_id);
  insert into public.withdrawal_events (withdrawal_id, user_id, admin_id, action, amount_minor, network, reason)
  values (p_id, v_w.user_id, p_admin, 'rejected', v_w.amount_minor, v_w.network, v_reason);
  perform public.admin_log_action(p_admin, v_w.user_id, 'withdrawal_reject', v_reason,
                                  jsonb_build_object('withdrawal_id', p_id, 'was', v_w.status));
  return jsonb_build_object('status', 'rejected');
end;
$$;

-- Funds were sent for a request that was then rejected, or released and canceled, by mistake: record it as paid and
-- debit the amount again (wdc: offsets the wdr: return). Only a request that was ever started: started_at, or a
-- 'started' row in the append-only withdrawal_events (release clears started_*).
create or replace function public.admin_correct_withdrawal(p_admin uuid, p_id uuid, p_tx_hash text, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_w public.withdrawal_requests;
  v_hash text := btrim(coalesce(p_tx_hash, ''));
  v_key text;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_reason is null or length(v_reason) < 3 or length(v_reason) > 500 then
    return jsonb_build_object('status', 'reason_required');
  end if;
  select * into v_w from public.withdrawal_requests where id = p_id;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_w.user_id = p_admin then
    return jsonb_build_object('status', 'self');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_w.user_id::text, 0));
  select * into v_w from public.withdrawal_requests where id = p_id for update;
  if v_w.status not in ('rejected', 'canceled')
     or (v_w.started_at is null
         and not exists (select 1 from public.withdrawal_events where withdrawal_id = p_id and action = 'started')) then
    return jsonb_build_object('status', 'not_correctable');
  end if;
  v_key := case
    when v_w.network in ('bsc_usdt', 'base_usdc', 'eth_usdt') and v_hash ~ '^0x[0-9a-fA-F]{64}$' then lower(v_hash)
    when v_w.network = 'tron_usdt' and v_hash ~ '^(0x)?[0-9a-fA-F]{64}$' then lower(regexp_replace(v_hash, '^0x', ''))
    when v_w.network = 'sol_usdt' and v_hash ~ '^[1-9A-HJ-NP-Za-km-z]{64,88}$' then v_hash
  end;
  if v_key is null then
    return jsonb_build_object('status', 'invalid_tx_hash');
  end if;
  if exists (select 1 from public.withdrawal_requests where tx_key = v_key) then
    return jsonb_build_object('status', 'tx_hash_used');
  end if;
  begin
    update public.withdrawal_requests set status = 'paid', tx_hash = v_hash, tx_key = v_key, decided_at = now(), decided_by = p_admin
     where id = p_id and status in ('rejected', 'canceled');
  exception when unique_violation then
    return jsonb_build_object('status', 'tx_hash_used');
  end;
  insert into public.balance_ledger (user_id, kind, amount_minor, available_at, ref, withdrawal_id)
  values (v_w.user_id, 'withdrawal_correction', -v_w.amount_minor, now(), 'wdc:' || p_id, p_id);
  insert into public.withdrawal_events (withdrawal_id, user_id, admin_id, action, amount_minor, network, tx_hash, reason)
  values (p_id, v_w.user_id, p_admin, 'corrected', v_w.amount_minor, v_w.network, v_hash, v_reason);
  perform public.admin_log_action(p_admin, v_w.user_id, 'withdrawal_correct', v_reason,
                                  jsonb_build_object('withdrawal_id', p_id, 'amount_minor', v_w.amount_minor, 'network', v_w.network));
  return jsonb_build_object('status', 'corrected');
end;
$$;

create or replace function public.admin_cancel_referral(p_admin uuid, p_referred uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_ref public.referrals;
  v_removed numeric := 0;
  v_reversed bigint;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_reason is null or length(v_reason) < 3 or length(v_reason) > 500 then
    return jsonb_build_object('status', 'reason_required');
  end if;
  select * into v_ref from public.referrals where referred_user_id = p_referred;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if p_admin in (v_ref.referred_user_id, v_ref.referrer_id) then
    return jsonb_build_object('status', 'self');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_referred::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || v_ref.referrer_id::text, 0));
  select * into v_ref from public.referrals where referred_user_id = p_referred for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  elsif v_ref.status = 'canceled' then
    return jsonb_build_object('status', 'already_canceled');
  elsif v_ref.status = 'rejected' then
    return jsonb_build_object('status', 'already_rejected');
  end if;
  if v_ref.status = 'verified' and v_ref.reward_days > 0 then
    v_removed := public.premium_clawback(v_ref.referrer_id, v_ref.reward_days, 'clawback:' || p_referred::text);
  end if;
  v_reversed := public.referral_reverse_friend(p_referred, 'cancel:' || p_referred::text);
  update public.referrals set status = 'canceled', status_reason = 'admin', decided_at = now(), decided_by = p_admin,
         decision_reason = v_reason
   where referred_user_id = p_referred;
  insert into public.referral_events (referred_user_id, referrer_id, admin_id, action, detail)
  values (p_referred, v_ref.referrer_id, p_admin, 'canceled',
          jsonb_build_object('reason', v_reason, 'days_removed', v_removed, 'reversed_minor', v_reversed, 'was', v_ref.status));
  perform public.admin_log_action(p_admin, p_referred, 'referral_cancel', v_reason,
                                  jsonb_build_object('referrer_id', v_ref.referrer_id, 'days_removed', v_removed,
                                                     'reversed_minor', v_reversed));
  return jsonb_build_object('status', 'canceled', 'days_removed', v_removed, 'reversed_minor', v_reversed);
end;
$$;

create or replace function public.admin_referral_overview(p_admin uuid, p_status text, p_query text, p_limit integer, p_offset integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := coalesce(nullif(p_status, ''), 'all');
  v_q text := lower(btrim(coalesce(p_query, '')));
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_stats jsonb;
  v_total integer;
  v_rows jsonb;
  v_top jsonb;
  v_issues jsonb;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_status not in ('all', 'pending', 'verified', 'rejected', 'canceled') then
    raise exception 'invalid_filter' using errcode = '22023';
  end if;
  if length(v_q) > 320 then raise exception 'query_too_long' using errcode = '22023'; end if;

  select jsonb_build_object(
    'codes', (select count(*) from public.referral_codes),
    'referrals', (select count(*) from public.referrals),
    'pending', (select count(*) from public.referrals where status = 'pending'),
    'verified', (select count(*) from public.referrals where status = 'verified'),
    'rejected', (select count(*) from public.referrals where status = 'rejected'),
    'canceled', (select count(*) from public.referrals where status = 'canceled'),
    'days_granted', coalesce((select sum(days) from public.premium_extension_events where source = 'referral_reward'), 0),
    'commission_minor', coalesce((select sum(commission_minor) from public.referral_commissions), 0),
    'reversed_minor', coalesce((select sum(reversed_minor) from public.referral_commissions), 0),
    'pending_minor', coalesce((select sum(amount_minor) from public.balance_ledger where available_at > now()), 0),
    'available_minor', coalesce((select sum(amount_minor) from public.balance_ledger where available_at <= now()), 0),
    'paid_out_minor', coalesce((select sum(amount_minor) from public.withdrawal_requests where status = 'paid'), 0),
    'open_withdrawals', (select count(*) from public.withdrawal_requests where status in ('pending', 'processing')),
    'open_withdrawals_minor', coalesce((select sum(amount_minor) from public.withdrawal_requests
                                         where status in ('pending', 'processing')), 0),
    'processing_withdrawals', (select count(*) from public.withdrawal_requests where status = 'processing'),
    'issues', (select count(*) from public.referral_issues)
  ) into v_stats;

  with base as (
    select r.*, pf.email as referred_email, pr.email as referrer_email
      from public.referrals r
      left join public.profiles pf on pf.id = r.referred_user_id
      left join public.profiles pr on pr.id = r.referrer_id
     where (v_status = 'all' or r.status = v_status)
       and (v_q = ''
            or position(v_q in lower(coalesce(pf.email, ''))) > 0
            or position(v_q in lower(coalesce(pr.email, ''))) > 0
            or position(v_q in lower(r.code)) > 0)
  )
  select (select count(*) from base)::integer,
         coalesce((select jsonb_agg(jsonb_build_object(
                     'referred_user_id', b.referred_user_id, 'referred_email', b.referred_email,
                     'referrer_id', b.referrer_id, 'referrer_email', b.referrer_email, 'code', b.code, 'source', b.source,
                     'status', b.status, 'status_reason', b.status_reason, 'created_at', b.created_at,
                     'verified_at', b.verified_at, 'reward_days', b.reward_days, 'reward_note', b.reward_note,
                     'commission_minor', coalesce((select sum(c.commission_minor - c.reversed_minor) from public.referral_commissions c
                                                    where c.referred_user_id = b.referred_user_id), 0),
                     'referrer_flags', public.referral_referrer_flags(b.referrer_id)) order by b.created_at desc, b.referred_user_id)
                     from (select * from base order by created_at desc, referred_user_id limit v_limit offset v_offset) b), '[]'::jsonb)
    into v_total, v_rows;

  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', t.referrer_id, 'email', p.email, 'referrals', t.referrals, 'verified', t.verified,
           'commission_minor', coalesce((select sum(c.commission_minor - c.reversed_minor) from public.referral_commissions c
                                          where c.referrer_id = t.referrer_id), 0),
           'flags', public.referral_referrer_flags(t.referrer_id)) order by t.referrals desc, t.verified desc, t.referrer_id), '[]'::jsonb)
    into v_top
    from (select referrer_id, count(*)::integer as referrals, count(*) filter (where status = 'verified')::integer as verified
            from public.referrals group by referrer_id order by count(*) desc, referrer_id limit 10) t
    left join public.profiles p on p.id = t.referrer_id;

  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'context', i.context, 'ref', i.ref, 'sqlstate', i.sqlstate,
                                               'message', i.message, 'created_at', i.created_at) order by i.id desc), '[]'::jsonb)
    into v_issues
    from (select * from public.referral_issues order by id desc limit 20) i;

  return jsonb_build_object('status', 'ok', 'stats', v_stats, 'total', v_total, 'rows', v_rows, 'top_referrers', v_top,
                            'issues', v_issues);
end;
$$;

create or replace function public.admin_user_referrals(p_admin uuid, p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_codes jsonb;
  v_by jsonb;
  v_friends jsonb;
  v_ledger jsonb;
  v_withdrawals jsonb;
  v_bonus jsonb;
  v_events jsonb;
  v_balance jsonb;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'user_not_found');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'kind', kind) order by kind, created_at), '[]'::jsonb)
    into v_codes from public.referral_codes where user_id = p_user;
  select jsonb_build_object('referrer_id', r.referrer_id, 'email', p.email, 'code', r.code, 'status', r.status,
                            'created_at', r.created_at, 'verified_at', r.verified_at, 'reward_days', r.reward_days)
    into v_by from public.referrals r left join public.profiles p on p.id = r.referrer_id where r.referred_user_id = p_user;
  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', f.referred_user_id, 'email', f.email, 'status', f.status, 'created_at', f.created_at,
           'verified_at', f.verified_at, 'reward_days', f.reward_days, 'reward_note', f.reward_note,
           'commission_minor', coalesce((select sum(c.commission_minor - c.reversed_minor) from public.referral_commissions c
                                          where c.referred_user_id = f.referred_user_id), 0)) order by f.created_at desc), '[]'::jsonb)
    into v_friends
    from (select r.*, p.email from public.referrals r left join public.profiles p on p.id = r.referred_user_id
           where r.referrer_id = p_user order by r.created_at desc limit 100) f;
  select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at desc, l.id desc), '[]'::jsonb) into v_ledger
    from (select * from public.balance_ledger where user_id = p_user order by created_at desc, id desc limit 50) l;
  select coalesce(jsonb_agg(to_jsonb(w) order by w.created_at desc), '[]'::jsonb) into v_withdrawals
    from (select * from public.withdrawal_requests where user_id = p_user order by created_at desc limit 20) w;
  select jsonb_build_object('starts_at', starts_at, 'expires_at', expires_at,
                            'paused_days', round((extract(epoch from paused_unused) / 86400)::numeric, 2)) into v_bonus
    from public.premium_extensions where user_id = p_user;
  select coalesce(jsonb_agg(to_jsonb(e) order by e.id desc), '[]'::jsonb) into v_events
    from (select * from public.premium_extension_events where user_id = p_user order by id desc limit 20) e;
  v_balance := public.referral_balance_of(p_user);
  return jsonb_build_object('status', 'ok', 'codes', v_codes, 'referred_by', v_by, 'friends', v_friends,
                            'balance', jsonb_build_object('pending_minor', v_balance -> 'pending_minor',
                                                          'available_minor', v_balance -> 'available_minor'),
                            'ledger', v_ledger, 'withdrawals', v_withdrawals, 'bonus', v_bonus, 'bonus_events', v_events,
                            'flags', public.referral_referrer_flags(p_user));
end;
$$;

-- The user directory: SAME signature and body as 20261121052111_admin_console.sql, plus bonus_active (a segment of
-- premium_extensions in force now: starts_at <= now() < expires_at; a parked future segment or one paused under a
-- lifetime, starts_at = expires_at, does not count). The filters follow resolveEntitlement: bonus days give Premium
-- only when nothing else does, and an active trial wins over them, so 'premium' counts bonus_active without a trial,
-- 'trial' is unchanged and 'free' excludes bonus_active.
create or replace function public.admin_list_users(p_admin uuid, p_query text, p_filter text, p_limit integer, p_offset integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := lower(btrim(coalesce(p_query, '')));
  v_x text;
  v_filter text := coalesce(nullif(p_filter, ''), 'all');
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total integer;
  v_rows jsonb;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if v_filter not in ('all', 'premium', 'trial', 'free', 'paid', 'gift', 'unconfirmed', 'suspended', 'admins') then
    raise exception 'invalid_filter' using errcode = '22023';
  end if;
  if length(v_q) > 320 then raise exception 'query_too_long' using errcode = '22023'; end if;
  v_x := ltrim(v_q, '@');

  with base as (
    select u.id, u.email, u.created_at, u.last_sign_in_at, u.email_confirmed_at, u.banned_until,
           coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb) as providers,
           exists (select 1 from public.trials t where t.user_id = u.id and t.status = 'active' and t.expires_at > now()) as trial_active,
           exists (select 1 from public.trials t where t.user_id = u.id) as trial_used,
           exists (select 1 from public.subscriptions s where s.user_id = u.id and s.access_revoked_at is null
                     and ((s.plan = 'PRO_LIFETIME' and s.status = 'active')
                          or (s.status in ('active', 'past_due') and s.current_period_end > now()))) as paid_active,
           exists (select 1 from public.premium_gifts g where g.user_id = u.id and g.status = 'active'
                     and (g.expires_at is null or g.expires_at > now())) as gift_active,
           exists (select 1 from public.premium_extensions e where e.user_id = u.id
                     and e.starts_at <= now() and e.expires_at > now()) as bonus_active,
           (select count(*) from public.payments p where p.user_id = u.id and p.status = 'succeeded')::integer as payments,
           coalesce((select jsonb_agg(b.username order by b.created_at) from public.x_account_bindings b
                      where b.user_id = u.id and b.status = 'active'), '[]'::jsonb) as x_accounts,
           exists (select 1 from public.admins a where a.user_id = u.id) as is_admin
      from auth.users u
     where v_q = ''
        or position(v_q in lower(coalesce(u.email, ''))) > 0
        or u.id::text = v_q
        or (v_x <> '' and exists (select 1 from public.x_account_bindings b
                                   where b.user_id = u.id and position(v_x in b.normalized_username) > 0))
  ), filtered as (
    select * from base
     where case v_filter
             when 'premium' then paid_active or gift_active or (bonus_active and not trial_active)
             when 'trial' then trial_active and not paid_active and not gift_active
             when 'free' then not trial_active and not paid_active and not gift_active and not bonus_active
             when 'paid' then payments > 0
             when 'gift' then gift_active
             when 'unconfirmed' then email_confirmed_at is null
             when 'suspended' then banned_until is not null and banned_until > now()
             when 'admins' then is_admin
             else true
           end
  )
  select (select count(*) from filtered)::integer,
         coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at desc, f.id)
                     from (select * from filtered order by created_at desc, id limit v_limit offset v_offset) f), '[]'::jsonb)
    into v_total, v_rows;

  return jsonb_build_object('status', 'ok', 'total', v_total, 'limit', v_limit, 'offset', v_offset, 'rows', v_rows);
end;
$$;

-- ================================================================ 9. billing_apply (sandbox marker, 4.8)
-- SAME signature and the full body of 20261202073931_freemius_provider.sql; changed only in the payments upsert:
-- payments.sandbox is set from the effect's optional 'sandbox' field and is sticky (never cleared by a later effect);
-- and in the crypto lifetime fulfilment (see the comment there and docs/REFERRALS.md 4.8).
create or replace function public.billing_apply(
  p_provider text, p_event_id text, p_event_type text, p_occurred_at timestamptz, p_effect jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_evt_id bigint;
  v_done timestamptz;
  v_kind text := p_effect->>'kind';
  v_result text := 'applied';
  v_order public.checkout_orders;
  v_order_id uuid;
  v_user uuid;
  v_pay public.payments;
  v_pay_id uuid;
  v_status text;
  v_sub public.subscriptions;
  v_sub_ref text;
  v_slot smallint;
  v_slots int;
  v_open int;
  v_ok boolean;
  v_new_status text;
  v_amount bigint;
  v_adj_id bigint;
  v_cap int;
  v_enabled boolean;
begin
  if p_provider not in ('paddle', 'nowpayments', 'freemius') then raise exception 'invalid_provider'; end if;

  -- ---- idempotency: one row per (provider, event id), locked for the duration
  insert into public.webhook_events (provider, event_id, event_type, occurred_at)
  values (p_provider, p_event_id, p_event_type, p_occurred_at)
  on conflict (provider, event_id) do nothing
  returning id into v_evt_id;
  if v_evt_id is null then
    select id, processed_at into v_evt_id, v_done from public.webhook_events
     where provider = p_provider and event_id = p_event_id for update;
    if v_done is not null then
      return jsonb_build_object('result', 'duplicate');
    end if;
  end if;

  -- Same lock as the early-adopter allocator: inventory decisions never interleave.
  perform pg_advisory_xact_lock(hashtextextended('growx.early_adopter', 0));

  begin
    v_order_id := nullif(p_effect->>'order_id', '')::uuid;
  exception when others then
    v_order_id := null;
  end;

  if v_kind = 'noop' then
    v_result := 'ignored';

  -- ================================================================ payment
  elsif v_kind = 'payment' then
    v_status := p_effect->>'status';
    v_sub_ref := nullif(p_effect->>'subscription_ref', '');

    if v_order_id is not null then
      select * into v_order from public.checkout_orders where id = v_order_id for update;
      if not found then v_order_id := null; end if;
    end if;

    if v_order_id is not null then
      v_user := v_order.user_id;
      if v_order.provider <> p_provider then
        v_result := 'rejected:order_provider_mismatch';
      elsif v_order.provider_ref is not null and v_order.provider_ref <> p_effect->>'provider_payment_id'
            and not (p_provider in ('paddle', 'freemius') and v_sub_ref is not null) then
        v_result := 'rejected:order_reference_mismatch';
      end if;
    elsif v_sub_ref is not null then
      select user_id into v_user from public.subscriptions
       where provider = p_provider and provider_subscription_id = v_sub_ref;
    end if;

    if v_user is null and v_result = 'applied' then
      v_result := 'unlinked';
    end if;

    -- Amount / asset / plan validation against what the SERVER put in the order.
    if v_result = 'applied' and v_order_id is not null then
      if p_provider in ('paddle', 'freemius') then
        -- Card providers: the product comes from the server's plan map; the provider owns tax, coupons and currency rounding.
        v_ok := (p_effect->>'price_product') is not null and (p_effect->>'price_product') = v_order.product
                and upper(coalesce(p_effect->>'currency', '')) = v_order.currency;
      else
        v_ok := (p_effect->>'amount_minor')::bigint = v_order.expected_amount_minor
                and upper(coalesce(p_effect->>'currency', '')) = v_order.currency
                and lower(coalesce(p_effect->>'asset', '')) = lower(coalesce(v_order.asset, ''))
                and (p_effect->>'product') = v_order.product;
      end if;
      if not v_ok then
        v_result := 'rejected:order_validation_failed';
        -- Money may have moved for something that does not match the order: never grant, flag for manual refund review.
        if v_status in ('succeeded', 'confirming', 'partially_paid') and v_order.status not in ('fulfilled') then
          update public.checkout_orders set status = 'refund_required' where id = v_order.id;
        end if;
      end if;
    end if;

    if v_result = 'applied' then
      v_amount := coalesce((p_effect->>'amount_minor')::bigint, 0);
      insert into public.payments (user_id, provider, provider_payment_id, product, amount_minor, currency, status,
                                   order_id, provider_status, asset, asset_expected, asset_received, sandbox)
      values (v_user, p_provider, p_effect->>'provider_payment_id', p_effect->>'product', v_amount,
              upper(p_effect->>'currency'), v_status, v_order_id, p_effect->>'provider_status',
              p_effect->>'asset', p_effect->>'asset_expected', p_effect->>'asset_received',
              coalesce((p_effect->>'sandbox')::boolean, false))
      on conflict (provider, provider_payment_id) do update set
        status = case
          when public.payments.status in ('refunded', 'disputed') then public.payments.status
          when public.payments.status = 'succeeded' and excluded.status <> 'succeeded' then public.payments.status
          else excluded.status end,
        provider_status = excluded.provider_status,
        asset_received = coalesce(excluded.asset_received, public.payments.asset_received),
        order_id = coalesce(public.payments.order_id, excluded.order_id),
        sandbox = public.payments.sandbox or excluded.sandbox   -- sticky: a later effect without the field never clears it
      returning id into v_pay_id;

      select * into v_pay from public.payments where id = v_pay_id;
      if v_pay.user_id <> v_user then
        raise exception 'payment_user_mismatch';   -- never reassign a payment to another user
      end if;

      -- ------- fulfillment: only a verified, successful payment on a matching order
      if coalesce((p_effect->>'fulfill')::boolean, false) and v_pay.status = 'succeeded' and v_order_id is not null then
        if v_order.status = 'fulfilled' then
          v_result := 'duplicate_fulfillment';
        elsif v_order.status = 'refund_required' then
          v_result := 'rejected:refund_required';
        else
          if v_order.product = 'PRO_LIFETIME_EARLY' then
            -- Expired reservations may only fulfil if inventory remains AFTER honouring open reservations.
            select count(*) into v_slots from public.early_adopter_slots;
            select count(*) into v_open from public.checkout_orders
             where product = 'PRO_LIFETIME_EARLY' and status in ('created', 'pending') and id <> v_order.id
               and reservation_expires_at is not null and reservation_expires_at > now();
            select sales_cap, enabled into v_cap, v_enabled from public.early_bird_settings where id = 1;
            v_slot := null;
            -- An unexpired reservation keeps the price and spot it was created with, even if an admin later lowered
            -- the remaining count or disabled the offer. A LATE payment (reservation expired) is honoured only while
            -- the offer is enabled and spots remain after other buyers' open reservations.
            if v_order.reservation_expires_at is null or v_order.reservation_expires_at > now()
               or (coalesce(v_enabled, false) and v_slots + v_open < coalesce(v_cap, 0)) then
              v_slot := public.claim_early_adopter_slot(v_pay.id);
            end if;
            if v_slot is null then
              update public.checkout_orders set status = 'refund_required' where id = v_order.id;
              v_result := 'refund_required:early_adopter_unavailable';
            end if;
          end if;

          if v_result = 'applied' then
            if v_order.product = 'X_ACCOUNT_SLOT' then
              -- One extra X account slot per verified, successful slot order. Unique per order AND per payment,
              -- so duplicate or replayed notifications can never grant twice.
              insert into public.account_slot_grants (user_id, order_id, payment_id)
              values (v_user, v_order.id, v_pay.id)
              on conflict do nothing;
              update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id;
            elsif v_order.plan = 'PRO_LIFETIME' and p_provider = 'nowpayments' then
              -- One crypto lifetime row per user (subscriptions_crypto_user_plan_key). A second paid lifetime order
              -- used to hit that unique index, roll back the whole call and fail every IPN retry, leaving a paid
              -- payment unrecorded. Mirrors grant_crypto_period: the payment above is always recorded; a refunded or
              -- revoked row is re-activated by the new payment; an active one or a chargeback block flags the order
              -- for a manual refund instead of granting twice.
              select * into v_sub from public.subscriptions
               where user_id = v_user and provider = 'nowpayments' and plan = 'PRO_LIFETIME' for update;
              if not found then
                insert into public.subscriptions (user_id, provider, plan, status, current_period_end, source_payment_id,
                                                  provider_customer_id, provider_updated_at)
                values (v_user, p_provider, 'PRO_LIFETIME', 'active', null, v_pay.id,
                        nullif(p_effect->>'customer_ref', ''), p_occurred_at);
                update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id;
              elsif v_sub.source_payment_id = v_pay.id then
                update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id;
              elsif v_sub.revoked_reason = 'chargeback' then
                update public.checkout_orders set status = 'refund_required' where id = v_order.id;
                v_result := 'refund_required:chargeback_block';
              elsif v_sub.status = 'active' and v_sub.access_revoked_at is null then
                update public.checkout_orders set status = 'refund_required' where id = v_order.id;
                v_result := 'refund_required:already_owned';
              else
                update public.subscriptions
                   set status = 'active', current_period_end = null, source_payment_id = v_pay.id,
                       past_due_since = null, cancel_at_period_end = false, access_revoked_at = null,
                       revoked_reason = null, provider_updated_at = p_occurred_at
                 where id = v_sub.id;
                update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id;
              end if;
            elsif v_order.plan = 'PRO_LIFETIME' then
              insert into public.subscriptions (user_id, provider, plan, status, current_period_end, source_payment_id,
                                                provider_customer_id, provider_updated_at)
              values (v_user, p_provider, 'PRO_LIFETIME', 'active', null, v_pay.id,
                      nullif(p_effect->>'customer_ref', ''), p_occurred_at)
              on conflict (source_payment_id) where source_payment_id is not null do nothing;
              update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id;
            elsif p_provider = 'nowpayments' then
              if public.grant_crypto_period(v_user, v_order.plan, coalesce(v_order.period_days, 30), v_pay.id) then
                update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id;
              else
                update public.checkout_orders set status = 'refund_required' where id = v_order.id;
                v_result := 'refund_required:chargeback_block';
              end if;
            end if;
            -- Card subscriptions (Paddle, Freemius) get their recurring access from the subscription events, not here.
          end if;
        end if;
      end if;

      -- ------- conclusive non-completion releases the reservation
      if p_effect->>'order_status' in ('expired', 'failed', 'canceled') and v_order_id is not null
         and v_pay.status <> 'succeeded' then
        update public.checkout_orders set status = p_effect->>'order_status'
         where id = v_order_id and status in ('created', 'pending');
      end if;
    end if;

  -- ======================================================= subscription_sync
  elsif v_kind = 'subscription_sync' then
    v_sub_ref := p_effect->>'provider_subscription_id';
    v_status := p_effect->>'status';
    select * into v_sub from public.subscriptions
     where provider = p_provider and provider_subscription_id = v_sub_ref for update;

    if not found then
      if v_order_id is not null then
        select * into v_order from public.checkout_orders where id = v_order_id for update;
      end if;
      if v_order_id is null or not found then
        v_result := 'unlinked';
      elsif v_order.provider <> p_provider or v_order.plan is null or v_order.plan <> p_effect->>'plan'
            or v_order.plan not in ('PRO_MONTHLY', 'PRO_YEARLY') then
        v_result := 'rejected:order_validation_failed';
      elsif v_status not in ('active') then
        v_result := 'ignored';   -- never create access from a non-active first state
      elsif (p_effect->>'period_end') is null then
        v_result := 'rejected:missing_period_end';
      else
        insert into public.subscriptions (user_id, provider, provider_customer_id, provider_subscription_id, plan, status,
                                          current_period_end, cancel_at_period_end, provider_updated_at)
        values (v_order.user_id, p_provider, nullif(p_effect->>'customer_ref', ''), v_sub_ref, v_order.plan, 'active',
                (p_effect->>'period_end')::timestamptz, coalesce((p_effect->>'cancel_at_period_end')::boolean, false), p_occurred_at)
        on conflict (provider, provider_subscription_id) where provider_subscription_id is not null do nothing;
        update public.checkout_orders set status = 'fulfilled', fulfilled_at = now() where id = v_order.id and status <> 'fulfilled';
      end if;
    else
      if v_sub.provider_updated_at is not null and p_occurred_at is not null and p_occurred_at <= v_sub.provider_updated_at then
        v_result := 'stale';     -- older than what we already applied
      elsif v_status = 'trialing' then
        v_result := 'ignored';
      else
        v_new_status := case v_status
          when 'active' then 'active'
          when 'past_due' then 'past_due'
          when 'canceled' then 'canceled'
          when 'paused' then 'canceled'
          else null end;
        if v_new_status is null then
          v_result := 'ignored';
        elsif v_sub.access_revoked_at is not null then
          -- Refund/chargeback revoked this subscription: keep it revoked; only track the timestamp.
          update public.subscriptions set provider_updated_at = p_occurred_at where id = v_sub.id;
          v_result := 'revoked_unchanged';
        else
          update public.subscriptions set
            status = v_new_status,
            -- A recurring plan may switch between monthly and yearly (a Freemius plan change); lifetime never changes here.
            plan = case when p_effect->>'plan' in ('PRO_MONTHLY', 'PRO_YEARLY') and plan in ('PRO_MONTHLY', 'PRO_YEARLY')
                        then p_effect->>'plan' else plan end,
            current_period_end = coalesce((p_effect->>'period_end')::timestamptz, current_period_end),
            cancel_at_period_end = coalesce((p_effect->>'cancel_at_period_end')::boolean, cancel_at_period_end),
            past_due_since = case when v_new_status = 'past_due' then coalesce(past_due_since, p_occurred_at, now()) else null end,
            provider_customer_id = coalesce(nullif(p_effect->>'customer_ref', ''), provider_customer_id),
            provider_updated_at = p_occurred_at
          where id = v_sub.id;
        end if;
      end if;
    end if;

  -- ============================================================== adjustment
  elsif v_kind = 'adjustment' then
    select * into v_pay from public.payments
     where provider = p_provider and provider_payment_id = p_effect->>'provider_payment_id' for update;
    if not found then
      v_result := 'unlinked';
    elsif p_effect->>'status' <> 'approved' or p_effect->>'action' not in ('refund', 'chargeback') then
      v_result := 'ignored';     -- pending/rejected/reversed adjustments, credits and warnings change nothing
    else
      v_amount := coalesce((p_effect->>'amount_minor')::bigint, 0);
      -- apply each provider adjustment exactly once, whatever events announce it
      insert into public.payment_adjustments (provider, adjustment_id, payment_id, action, amount_minor)
      values (p_provider, coalesce(nullif(p_effect->>'adjustment_id', ''), p_event_id), v_pay.id, p_effect->>'action', v_amount)
      on conflict (provider, adjustment_id) do nothing
      returning id into v_adj_id;
      if v_adj_id is null then
        v_result := 'duplicate_adjustment';
      elsif p_effect->>'action' = 'chargeback' then
        update public.payments set status = 'disputed', refunded_minor = least(amount_minor, refunded_minor + v_amount)
         where id = v_pay.id;
        update public.subscriptions set access_revoked_at = now(), revoked_reason = 'chargeback',
               status = case when status in ('active', 'past_due') then 'canceled' else status end
         where source_payment_id = v_pay.id
            or (nullif(p_effect->>'subscription_ref', '') is not null and provider = p_provider
                and provider_subscription_id = p_effect->>'subscription_ref');
        update public.account_slot_grants set status = 'revoked', revoked_at = now(), revoked_reason = 'chargeback'
         where payment_id = v_pay.id and status = 'active';
      else
        update public.payments set refunded_minor = least(amount_minor, refunded_minor + v_amount),
               status = case when (p_effect->>'adj_type') = 'full' or refunded_minor + v_amount >= amount_minor
                             then 'refunded' else status end
         where id = v_pay.id returning * into v_pay;
        if v_pay.status = 'refunded' then
          update public.subscriptions set access_revoked_at = coalesce(access_revoked_at, now()),
                 revoked_reason = coalesce(revoked_reason, 'refund'),
                 status = case when status in ('active', 'past_due') then 'refunded' else status end
           where source_payment_id = v_pay.id
              or (nullif(p_effect->>'subscription_ref', '') is not null and provider = p_provider
                  and provider_subscription_id = p_effect->>'subscription_ref');
          update public.account_slot_grants set status = 'revoked', revoked_at = now(), revoked_reason = 'refund'
           where payment_id = v_pay.id and status = 'active';
        end if;
      end if;
    end if;
  else
    raise exception 'unknown_effect_kind';
  end if;

  update public.webhook_events set processed_at = now(), result = v_result, order_id = v_order_id where id = v_evt_id;
  return jsonb_build_object('result', v_result);
end;
$$;


-- ================================================================ 10. privileges (4.1)
-- This project's default privileges grant EXECUTE on new public functions to anon and authenticated, so every
-- function is revoked from public, anon and authenticated. API functions are then granted to service_role;
-- internal helpers and trigger functions are revoked from service_role too.
revoke all on function public.referral_settings() from public, anon, authenticated;
revoke all on function public.referral_lookup(text) from public, anon, authenticated;
revoke all on function public.referral_start_trial(uuid, integer, integer, text, text[]) from public, anon, authenticated;
revoke all on function public.start_account_trial(uuid, integer) from public, anon, authenticated;
revoke all on function public.referral_apply_code(uuid, text, text[]) from public, anon, authenticated;
revoke all on function public.referral_set_code(uuid, text) from public, anon, authenticated;
revoke all on function public.referral_verify(uuid) from public, anon, authenticated;
revoke all on function public.referral_freemius_charge(text, text, bigint, text, timestamptz) from public, anon, authenticated;
revoke all on function public.referral_freemius_reversal(text, text, text, bigint, text) from public, anon, authenticated;
revoke all on function public.referral_overview(uuid) from public, anon, authenticated;
revoke all on function public.referral_request_withdrawal(uuid, bigint, text, text) from public, anon, authenticated;
revoke all on function public.referral_cancel_withdrawal(uuid, uuid) from public, anon, authenticated;
revoke all on function public.referral_buy_plan(uuid, text, bigint, uuid) from public, anon, authenticated;
revoke all on function public.admin_list_withdrawals(uuid, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_start_withdrawal(uuid, uuid) from public, anon, authenticated;
revoke all on function public.admin_release_withdrawal(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_approve_withdrawal(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_reject_withdrawal(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.admin_correct_withdrawal(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.admin_cancel_referral(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_referral_overview(uuid, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_user_referrals(uuid, uuid) from public, anon, authenticated;
revoke all on function public.admin_list_users(uuid, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_log_action(uuid, uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.billing_apply(text, text, text, timestamptz, jsonb) from public, anon, authenticated;

grant execute on function public.referral_settings() to service_role;
grant execute on function public.referral_lookup(text) to service_role;
grant execute on function public.referral_start_trial(uuid, integer, integer, text, text[]) to service_role;
grant execute on function public.start_account_trial(uuid, integer) to service_role;
grant execute on function public.referral_apply_code(uuid, text, text[]) to service_role;
grant execute on function public.referral_set_code(uuid, text) to service_role;
grant execute on function public.referral_verify(uuid) to service_role;
grant execute on function public.referral_freemius_charge(text, text, bigint, text, timestamptz) to service_role;
grant execute on function public.referral_freemius_reversal(text, text, text, bigint, text) to service_role;
grant execute on function public.referral_overview(uuid) to service_role;
grant execute on function public.referral_request_withdrawal(uuid, bigint, text, text) to service_role;
grant execute on function public.referral_cancel_withdrawal(uuid, uuid) to service_role;
grant execute on function public.referral_buy_plan(uuid, text, bigint, uuid) to service_role;
grant execute on function public.admin_list_withdrawals(uuid, text, integer, integer) to service_role;
grant execute on function public.admin_start_withdrawal(uuid, uuid) to service_role;
grant execute on function public.admin_release_withdrawal(uuid, uuid, text) to service_role;
grant execute on function public.admin_approve_withdrawal(uuid, uuid, text) to service_role;
grant execute on function public.admin_reject_withdrawal(uuid, uuid, text, text) to service_role;
grant execute on function public.admin_correct_withdrawal(uuid, uuid, text, text) to service_role;
grant execute on function public.admin_cancel_referral(uuid, uuid, text) to service_role;
grant execute on function public.admin_referral_overview(uuid, text, text, integer, integer) to service_role;
grant execute on function public.admin_user_referrals(uuid, uuid) to service_role;
grant execute on function public.admin_list_users(uuid, text, text, integer, integer) to service_role;
grant execute on function public.admin_log_action(uuid, uuid, text, text, jsonb) to service_role;
grant execute on function public.billing_apply(text, text, text, timestamptz, jsonb) to service_role;

-- internal: nobody (SECURITY DEFINER callers and triggers run them as the owner)
revoke all on function public.referral_normalize_code(text) from public, anon, authenticated, service_role;
revoke all on function public.referral_reserved_names() from public, anon, authenticated, service_role;
revoke all on function public.referral_code_blocked(text) from public, anon, authenticated, service_role;
revoke all on function public.referral_email_key(text) from public, anon, authenticated, service_role;
revoke all on function public.referral_seen_token(uuid) from public, anon, authenticated, service_role;
revoke all on function public.referral_log_issue(text, text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.referral_ensure_code(uuid) from public, anon, authenticated, service_role;
revoke all on function public.referral_balance_of(uuid) from public, anon, authenticated, service_role;
revoke all on function public.referral_referrer_flags(uuid) from public, anon, authenticated, service_role;
revoke all on function public.referral_attach(uuid, text, text[], text) from public, anon, authenticated, service_role;
revoke all on function public.premium_base_end(uuid) from public, anon, authenticated, service_role;
revoke all on function public.premium_extend(uuid, integer, text, text) from public, anon, authenticated, service_role;
revoke all on function public.premium_extension_rebase(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.premium_clawback(uuid, integer, text) from public, anon, authenticated, service_role;
revoke all on function public.referral_accrue(text, text, uuid, uuid, bigint, text, timestamptz, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.referral_reverse(text, text, text, bigint, text) from public, anon, authenticated, service_role;
revoke all on function public.referral_reverse_friend(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.referral_payment_commission() from public, anon, authenticated, service_role;
revoke all on function public.referral_adjustment_reversal() from public, anon, authenticated, service_role;
revoke all on function public.premium_extension_rebase_trigger() from public, anon, authenticated, service_role;
