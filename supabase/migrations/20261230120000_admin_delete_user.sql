-- Deleting an account for good, by an administrator (docs/ADMIN.md, "Deleting an account").
--
-- Before this file an account that had ever opened a checkout could not be deleted at all (payments and
-- checkout_orders point at it ON DELETE RESTRICT). Deleting any other account erased its trial record, so the same X
-- account could start a second free trial, and left its email address and X usernames behind in the logs.
--
-- New: admin_delete_check(admin, user) says what stands in the way of deleting the account now, and
-- admin_delete_user(admin, user, email, reason) deletes it. Both are executable by the website's server (service_role)
-- only and work only for an administrator. A deletion is one transaction: all of it happens, or nothing does.
--
-- What stays after a deletion, and why (the privacy policy says the same):
--   * payments where money arrived and their orders, for accounting. They lose the account (user_id becomes NULL).
--   * commission, balance and payout records, for accounting (they never had a foreign key; only the old id is left).
--   * the X username that used the free trial, so it cannot be used for a second one or count as a new user for a
--     referral. It loses the account too.
--   * the referral code stays taken. Audit entries stay, without the text an administrator typed about the person and
--     without email addresses.
--
-- Changes to existing objects (no existing row changes):
--   * payments.user_id, checkout_orders.user_id and trials.user_id may be NULL, which means "the account was deleted";
--     a trigger still refuses a NEW row without an account. The foreign keys stay as they are, so every other way to
--     delete an account with payments or orders (the Supabase dashboard, SQL) is still refused.
--   * payments_touch and checkout_orders_touch no longer change updated_at when only the account goes away: invoices
--     read the refund date from payments.updated_at.
--   * premium_gift_events_append_only and x_account_binding_events_append_only let admin_delete_user, for the account it
--     is deleting, blank the typed text in four logs and remove the X link history. Everything else stays refused.
--   * admin_actions_action_check gains 'delete_account'. admin_log_action does not: only admin_delete_user writes it.
--   * referral_verify also looks at the kept trials of deleted accounts (one comparison).
--
-- Apply in ONE transaction (see 20261205072121_referrals.sql). Section 0 takes every lock this file needs on existing
-- tables up front and gives up after 3 seconds, so on a busy database it fails and changes nothing: just try again.

-- ================================================================ 0. locks
select pg_catalog.set_config('lock_timeout', '3s', true);
do $lock$
begin
  -- Orders first: billing_apply locks its order before its payment.
  lock table public.checkout_orders, public.payments, public.trials, public.admin_actions in access exclusive mode;
end
$lock$;

-- ================================================================ 1. records that outlive the account
alter table public.payments alter column user_id drop not null;
alter table public.checkout_orders alter column user_id drop not null;
alter table public.trials alter column user_id drop not null;

comment on column public.payments.user_id is 'NULL = the account was deleted (admin_delete_user); the payment is kept for accounting.';
comment on column public.checkout_orders.user_id is 'NULL = the account was deleted (admin_delete_user); the order is kept with its payment.';
comment on column public.trials.user_id is 'NULL = the account was deleted (admin_delete_user); the X username is kept so it cannot start another free trial.';

create or replace function public.require_account()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'user_id is required: only a deleted account leaves a row without one' using errcode = '23502';
end;
$$;
create trigger payments_require_account before insert on public.payments
  for each row when (new.user_id is null) execute function public.require_account();
create trigger checkout_orders_require_account before insert on public.checkout_orders
  for each row when (new.user_id is null) execute function public.require_account();
create trigger trials_require_account before insert on public.trials
  for each row when (new.user_id is null) execute function public.require_account();

drop trigger payments_touch on public.payments;
create trigger payments_touch before update on public.payments
  for each row when (new.user_id is not distinct from old.user_id) execute function public.touch_updated_at();
drop trigger checkout_orders_touch on public.checkout_orders;
create trigger checkout_orders_touch before update on public.checkout_orders
  for each row when (new.user_id is not distinct from old.user_id) execute function public.touch_updated_at();

-- ================================================================ 2. the audit logs
alter table public.admin_actions drop constraint admin_actions_action_check,
  add constraint admin_actions_action_check check (action in (
    'revoke_sessions', 'suspend', 'unsuspend', 'confirm_email', 'send_password_reset', 'change_email',
    'withdrawal_start', 'withdrawal_release', 'withdrawal_paid', 'withdrawal_reject', 'withdrawal_correct',
    'referral_cancel', 'freemius_resync', 'delete_account'));

