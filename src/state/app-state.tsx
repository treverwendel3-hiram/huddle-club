import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getNoteWriter, getStatsProvider } from '@/config/services';
import { moveInRoster, openSlotFor, placeAll } from '@/core/league';
import { notesForLevel } from '@/core/levels';
import { buildNotes } from '@/core/pipeline';
import type { Account, League, Note, Platform, Player, Profile, RosterEntry, ScoringFormat, Slot, TalkingPoint, User } from '@/core/types';

export type ImportTarget = { leagueId: string } | { name: string; platform: Platform; scoring: ScoringFormat };

interface AppState {
  user: User;
  /** "Make it yours" form: user fields + active league's name/scoring */
  profile: Profile;
  saveProfile: (p: Profile) => void;

  account: Account | null;
  signIn: (a: Account) => void;
  signOut: () => void;

  leagues: League[];
  activeLeague: League;
  setActiveLeague: (id: string) => void;
  addLeague: (name: string, platform: Platform, scoring?: ScoringFormat) => string;
  renameLeague: (id: string, name: string) => void;
  setLeagueScoring: (id: string, scoring: ScoringFormat) => void;
  removeLeague: (id: string) => void;

  /** Active league's roster */
  roster: RosterEntry[];
  rosterPlayers: Player[];
  /** Every player on any of her leagues, by id */
  players: Record<string, Player>;
  addPlayer: (p: Player) => void;
  movePlayer: (id: string, slot: Slot) => void;
  dropPlayer: (id: string) => void;
  importPlayers: (list: Player[], target: ImportTarget) => string;

  /** All notes (every non-IR player), per league */
  notesByLeague: Record<string, Note[]>;
  /** Active league, all notes */
  allNotes: Note[];
  /** Active league, filtered by advice level */
  notes: Note[];
  hiddenCount: number;

  talk: TalkingPoint[];
  week: number;
  searchPlayers: (q: string) => Promise<Player[]>;
}

const Ctx = createContext<AppState | null>(null);

// Demo leagues so the app has something to show; replaced by her own.
const DEMO_LEAGUES: League[] = [
  {
    id: 'demo-sunday',
    name: 'Sunday Social',
    platform: 'sleeper',
    scoring: 'ppr',
    roster: [
      { playerId: 'p1', slot: 'QB' },
      { playerId: 'p3', slot: 'RB1' },
      { playerId: 'p5', slot: 'RB2' },
      { playerId: 'p7', slot: 'WR1' },
      { playerId: 'p8', slot: 'WR2' },
      { playerId: 'p12', slot: 'TE' },
      { playerId: 'p10', slot: 'FLEX' },
      { playerId: 'p20', slot: 'K' },
      { playerId: 'p22', slot: 'DST' },
      { playerId: 'p9', slot: 'bench' },
      { playerId: 'p6', slot: 'bench' },
      { playerId: 'p14', slot: 'bench' },
      { playerId: 'p15', slot: 'ir' },
    ],
  },
  {
    id: 'demo-office',
    name: 'Office League',
    platform: 'espn',
    scoring: 'half',
    roster: [
      { playerId: 'p2', slot: 'QB' },
      { playerId: 'p4', slot: 'RB1' },
      { playerId: 'p16', slot: 'RB2' },
      { playerId: 'p11', slot: 'WR1' },
      { playerId: 'p17', slot: 'WR2' },
      { playerId: 'p14', slot: 'TE' },
      { playerId: 'p19', slot: 'FLEX' },
      { playerId: 'p21', slot: 'K' },
      { playerId: 'p23', slot: 'DST' },
      { playerId: 'p13', slot: 'bench' },
      { playerId: 'p18', slot: 'bench' },
    ],
  },
];

