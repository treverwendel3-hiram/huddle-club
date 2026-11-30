export type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'K' | 'DST';
export type ScoringFormat = 'ppr' | 'half' | 'standard';
export type Guidance = 'coach' | 'tiny' | 'big';
export type InjuryStatus = 'healthy' | 'questionable' | 'doubtful' | 'out';
export type Platform = 'sleeper' | 'espn' | 'yahoo' | 'other';
/** Starting lineup spots. RB/WR have two each. */
export type StarterSlot = 'QB' | 'RB1' | 'RB2' | 'WR1' | 'WR2' | 'TE' | 'FLEX' | 'K' | 'DST';
export type Slot = StarterSlot | 'bench' | 'ir';

export interface Player {
  id: string;
  name: string;
  team: string;
  position: Position;
}

/** Projected stat line for one player in one week (what the vendor sells). */
export interface StatLine {
  passYds?: number;
  passTd?: number;
  int?: number;
  rushYds?: number;
  rushTd?: number;
  rec?: number;
  recYds?: number;
  recTd?: number;
  fumblesLost?: number;
  /** Kickers */
  fg?: number;
  xp?: number;
  /** Team defense: projected fantasy points, already scored */
  dstPts?: number;
}

export interface WeeklyProjection {
  playerId: string;
  week: number;
  stats: StatLine;
}

/** Context the feed provides, used to compute reason signals. */
export interface PlayerContext {
  playerId: string;
  week: number;
  onBye: boolean;
  injury: InjuryStatus;
  practice?: string; // e.g. "Limited Wed, Full Fri"
  opponent?: string;
  /** 1 = toughest defense vs this position, 32 = easiest */
  opponentRankVsPosition?: number;
  /** Share of team targets (or carries for RBs), oldest → newest, as % */
  usageTrend?: number[];
  teammateOut?: string;
  windMph?: number;
  /** Actual minus projected points, last few games */
  recentVsProjection?: number[];
  roleChange?: string;
  /** Points his team is expected to score this week (implied team total) */
  impliedTeamTotal?: number;
}

/** The "Make it yours" form: user fields + the active league's name and scoring. */
export interface Profile {
  firstName: string;
  leagueName: string;
  scoring: ScoringFormat;
  guidance: Guidance;
}

/** User-level settings, shared by all leagues. */
export interface User {
  firstName: string;
  guidance: Guidance;
}

export interface League {
  id: string;
  name: string;
  platform: Platform;
  scoring: ScoringFormat;
  roster: RosterEntry[];
}

/** Preview-only sign-in. No real auth yet. */
export interface Account {
  name: string;
  email: string;
  role?: 'user' | 'admin';
}

export interface RosterEntry {
  playerId: string;
  slot: Slot;
}

export type Lean = 'start' | 'sit' | 'check' | 'bye';

export interface Signal {
  kind:
    | 'matchup'
    | 'usage'
    | 'teammate'
    | 'health'
    | 'weather'
    | 'role'
    | 'form'
    | 'vegas'
    | 'format'
    | 'bye';
  /** Higher = more important; used to keep the top 2–3 */
  weight: number;
  /** Plain-English fact the note is allowed to use */
  fact: string;
  /** Exact numbers inside `fact`, used by the checker */
  numbers: number[];
}

export interface NoteInput {
  player: Player;
  week: number;
  projectedPoints: number;
  positionRank: number;
  lean: Lean;
  signals: Signal[];
  guidance: Guidance;
  scoring: ScoringFormat;
}

export interface Note {
  playerId: string;
  week: number;
  lean: Lean;
  chip: string;
  headline: string;
  body: string;
  /** Signals the note was built from, stored for tracing a bad call */
  signalsUsed: Signal['kind'][];
  writer: 'template' | 'claude';
  /** Set by the pipeline: projected points and the plain-English reasons */
  projectedPoints?: number;
  reasons?: string[];
}

export interface TalkingPoint {
  id: string;
  line: string;
  context: string;
}

/** This week's opponent in one of her leagues (pasted in by hand for now). */
export interface Matchup {
  leagueId: string;
  week: number;
  opponentName: string;
  roster: RosterEntry[];
}
