-- Freemius as a third billing provider ('freemius'): card payments, with Freemius as the merchant of record.
--
-- Card purchases reuse the billing core exactly like Paddle was designed to: a server-created order (same rules as
-- crypto: the early-bird reservation and its shared 100 count, the 10 purchased slot limit and the 3 open slot orders),
-- then billing_apply() effects built by the server from the purchase it re-fetched from Freemius:
--   * 'payment' (provider_payment_id = Freemius license id) fulfils lifetime, early bird (claims the shared spot) and
--     slots; card subscriptions get their access from 'subscription_sync' (period end = license expiration).
--   * 'adjustment' revokes access on a full refund or a chargeback.
-- Changes, all additive for the existing providers:
--   1. provider checks accept 'freemius'; slots may be bought by card.
--   2. create_checkout_order: the one-renewing-subscription rule also applies to Freemius (same body otherwise; based
--      on 20261130160017_slot_purchase_limit).
--   3. billing_apply: accepts 'freemius', validates card orders by product + currency like Paddle, and lets a
--      recurring plan switch between monthly and yearly (same body otherwise; based on 20261016165539).
--   4. freemius_bind_order(): ties a Freemius license to the buyer's order (service role only).
-- Nothing existing changes: no order, payment, subscription or slot is modified.

-- ------------------------------------------------------------ 1. providers
alter table public.checkout_orders drop constraint checkout_orders_provider_check,
  add constraint checkout_orders_provider_check check (provider in ('paddle', 'nowpayments', 'freemius'));
alter table public.payments drop constraint payments_provider_check,
  add constraint payments_provider_check check (provider in ('paddle', 'nowpayments', 'freemius'));
alter table public.subscriptions drop constraint subscriptions_provider_check,
  add constraint subscriptions_provider_check check (provider in ('paddle', 'nowpayments', 'freemius'));
alter table public.payment_adjustments drop constraint payment_adjustments_provider_check,
  add constraint payment_adjustments_provider_check check (provider in ('paddle', 'nowpayments', 'freemius'));
alter table public.webhook_events drop constraint webhook_events_provider_check,
  add constraint webhook_events_provider_check check (provider in ('paddle', 'nowpayments', 'freemius'));

-- Slots can be bought with crypto or by card.
alter table public.checkout_orders drop constraint checkout_orders_plan_matches_product,
  add constraint checkout_orders_plan_matches_product check (
  case product
    when 'PRO_MONTHLY' then plan is not distinct from 'PRO_MONTHLY'
    when 'PRO_YEARLY' then plan is not distinct from 'PRO_YEARLY'
    when 'PRO_LIFETIME' then plan is not distinct from 'PRO_LIFETIME'
    when 'PRO_LIFETIME_EARLY' then plan is not distinct from 'PRO_LIFETIME'
    when 'X_ACCOUNT_SLOT' then plan is null and provider in ('nowpayments', 'freemius') and period_days is null
    else false
  end
);

-- ------------------------------------------------------------ 2. order creation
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

  -- One renewing card subscription per provider: plan changes happen in that provider's portal, not as a second order.
  if p_provider in ('paddle', 'freemius') and p_plan in ('PRO_MONTHLY', 'PRO_YEARLY') and exists (
       select 1 from public.subscriptions
        where user_id = p_user_id and provider = p_provider and plan in ('PRO_MONTHLY', 'PRO_YEARLY')
          and status in ('active', 'past_due') and access_revoked_at is null
          and (p_provider = 'paddle' or current_period_end > now())) then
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

-- ------------------------------------------------------------ 3. billing_apply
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
                                   order_id, provider_status, asset, asset_expected, asset_received)
      values (v_user, p_provider, p_effect->>'provider_payment_id', p_effect->>'product', v_amount,
              upper(p_effect->>'currency'), v_status, v_order_id, p_effect->>'provider_status',
              p_effect->>'asset', p_effect->>'asset_expected', p_effect->>'asset_received')
      on conflict (provider, provider_payment_id) do update set
        status = case
          when public.payments.status in ('refunded', 'disputed') then public.payments.status
          when public.payments.status = 'succeeded' and excluded.status <> 'succeeded' then public.payments.status
          else excluded.status end,
        provider_status = excluded.provider_status,
        asset_received = coalesce(excluded.asset_received, public.payments.asset_received),
        order_id = coalesce(public.payments.order_id, excluded.order_id)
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

