import type { Player, PlayerContext, TalkingPoint, WeeklyProjection } from '../types';

/**
 * The one door to stats data. Everything else in the app talks to this
 * interface, so swapping MockStats for a paid vendor is a one-line change
 * in `src/config/flags.ts`.
 */
export interface StatsProvider {
  readonly name: string;
  currentWeek(): Promise<number>;
  searchPlayers(query: string): Promise<Player[]>;
  getPlayers(ids: string[]): Promise<Player[]>;
  getProjections(week: number, playerIds: string[]): Promise<WeeklyProjection[]>;
  /** All players at a position, used to rank projections */
  getPositionProjections(week: number, position: Player['position']): Promise<WeeklyProjection[]>;
  getContexts(week: number, playerIds: string[]): Promise<PlayerContext[]>;
  getTalkingPoints(week: number): Promise<TalkingPoint[]>;
}
