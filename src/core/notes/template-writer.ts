import { LEVELS } from '../levels';
import type { Lean, Note, NoteInput, Signal } from '../types';
import { CHIP, type NoteWriter } from './writer';

/** Plain-English explanations, used by levels with `explainJargon`. */
const JARGON_BY_LEAN: Partial<Record<Lean, string>> = {
  check: 'A game-time decision means he may or may not play; teams post who is out about 90 minutes before kickoff.',
};
const JARGON_BY_SIGNAL: Partial<Record<Signal['kind'], string>> = {
  bye: 'A bye week is his team’s week off.',
  health: 'Questionable means he might not play; ruled out means he won’t.',
  usage: 'His share is how often the ball goes his way; more chances usually means more points.',
  matchup: 'The matchup is the defense he faces; easier defenses give up more points.',
  form: 'His projection is the experts’ guess at his points; beating it is a good sign.',
  role: 'A bigger role means more chances with the ball.',
  weather: 'Strong wind makes long throws harder.',
  format: 'PPR means each catch adds points; Standard scoring ignores catches.',
  vegas: 'His team’s expected score hints at how many points there are to go around.',
};

/** Free, no-AI writer: stitches the top signals into a short note. */
export class TemplateWriter implements NoteWriter {
  readonly name = 'template' as const;

  async write(input: NoteInput): Promise<Note> {
    const { player, lean, signals, guidance, projectedPoints } = input;
    const level = LEVELS[guidance];
    const last = player.position === 'DST' ? player.name : player.name.split(' ').slice(-1)[0];
    const used = signals.slice(0, level.reasons);
    const facts = used.map((s) => s.fact);

    const headline = {
      start: `Start ${player.name}.`,
      sit: `Bench ${player.name} this week.`,
      check: `${player.name} is a game-time decision.`,
      bye: `${player.name} is out this week — swap him out.`,
    }[lean];

    const opener = {
      start: `${last} is projected for about ${projectedPoints} points.`,
      sit: `${last} is projected for only about ${projectedPoints} points.`,
      check: `If he plays, he's projected for about ${projectedPoints} points. We'll tell you by kickoff.`,
      bye: '',
    }[lean];

    let body: string;
    if (level.oneLine) {
      body = facts[0] ?? opener;
    } else {
      const jargon = level.explainJargon
        ? [JARGON_BY_LEAN[lean], ...used.map((s) => JARGON_BY_SIGNAL[s.kind])].filter(Boolean).slice(0, 2)
        : [];
      body = [opener, ...facts, ...(jargon.length ? [`Plain English: ${jargon.join(' ')}`] : [])].filter(Boolean).join(' ');
    }

    return {
      playerId: player.id,
      week: input.week,
      lean,
      chip: CHIP[lean],
      headline,
      body,
      signalsUsed: used.map((s) => s.kind),
      writer: 'template',
    };
  }
}
