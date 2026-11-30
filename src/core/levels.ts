import type { Guidance, Note } from './types';

/**
 * Advice levels — the ONE place that says how each level behaves.
 * Wording and rules are a first pass; tweak here once the levels are settled.
 */
export interface Level {
  label: string;
  /** Shown under the picker */
  description: string;
  /** How many reasons a note may use */
  reasons: number;
  /** Add a plain-English explanation of any jargon */
  explainJargon: boolean;
  /** Body is a single short line */
  oneLine: boolean;
  /** Only show players who need action (sit, check, bye); hide the rest */
  onlyFlagged: boolean;
  /** Checker limit for the note body */
  maxWords: number;
}

export const LEVELS: Record<Guidance, Level> = {
  coach: {
    label: 'Coach me closely',
    description: 'A note on every player with 2–3 reasons, and any football jargon explained.',
    reasons: 3,
    explainJargon: true,
    oneLine: false,
    onlyFlagged: false,
    maxWords: 100,
  },
  tiny: {
    label: 'Just the tips',
    description: 'One short line per player. Quick to skim.',
    reasons: 1,
    explainJargon: false,
    oneLine: true,
    onlyFlagged: false,
    maxWords: 40,
  },
  big: {
    label: 'Only the big stuff',
    description: 'Only players who need a move: bench, injury check or bye. Everyone else: start as usual.',
    reasons: 1,
    explainJargon: false,
    oneLine: false,
    onlyFlagged: true,
    maxWords: 60,
  },
};

export const LEVEL_ORDER: Guidance[] = ['coach', 'tiny', 'big'];

/** The notes a level shows, plus how many were left out. */
export function notesForLevel(notes: Note[], guidance: Guidance): { shown: Note[]; hidden: number } {
  const shown = LEVELS[guidance].onlyFlagged ? notes.filter((n) => n.lean !== 'start') : notes;
  return { shown, hidden: notes.length - shown.length };
}
