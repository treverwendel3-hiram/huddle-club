-- Huddle Club database (Supabase / Postgres)
-- Run in the Supabase SQL editor once the project exists.

-- Users' settings (one row per account)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text,
  league_name text,
  scoring text not null default 'ppr' check (scoring in ('ppr','half','standard')),
  guidance text not null default 'coach' check (guidance in ('coach','tiny','big')),
  created_at timestamptz default now()
);

-- NFL players (filled from the stats feed)
create table players (
  id text primary key,            -- vendor player id
  name text not null,
  team text,
  position text not null
);

-- Her roster
create table roster_entries (
  user_id uuid references auth.users on delete cascade,
  player_id text references players,
  slot text not null default 'bench' check (slot in ('starter','bench','ir')),
  primary key (user_id, player_id)
);

-- Notes are written per PLAYER per week, not per user.
-- One row per player × week × scoring × guidance.
create table notes (
  id bigint generated always as identity primary key,
  player_id text references players,
  week int not null,
  scoring text not null,
  guidance text not null,
  lean text not null check (lean in ('start','sit','check','bye')),
  chip text not null,
  headline text not null,
  body text not null,
  signals_used text[] not null default '{}',
  writer text not null,           -- 'template' | 'claude'
  published_at timestamptz default now(),
  unique (player_id, week, scoring, guidance)
);

create table talking_points (
  id bigint generated always as identity primary key,
  week int not null,
  line text not null,
  context text
);

-- Subscription status, kept in sync by a RevenueCat webhook
create table entitlements (
  user_id uuid primary key references auth.users on delete cascade,
  season_pass_active boolean not null default false,
  expires_at timestamptz,
  updated_at timestamptz default now()
);

-- Row-level security: users only see their own rows;
-- notes only reach accounts with an active Season Pass.
alter table profiles enable row level security;
alter table roster_entries enable row level security;
alter table notes enable row level security;
alter table talking_points enable row level security;
alter table entitlements enable row level security;
alter table players enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id);
create policy "own roster" on roster_entries for all using (auth.uid() = user_id);
create policy "own entitlement" on entitlements for select using (auth.uid() = user_id);
create policy "players readable" on players for select using (auth.role() = 'authenticated');

create policy "notes for pass holders" on notes for select using (
  exists (select 1 from entitlements e
          where e.user_id = auth.uid() and e.season_pass_active
            and (e.expires_at is null or e.expires_at > now()))
);
create policy "talk for pass holders" on talking_points for select using (
  exists (select 1 from entitlements e
          where e.user_id = auth.uid() and e.season_pass_active
            and (e.expires_at is null or e.expires_at > now()))
);
-- Writes to players / notes / talking_points / entitlements happen only from
-- server functions using the service role key (bypasses RLS).
