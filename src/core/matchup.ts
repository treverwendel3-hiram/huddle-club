import { isStarter, SLOT_LABEL, STARTER_SLOTS } from './league';
import type { Note, Player, RosterEntry, StarterSlot } from './types';

/**
 * Head-to-head math and friendly banter for "Talk to your opponent".
 * Everything here comes from the same projections the notes use: no
 * invented facts, no predictions beyond "the projections say".
 */

export interface StarterLine {
  slot: StarterSlot;
  playerId: string;
  name: string;
  points: number;
  /** On bye or ruled out: scores 0 */
  out: boolean;
}

export interface SideSummary {
  starters: StarterLine[];
  total: number;
}

export type OutcomeKind = 'favored' | 'tossup' | 'underdog';

export interface Outcome {
  kind: OutcomeKind;
  /** Her projected total minus the opponent's */
  margin: number;
  label: string;
}

export interface HeadToHead {
  slot: StarterSlot;
  mine: StarterLine;
  theirs: StarterLine;
  /** Her points minus theirs */
  edge: number;
}

/** Within this many projected points it's a toss-up. */
export const TOSSUP_MARGIN = 3;

const round1 = (n: number) => Math.round(n * 10) / 10;
const fmt = (n: number) => round1(n).toFixed(1);
const lastName = (name: string) => (/D\/ST$/.test(name) ? name : name.split(' ').slice(-1)[0]);

/** Starters' projected points (0 for bye / ruled out), in lineup order. */
export function summarizeSide(roster: RosterEntry[], notes: Note[], players: Record<string, Player>): SideSummary {
  const starters: StarterLine[] = [];
  for (const slot of STARTER_SLOTS) {
    const entry = roster.find((r) => r.slot === slot && isStarter(r.slot));
    if (!entry) continue;
    const note = notes.find((n) => n.playerId === entry.playerId);
    const out = note?.lean === 'bye';
    starters.push({
      slot,
      playerId: entry.playerId,
      name: players[entry.playerId]?.name ?? entry.playerId,
      points: out ? 0 : round1(note?.projectedPoints ?? 0),
      out,
    });
  }
  return { starters, total: round1(starters.reduce((s, x) => s + x.points, 0)) };
}

export function outcome(myTotal: number, theirTotal: number): Outcome {
  const margin = round1(myTotal - theirTotal);
  if (Math.abs(margin) < TOSSUP_MARGIN) return { kind: 'tossup', margin, label: 'Toss-up' };
  if (margin > 0) return { kind: 'favored', margin, label: `You’re favored by ${fmt(margin)}` };
  return { kind: 'underdog', margin, label: `Underdog by ${fmt(-margin)}` };
}

/** Same-slot pairs (her WR1 vs their WR1, ...). */
export function headToHead(mine: SideSummary, theirs: SideSummary): HeadToHead[] {
  return STARTER_SLOTS.flatMap((slot) => {
    const a = mine.starters.find((s) => s.slot === slot);
    const b = theirs.starters.find((s) => s.slot === slot);
    return a && b ? [{ slot, mine: a, theirs: b, edge: round1(a.points - b.points) }] : [];
  });
}

/**
 * 3–5 playful trash-talk lines for her to send. Built only from the
 * projections above. Friendly ribbing about lineups, never personal.
 */
export function banter(opponentName: string, mine: SideSummary, theirs: SideSummary): string[] {
  const opp = opponentName.trim() || 'friend';
  const o = outcome(mine.total, theirs.total);
  const pairs = headToHead(mine, theirs).filter((p) => !p.mine.out && !p.theirs.out);
  const byEdge = [...pairs].sort((a, b) => b.edge - a.edge);
  const best = byEdge[0]?.edge > 0 ? byEdge[0] : undefined;
  const closest = [...pairs].sort((a, b) => Math.abs(a.edge) - Math.abs(b.edge))[0];
  const theirOut = theirs.starters.find((s) => s.out);
  const lines: string[] = [];

  if (o.kind === 'favored') {
    lines.push(`Projections have me up ${fmt(o.margin)} points this week. No pressure, ${opp} 😌`);
    if (best) {
      lines.push(
        `My ${lastName(best.mine.name)} is projected for ${fmt(best.mine.points)}. Your ${lastName(best.theirs.name)}? ${fmt(best.theirs.points)}. Just saying.`,
      );
    }
    lines.push('May the best lineup win. (The projections already picked one, but sure.)');
  } else if (o.kind === 'tossup') {
    lines.push(`We’re projected within ${fmt(Math.abs(o.margin))} points of each other. This one’s going down to the last game.`);
    if (closest) {
      lines.push(
        `${SLOT_LABEL[closest.slot]} showdown: my ${lastName(closest.mine.name)} (${fmt(closest.mine.points)}) vs your ${lastName(closest.theirs.name)} (${fmt(closest.theirs.points)}). Basically a coin flip.`,
      );
    }
    lines.push('Too close to call. Loser brings the snacks? 🍿');
  } else {
    lines.push(`Projections have you up ${fmt(-o.margin)}. Projections have been wrong before 👀`);
    if (best) {
      lines.push(
        `Still, my ${lastName(best.mine.name)} (${fmt(best.mine.points)}) out-projects your ${lastName(best.theirs.name)} (${fmt(best.theirs.points)}). Don’t get comfortable.`,
      );
    }
    lines.push('Underdog season. I hear those are the most fun to win.');
  }

  if (theirOut) {
    lines.push(`Friendly heads-up: ${theirOut.name} is projected for 0 and still in your lineup. I’ll wait 😇`);
  }
  lines.push(`Good luck this week, ${opp}. You’ll need a little of it 😉`);
  return lines.slice(0, 5);
}
