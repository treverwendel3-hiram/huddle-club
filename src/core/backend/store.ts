import type { Guidance, League, Matchup, Note, Platform, RosterEntry, ScoringFormat, Slot, TalkingPoint, User } from '../types';
import { supabase } from './supabase';

/**
 * Reads and writes her profile, leagues and rosters in Supabase.
 * Row-level security makes every query see only her own rows (or all rows for admins).
 */

export type Role = 'user' | 'admin';

export interface RemoteProfile {
  user: User;
  email: string;
  role: Role;
}

type LeagueRow = {
  id: string;
  name: string;
  platform: Platform;
  scoring: ScoringFormat;
  roster_entries: { player_id: string; slot: Slot }[];
};

function db() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

export async function loadProfile(userId: string): Promise<RemoteProfile> {
  const { data, error } = await db().from('profiles').select('email, first_name, guidance, role').eq('id', userId).single();
  if (error) throw error;
  return {
    user: { firstName: data.first_name ?? '', guidance: (data.guidance as Guidance) ?? 'coach' },
    email: data.email ?? '',
    role: (data.role as Role) ?? 'user',
  };
}

export async function loadLeagues(userId: string): Promise<League[]> {
  const { data, error } = await db()
    .from('leagues')
    .select('id, name, platform, scoring, roster_entries(player_id, slot)')
    .eq('user_id', userId)
    .order('created_at');
  if (error) throw error;
  return (data as LeagueRow[]).map((l) => ({
    id: l.id,
    name: l.name,
    platform: l.platform,
    scoring: l.scoring,
    roster: l.roster_entries.map((r) => ({ playerId: r.player_id, slot: r.slot })),
  }));
}

export async function saveProfile(userId: string, user: User) {
  const { error } = await db().from('profiles').update({ first_name: user.firstName, guidance: user.guidance }).eq('id', userId);
  if (error) throw error;
}

/** Writes the difference between two snapshots of her leagues. */
export async function syncLeagues(prev: League[], next: League[]) {
  const c = db();
  const prevById = new Map(prev.map((l) => [l.id, l]));
  const nextIds = new Set(next.map((l) => l.id));

  const removed = prev.filter((l) => !nextIds.has(l.id)).map((l) => l.id);
  if (removed.length) {
    const { error } = await c.from('leagues').delete().in('id', removed);
    if (error) throw error;
  }

  const changed = next.filter((l) => {
    const p = prevById.get(l.id);
    return !p || p.name !== l.name || p.platform !== l.platform || p.scoring !== l.scoring;
  });
  if (changed.length) {
    const { error } = await c.from('leagues').upsert(changed.map(({ id, name, platform, scoring }) => ({ id, name, platform, scoring })));
    if (error) throw error;
  }

  for (const l of next) {
    const before = new Map((prevById.get(l.id)?.roster ?? []).map((r) => [r.playerId, r.slot]));
    const upserts = l.roster.filter((r) => before.get(r.playerId) !== r.slot);
    const drops = [...before.keys()].filter((id) => !l.roster.some((r) => r.playerId === id));
    if (upserts.length) {
      const { error } = await c
        .from('roster_entries')
        .upsert(upserts.map((r: RosterEntry) => ({ league_id: l.id, player_id: r.playerId, slot: r.slot })));
      if (error) throw error;
    }
    if (drops.length) {
      const { error } = await c.from('roster_entries').delete().eq('league_id', l.id).in('player_id', drops);
      if (error) throw error;
    }
  }
}

// ─── Admin ────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  role: Role;
  leagueCount: number;
  seasonPass: boolean;
}

export async function listUsers(): Promise<AdminUser[]> {
  const c = db();
  const [profiles, leagues, ents] = await Promise.all([
    c.from('profiles').select('id, email, first_name, role').order('created_at'),
    c.from('leagues').select('user_id'),
    c.from('entitlements').select('user_id, season_pass_active, expires_at'),
  ]);
  if (profiles.error) throw profiles.error;
  const now = Date.now();
  return (profiles.data ?? []).map((p) => {
    const e = (ents.data ?? []).find((x) => x.user_id === p.id);
    return {
      id: p.id,
      email: p.email ?? '',
      firstName: p.first_name ?? '',
      role: p.role as Role,
      leagueCount: (leagues.data ?? []).filter((l) => l.user_id === p.id).length,
      seasonPass: !!e?.season_pass_active && (!e.expires_at || new Date(e.expires_at).getTime() > now),
    };
  });
}