-- Used by ten append-only tables. growx.erase_user holds the id of the account admin_delete_user is deleting, inside
-- that transaction only. It opens exactly this: in four logs, the free text of the rows about that account may be taken
-- away. Text can never be rewritten, no other column can change, no row can be deleted, and the money tables are not on
-- the list. No API role may update these tables anyway (service_role can only read them).
create or replace function public.premium_gift_events_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_erase text := nullif(current_setting('growx.erase_user', true), '');
  v_text text[] := array['reason', 'details', 'detail'];
  v_old jsonb;
  v_new jsonb;
begin
  if tg_op = 'UPDATE' and v_erase is not null
     and tg_table_name in ('admin_actions', 'premium_gift_events', 'account_slot_gift_events', 'referral_events') then
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    if v_erase in (v_old ->> 'target_user_id', v_old ->> 'user_id', v_old ->> 'referred_user_id', v_old ->> 'referrer_id',
                   v_old -> 'details' ->> 'referrer_id')
       and v_new - v_text = v_old - v_text
       and v_new ->> 'reason' is null
       and coalesce(v_old -> 'details', v_old -> 'detail', '{}'::jsonb) @> coalesce(v_new -> 'details', v_new -> 'detail', '{}'::jsonb) then
      return new;
    end if;
  end if;
  raise exception 'audit_log_append_only' using errcode = '42501';
end;
$$;

create or replace function public.x_account_binding_events_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- admin_delete_user() removes the X link history of the account it is deleting.
  if tg_op = 'DELETE' and old.user_id::text = nullif(current_setting('growx.erase_user', true), '') then
    return old;
  end if;
  raise exception 'x_account_binding_events_append_only' using errcode = '42501';
end;
$$;

-- ================================================================ 3. referrals: the kept trial of a deleted account counts
-- The function of 20261224032650 with one comparison changed (user_id <> p_user never matched a trial without an
-- account): an X account that used the free trial of a deleted account is not a new user for a referral either.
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
         or exists (select 1 from public.trials where x_username_normalized = v_norm and user_id is distinct from p_user);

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

