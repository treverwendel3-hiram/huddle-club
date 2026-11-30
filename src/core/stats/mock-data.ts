/**
 * MOCK DATA — numbers are made up for building and testing.
 * Shaped like a vendor feed so the real provider can replace it
 * without changing anything downstream.
 */
import type { Player, PlayerContext, TalkingPoint, WeeklyProjection } from '../types';

export const MOCK_WEEK = 12;

export const players: Player[] = [
  { id: 'p1', name: 'Josh Allen', team: 'BUF', position: 'QB' },
  { id: 'p2', name: 'Jalen Hurts', team: 'PHI', position: 'QB' },
  { id: 'p3', name: 'Bijan Robinson', team: 'ATL', position: 'RB' },
  { id: 'p4', name: 'Jahmyr Gibbs', team: 'DET', position: 'RB' },
  { id: 'p5', name: 'Jaylen Warren', team: 'PIT', position: 'RB' },
  { id: 'p6', name: 'Rhamondre Stevenson', team: 'NE', position: 'RB' },
  { id: 'p7', name: "Ja'Marr Chase", team: 'CIN', position: 'WR' },
  { id: 'p8', name: 'Amon-Ra St. Brown', team: 'DET', position: 'WR' },
  { id: 'p9', name: 'Puka Nacua', team: 'LAR', position: 'WR' },
  { id: 'p10', name: 'Garrett Wilson', team: 'NYJ', position: 'WR' },
  { id: 'p11', name: 'Jaxon Smith-Njigba', team: 'SEA', position: 'WR' },
  { id: 'p12', name: 'Trey McBride', team: 'ARI', position: 'TE' },
  { id: 'p13', name: 'Sam LaPorta', team: 'DET', position: 'TE' },
  { id: 'p14', name: 'Dalton Kincaid', team: 'BUF', position: 'TE' },
];

export const projections: WeeklyProjection[] = [
  { playerId: 'p1', week: 12, stats: { passYds: 255, passTd: 2, int: 0.6, rushYds: 38, rushTd: 0.5 } },
  { playerId: 'p2', week: 12, stats: { passYds: 215, passTd: 1.4, int: 0.7, rushYds: 34, rushTd: 0.7 } },
  { playerId: 'p3', week: 12, stats: { rushYds: 88, rushTd: 0.7, rec: 4.2, recYds: 34 } },
  { playerId: 'p4', week: 12, stats: { rushYds: 72, rushTd: 0.7, rec: 3.6, recYds: 30 } },
  { playerId: 'p5', week: 12, stats: { rushYds: 58, rushTd: 0.5, rec: 3.1, recYds: 24 } },
  { playerId: 'p6', week: 12, stats: { rushYds: 44, rushTd: 0.3, rec: 1.8, recYds: 12 } },
  { playerId: 'p7', week: 12, stats: { rec: 7.1, recYds: 92, recTd: 0.7 } },
  { playerId: 'p8', week: 12, stats: { rec: 7.4, recYds: 84, recTd: 0.6 } },
  { playerId: 'p9', week: 12, stats: { rec: 6.6, recYds: 81, recTd: 0.5 } },
  { playerId: 'p10', week: 12, stats: { rec: 5.2, recYds: 61, recTd: 0.3 } },
  { playerId: 'p11', week: 12, stats: { rec: 6.1, recYds: 74, recTd: 0.4 } },
  { playerId: 'p12', week: 12, stats: { rec: 6.0, recYds: 62, recTd: 0.4 } },
  { playerId: 'p13', week: 12, stats: { rec: 4.1, recYds: 44, recTd: 0.4 } },
  { playerId: 'p14', week: 12, stats: {} },
];

export const contexts: PlayerContext[] = [
  { playerId: 'p1', week: 12, onBye: false, injury: 'healthy', opponent: 'KC', opponentRankVsPosition: 9, recentVsProjection: [6, 4, -2, 8] },
  { playerId: 'p2', week: 12, onBye: false, injury: 'healthy', opponent: 'DAL', opponentRankVsPosition: 27, windMph: 21 },
  { playerId: 'p3', week: 12, onBye: false, injury: 'healthy', opponent: 'CAR', opponentRankVsPosition: 30, usageTrend: [62, 68, 74] },
  { playerId: 'p4', week: 12, onBye: false, injury: 'healthy', opponent: 'GB', opponentRankVsPosition: 14 },
  { playerId: 'p5', week: 12, onBye: false, injury: 'healthy', opponent: 'NE', opponentRankVsPosition: 28, roleChange: 'He has taken over the goal-line carries' },
  { playerId: 'p6', week: 12, onBye: false, injury: 'questionable', practice: 'Limited Wed–Thu', opponent: 'PIT', opponentRankVsPosition: 4 },
  { playerId: 'p7', week: 12, onBye: false, injury: 'healthy', opponent: 'BAL', opponentRankVsPosition: 25, usageTrend: [24, 27, 31] },
  { playerId: 'p8', week: 12, onBye: false, injury: 'questionable', practice: 'Limited Wed, Full Fri', opponent: 'GB', opponentRankVsPosition: 16 },
  { playerId: 'p9', week: 12, onBye: false, injury: 'healthy', opponent: 'SF', opponentRankVsPosition: 6, recentVsProjection: [-5, -3, -6, 1] },
  { playerId: 'p10', week: 12, onBye: false, injury: 'healthy', opponent: 'MIA', opponentRankVsPosition: 29, teammateOut: 'their second receiver' },
  { playerId: 'p11', week: 12, onBye: false, injury: 'healthy', opponent: 'ARI', opponentRankVsPosition: 22, usageTrend: [18, 22, 26] },
  { playerId: 'p12', week: 12, onBye: false, injury: 'healthy', opponent: 'SEA', opponentRankVsPosition: 24 },
  { playerId: 'p13', week: 12, onBye: false, injury: 'healthy', opponent: 'GB', opponentRankVsPosition: 11 },
  { playerId: 'p14', week: 12, onBye: true, injury: 'healthy' },
];

export const talkingPoints: TalkingPoint[] = [
  { id: 't1', line: 'Allen has thrown 2+ TDs in 4 straight games.', context: 'Drop it when someone doubts the Bills.' },
  { id: 't2', line: "Chase's target share has climbed three weeks in a row.", context: 'Good for any "is he back?" debate.' },
  { id: 't3', line: 'Carolina has given up the 3rd-most RB points this year.', context: 'Why everyone is starting their Falcons back.' },
];