export async function setSeasonPass(userId: string, active: boolean) {
  const { error } = await db()
    .from('entitlements')
    .upsert({ user_id: userId, season_pass_active: active, expires_at: null, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function setRole(userId: string, role: Role) {
  const { error } = await db().from('profiles').update({ role }).eq('id', userId);
  if (error) throw error;
}

export interface NoteRow {
  id: number;
  player_id: string;
  week: number;
  scoring: ScoringFormat;
  guidance: Guidance;
  lean: Note['lean'];
  chip: string;
  headline: string;
  body: string;
  players?: { name: string } | null;
}

export async function listNotes(week: number): Promise<NoteRow[]> {
  const { data, error } = await db()
    .from('notes')
    .select('id, player_id, week, scoring, guidance, lean, chip, headline, body, players(name)')
    .eq('week', week)
    .order('player_id');
  if (error) throw error;
  return data as unknown as NoteRow[];
}

export async function updateNote(id: number, patch: Partial<Pick<NoteRow, 'lean' | 'chip' | 'headline' | 'body'>>) {
  const { error } = await db().from('notes').update({ ...patch, writer: 'admin' }).eq('id', id);
  if (error) throw error;
}

export async function deleteNote(id: number) {
  const { error } = await db().from('notes').delete().eq('id', id);
  if (error) throw error;
}

export async function createNote(row: Omit<NoteRow, 'id' | 'players'>) {
  const { error } = await db().from('notes').insert({ ...row, writer: 'admin' });
  if (error) throw error;
}

/** Upserts generated notes (one per player × week × scoring × guidance). */
export async function saveNotes(rows: { note: Note; scoring: ScoringFormat; guidance: Guidance }[]) {
  const { error } = await db()
    .from('notes')
    .upsert(
      rows.map(({ note, scoring, guidance }) => ({
        player_id: note.playerId,
        week: note.week,
        scoring,
        guidance,
        lean: note.lean,
        chip: note.chip,
        headline: note.headline,
        body: note.body,
        signals_used: note.signalsUsed,
        writer: note.writer,
      })),
      { onConflict: 'player_id,week,scoring,guidance' },
    );
  if (error) throw error;
}

export interface TalkRow {
  id: number;
  week: number;
  line: string;
  context: string | null;
}

export async function listTalk(week: number): Promise<TalkRow[]> {
  const { data, error } = await db().from('talking_points').select('id, week, line, context').eq('week', week).order('id');
  if (error) throw error;
  return data as TalkRow[];
}

export async function upsertTalk(row: Omit<TalkRow, 'id'> & { id?: number }) {
  const c = db();
  const { error } = row.id
    ? await c.from('talking_points').update({ week: row.week, line: row.line, context: row.context }).eq('id', row.id)
    : await c.from('talking_points').insert({ week: row.week, line: row.line, context: row.context });
  if (error) throw error;
}

export async function deleteTalk(id: number) {
  const { error } = await db().from('talking_points').delete().eq('id', id);
  if (error) throw error;
}

export async function saveTalk(week: number, points: TalkingPoint[]) {
  const { error } = await db().from('talking_points').insert(points.map((p) => ({ week, line: p.line, context: p.context })));
  if (error) throw error;
}

// ─── Matchups (this week's opponent per league) ─────────────────────────

type MatchupRow = { league_id: string; week: number; opponent_name: string; opponent_roster: RosterEntry[] };

export async function loadMatchups(): Promise<Matchup[]> {
  const { data, error } = await db().from('matchups').select('league_id, week, opponent_name, opponent_roster');
  if (error) throw error;
  return (data as MatchupRow[]).map((m) => ({
    leagueId: m.league_id,
    week: m.week,
    opponentName: m.opponent_name,
    roster: m.opponent_roster ?? [],
  }));
}

const matchupKey = (m: Pick<Matchup, 'leagueId' | 'week'>) => `${m.leagueId}:${m.week}`;

/** Writes the difference between two snapshots of her matchups. */
export async function syncMatchups(prev: Matchup[], next: Matchup[]) {
  const c = db();
  const prevByKey = new Map(prev.map((m) => [matchupKey(m), m]));
  const nextKeys = new Set(next.map(matchupKey));

  for (const m of prev.filter((p) => !nextKeys.has(matchupKey(p)))) {
    const { error } = await c.from('matchups').delete().eq('league_id', m.leagueId).eq('week', m.week);
    if (error) throw error;
  }
  const changed = next.filter((m) => prevByKey.get(matchupKey(m)) !== m);
  if (changed.length) {
    const { error } = await c.from('matchups').upsert(
      changed.map((m) => ({
        league_id: m.leagueId,
        week: m.week,
        opponent_name: m.opponentName,
        opponent_roster: m.roster,
        updated_at: new Date().toISOString(),
      })),
      { onConflict: 'league_id,week' },
    );
    if (error) throw error;
  }
}