-- ================================================================ 4. may this account be deleted now?
-- {status: 'ok', blocks: [...]} or {status: 'user_not_found'}. Blocks, in this order:
--   self, target_is_admin  never the administrator's own account or another administrator
--   card_renews            a monthly or yearly card plan that still renews: Freemius would keep charging the card of
--                          someone who no longer has an account. Cancel it in Freemius first. A failed renewal is retried
--                          for a while, so a plan counts until 30 days after its paid time ended.
--   payout_open            a payout request that is not finished (Terms 7.13)
--   payment_open           a checkout opened in the last hour, or crypto on its way (a stuck one counts for a day)
create or replace function public.admin_delete_check(p_admin uuid, p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_blocks text[] := '{}';
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if not exists (select 1 from auth.users where id = p_user) then
    return jsonb_build_object('status', 'user_not_found');
  end if;
  if p_user = p_admin then
    v_blocks := array_append(v_blocks, 'self');
  elsif public._is_admin(p_user) then
    v_blocks := array_append(v_blocks, 'target_is_admin');
  end if;
  if exists (select 1 from public.subscriptions
              where user_id = p_user and provider = 'freemius' and plan in ('PRO_MONTHLY', 'PRO_YEARLY')
                and status in ('active', 'past_due') and not cancel_at_period_end and access_revoked_at is null
                and current_period_end > now() - interval '30 days') then
    v_blocks := array_append(v_blocks, 'card_renews');
  end if;
  if exists (select 1 from public.withdrawal_requests where user_id = p_user and status in ('pending', 'processing')) then
    v_blocks := array_append(v_blocks, 'payout_open');
  end if;
  if exists (select 1 from public.checkout_orders
              where user_id = p_user and status in ('created', 'pending') and reservation_expires_at > now())
     or exists (select 1 from public.payments
                 where user_id = p_user and status in ('confirming', 'partially_paid') and updated_at > now() - interval '1 day') then
    v_blocks := array_append(v_blocks, 'payment_open');
  end if;
  return jsonb_build_object('status', 'ok', 'blocks', to_jsonb(v_blocks));
end;
$$;

-- ================================================================ 5. the deletion
-- p_email must be the account's address as the administrator typed it (the user id for an account without one).
-- p_reason is one of three fixed codes, so no personal text can land in the log.
-- Returns {status: 'deleted', payments_kept, orders_kept, trial_kept} | blocked (blocks) | user_not_found |
-- email_mismatch | reason_required.
create or replace function public.admin_delete_user(p_admin uuid, p_user uuid, p_email text, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_check jsonb;
  v_payments bigint;
  v_orders bigint;
  v_trial boolean;
  v_kept jsonb;
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if p_reason is null or p_reason not in ('user_request', 'duplicate', 'abuse') then
    return jsonb_build_object('status', 'reason_required');
  end if;

  -- The locks of every writer that could still add something to this account, in the one order used everywhere
  -- (orders and payments, X accounts, trial, gifts, referrals). Then the checks, so nothing slips in after them.
  perform pg_advisory_xact_lock(hashtextextended('growx.early_adopter', 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.trial:' || p_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.gift:' || p_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('growx.referral:' || p_user::text, 0));
  select nullif(btrim(email), '') into v_email from auth.users where id = p_user for update;

  v_check := public.admin_delete_check(p_admin, p_user);
  if v_check ->> 'status' <> 'ok' then
    return v_check;
  end if;
  if v_check -> 'blocks' <> '[]'::jsonb then
    return jsonb_build_object('status', 'blocked', 'blocks', v_check -> 'blocks');
  end if;
  if lower(btrim(coalesce(p_email, ''))) <> lower(coalesce(v_email, p_user::text)) then
    return jsonb_build_object('status', 'email_mismatch');
  end if;

  -- The X username that used the free trial stays taken for trials; a trial without one goes with the account.
  update public.trials set user_id = null, status = case when status = 'active' then 'expired' else status end
   where user_id = p_user and x_username_normalized is not null;
  v_trial := found;

  -- Checkouts and payment attempts that never brought money go. The rest is accounting: it stays, without the account.
  delete from public.payments
   where user_id = p_user and status in ('pending', 'failed', 'expired') and refunded_minor = 0
     and coalesce(asset_received, '') !~ '[1-9]';
  delete from public.checkout_orders o
   where o.user_id = p_user and o.status not in ('fulfilled', 'refund_required')
     and not exists (select 1 from public.payments p where p.order_id = o.id);
  update public.checkout_orders set user_id = null where user_id = p_user;
  get diagnostics v_orders = row_count;
  update public.payments set user_id = null where user_id = p_user;
  get diagnostics v_payments = row_count;

  -- What administrators typed about this person, and the addresses in "change email" entries.
  perform set_config('growx.erase_user', p_user::text, true);
  update public.admin_actions set reason = null, details = details - array['from', 'to']
   where target_user_id = p_user or (action = 'referral_cancel' and details ->> 'referrer_id' = p_user::text);
  update public.premium_gift_events set reason = null where user_id = p_user;
  update public.account_slot_gift_events set reason = null where user_id = p_user;
  update public.referral_events set detail = detail - 'reason'
   where action = 'canceled' and (referred_user_id = p_user or referrer_id = p_user);
  update public.referrals set decision_reason = null where referrer_id = p_user and decision_reason is not null;

  -- The account itself. Its profile, sign-ins, plan, trial, gifts, X accounts, country and referral go with it.
  delete from auth.users where id = p_user;
  delete from public.x_account_binding_events where user_id = p_user;
  perform set_config('growx.erase_user', '', true);

  -- Supabase Auth keeps half-finished sign-ins by user id, without a foreign key.
  if to_regclass('auth.flow_state') is not null then
    execute 'delete from auth.flow_state where user_id = $1' using p_user;
  end if;

  v_kept := jsonb_build_object('payments_kept', v_payments, 'orders_kept', v_orders, 'trial_kept', v_trial);
  insert into public.admin_actions (admin_id, target_user_id, action, reason, details)
  values (p_admin, p_user, 'delete_account', p_reason, v_kept);
  return jsonb_build_object('status', 'deleted') || v_kept;
end;
$$;

-- ================================================================ 6. privileges
revoke all on function public.require_account() from public, anon, authenticated, service_role;
revoke all on function public.admin_delete_check(uuid, uuid) from public, anon, authenticated;
revoke all on function public.admin_delete_user(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_delete_check(uuid, uuid) to service_role;
grant execute on function public.admin_delete_user(uuid, uuid, text, text) to service_role;
