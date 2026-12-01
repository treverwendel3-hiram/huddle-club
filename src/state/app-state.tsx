import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getNoteWriter, getStatsProvider } from '@/config/services';
import * as remote from '@/core/backend/store';
import { backendEnabled, resetRedirectUrl, supabase } from '@/core/backend/supabase';
import { moveInRoster, openSlotFor, placeAll } from '@/core/league';
import { notesForLevel } from '@/core/levels';
import { buildNotes } from '@/core/pipeline';
import type { Account, League, Matchup, Note, Platform, Player, Profile, RosterEntry, ScoringFormat, Slot, TalkingPoint, User } from '@/core/types';

export type ImportTarget = { leagueId: string } | { name: string; platform: Platform; scoring: ScoringFormat };

interface AppState {
  user: User;
  /** "Make it yours" form: user fields + active league's name/scoring */
  profile: Profile;
  saveProfile: (p: Profile) => void;

  /** True when Supabase is configured: real sign-in and saved data */
  backend: boolean;
  account: Account | null;
  /** Preview-only sign-in (no backend) */
  signIn: (a: Account) => void;
  /** Real email + password auth (backend). Returns an error or info message. */
  signUpWithEmail: (email: string, password: string) => Promise<string | null>;
  /** Emails a password-reset link. Returns the message to show (never reveals whether the account exists). */
  requestPasswordReset: (email: string) => Promise<string>;
  /** Signed-in only. Each returns an error message, or null on success. */
  changePassword: (password: string) => Promise<string | null>;
  changeEmail: (email: string) => Promise<string | null>;
  deleteAccount: () => Promise<string | null>;
  signInWithEmail: (email: string, password: string) => Promise<string | null>;
  signOut: () => void;
  isAdmin: boolean;
  /** Last error saving to the backend, if any */
  syncError: string | null;

  leagues: League[];
  /** False for a new account with no leagues yet (activeLeague is then a blank placeholder) */
  hasLeagues: boolean;
  activeLeague: League;
  setActiveLeague: (id: string) => void;
  addLeague: (name: string, platform: Platform, scoring?: ScoringFormat) => string;
  renameLeague: (id: string, name: string) => void;
  setLeagueScoring: (id: string, scoring: ScoringFormat) => void;
  setLeaguePlatform: (id: string, platform: Platform) => void;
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

  /** This week's opponent per league (Huddle → Talk to your opponent) */
  matchups: Matchup[];
  setMatchup: (m: Matchup) => void;
  clearMatchup: (leagueId: string, week: number) => void;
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

/** Random v4-style UUID (ids only; not for security). Works for Supabase uuid columns. */
const newId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

const NO_LEAGUE: League = { id: '', name: 'No league yet', platform: 'other', scoring: 'ppr', roster: [] };
const DEFAULT_USER: User = { firstName: '', guidance: 'coach' };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const stats = useMemo(() => getStatsProvider(), []);
  const writer = useMemo(() => getNoteWriter(), []);

  const [user, setUser] = useState<User>(DEFAULT_USER);
  const [account, setAccount] = useState<Account | null>(null);
  const [leagues, setLeagues] = useState<League[]>(DEMO_LEAGUES);
  const [activeLeagueId, setActiveLeagueId] = useState(DEMO_LEAGUES[0].id);
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [notesByLeague, setNotesByLeague] = useState<Record<string, Note[]>>({});
  const [talk, setTalk] = useState<TalkingPoint[]>([]);
  const [week, setWeek] = useState(0);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [matchups, setMatchups] = useState<Matchup[]>([]);

  // Backend: signed-in user id, and the last snapshot written to Supabase.
  const userIdRef = useRef<string | null>(null);
  const syncedLeagues = useRef<League[] | null>(null);
  const syncedUser = useRef<User | null>(null);
  const syncedMatchups = useRef<Matchup[] | null>(null);

  const activeLeague = leagues.find((l) => l.id === activeLeagueId) ?? leagues[0] ?? NO_LEAGUE;

