import type { Note, NoteInput } from '../types';
import { CHIP, type NoteWriter } from './writer';

/** Free, no-AI writer: stitches the top signals into a short note. */
export class TemplateWriter implements NoteWriter {
  readonly name = 'template' as const;

  async write(input: NoteInput): Promise<Note> {
    const { player, lean, signals, guidance, projectedPoints } = input;
    const last = player.name.split(' ').slice(-1)[0];
    const keep = guidance === 'big' ? 1 : guidance === 'tiny' ? 2 : 3;
    const facts = signals.slice(0, keep).map((s) => s.fact);

    const headline = {
      start: `Start ${player.name}.`,
      sit: `Bench ${player.name} this week.`,
      check: `${player.name} is a game-time decision.`,
      bye: `${player.name} is on bye — swap him out.`,
    }[lean];

    const opener = {
      start: `${last} is projected for about ${projectedPoints} points.`,
      sit: `${last} is projected for only about ${projectedPoints} points.`,
      check: `If he plays, he's projected for about ${projectedPoints} points. We'll tell you by kickoff.`,
      bye: '',
    }[lean];

    const coaching =
      guidance === 'coach' && lean === 'check'
        ? ' Inactives come out about 90 minutes before kickoff — check back then.'
        : '';

    const body = [opener, ...facts].filter(Boolean).join(' ') + coaching;

    return {
      playerId: player.id,
      week: input.week,
      lean,
      chip: CHIP[lean],
      headline,
      body,
      signalsUsed: signals.slice(0, keep).map((s) => s.kind),
      writer: 'template',
    };
  }
}
