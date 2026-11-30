-- At most 10 purchased X account slots per GrowX account, enforced where slot orders are created.
--
-- create_checkout_order is replaced with the SAME signature and the same body as 20261016165539_admin_gifts_early_bird
-- (checked identical to production on 2026-11-30), with one change in the X_ACCOUNT_SLOT block: a new slot order is
-- refused with 'slot_limit_reached' when the user's ACTIVE paid slots plus open slot orders (created or pending, with an
-- unexpired reservation) already reach 10. The 10 is MAX_PURCHASED_X_ACCOUNT_SLOTS in src/config/x-account-slots.ts:
-- keep the two equal. Every order creation holds the same advisory lock, so simultaneous requests cannot pass the limit.
-- The existing cap of 3 open slot orders is unchanged.
--
-- Not counted: refunded or charged-back slots (account_slot_grants.status = 'revoked') and administrator gifts
-- (account_slot_gifts). Nothing existing changes: no slot is revoked, no order is closed, and billing_apply is untouched,
-- so a slot that was paid for is always granted (a payment that arrives after its 1 hour reservation expired is the one
-- way past 10).
create or replace function public.create_checkout_order(
  p_user_id uuid, p_provider text, p_product text, p_plan text,
  p_amount_minor bigint, p_currency text, p_asset text, p_period_days integer, p_ttl_seconds integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_slots int;
  v_open int;
  v_cap int;
  v_enabled boolean;
  v_owned_slots int;
  v_open_slot_orders int;
begin
  -- Serialise with the early-adopter allocator and other order creations.
  perform pg_advisory_xact_lock(hashtextextended('growx.early_adopter', 0));

  if p_plan is not null and exists (select 1 from public.subscriptions
              where user_id = p_user_id and plan = 'PRO_LIFETIME' and status = 'active' and access_revoked_at is null) then
    return jsonb_build_object('status', 'error', 'code', 'already_owned');
  end if;

  if p_provider = 'paddle' and p_plan in ('PRO_MONTHLY', 'PRO_YEARLY') and exists (
       select 1 from public.subscriptions
        where user_id = p_user_id and provider = 'paddle' and plan in ('PRO_MONTHLY', 'PRO_YEARLY')
          and status in ('active', 'past_due') and access_revoked_at is null) then
    return jsonb_build_object('status', 'error', 'code', 'already_subscribed');
  end if;

  if p_product = 'X_ACCOUNT_SLOT' then
    select coalesce(sum(slots), 0) into v_owned_slots from public.account_slot_grants
     where user_id = p_user_id and status = 'active';
    select count(*) into v_open_slot_orders from public.checkout_orders
     where user_id = p_user_id and product = 'X_ACCOUNT_SLOT' and status in ('created', 'pending')
       and (reservation_expires_at is null or reservation_expires_at > now());
    -- 10 = MAX_PURCHASED_X_ACCOUNT_SLOTS (src/config/x-account-slots.ts).
    if v_owned_slots + v_open_slot_orders >= 10 then
      return jsonb_build_object('status', 'error', 'code', 'slot_limit_reached');
    end if;
    if v_open_slot_orders >= 3 then
      return jsonb_build_object('status', 'error', 'code', 'too_many_open_orders');
    end if;
  end if;

  if p_product = 'PRO_LIFETIME_EARLY' then
    update public.checkout_orders set status = 'expired'
     where product = 'PRO_LIFETIME_EARLY' and status in ('created', 'pending')
       and reservation_expires_at is not null and reservation_expires_at <= now();
    if exists (select 1 from public.checkout_orders
                where user_id = p_user_id and product = 'PRO_LIFETIME_EARLY'
                  and status in ('created', 'pending', 'fulfilled', 'refund_required')) then
      return jsonb_build_object('status', 'error', 'code', 'early_already_held');
    end if;
    select sales_cap, enabled into v_cap, v_enabled from public.early_bird_settings where id = 1;
    if not coalesce(v_enabled, false) then
      return jsonb_build_object('status', 'error', 'code', 'early_disabled');
    end if;
    select count(*) into v_slots from public.early_adopter_slots;
    if v_slots >= coalesce(v_cap, 0) then
      return jsonb_build_object('status', 'error', 'code', 'early_sold_out');
    end if;
    select count(*) into v_open from public.checkout_orders
     where product = 'PRO_LIFETIME_EARLY' and status in ('created', 'pending')
       and reservation_expires_at is not null and reservation_expires_at > now();
    if v_slots + v_open >= v_cap then
      return jsonb_build_object('status', 'error', 'code', 'early_unavailable');
    end if;
  end if;

  insert into public.checkout_orders (user_id, provider, product, plan, expected_amount_minor, currency, asset, period_days, reservation_expires_at)
  values (p_user_id, p_provider, p_product, p_plan, p_amount_minor, upper(p_currency), p_asset, p_period_days,
          now() + make_interval(secs => p_ttl_seconds))
  returning id into v_id;
  return jsonb_build_object('status', 'ok', 'order_id', v_id);
end;
$$;

-- Unchanged privileges (CREATE OR REPLACE keeps them; restated so this file stands on its own): service role only.
revoke all on function public.create_checkout_order(uuid, text, text, text, bigint, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.create_checkout_order(uuid, text, text, text, bigint, text, text, integer, integer) to service_role;