  // Backend: follow the auth session. On sign-in load her data; on sign-out go back to the demo.
  useEffect(() => {
    if (!supabase) return;
    const onSession = async (uid: string | null) => {
      if (uid === userIdRef.current) return;
      userIdRef.current = uid;
      syncedLeagues.current = null;
      syncedUser.current = null;
      syncedMatchups.current = null;
      setMatchups([]);
      if (!uid) {
        setAccount(null);
        setUser(DEFAULT_USER);
        setLeagues(DEMO_LEAGUES);
        setActiveLeagueId(DEMO_LEAGUES[0].id);
        return;
      }
      try {
        const [prof, ls] = await Promise.all([remote.loadProfile(uid), remote.loadLeagues(uid)]);
        if (userIdRef.current !== uid) return;
        syncedLeagues.current = ls;
        syncedUser.current = prof.user;
        setUser(prof.user);
        setLeagues(ls);
        setActiveLeagueId(ls[0]?.id ?? '');
        setAccount({ name: prof.user.firstName || prof.email, email: prof.email, role: prof.role });
        setSyncError(null);
      } catch (e) {
        setSyncError(e instanceof Error ? e.message : String(e));
      }
      // Matchups load separately so a missing table (migration not run yet) doesn't block sign-in.
      try {
        const ms = await remote.loadMatchups();
        if (userIdRef.current !== uid) return;
        syncedMatchups.current = ms;
        setMatchups(ms);
      } catch {
        syncedMatchups.current = null;
      }
    };
    supabase.auth.getSession().then(({ data }) => onSession(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      onSession(s?.user.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Backend: write matchup changes through (same debounce as leagues).
  useEffect(() => {
    const prev = syncedMatchups.current;
    if (!supabase || !prev || prev === matchups) return;
    const t = setTimeout(() => {
      syncedMatchups.current = matchups;
      remote
        .syncMatchups(prev, matchups)
        .then(() => setSyncError(null))
        .catch((e) => setSyncError(e instanceof Error ? e.message : String(e)));
    }, 500);
    return () => clearTimeout(t);
  }, [matchups]);

  const setMatchup = useCallback((m: Matchup) => {
    setMatchups((ms) => [...ms.filter((x) => !(x.leagueId === m.leagueId && x.week === m.week)), m]);
  }, []);
  const clearMatchup = useCallback((leagueId: string, wk: number) => {
    setMatchups((ms) => ms.filter((x) => !(x.leagueId === leagueId && x.week === wk)));
  }, []);

  // Backend: write league/roster changes through (debounced so typing a name isn't a write per key).
  useEffect(() => {
    const prev = syncedLeagues.current;
    if (!supabase || !prev || prev === leagues) return;
    const t = setTimeout(() => {
      syncedLeagues.current = leagues;
      remote
        .syncLeagues(prev, leagues)
        .then(() => setSyncError(null))
        .catch((e) => setSyncError(e instanceof Error ? e.message : String(e)));
    }, 500);
    return () => clearTimeout(t);
  }, [leagues]);

  useEffect(() => {
    const prev = syncedUser.current;
    const uid = userIdRef.current;
    if (!supabase || !prev || !uid || prev === user) return;
    const t = setTimeout(() => {
      syncedUser.current = user;
      remote
        .saveProfile(uid, user)
        .then(() => setSyncError(null))
        .catch((e) => setSyncError(e instanceof Error ? e.message : String(e)));
    }, 500);
    return () => clearTimeout(t);
  }, [user]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return 'Sign-in is not set up yet.';
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: resetRedirectUrl() });
    if (error && (error.status === 429 || /rate limit/i.test(error.message))) {
      return 'Too many reset emails just now. Wait a few minutes and try again.';
    }
    return 'If that email has an account, a reset link is on its way. Check spam too.';
  }, []);

  const changePassword = useCallback(async (password: string) => {
    if (!supabase) return 'Sign-in is not set up yet.';
    const { error } = await supabase.auth.updateUser({ password });
    return error ? error.message : null;
  }, []);

  const changeEmail = useCallback(async (email: string) => {
    if (!supabase) return 'Sign-in is not set up yet.';
    const { error } = await supabase.auth.updateUser({ email });
    return error ? error.message : null;
  }, []);

  /** Deletes her login and everything tied to it (leagues, rosters, matchups) via delete_my_account(). */
  const deleteAccount = useCallback(async () => {
    if (!supabase) return 'Sign-in is not set up yet.';
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return error.message;
    await supabase.auth.signOut();
    return null;
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'Sign-in is not set up yet.';
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return error.message;
    return data.session ? null : 'Check your email to confirm your account, then log in.';
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'Sign-in is not set up yet.';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);

  const signOut = useCallback(() => {
    if (supabase) supabase.auth.signOut();
    else setAccount(null);
  }, []);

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
  const setLeaguePlatform = useCallback((id: string, platform: Platform) => updateLeague(id, (l) => ({ ...l, platform })), [updateLeague]);

  const removeLeague = useCallback(
    (id: string) => {
      if (leagues.length <= 1 && !userIdRef.current) return;
      const rest = leagues.filter((l) => l.id !== id);
      setLeagues(rest);
      if (id === activeLeagueId) setActiveLeagueId(rest[0]?.id ?? '');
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
    backend: backendEnabled,
    account,
    signIn: setAccount,
    signUpWithEmail,
    requestPasswordReset,
    changePassword,
    changeEmail,
    deleteAccount,
    signInWithEmail,
    signOut,
    isAdmin: account?.role === 'admin',
    syncError,
    leagues,
    hasLeagues: leagues.length > 0,
    activeLeague,
    setActiveLeague: setActiveLeagueId,
    addLeague,
    renameLeague,
    setLeagueScoring,
    setLeaguePlatform,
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
    matchups,
    setMatchup,
    clearMatchup,
    searchPlayers,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState must be used inside AppStateProvider');
  return v;
}
