-- Admin: gift extra X account slots.
--
-- Additive and non-destructive: one new table, one new append-only log, two new admin functions, and
-- x_account_allowed_slots() replaced with the SAME signature and privileges. Its only change: allowed slots now also
-- count ACTIVE gifted slots. No existing row in any table is read-modified, deleted or re-keyed. Paid slot grants
-- (account_slot_grants), bindings, payments, subscriptions, trials and Premium gifts are untouched.
--
-- Rules:
--   * a slot gift is complimentary capacity, kept apart from paid slots, so revoking a gift can never touch a paid
--     slot, and a refund of a paid slot can never touch a gift;
--   * revoking a gift only lowers capacity for FUTURE links. X accounts already linked stay linked (bindings are
--     permanent; only an audited support release ends one), exactly as after a refunded paid slot;
--   * every function re-checks public.admins and is executable by service_role (the website server) only.

-- ================================================================= slot gifts
create table public.account_slot_gifts (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  granted_by     uuid not null,                                 -- admin user id (no FK: history survives)
  slots          integer not null check (slots between 1 and 20),
  status         text not null default 'active' check (status in ('active', 'revoked')),
  reason         text check (reason is null or length(reason) <= 500),
  revoked_at     timestamptz,
  revoked_by     uuid,
  revoke_reason  text check (revoke_reason is null or length(revoke_reason) <= 500),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint account_slot_gifts_revoked check ((status = 'revoked') = (revoked_at is not null and revoked_by is not null))
);
create index account_slot_gifts_user_idx on public.account_slot_gifts (user_id) where status = 'active';
create index account_slot_gifts_created_idx on public.account_slot_gifts (created_at desc);

create table public.account_slot_gift_events (
  id          bigint generated always as identity primary key,
  gift_id     uuid not null,                                    -- no FK: history survives
  user_id     uuid not null,
  admin_id    uuid not null,
  action      text not null check (action in ('grant', 'revoke')),
  slots       integer not null,
  reason      text,
  created_at  timestamptz not null default now()
);
create index account_slot_gift_events_id_idx on public.account_slot_gift_events (id desc);

alter table public.account_slot_gifts enable row level security;
alter table public.account_slot_gift_events enable row level security;
revoke all on public.account_slot_gifts, public.account_slot_gift_events from anon, authenticated, service_role;
grant select on public.account_slot_gifts, public.account_slot_gift_events to service_role;   -- written only through the functions below
-- Recipients may read their OWN gifted slots, but not the internal reason or the administrator.
grant select (id, user_id, slots, status, revoked_at, created_at) on public.account_slot_gifts to authenticated;
create policy account_slot_gifts_select_own on public.account_slot_gifts
  for select to authenticated using (user_id = (select auth.uid()));

create trigger account_slot_gift_events_append_only
  before update or delete on public.account_slot_gift_events
  for each row execute function public.premium_gift_events_append_only();

-- ============================================================ allowed slots
-- allowed = 2 + active purchased slots + active gifted slots. Same signature and privileges as before.
create or replace function public.x_account_allowed_slots(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select public.x_account_base_slots()
       + coalesce((select sum(slots)::integer from public.account_slot_grants where user_id = p_user and status = 'active'), 0)
       + coalesce((select sum(slots)::integer from public.account_slot_gifts where user_id = p_user and status = 'active'), 0);
$$;

-- ============================================================ admin functions
-- Gifts p_slots extra X account slots now. Several gifts per user may be active; capacity adds them up.
create or replace function public.admin_grant_slot_gift(p_admin uuid, p_user uuid, p_slots integer, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  if p_slots is null or p_slots < 1 or p_slots > 20 then return jsonb_build_object('status', 'invalid_slots'); end if;
  if not exists (select 1 from public.profiles where id = p_user) then return jsonb_build_object('status', 'user_not_found'); end if;
  -- Same per-user lock as register_x_account, so a link in flight sees either the old or the new capacity.
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || p_user::text, 0));
  insert into public.account_slot_gifts (user_id, granted_by, slots, reason)
  values (p_user, p_admin, p_slots, v_reason)
  returning id into v_id;
  insert into public.account_slot_gift_events (gift_id, user_id, admin_id, action, slots, reason)
  values (v_id, p_user, p_admin, 'grant', p_slots, v_reason);
  return jsonb_build_object('status', 'granted', 'gift_id', v_id, 'allowed_slots', public.x_account_allowed_slots(p_user));
end;
$$;

-- Ends a slot gift now. Touches ONLY the gift: linked X accounts stay linked, paid slots are separate records.
create or replace function public.admin_revoke_slot_gift(p_admin uuid, p_gift uuid, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_g public.account_slot_gifts;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public._is_admin(p_admin) then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into v_g from public.account_slot_gifts where id = p_gift;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  perform pg_advisory_xact_lock(hashtextextended('growx.x_accounts:' || v_g.user_id::text, 0));
  select * into v_g from public.account_slot_gifts where id = p_gift for update;
  if v_g.status = 'revoked' then return jsonb_build_object('status', 'already_revoked'); end if;
  update public.account_slot_gifts
     set status = 'revoked', revoked_at = now(), revoked_by = p_admin, revoke_reason = v_reason, updated_at = now()
   where id = v_g.id;
  insert into public.account_slot_gift_events (gift_id, user_id, admin_id, action, slots, reason)
  values (v_g.id, v_g.user_id, p_admin, 'revoke', v_g.slots, v_reason);
  return jsonb_build_object('status', 'revoked', 'allowed_slots', public.x_account_allowed_slots(v_g.user_id));
end;
$$;

revoke all on function public.admin_grant_slot_gift(uuid, uuid, integer, text) from public, anon, authenticated;
revoke all on function public.admin_revoke_slot_gift(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_grant_slot_gift(uuid, uuid, integer, text) to service_role;
grant execute on function public.admin_revoke_slot_gift(uuid, uuid, text) to service_role;