const newId = () => `league-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function AppStateProvider({ children }: { children: ReactNode }) {
  const stats = useMemo(() => getStatsProvider(), []);
  const writer = useMemo(() => getNoteWriter(), []);

  const [user, setUser] = useState<User>({ firstName: '', guidance: 'coach' });
  const [account, setAccount] = useState<Account | null>(null);
  const [leagues, setLeagues] = useState<League[]>(DEMO_LEAGUES);
  const [activeLeagueId, setActiveLeagueId] = useState(DEMO_LEAGUES[0].id);
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [notesByLeague, setNotesByLeague] = useState<Record<string, Note[]>>({});
  const [talk, setTalk] = useState<TalkingPoint[]>([]);
  const [week, setWeek] = useState(0);

  const activeLeague = leagues.find((l) => l.id === activeLeagueId) ?? leagues[0];

  // Notes are built per league (each has its own roster and scoring).
  useEffect(() => {
    let live = true;
    const allIds = [...new Set(leagues.flatMap((l) => l.roster.map((r) => r.playerId)))];
    (async () => {
      const [w, list, points, built] = await Promise.all([
        stats.currentWeek(),
        stats.getPlayers(allIds),
        stats.getTalkingPoints(0),
        Promise.all(
          leagues.map((l) =>
            buildNotes(
              stats,
              writer,
              l.roster.filter((r) => r.slot !== 'ir').map((r) => r.playerId),
              { scoring: l.scoring, guidance: user.guidance },
            ),
          ),
        ),
      ]);
      if (!live) return;
      setWeek(w);
      setPlayers(Object.fromEntries(list.map((p) => [p.id, p])));
      setTalk(points);
      setNotesByLeague(Object.fromEntries(leagues.map((l, i) => [l.id, built[i]])));
    })();
    return () => {
      live = false;
    };
  }, [leagues, user.guidance, stats, writer]);

  const updateLeague = useCallback((id: string, fn: (l: League) => League) => {
    setLeagues((ls) => ls.map((l) => (l.id === id ? fn(l) : l)));
  }, []);

  const saveProfile = useCallback(
    (p: Profile) => {
      setUser({ firstName: p.firstName, guidance: p.guidance });
      updateLeague(activeLeague.id, (l) => ({ ...l, name: p.leagueName || l.name, scoring: p.scoring }));
    },
    [activeLeague.id, updateLeague],
  );

  const addLeague = useCallback((name: string, platform: Platform, scoring: ScoringFormat = 'ppr') => {
    const id = newId();
    setLeagues((ls) => [...ls, { id, name: name || 'My league', platform, scoring, roster: [] }]);
    setActiveLeagueId(id);
    return id;
  }, []);

  const renameLeague = useCallback((id: string, name: string) => updateLeague(id, (l) => ({ ...l, name })), [updateLeague]);

  const setLeagueScoring = useCallback((id: string, scoring: ScoringFormat) => updateLeague(id, (l) => ({ ...l, scoring })), [updateLeague]);

  const removeLeague = useCallback(
    (id: string) => {
      if (leagues.length <= 1) return;
      const rest = leagues.filter((l) => l.id !== id);
      setLeagues(rest);
      if (id === activeLeagueId) setActiveLeagueId(rest[0].id);
    },
    [leagues, activeLeagueId],
  );

  const addPlayer = useCallback(
    (p: Player) => {
      setPlayers((m) => ({ ...m, [p.id]: p }));
      updateLeague(activeLeague.id, (l) =>
        l.roster.some((r) => r.playerId === p.id) ? l : { ...l, roster: [...l.roster, { playerId: p.id, slot: openSlotFor(l.roster, p.position) }] },
      );
    },
    [activeLeague.id, updateLeague],
  );

  const movePlayer = useCallback(
    (id: string, slot: Slot) => updateLeague(activeLeague.id, (l) => ({ ...l, roster: moveInRoster(l.roster, id, slot, (x) => players[x]?.position) })),
    [activeLeague.id, players, updateLeague],
  );

  const dropPlayer = useCallback(
    (id: string) => updateLeague(activeLeague.id, (l) => ({ ...l, roster: l.roster.filter((r) => r.playerId !== id) })),
    [activeLeague.id, updateLeague],
  );

  const importPlayers = useCallback((list: Player[], target: ImportTarget) => {
    const id = 'leagueId' in target ? target.leagueId : newId();
    setPlayers((m) => ({ ...m, ...Object.fromEntries(list.map((p) => [p.id, p])) }));
    setLeagues((ls) => {
      const base: League[] = 'leagueId' in target ? ls : [...ls, { id, name: target.name || 'My league', platform: target.platform, scoring: target.scoring, roster: [] }];
      return base.map((l) => (l.id === id ? { ...l, roster: placeAll(l.roster, list) } : l));
    });
    setActiveLeagueId(id);
    return id;
  }, []);

  const searchPlayers = useCallback((q: string) => stats.searchPlayers(q), [stats]);

  const allNotes = notesByLeague[activeLeague.id] ?? [];
  const { shown, hidden } = notesForLevel(allNotes, user.guidance);

  const value: AppState = {
    user,
    profile: { firstName: user.firstName, guidance: user.guidance, leagueName: activeLeague.name, scoring: activeLeague.scoring },
    saveProfile,
    account,
    signIn: setAccount,
    signOut: () => setAccount(null),
    leagues,
    activeLeague,
    setActiveLeague: setActiveLeagueId,
    addLeague,
    renameLeague,
    setLeagueScoring,
    removeLeague,
    roster: activeLeague.roster,
    rosterPlayers: activeLeague.roster.map((r) => players[r.playerId]).filter((p): p is Player => !!p),
    players,
    addPlayer,
    movePlayer,
    dropPlayer,
    importPlayers,
    notesByLeague,
    allNotes,
    notes: shown,
    hiddenCount: hidden,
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
