-- Freemius lifetime purchases were recorded with amount_minor = 0.
--
-- syncFreemiusLicense() took the amount from the SDK's purchase.initialAmount, which comes from the license's
-- subscription. A lifetime license has no subscription, so it was null and the payment row (and the admin revenue,
-- which sums payments.amount_minor) showed $0. The sync now takes a lifetime amount from the license's first live
-- charge in Freemius's payments list. billing_apply() never changes the amount of an existing payment (the payment
-- event is also deduplicated per license), so rows written before the fix are filled in by this function, called by
-- every sync of a non-recurring license.
--
-- It only ever fills an amount that is 0: it never lowers or overwrites a real amount, never creates a payment and
-- never changes a status. The amount always comes from Freemius (payments.json gross), never from a request.

create or replace function public.freemius_fill_payment_amount(p_license text, p_amount_minor bigint, p_currency text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_license is null or p_license !~ '^\d{1,20}$'
     or p_amount_minor is null or p_amount_minor <= 0 or p_amount_minor > 100000000
     or p_currency is null or p_currency !~ '^[A-Za-z]{3}$' then
    return jsonb_build_object('status', 'invalid_request');
  end if;
  update public.payments
     set amount_minor = p_amount_minor
   where provider = 'freemius'
     and provider_payment_id = p_license
     and amount_minor = 0
     and currency = upper(p_currency)
  returning id into v_id;
  if v_id is null then
    return jsonb_build_object('status', 'unchanged');
  end if;
  return jsonb_build_object('status', 'filled', 'payment_id', v_id);
end;
$$;

revoke all on function public.freemius_fill_payment_amount(text, bigint, text) from public, anon, authenticated;
grant execute on function public.freemius_fill_payment_amount(text, bigint, text) to service_role;

-- Audit log: allow 'freemius_resync' (an admin re-reading a Freemius license from Freemius on /admin/payments).
-- The same constraint and function as in 20261205072121_referrals.sql, with that one action added to both.
alter table public.admin_actions drop constraint if exists admin_actions_action_check,
  add constraint admin_actions_action_check check (action in (
    'revoke_sessions', 'suspend', 'unsuspend', 'confirm_email', 'send_password_reset', 'change_email',
    'withdrawal_start', 'withdrawal_release', 'withdrawal_paid', 'withdrawal_reject', 'withdrawal_correct',
    'referral_cancel', 'freemius_resync'));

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
                      'referral_cancel', 'freemius_resync') then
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

revoke all on function public.admin_log_action(uuid, uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.admin_log_action(uuid, uuid, text, text, jsonb) to service_role;
