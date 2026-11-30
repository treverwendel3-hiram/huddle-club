import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getNoteWriter, getStatsProvider } from '@/config/services';
import { buildNotes } from '@/core/pipeline';
import type { Note, Player, Profile, RosterEntry, Slot, TalkingPoint } from '@/core/types';

interface AppState {
  profile: Profile;
  saveProfile: (p: Profile) => void;
  roster: RosterEntry[];
  rosterPlayers: Player[];
  addPlayer: (id: string, slot?: Slot) => void;
  setSlot: (id: string, slot: Slot) => void;
  dropPlayer: (id: string) => void;
  notes: Note[];
  talk: TalkingPoint[];
  week: number;
  searchPlayers: (q: string) => Promise<Player[]>;
}

const Ctx = createContext<AppState | null>(null);

// Demo roster so the app has something to show; replaced by her own players.
const DEMO_ROSTER: RosterEntry[] = [
  { playerId: 'p1', slot: 'starter' },
  { playerId: 'p5', slot: 'starter' },
  { playerId: 'p6', slot: 'bench' },
  { playerId: 'p7', slot: 'starter' },
  { playerId: 'p8', slot: 'starter' },
  { playerId: 'p12', slot: 'starter' },
  { playerId: 'p14', slot: 'starter' },
];

export function AppStateProvider({ children }: { children: ReactNode }) {
  const stats = useMemo(() => getStatsProvider(), []);
  const writer = useMemo(() => getNoteWriter(), []);

  const [profile, setProfile] = useState<Profile>({ firstName: '', leagueName: '', scoring: 'ppr', guidance: 'coach' });
  const [roster, setRoster] = useState<RosterEntry[]>(DEMO_ROSTER);
  const [rosterPlayers, setRosterPlayers] = useState<Player[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [talk, setTalk] = useState<TalkingPoint[]>([]);
  const [week, setWeek] = useState(0);

  useEffect(() => {
    let live = true;
    const ids = roster.filter((r) => r.slot !== 'ir').map((r) => r.playerId);
    (async () => {
      const [w, players, built, points] = await Promise.all([
        stats.currentWeek(),
        stats.getPlayers(roster.map((r) => r.playerId)),
        buildNotes(stats, writer, ids, profile),
        stats.getTalkingPoints(0),
      ]);
      if (!live) return;
      setWeek(w);
      setRosterPlayers(players);
      setNotes(built);
      setTalk(points);
    })();
    return () => {
      live = false;
    };
  }, [roster, profile, stats, writer]);

  const addPlayer = useCallback((id: string, slot: Slot = 'bench') => {
    setRoster((r) => (r.some((x) => x.playerId === id) ? r : [...r, { playerId: id, slot }]));
  }, []);
  const setSlot = useCallback((id: string, slot: Slot) => {
    setRoster((r) => r.map((x) => (x.playerId === id ? { ...x, slot } : x)));
  }, []);
  const dropPlayer = useCallback((id: string) => {
    setRoster((r) => r.filter((x) => x.playerId !== id));
  }, []);
  const searchPlayers = useCallback((q: string) => stats.searchPlayers(q), [stats]);

  const value: AppState = {
    profile,
    saveProfile: setProfile,
    roster,
    rosterPlayers,
    addPlayer,
    setSlot,
    dropPlayer,
    notes,
    talk,
    week,
    searchPlayers,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState must be used inside AppStateProvider');
  return v;
}
