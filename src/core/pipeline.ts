import { checkNote } from './notes/checker';
import { TemplateWriter } from './notes/template-writer';
import type { NoteWriter } from './notes/writer';
import { fantasyPoints } from './scoring';
import { computeSignals, decideLean, formatSignal, topSignals } from './signals';
import type { StatsProvider } from './stats/provider';
import type { Note, NoteInput, Profile } from './types';

/**
 * The weekly notes pipeline. Runs on the server in production (Supabase
 * scheduled function); runs in the app against mock data while we build.
 *
 * feed → projected points → lean (code) → signals (code) → writer → checker
 */
export async function buildNotes(
  stats: StatsProvider,
  writer: NoteWriter,
  playerIds: string[],
  profile: Pick<Profile, 'scoring' | 'guidance'>,
): Promise<Note[]> {
  if (playerIds.length === 0) return [];
  const week = await stats.currentWeek();
  const [players, projections, contexts] = await Promise.all([
    stats.getPlayers(playerIds),
    stats.getProjections(week, playerIds),
    stats.getContexts(week, playerIds),
  ]);

  const fallback = new TemplateWriter();
  const notes: Note[] = [];

  for (const player of players) {
    const ctx = contexts.find((c) => c.playerId === player.id);
    if (!ctx) continue;
    const proj = projections.find((p) => p.playerId === player.id);
    const points = proj ? fantasyPoints(proj.stats, profile.scoring) : 0;

    const positionPool = await stats.getPositionProjections(week, player.position);
    const ranked = positionPool
      .map((p) => fantasyPoints(p.stats, profile.scoring))
      .sort((a, b) => b - a);
    const positionRank = ranked.findIndex((v) => v <= points) + 1 || ranked.length;

    const signals = computeSignals(ctx, player.position);
    // Coach level: explain when this league's scoring changes the call.
    const fmt = profile.guidance === 'coach' && proj ? formatSignal(ctx, proj.stats, profile.scoring, player.position) : null;
    if (fmt) signals.push(fmt);
    signals.sort((a, b) => b.weight - a.weight);

    const input: NoteInput = {
      player,
      week,
      projectedPoints: points,
      positionRank,
      lean: decideLean(ctx, points, player.position),
      signals: topSignals(signals),
      guidance: profile.guidance,
      scoring: profile.scoring,
    };

    let note = await writer.write(input);
    if (!checkNote(note, input).ok) {
      // Never show an unchecked note: fall back to the plain template.
      note = await fallback.write(input);
    }
    notes.push({ ...note, projectedPoints: points, reasons: input.signals.map((s) => s.fact) });
  }

  const order = { bye: 0, check: 1, start: 2, sit: 3 } as const;
  return notes.sort((a, b) => order[a.lean] - order[b.lean]);
}
