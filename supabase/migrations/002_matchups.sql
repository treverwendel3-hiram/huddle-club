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
