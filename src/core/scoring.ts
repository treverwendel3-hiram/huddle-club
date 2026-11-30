import type { ScoringFormat, StatLine } from './types';

const PER_RECEPTION: Record<ScoringFormat, number> = { ppr: 1, half: 0.5, standard: 0 };

/** Standard fantasy scoring. One projected stat line covers every format. */
export function fantasyPoints(s: StatLine, format: ScoringFormat): number {
  const pts =
    (s.passYds ?? 0) / 25 +
    (s.passTd ?? 0) * 4 -
    (s.int ?? 0) * 2 +
    (s.rushYds ?? 0) / 10 +
    (s.rushTd ?? 0) * 6 +
    (s.rec ?? 0) * PER_RECEPTION[format] +
    (s.recYds ?? 0) / 10 +
    (s.recTd ?? 0) * 6 -
    (s.fumblesLost ?? 0) * 2 +
    (s.fg ?? 0) * 3 +
    (s.xp ?? 0) +
    (s.dstPts ?? 0);
  return Math.round(pts * 10) / 10;
}
