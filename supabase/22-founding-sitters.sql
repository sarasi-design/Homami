-- Homami setup, part 22: founding sitters from the landing page (homami.app)
-- Paste all of this into Supabase → SQL Editor → New query, then press Run. Safe to run again.
-- Run scripts 01–21 first.
--
-- What this changes (Sara, Dec 13, 2026; see docs/decisions.md)
--   * Anyone can create an account; the invitation code is optional (as decided on Nov 11 with script 13,
--     which hadn't been run on the live database: the old rule still asked everyone for a code).
--   * The sign-up form on the landing creates a real account. It sends: first name, last name, province,
--     "sitter", and whether it's asking for a founding sitter place.
--   * Founding sitters: at most 50 per province, in sign-up order. The database hands out the places, so two
--     people signing up in the same second can't both get the 50th. If the province is full, that sign-up is
--     stopped with FOUNDING_FULL and the landing signs the person up again without the offer.
--   * The landing asks founding_place_free(province) first, to know whether to ask for a place. It only
--     answers yes or no: how many places are left is not shown anywhere (Sara, Dec 1).
--   * Province is a fixed list (the 52 on the landing). Members can change their province later; a founding
--     sitter keeps the place in the province where they got it.
--   * Last name: only for the Homami team (public.member_private), never shown to other members.
--   * Founding sitter, its province and date, and where someone signed up can't be changed from the app.
--   * Two team-only functions for the team page: admin_provinces() (per province: founding sitters out of 50,
--     other sitters, members) and admin_member_details() (province, founding, last name, where they signed up).

-- 1. The provinces (the same 52 as on the landing) --------------------------------------------------------
create or replace function public.is_province(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p = any (array[
    'A Coruña','Álava','Albacete','Alicante','Almería','Asturias','Ávila','Badajoz','Baleares','Barcelona','Bizkaia',
    'Burgos','Cáceres','Cádiz','Cantabria','Castellón','Ceuta','Ciudad Real','Córdoba','Cuenca','Gipuzkoa','Girona',
    'Granada','Guadalajara','Huelva','Huesca','Jaén','La Rioja','Las Palmas','León','Lleida','Lugo','Madrid','Málaga',
    'Melilla','Murcia','Navarra','Ourense','Palencia','Pontevedra','Salamanca','Santa Cruz de Tenerife','Segovia',
    'Sevilla','Soria','Tarragona','Teruel','Toledo','Valencia','Valladolid','Zamora','Zaragoza'])
$$;

-- 2. New things on the profile -------------------------------------------------------------------------------
alter table public.profiles add column if not exists province text;
alter table public.profiles add column if not exists founding boolean not null default false;
alter table public.profiles add column if not exists founding_province text;
alter table public.profiles add column if not exists founding_at timestamptz;
alter table public.profiles add column if not exists signed_up_from text;
alter table public.profiles drop constraint if exists profiles_province_check;
alter table public.profiles add constraint profiles_province_check check (province is null or public.is_province(province));
alter table public.profiles drop constraint if exists profiles_signed_up_from_check;
alter table public.profiles add constraint profiles_signed_up_from_check check (signed_up_from is null or signed_up_from in ('app', 'landing'));
create index if not exists profiles_founding_province on public.profiles (founding_province) where founding;

-- Founding sitter, its province and date, and where someone signed up are set by the database only.
create or replace function public.keep_profile_facts()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.founding := old.founding;
    new.founding_province := old.founding_province;
    new.founding_at := old.founding_at;
    new.signed_up_from := old.signed_up_from;
  end if;
  return new;
end;
$$;
drop trigger if exists keep_profile_facts on public.profiles;
create trigger keep_profile_facts before update on public.profiles
  for each row execute function public.keep_profile_facts();

-- 3. Last name: only you and the Homami team -----------------------------------------------------------------
create table if not exists public.member_private (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  last_name  text check (char_length(last_name) <= 80)
);
alter table public.member_private enable row level security;
revoke all on public.member_private from anon;
drop policy if exists "See your own private details" on public.member_private;
create policy "See your own private details" on public.member_private
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Edit your own private details" on public.member_private;
create policy "Edit your own private details" on public.member_private
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 4. Is there still a founding place in this province? (asked by the landing before signing up) ---------------
create or replace function public.founding_place_free(p_province text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_province(p_province)
     and (select count(*) from public.profiles p where p.founding and p.founding_province = p_province) < 50
$$;
grant execute on function public.founding_place_free(text) to anon, authenticated;

-- 5. The sign-up rule: runs inside Supabase for every new account --------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta     jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  invite   text := upper(trim(coalesce(meta ->> 'invite_code', '')));
  inviter  uuid;
  first    text := nullif(left(trim(coalesce(meta ->> 'first_name', '')), 60), '');
  last     text := nullif(left(trim(coalesce(meta ->> 'last_name', '')), 80), '');
  prov     text := nullif(trim(coalesce(meta ->> 'province', '')), '');
  sitter   boolean := coalesce((meta ->> 'sitter')::boolean, false);
  wants_founding boolean := coalesce((meta ->> 'founding')::boolean, false);
  from_landing boolean := (meta ->> 'source') = 'landing';
  is_founding boolean := false;
begin
  if prov is not null and not public.is_province(prov) then prov := null; end if;

  -- the invitation code is optional; one that's filled in but doesn't work still stops the sign-up (script 13)
  if invite <> '' then
    update public.invite_codes c
       set uses = c.uses + 1
     where c.code = invite
       and (c.expires_at is null or c.expires_at > now())
       and (c.max_uses is null or c.uses < c.max_uses)
    returning c.created_by into inviter;
    if not found then
      raise exception 'INVITE_INVALID: that invitation code doesn''t work';
    end if;
  end if;

  -- a founding sitter place: one at a time per province, so the 50 can't be passed
  if wants_founding and sitter and prov is not null then
    perform pg_advisory_xact_lock(hashtext('homami-founding:' || prov));
    if (select count(*) from public.profiles p where p.founding and p.founding_province = prov) >= 50 then
      raise exception 'FOUNDING_FULL: the founding sitter places in % are taken', prov;
    end if;
    is_founding := true;
  end if;

  insert into public.profiles (id, invited_by, first_name, province, wants, founding, founding_province, founding_at, signed_up_from)
  values (new.id, inviter, first, prov, case when sitter then 'offer' end,
          is_founding, case when is_founding then prov end, case when is_founding then now() end,
          case when from_landing then 'landing' else 'app' end);
  if last is not null then
    insert into public.member_private (user_id, last_name) values (new.id, last);
  end if;
  insert into public.invite_codes (code, created_by, note) values (public.new_invite_code(), new.id, 'personal');
  if inviter is not null then
    perform public.link_people(inviter, new.id);
  end if;
  return new;
end;
$$;

-- 6. For the team page (#/admin): only the Homami team can call these -----------------------------------------
create or replace function public.admin_provinces()
returns table (province text, founding bigint, other_sitters bigint, members bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'This page is only for the Homami team.' using errcode = '42501';
  end if;
  return query
    select coalesce(p.province, 'Province not given'),
           count(*) filter (where p.founding),
           count(*) filter (where not p.founding and p.wants in ('offer', 'both')),
           count(*)
    from public.profiles p
    group by 1
    order by count(*) filter (where p.founding) desc, count(*) desc, 1;
end;
$$;
revoke execute on function public.admin_provinces() from public, anon;
grant execute on function public.admin_provinces() to authenticated;

create or replace function public.admin_member_details()
returns table (id uuid, last_name text, province text, founding boolean, founding_province text, signed_up_from text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'This page is only for the Homami team.' using errcode = '42501';
  end if;
  return query
    select p.id, m.last_name, p.province, p.founding, p.founding_province, p.signed_up_from
    from public.profiles p
    left join public.member_private m on m.user_id = p.id;
end;
$$;
revoke execute on function public.admin_member_details() from public, anon;
grant execute on function public.admin_member_details() to authenticated;

-- Check after running: how many founding sitters per province so far
-- select founding_province, count(*) from public.profiles where founding group by 1 order by 2 desc;
