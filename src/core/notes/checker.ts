import { LEVELS } from '../levels';
import type { Note, NoteInput } from '../types';

const BANNED = /\b(bet|bets|betting|odds|spread|parlay|lock of the week|sportsbook|wager)\b/i;

export interface CheckResult {
  ok: boolean;
  problems: string[];
}

/**
 * Every note passes this before it's published. A failing note is rewritten
 * or held — never shown.
 */
export function checkNote(note: Note, input: NoteInput): CheckResult {
  const problems: string[] = [];
  const text = `${note.headline} ${note.body}`;

  if (BANNED.test(text)) problems.push('betting language');
  if (note.lean !== input.lean) problems.push('lean changed');
  if (!text.includes(input.player.name.split(' ').slice(-1)[0])) problems.push('player name missing');

  // Every number in the note must come from the input facts.
  const allowed = new Set<number>([input.projectedPoints, ...input.signals.flatMap((s) => s.numbers), 90, 11, 30]);
  for (const m of text.matchAll(/\d+(\.\d+)?/g)) {
    const n = Number(m[0]);
    if (!allowed.has(n)) problems.push(`unverified number: ${m[0]}`);
  }

  if (note.body.split(/\s+/).length > LEVELS[input.guidance].maxWords) problems.push('too long');
  return { ok: problems.length === 0, problems };
}