-- ------------------------------------------------------------ 4. binding a Freemius license to its order
create or replace function public.freemius_bind_order(
  p_license text, p_email text, p_product text, p_amount_minor bigint, p_currency text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_matches int;
  v_order public.checkout_orders;
begin
  if coalesce(trim(p_license), '') = '' or length(p_license) > 64
     or p_product is null or p_product not in ('PRO_MONTHLY', 'PRO_YEARLY', 'PRO_LIFETIME', 'PRO_LIFETIME_EARLY', 'X_ACCOUNT_SLOT')
     or coalesce(p_amount_minor, 0) <= 0 or coalesce(p_currency, '') !~ '^[A-Za-z]{3}$' then
    return jsonb_build_object('status', 'error', 'code', 'invalid_request');
  end if;

  -- Same lock as order creation and billing_apply: binding never interleaves with them.
  perform pg_advisory_xact_lock(hashtextextended('growx.early_adopter', 0));

  -- 1. Already bound: the order that carries this license.
  select * into v_order from public.checkout_orders where provider = 'freemius' and provider_ref = p_license;
  if found then
    return jsonb_build_object('status', 'ok', 'order_id', v_order.id, 'user_id', v_order.user_id, 'bound', 'existing');
  end if;

  -- 2. The buyer: a payment already recorded for this license, else the one account with the checkout email
  --    (the checkout is created for the signed-in user with that email, read-only).
  select user_id into v_user from public.payments where provider = 'freemius' and provider_payment_id = p_license;
  if v_user is null then
    select count(*) into v_matches from auth.users where lower(email) = lower(trim(coalesce(p_email, '')));
    if v_matches = 1 then
      select id into v_user from auth.users where lower(email) = lower(trim(coalesce(p_email, '')));
    end if;
  end if;
  if v_user is null then
    return jsonb_build_object('status', 'error', 'code', 'user_not_found');
  end if;

  -- 3. The oldest open card order of this user for this product that has no license yet.
  select * into v_order from public.checkout_orders
   where user_id = v_user and provider = 'freemius' and product = p_product
     and status in ('created', 'pending') and provider_ref is null
   order by created_at
   limit 1
   for update;
  if found then
    update public.checkout_orders set provider_ref = p_license, status = 'pending' where id = v_order.id;
    return jsonb_build_object('status', 'ok', 'order_id', v_order.id, 'user_id', v_user, 'bound', 'open_order');
  end if;

  -- 4. No open order (it was closed, or the purchase did not start on our site): record one so the payment can be
  --    applied. It starts with an expired reservation, so an early-bird purchase only fulfils while spots remain
  --    (billing_apply); anything else that was paid for is fulfilled.
  begin
    insert into public.checkout_orders (user_id, provider, product, plan, expected_amount_minor, currency, asset, period_days,
                                        provider_ref, status, reservation_expires_at)
    values (v_user, 'freemius', p_product,
            case p_product when 'X_ACCOUNT_SLOT' then null when 'PRO_LIFETIME_EARLY' then 'PRO_LIFETIME' else p_product end,
            p_amount_minor, upper(p_currency), null, null, p_license, 'pending', now())
    returning * into v_order;
  exception when unique_violation then
    -- e.g. a second early-bird order for an account that already holds one: needs a manual look (refund).
    return jsonb_build_object('status', 'error', 'code', 'conflict');
  end;
  return jsonb_build_object('status', 'ok', 'order_id', v_order.id, 'user_id', v_user, 'bound', 'new_order');
end;
$$;

-- ------------------------------------------------------------ privileges (service role only)
revoke all on function public.create_checkout_order(uuid, text, text, text, bigint, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.create_checkout_order(uuid, text, text, text, bigint, text, text, integer, integer) to service_role;
revoke all on function public.billing_apply(text, text, text, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.billing_apply(text, text, text, timestamptz, jsonb) to service_role;
revoke all on function public.freemius_bind_order(text, text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.freemius_bind_order(text, text, text, bigint, text) to service_role;
