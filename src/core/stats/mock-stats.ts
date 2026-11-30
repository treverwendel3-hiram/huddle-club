import type { StatsProvider } from './provider';
import { contexts, MOCK_WEEK, players, projections, talkingPoints } from './mock-data';

export class MockStats implements StatsProvider {
  readonly name = 'mock';

  async currentWeek() {
    return MOCK_WEEK;
  }

  async searchPlayers(query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return players.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
  }

  async getPlayers(ids: string[]) {
    return players.filter((p) => ids.includes(p.id));
  }

  async getProjections(week: number, playerIds: string[]) {
    return projections.filter((p) => p.week === week && playerIds.includes(p.playerId));
  }

  async getPositionProjections(week: number, position: string) {
    const ids = players.filter((p) => p.position === position).map((p) => p.id);
    return projections.filter((p) => p.week === week && ids.includes(p.playerId));
  }

  async getContexts(week: number, playerIds: string[]) {
    return contexts.filter((c) => c.week === week && playerIds.includes(c.playerId));
  }

  async getTalkingPoints(_week: number) {
    return talkingPoints;
  }
}

/*
 * Later: add `vendor-stats.ts` implementing StatsProvider against the paid
 * feed (SportsDataIO, FantasyPros, …). The vendor key lives on the server,
 * never in the app — the app reads finished notes from Supabase.
 */
