import { compareStart } from './signals';
import type { Note, Platform, Player, Position, RosterEntry, ScoringFormat, Slot, StarterSlot } from './types';

export const STARTER_SLOTS: StarterSlot[] = ['QB', 'RB1', 'RB2', 'WR1', 'WR2', 'TE', 'FLEX', 'K', 'DST'];

export const SLOT_LABEL: Record<Slot, string> = {
  QB: 'QB', RB1: 'RB', RB2: 'RB', WR1: 'WR', WR2: 'WR', TE: 'TE', FLEX: 'FLEX', K: 'K', DST: 'DST', bench: 'Bench', ir: 'IR',
};

const ELIGIBLE: Record<StarterSlot, Position[]> = {
  QB: ['QB'], RB1: ['RB'], RB2: ['RB'], WR1: ['WR'], WR2: ['WR'], TE: ['TE'], FLEX: ['RB', 'WR', 'TE'], K: ['K'], DST: ['DST'],
};

export const PLATFORMS: { key: Platform; label: string }[] = [
  { key: 'sleeper', label: 'Sleeper' },
  { key: 'espn', label: 'ESPN' },
  { key: 'yahoo', label: 'Yahoo' },
  { key: 'other', label: 'Other' },
];
export const platformLabel = (p: Platform) => PLATFORMS.find((x) => x.key === p)?.label ?? p;

export const SCORINGS: { key: ScoringFormat; label: string }[] = [
  { key: 'ppr', label: 'PPR' },
  { key: 'half', label: 'Half-PPR' },
  { key: 'standard', label: 'Standard' },
];
export const scoringLabel = (s: ScoringFormat) => SCORINGS.find((x) => x.key === s)?.label ?? s;

export const isStarter = (s: Slot): s is StarterSlot => s !== 'bench' && s !== 'ir';
export const canPlay = (pos: Position, slot: Slot) => !isStarter(slot) || ELIGIBLE[slot].includes(pos);

/** First open starting spot this position can fill, else the bench. */
export function openSlotFor(roster: RosterEntry[], pos: Position): Slot {
  return STARTER_SLOTS.find((s) => ELIGIBLE[s].includes(pos) && !roster.some((r) => r.slot === s)) ?? 'bench';
}

/** Adds players not already on the roster, each into an open spot. */
export function placeAll(roster: RosterEntry[], players: Player[]): RosterEntry[] {
  return players.reduce<RosterEntry[]>(
    (r, p) => (r.some((x) => x.playerId === p.id) ? r : [...r, { playerId: p.id, slot: openSlotFor(r, p.position) }]),
    roster,
  );
}

/**
 * Moves a player. If a starter spot is taken, the player there swaps into the
 * mover's old spot when he can play it, otherwise goes to the bench.
 */
export function moveInRoster(roster: RosterEntry[], id: string, to: Slot, posOf: (id: string) => Position | undefined): RosterEntry[] {
  const from = roster.find((r) => r.playerId === id)?.slot;
  if (!from) return roster;
  return roster.map((r) => {
    if (r.playerId === id) return { ...r, slot: to };
    if (isStarter(to) && r.slot === to) {
      const pos = posOf(r.playerId);
      return { ...r, slot: isStarter(from) && pos && canPlay(pos, from) ? from : 'bench' };
    }
    return r;
  });
}

export interface StartComparison {
  slot: StarterSlot;
  starterId: string;
  benchId: string;
  /** true when the bench player should go in */
  swap: boolean;
  line: string;
}

/**
 * For each starting spot, finds a bench player who can fill it and is close
 * (within `margin` projected points) or better, and explains the pick.
 */
export function startComparisons(
  roster: RosterEntry[],
  notes: Note[],
  players: Record<string, Player>,
  margin = 3,
): StartComparison[] {
  const noteOf = (id: string) => notes.find((n) => n.playerId === id);
  const side = (id: string) => {
    const n = noteOf(id);
    return { name: players[id]?.name ?? id, lean: n?.lean ?? 'start', points: n?.projectedPoints ?? 0, facts: n?.reasons ?? [] };
  };
  const bench = roster.filter((r) => r.slot === 'bench' && players[r.playerId] && noteOf(r.playerId));
  const used = new Set<string>();
  const out: StartComparison[] = [];

  // Weakest starters first, so a strong bench player is matched to the spot he'd actually win.
  const starters = roster
    .filter((r) => isStarter(r.slot) && noteOf(r.playerId))
    .sort((a, b) => {
      const sa = side(a.playerId);
      const sb = side(b.playerId);
      return (sa.lean === 'bye' ? -1 : sa.points) - (sb.lean === 'bye' ? -1 : sb.points);
    });

  for (const entry of starters) {
    if (!isStarter(entry.slot)) continue;
    const slot = entry.slot;
    const starter = side(entry.playerId);
    const rival = bench
      .filter((b) => !used.has(b.playerId) && canPlay(players[b.playerId].position, slot))
      .map((b) => ({ id: b.playerId, s: side(b.playerId) }))
      .filter(({ s }) => s.lean !== 'bye' && (starter.lean === 'bye' || s.points >= starter.points - margin))
      .sort((a, b) => b.s.points - a.s.points)[0];
    if (!rival) continue;
    used.add(rival.id);
    const { winner, line } = compareStart(starter, rival.s);
    out.push({ slot, starterId: entry.playerId, benchId: rival.id, swap: winner === 'b', line });
  }
  return out;
}
