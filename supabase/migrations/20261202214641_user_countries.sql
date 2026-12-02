-- Admin console: the country each user connects from, shown next to the user in the admin console.
--
-- Additive and non-destructive: one new table and one new function; no existing table or function changes.
-- Only the two-letter ISO 3166-1 country code is stored, as reported by the hosting provider's IP geolocation header
-- and read by the website server. Never an IP address, region or city. Browser roles can neither read nor write it:
-- the website server records it through record_user_country() and administrators read it with the service role.
-- Deleting an account deletes its row (cascade from profiles).

create table public.user_countries (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  country        text not null check (country ~ '^[A-Z]{2}$'),
  first_seen_at  timestamptz not null default now(),
  last_seen_at   timestamptz not null default now()
);

alter table public.user_countries enable row level security;
revoke all on public.user_countries from anon, authenticated, service_role;
grant select on public.user_countries to service_role;   -- written only through record_user_country()

-- Records the country of a signed-in user's latest request. Unknown or malformed codes (including XX and T1) are
-- ignored. An unchanged country is written at most every 6 hours (last_seen_at), so page loads do not turn into writes.
create or replace function public.record_user_country(p_user uuid, p_country text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_country text := upper(btrim(coalesce(p_country, '')));
begin
  if p_user is null or v_country !~ '^[A-Z]{2}$' or v_country in ('XX', 'T1') then
    return 'ignored';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    return 'no_account';
  end if;
  insert into public.user_countries as uc (user_id, country)
  values (p_user, v_country)
  on conflict (user_id) do update
    set country = excluded.country, last_seen_at = now()
    where uc.country <> excluded.country or uc.last_seen_at < now() - interval '6 hours';
  return 'ok';
exception
  when foreign_key_violation then
    return 'no_account';   -- the account was deleted in the meantime
end;
$$;

revoke all on function public.record_user_country(uuid, text) from public, anon, authenticated;
grant execute on function public.record_user_country(uuid, text) to service_role;
