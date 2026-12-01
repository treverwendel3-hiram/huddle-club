-- Huddle Club database (Supabase / Postgres)
-- Run the whole file in the Supabase SQL editor on a fresh project, then seed.sql.
-- Safe to re-run: tables use "if not exists", functions "create or replace",
-- policies and triggers are dropped and re-created.

-- ─── Tables ─────────────────────────────────────────────────────────────

-- One row per account, created by a trigger when someone signs up.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  first_name text,
  guidance text not null default 'coach' check (guidance in ('coach','tiny','big')),
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

-- NFL players (from the stats feed; mock players in seed.sql for now)
create table if not exists public.players (
  id text primary key,            -- vendor player id
  name text not null,
  team text,
  position text not null check (position in ('QB','RB','WR','TE','K','DST'))
);

-- Her leagues (she can have several)
create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  platform text not null default 'other' check (platform in ('sleeper','espn','yahoo','other')),
  scoring text not null default 'ppr' check (scoring in ('ppr','half','standard')),
  created_at timestamptz not null default now()
);
create index if not exists leagues_user_id_idx on public.leagues (user_id);

-- Players on each league's roster, with their lineup spot
create table if not exists public.roster_entries (
  league_id uuid not null references public.leagues on delete cascade,
  player_id text not null references public.players,
  slot text not null default 'bench'
    check (slot in ('QB','RB1','RB2','WR1','WR2','TE','FLEX','K','DST','bench','ir')),
  primary key (league_id, player_id)
);

-- Notes are written per PLAYER per week, not per user.
-- One row per player × week × scoring × guidance.
create table if not exists public.notes (
  id bigint generated always as identity primary key,
  player_id text not null references public.players,
  week int not null,
  scoring text not null check (scoring in ('ppr','half','standard')),
  guidance text not null check (guidance in ('coach','tiny','big')),
  lean text not null check (lean in ('start','sit','check','bye')),
  chip text not null,
  headline text not null,
  body text not null,
  signals_used text[] not null default '{}',
  writer text not null,           -- 'template' | 'claude' | 'admin'
  published_at timestamptz default now(),
  unique (player_id, week, scoring, guidance)
);

create table if not exists public.talking_points (
  id bigint generated always as identity primary key,
  week int not null,
  line text not null,
  context text
);

-- Subscription status: kept in sync by a RevenueCat webhook later; admins can grant it by hand.
create table if not exists public.entitlements (
  user_id uuid primary key references auth.users on delete cascade,
  season_pass_active boolean not null default false,
  expires_at timestamptz,
  updated_at timestamptz default now()
);

-- ─── Functions & triggers ───────────────────────────────────────────────

-- Is the signed-in user an admin? (security definer so policies can call it without recursion)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile row when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins can change anyone's role (the SQL editor, with no signed-in user, can too).
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ─── Row-level security ─────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.players enable row level security;
alter table public.leagues enable row level security;
alter table public.roster_entries enable row level security;
alter table public.notes enable row level security;
alter table public.talking_points enable row level security;
alter table public.entitlements enable row level security;

-- profiles: see/edit your own; admins see/edit all. No insert policy: the trigger creates rows.
drop policy if exists "profile select" on public.profiles;
create policy "profile select" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profile update" on public.profiles;
create policy "profile update" on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- players: any signed-in user can read; admins can manage.
drop policy if exists "players readable" on public.players;
create policy "players readable" on public.players for select using (auth.role() = 'authenticated');
drop policy if exists "players admin" on public.players;
create policy "players admin" on public.players for all using (public.is_admin()) with check (public.is_admin());

-- leagues: your own; admins can read all.
drop policy if exists "own leagues" on public.leagues;
create policy "own leagues" on public.leagues for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "admin read leagues" on public.leagues;
create policy "admin read leagues" on public.leagues for select using (public.is_admin());

-- roster entries: only through a league you own; admins can read all.
drop policy if exists "own roster" on public.roster_entries;
create policy "own roster" on public.roster_entries for all
  using (exists (select 1 from public.leagues l where l.id = league_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.leagues l where l.id = league_id and l.user_id = auth.uid()));
drop policy if exists "admin read roster" on public.roster_entries;
create policy "admin read roster" on public.roster_entries for select using (public.is_admin());

-- entitlements: read your own; admins read and grant/revoke.
drop policy if exists "own entitlement" on public.entitlements;
create policy "own entitlement" on public.entitlements for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin entitlements" on public.entitlements;
create policy "admin entitlements" on public.entitlements for all using (public.is_admin()) with check (public.is_admin());

-- notes + talking points: Season Pass holders read; admins read and edit.
drop policy if exists "notes for pass holders" on public.notes;
create policy "notes for pass holders" on public.notes for select using (
  public.is_admin() or exists (
    select 1 from public.entitlements e
    where e.user_id = auth.uid() and e.season_pass_active
      and (e.expires_at is null or e.expires_at > now()))
);
drop policy if exists "notes admin" on public.notes;
create policy "notes admin" on public.notes for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "talk for pass holders" on public.talking_points;
create policy "talk for pass holders" on public.talking_points for select using (
  public.is_admin() or exists (
    select 1 from public.entitlements e
    where e.user_id = auth.uid() and e.season_pass_active
      and (e.expires_at is null or e.expires_at > now()))
);
drop policy if exists "talk admin" on public.talking_points;
create policy "talk admin" on public.talking_points for all using (public.is_admin()) with check (public.is_admin());

-- Server functions (stats feed, AI notes, RevenueCat webhook) use the service role
-- key, which bypasses RLS. That key never goes in the app.

-- ─── Make the first admin ───────────────────────────────────────────────
-- After you sign up in the app, run (with your email):
--   update public.profiles set role = 'admin' where email = 'you@example.com';

-- ─── Matchups: this week's opponent per league ──────────────────────────
-- One row per league per week. The opponent's roster is stored as JSON
-- ([{ "playerId": "p7", "slot": "WR1" }, ...]) because it's only a snapshot
-- she pasted in, not players she manages. Safe to re-run.

create table if not exists public.matchups (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues on delete cascade,
  week int not null,
  opponent_name text not null default '',
  opponent_roster jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (league_id, week)
);

alter table public.matchups enable row level security;

-- matchups: only through a league you own; admins can read all.
drop policy if exists "own matchups" on public.matchups;
create policy "own matchups" on public.matchups for all
  using (exists (select 1 from public.leagues l where l.id = league_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.leagues l where l.id = league_id and l.user_id = auth.uid()));
drop policy if exists "admin read matchups" on public.matchups;
create policy "admin read matchups" on public.matchups for select using (public.is_admin());

-- ─── Delete my account ──────────────────────────────────────────────────
-- Lets a signed-in user delete their own login. Deleting from auth.users
-- cascades to profiles, leagues (→ roster_entries, matchups) and entitlements.
-- Security definer so it can reach auth.users; it only ever touches auth.uid().

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
