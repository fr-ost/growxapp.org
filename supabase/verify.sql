-- READ-ONLY diagnostic. Paste into the Supabase SQL Editor of the project that
-- Vercel is connected to. Every row should show ok = true.
-- It reads catalog information and counts only; it returns no user data.
with checks(item, ok) as (
  select 'table public.' || t, to_regclass('public.' || t) is not null
  from unnest(array['profiles','x_profiles','x_profile_history','trials','subscriptions','payments','webhook_events','early_adopter_slots','checkout_orders','payment_adjustments']) t
  union all
  select 'column subscriptions.past_due_since',
         exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'subscriptions' and column_name = 'past_due_since')
  union all
  select 'column ' || c, exists (select 1 from information_schema.columns where table_schema = 'public' and (table_name || '.' || column_name) = c)
  from unnest(array['subscriptions.access_revoked_at','subscriptions.provider_updated_at','payments.order_id','payments.refunded_minor','webhook_events.result']) c
  union all
  select 'function public.' || f,
         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f)
  from unnest(array['start_trial','claim_early_adopter_slot','early_adopter_available','ensure_my_profile','handle_new_user','billing_apply','create_checkout_order','attach_order_ref','close_checkout_order','grant_crypto_period','early_adopter_state']) f
  union all
  select 'trigger on_auth_user_created', exists (select 1 from pg_trigger where tgname = 'on_auth_user_created')
  union all
  select 'RLS enabled on public.' || c.relname, c.relrowsecurity
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    and c.relname in ('profiles','x_profiles','x_profile_history','trials','subscriptions','payments','webhook_events','early_adopter_slots','checkout_orders')
  union all
  select 'authenticated can SELECT public.' || t,
         to_regclass('public.' || t) is not null and has_table_privilege('authenticated', 'public.' || t, 'SELECT')
  from unnest(array['profiles','x_profiles','trials','subscriptions','payments']) t
  union all
  select 'anon has NO access to public.' || t,
         to_regclass('public.' || t) is null or not has_table_privilege('anon', 'public.' || t, 'SELECT')
  from unnest(array['profiles','x_profiles','trials','subscriptions','payments']) t
  union all
  select 'authenticated can SELECT public.checkout_orders', to_regclass('public.checkout_orders') is not null and has_table_privilege('authenticated', 'public.checkout_orders', 'SELECT')
  union all
  select 'authenticated can NOT write public.' || t,
         to_regclass('public.' || t) is null or not (has_table_privilege('authenticated', 'public.' || t, 'INSERT') or has_table_privilege('authenticated', 'public.' || t, 'UPDATE') or has_table_privilege('authenticated', 'public.' || t, 'DELETE'))
  from unnest(array['checkout_orders','payments','subscriptions','trials','webhook_events','early_adopter_slots']) t
  union all
  select 'authenticated can NOT execute public.' || f,
         to_regprocedure('public.' || f) is null or not has_function_privilege('authenticated', to_regprocedure('public.' || f), 'EXECUTE')
  from unnest(array['billing_apply(text,text,text,timestamptz,jsonb)','early_adopter_state()','create_checkout_order(uuid,text,text,text,bigint,text,text,integer,integer)','grant_crypto_period(uuid,text,integer,uuid)']) f
  union all
  -- X account bindings + slots (20261016100712_x_account_bindings)
  select 'table public.' || t || ' (RLS on, authenticated read-only, no anon)',
         to_regclass('public.' || t) is not null
         and (select relrowsecurity from pg_class where oid = to_regclass('public.' || t))
         and has_table_privilege('authenticated', 'public.' || t, 'SELECT')
         and not (has_table_privilege('authenticated', 'public.' || t, 'INSERT') or has_table_privilege('authenticated', 'public.' || t, 'UPDATE') or has_table_privilege('authenticated', 'public.' || t, 'DELETE'))
         and not has_table_privilege('anon', 'public.' || t, 'SELECT')
  from unnest(array['x_account_bindings','x_account_binding_events','account_slot_grants']) t
  union all
  select 'global unique index on active X usernames',
         exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'x_account_bindings_active_username_key' and indexdef ilike '%unique%')
  union all
  select 'X binding guard trigger', exists (select 1 from pg_trigger where tgname = 'x_account_bindings_guard')
  union all
  select 'service_role may run register_x_account only', to_regprocedure('public.register_x_account(uuid,text)') is not null
         and has_function_privilege('service_role', to_regprocedure('public.register_x_account(uuid,text)'), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.register_x_account(uuid,text)'), 'EXECUTE')
  union all
  select 'no API role may run support_change_x_account', to_regprocedure('public.support_change_x_account(uuid,text,text,text,text)') is not null
         and not has_function_privilege('service_role', to_regprocedure('public.support_change_x_account(uuid,text,text,text,text)'), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.support_change_x_account(uuid,text,text,text,text)'), 'EXECUTE')
         and not has_function_privilege('anon', to_regprocedure('public.support_change_x_account(uuid,text,text,text,text)'), 'EXECUTE')
  union all
  -- admin: gifts + early-bird editor (20261016165539_admin_gifts_early_bird)
  select 'table public.' || t || ' (RLS on, no anon, no authenticated writes)',
         to_regclass('public.' || t) is not null
         and (select relrowsecurity from pg_class where oid = to_regclass('public.' || t))
         and not has_table_privilege('anon', 'public.' || t, 'SELECT')
         and not (has_table_privilege('authenticated', 'public.' || t, 'INSERT') or has_table_privilege('authenticated', 'public.' || t, 'UPDATE') or has_table_privilege('authenticated', 'public.' || t, 'DELETE'))
  from unnest(array['admins','premium_gifts','premium_gift_events','early_bird_settings','early_bird_events']) t
  union all
  select 'early_bird_settings has its one row', to_regclass('public.early_bird_settings') is not null and (select count(*) from public.early_bird_settings) = 1
  union all
  select 'authenticated can NOT execute public.' || f,
         to_regprocedure('public.' || f) is null or not has_function_privilege('authenticated', to_regprocedure('public.' || f), 'EXECUTE')
  from unnest(array['admin_grant_gift(uuid,uuid,text,text)','admin_extend_gift(uuid,uuid,text,text)','admin_revoke_gift(uuid,uuid,text)','admin_set_early_bird(uuid,integer,boolean,text,timestamptz)','admin_increase_early_bird_allocation(uuid,integer,text)','admin_find_user(uuid,text)','early_bird_status()','admin_change_x_account(uuid,uuid,text,text,text)']) f
  union all
  -- admin: gifted X account slots (20261128191234_admin_slot_gifts.sql)
  select 'table public.' || t || ' (RLS on, no anon, no authenticated writes)',
         to_regclass('public.' || t) is not null
         and (select relrowsecurity from pg_class where oid = to_regclass('public.' || t))
         and not has_table_privilege('anon', 'public.' || t, 'SELECT')
         and not (has_table_privilege('authenticated', 'public.' || t, 'INSERT') or has_table_privilege('authenticated', 'public.' || t, 'UPDATE') or has_table_privilege('authenticated', 'public.' || t, 'DELETE'))
  from unnest(array['account_slot_gifts','account_slot_gift_events']) t
  union all
  select 'function public.' || f || ' exists, executable by service_role only',
         to_regprocedure('public.' || f) is not null
         and has_function_privilege('service_role', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('anon', to_regprocedure('public.' || f), 'EXECUTE')
  from unnest(array['admin_grant_slot_gift(uuid,uuid,integer,text)','admin_revoke_slot_gift(uuid,uuid,text)']) f
  union all
  -- automatic trial (20261127185031_auto_trial.sql)
  select 'trials.x_username_normalized allows NULL (unbound trial)',
         exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'trials' and column_name = 'x_username_normalized' and is_nullable = 'YES')
  union all
  select 'column trials.revoked_reason', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'trials' and column_name = 'revoked_reason')
  union all
  select 'service_role (only) can execute public.start_account_trial',
         to_regprocedure('public.start_account_trial(uuid,integer)') is not null
         and has_function_privilege('service_role', to_regprocedure('public.start_account_trial(uuid,integer)'), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.start_account_trial(uuid,integer)'), 'EXECUTE')
         and not has_function_privilege('anon', to_regprocedure('public.start_account_trial(uuid,integer)'), 'EXECUTE')
  union all
  select 'trigger x_account_bindings_bind_trial', exists (select 1 from pg_trigger where tgname = 'x_account_bindings_bind_trial')
  union all
  -- referral program (20261205072121_referrals.sql, docs/REFERRALS.md 9.2)
  select 'column payments.sandbox', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'payments' and column_name = 'sandbox')
  union all
  -- commission only (*_affiliate_commission_only.sql): new referrals promise no Premium days
  select 'referrals earn commission only (reward_days_promised defaults to 0, no day settings left)',
         exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'referrals'
                  and column_name = 'reward_days_promised' and column_default = '0' and is_nullable = 'NO')
         and coalesce(pg_get_functiondef(to_regprocedure('public.referral_settings()')) !~ 'reward_days|cap_days|friend_trial_days', false)
         and coalesce(position('reward_days_promised' in pg_get_functiondef(to_regprocedure('public.referral_verify(uuid)'))) > 0, false)
  union all
  select 'admin_list_users counts bonus days (bonus_active)',
         to_regprocedure('public.admin_list_users(uuid,text,text,integer,integer)') is not null
         and position('bonus_active' in pg_get_functiondef(to_regprocedure('public.admin_list_users(uuid,text,text,integer,integer)'))) > 0
  union all
  select 'admin_log_action audits withdrawal actions on deleted accounts, admin_start_withdrawal refuses them',
         position('withdrawal_correct'')' in pg_get_functiondef(to_regprocedure('public.admin_log_action(uuid,uuid,text,text,jsonb)'))) > 0
         and position('account_deleted' in pg_get_functiondef(to_regprocedure('public.admin_start_withdrawal(uuid,uuid)'))) > 0
  union all
  select 'admin_log_action and admin_actions allow freemius_resync (admin re-sync of a card payment)',
         position('freemius_resync' in pg_get_functiondef(to_regprocedure('public.admin_log_action(uuid,uuid,text,text,jsonb)'))) > 0
         and exists (select 1 from pg_constraint where conname = 'admin_actions_action_check'
                       and conrelid = 'public.admin_actions'::regclass and position('freemius_resync' in pg_get_constraintdef(oid)) > 0)
  union all
  select 'service_role (only) can execute public.' || f,
         to_regprocedure('public.' || f) is not null
         and has_function_privilege('service_role', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('anon', to_regprocedure('public.' || f), 'EXECUTE')
  from unnest(array['referral_settings()','referral_lookup(text)','referral_start_trial(uuid,integer,integer,text,text[])',
                'referral_apply_code(uuid,text,text[])','referral_set_code(uuid,text)','referral_verify(uuid)',
                'referral_freemius_charge(text,text,bigint,text,timestamptz)',
                'referral_freemius_reversal(text,text,text,bigint,text)','referral_overview(uuid)',
                'referral_request_withdrawal(uuid,bigint,text,text)','referral_cancel_withdrawal(uuid,uuid)',
                'referral_buy_plan(uuid,text,bigint,uuid)','admin_list_withdrawals(uuid,text,integer,integer)',
                'admin_start_withdrawal(uuid,uuid)','admin_release_withdrawal(uuid,uuid,text)',
                'admin_approve_withdrawal(uuid,uuid,text)','admin_reject_withdrawal(uuid,uuid,text,text)',
                'admin_correct_withdrawal(uuid,uuid,text,text)','admin_cancel_referral(uuid,uuid,text)',
                'admin_referral_overview(uuid,text,text,integer,integer)','admin_user_referrals(uuid,uuid)',
                'freemius_fill_payment_amount(text,bigint,text)']) f
  union all
  select 'no API role can execute public.' || f,
         to_regprocedure('public.' || f) is not null
         and not has_function_privilege('service_role', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('anon', to_regprocedure('public.' || f), 'EXECUTE')
  from unnest(array['referral_normalize_code(text)','referral_reserved_names()','referral_code_blocked(text)',
                'referral_email_key(text)','referral_seen_token(uuid)','referral_log_issue(text,text,text,text)',
                'referral_ensure_code(uuid)','referral_balance_of(uuid)','referral_referrer_flags(uuid)',
                'referral_attach(uuid,text,text[],text)','premium_base_end(uuid)','premium_extend(uuid,integer,text,text)',
                'premium_extension_rebase(uuid,text)','premium_clawback(uuid,integer,text)',
                'referral_accrue(text,text,uuid,uuid,bigint,text,timestamptz,timestamptz)',
                'referral_reverse(text,text,text,bigint,text)','referral_reverse_friend(uuid,text)',
                'referral_payment_commission()','referral_adjustment_reversal()','premium_extension_rebase_trigger()']) f
  union all
  select 'table public.' || t || ' (RLS on, no anon or authenticated access, service_role read-only)',
         to_regclass('public.' || t) is not null
         and (select relrowsecurity from pg_class where oid = to_regclass('public.' || t))
         and not has_any_column_privilege('anon', 'public.' || t, 'SELECT')
         and not has_any_column_privilege('authenticated', 'public.' || t, 'SELECT')
         and not (has_table_privilege('anon', 'public.' || t, 'INSERT') or has_table_privilege('anon', 'public.' || t, 'UPDATE') or has_table_privilege('anon', 'public.' || t, 'DELETE'))
         and not (has_table_privilege('authenticated', 'public.' || t, 'INSERT') or has_table_privilege('authenticated', 'public.' || t, 'UPDATE') or has_table_privilege('authenticated', 'public.' || t, 'DELETE'))
         and has_table_privilege('service_role', 'public.' || t, 'SELECT')
         and not (has_table_privilege('service_role', 'public.' || t, 'INSERT') or has_table_privilege('service_role', 'public.' || t, 'UPDATE')
                  or has_table_privilege('service_role', 'public.' || t, 'DELETE') or has_table_privilege('service_role', 'public.' || t, 'TRUNCATE'))
  from unnest(array['referral_codes','referrals','referral_events','referral_commissions','referral_reversals','balance_ledger',
                'withdrawal_requests','withdrawal_events','premium_extension_events','referral_issues']) t
  union all
  select 'table public.premium_extensions (RLS on, no anon, authenticated reads only user_id, starts_at, expires_at, updated_at of own row, service_role read-only)',
         to_regclass('public.premium_extensions') is not null
         and (select relrowsecurity from pg_class where oid = to_regclass('public.premium_extensions'))
         and not has_any_column_privilege('anon', 'public.premium_extensions', 'SELECT')
         and not has_table_privilege('authenticated', 'public.premium_extensions', 'SELECT')
         and (select bool_and(has_column_privilege('authenticated', 'public.premium_extensions', c, 'SELECT'))
                from unnest(array['user_id','starts_at','expires_at','updated_at']) c)
         and not (has_table_privilege('authenticated', 'public.premium_extensions', 'INSERT') or has_table_privilege('authenticated', 'public.premium_extensions', 'UPDATE') or has_table_privilege('authenticated', 'public.premium_extensions', 'DELETE'))
         and has_table_privilege('service_role', 'public.premium_extensions', 'SELECT')
         and not (has_table_privilege('service_role', 'public.premium_extensions', 'INSERT') or has_table_privilege('service_role', 'public.premium_extensions', 'UPDATE')
                  or has_table_privilege('service_role', 'public.premium_extensions', 'DELETE') or has_table_privilege('service_role', 'public.premium_extensions', 'TRUNCATE'))
         and exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'premium_extensions' and policyname = 'premium_extensions_select_own')
  union all
  select 'column public.premium_extensions.paused_unused (bonus banked under lifetime; not readable by authenticated)',
         exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'premium_extensions'
                  and column_name = 'paused_unused' and data_type = 'interval')
         and not has_column_privilege('authenticated', 'public.premium_extensions', 'paused_unused', 'SELECT')
  union all
  select 'trigger ' || t, exists (select 1 from pg_trigger where tgname = t and not tgisinternal)
  from unnest(array['payments_referral_commission','payment_adjustments_referral_reversal','subscriptions_premium_rebase','trials_premium_rebase',
                    'premium_gifts_premium_rebase']) t
  union all
  select 'index on x_account_binding_events (normalized_username)',
         exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'x_account_binding_events' and indexdef ilike '%(normalized_username)%')
  union all
  select 'index public.' || i, exists (select 1 from pg_indexes where schemaname = 'public' and indexname = i)
  from unnest(array['referral_codes_auto_key','referral_codes_custom_key','referral_codes_user_idx','referrals_referrer_idx',
                'referral_commissions_referrer_idx','referral_commissions_referred_idx','balance_ledger_user_idx',
                'balance_ledger_available_idx','withdrawal_requests_open_key','withdrawal_requests_tx_key',
                'withdrawal_requests_address_idx','withdrawal_requests_hold_idx','withdrawal_requests_status_idx',
                'premium_extension_events_ref_key','premium_extension_events_user_idx']) i
  union all
  -- deleting an account (*_admin_delete_user.sql; docs/ADMIN.md, "Deleting an account")
  select 'service_role (only) can execute public.' || f,
         to_regprocedure('public.' || f) is not null
         and has_function_privilege('service_role', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('authenticated', to_regprocedure('public.' || f), 'EXECUTE')
         and not has_function_privilege('anon', to_regprocedure('public.' || f), 'EXECUTE')
  from unnest(array['admin_delete_check(uuid,uuid)','admin_delete_user(uuid,uuid,text,text)']) f
  union all
  select 'public.' || t || '.user_id: empty only after a deletion (nullable, but a new row needs an account)',
         exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'user_id' and is_nullable = 'YES')
         and exists (select 1 from pg_trigger where tgrelid = to_regclass('public.' || t) and tgname = t || '_require_account' and tgenabled = 'O')
  from unnest(array['payments','checkout_orders','trials']) t
  union all
  select 'an account with ' || t || ' can be deleted only by admin_delete_user (foreign key ON DELETE RESTRICT)',
         exists (select 1 from pg_constraint where conname = t || '_user_id_fkey' and conrelid = to_regclass('public.' || t) and confdeltype = 'r')
  from unnest(array['payments','checkout_orders']) t
  union all
  select 'admin_actions allows delete_account, admin_log_action does not',
         exists (select 1 from pg_constraint where conname = 'admin_actions_action_check'
                   and conrelid = 'public.admin_actions'::regclass and position('delete_account' in pg_get_constraintdef(oid)) > 0)
         and coalesce(position('delete_account' in pg_get_functiondef(to_regprocedure('public.admin_log_action(uuid,uuid,text,text,jsonb)'))) = 0, false)
  union all
  select 'referral_verify counts the trial of a deleted account',
         coalesce(position('user_id <> p_user' in pg_get_functiondef(to_regprocedure('public.referral_verify(uuid)'))) = 0, false)
  union all
  select 'every auth user has a profile',
         to_regclass('public.profiles') is not null
         and not exists (select 1 from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id))
)
select item, ok from checks order by ok, item;
