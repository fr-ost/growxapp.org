-- The referral program becomes a commission-only affiliate program.
--
-- Until now a verified referral also gave the referrer 7 days of Premium (at most 90 in total) and a friend who used a
-- code got a 21-day trial. From now on a referral earns commission only (10% of the friend's payments for 12 months,
-- unchanged) and a friend gets the same trial as every new account. The website sends the normal trial length to
-- referral_start_trial, so that function needs no change.
--
-- Nothing already earned or promised is taken away (Terms 7.12): bonus days (premium_extensions), trials and history are
-- not touched, and every referral that exists when this runs keeps the 7 days it was made under
-- (referrals.reward_days_promised = 7). Referrals made afterwards have 0.
--
-- Re-created functions, with the same names, arguments and privileges as in 20261205072121_referrals.sql:
--   referral_settings     without reward_days, cap_days and friend_trial_days
--   referral_apply_code   only attaches the code; it no longer extends or starts a trial
--   referral_verify       grants days only when the referral has reward_days_promised
--   referral_overview     the totals no longer carry days_cap
-- No money, balance, commission, withdrawal, trial or subscription code is changed. No row is updated: the new column's
-- first default fills the existing rows.
--
-- Apply it right AFTER the website that no longer promises days is live. That website works with both versions of these
-- functions.

select pg_catalog.set_config('lock_timeout', '3s', true);

-- ================================================================ 1. what existing referrals were promised
alter table public.referrals
  add column if not exists reward_days_promised integer not null default 7
    constraint referrals_reward_days_promised_check check (reward_days_promised between 0 and 7);
alter table public.referrals alter column reward_days_promised set default 0;
comment on column public.referrals.reward_days_promised is
  'Premium days the referrer still gets when this referral is verified: 7 for referrals made before the program became commission only, 0 since.';

-- ================================================================ 2. the numbers of the program
-- src/config/referrals.ts mirrors them; tests/referrals-db.test.ts checks.
create or replace function public.referral_settings()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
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

-- ================================================================ 3. late entry
-- A code entered on the dashboard (within attach_window_days of signing up, before any X account).
create or replace function public.referral_apply_code(p_user uuid, p_code text, p_device text[] default '{}'::text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if p_user is null or not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('status', 'no_account');
  end if;
  -- serialized with register_x_account and referral_start_trial of the same account
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_user::text, 0));
  if exists (select 1 from public.x_account_bindings where user_id = p_user)
     or exists (select 1 from public.x_account_binding_events where user_id = p_user and action = 'linked') then
    return jsonb_build_object('status', 'has_x_account');
  end if;

  -- the account-age rule lives in referral_attach (not_new), reported here as too_late
  v_status := public.referral_attach(p_user, p_code, p_device, 'late');
  return jsonb_build_object('status', case when v_status = 'not_new' then 'too_late' else v_status end);
end;
$$;

-- ================================================================ 4. verification
create or replace function public.referral_verify(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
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

  -- Premium days only for a referral made while the program still gave them: it keeps the terms it was made under,
  -- with the old limit of 90 days per referrer.
  if v_ref.reward_days_promised > 0 then
    if not exists (select 1 from public.profiles where id = v_ref.referrer_id) then
      v_note := 'referrer_deleted';
    elsif public.premium_base_end(v_ref.referrer_id) = 'infinity'::timestamptz then
      v_note := 'lifetime';
    else
      v_left := 90 - coalesce((select sum(days) from public.premium_extension_events
                                where user_id = v_ref.referrer_id and source = 'referral_reward'), 0);
      if v_left <= 0 then
        v_note := 'cap_reached';
      else
        v_days := least(v_ref.reward_days_promised, v_left);
        v_exp := public.premium_extend(v_ref.referrer_id, v_days, 'referral_reward', 'reward:' || p_user::text);
        if v_exp is null then
          v_days := 0;
          v_note := 'lifetime';
        else
          v_note := case when v_days = v_ref.reward_days_promised then 'granted' else 'partial' end;
        end if;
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

-- ================================================================ 5. dashboard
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

-- ================================================================ 6. privileges (unchanged, stated again)
revoke all on function public.referral_settings() from public, anon, authenticated;
revoke all on function public.referral_apply_code(uuid, text, text[]) from public, anon, authenticated;
revoke all on function public.referral_verify(uuid) from public, anon, authenticated;
revoke all on function public.referral_overview(uuid) from public, anon, authenticated;
grant execute on function public.referral_settings() to service_role;
grant execute on function public.referral_apply_code(uuid, text, text[]) to service_role;
grant execute on function public.referral_verify(uuid) to service_role;
grant execute on function public.referral_overview(uuid) to service_role;
