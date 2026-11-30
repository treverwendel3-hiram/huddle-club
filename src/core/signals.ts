import { fantasyPoints } from './scoring';
import type { Lean, PlayerContext, Position, ScoringFormat, Signal, StatLine } from './types';

/**
 * Turns feed context into ranked "reason signals" — the WHY behind a call.
 * The AI never invents reasons; it may only use these facts.
 */
export function computeSignals(ctx: PlayerContext, position: Position): Signal[] {
  const out: Signal[] = [];
  const posLabel = { QB: 'quarterbacks', RB: 'running backs', WR: 'receivers', TE: 'tight ends', K: 'kickers', DST: 'defenses' }[position];

  if (ctx.onBye) {
    out.push({ kind: 'bye', weight: 100, fact: "His team is on bye this week, so he'll score 0 if he stays in.", numbers: [0] });
    return out;
  }

  if (ctx.injury !== 'healthy') {
    const label = ctx.injury === 'out' ? 'ruled out' : ctx.injury;
    const practice = ctx.practice ? ` (practice: ${ctx.practice})` : '';
    out.push({ kind: 'health', weight: ctx.injury === 'out' ? 95 : 70, fact: `He is listed as ${label}${practice}.`, numbers: [] });
  }

  if (ctx.opponentRankVsPosition != null) {
    const r = ctx.opponentRankVsPosition;
    if (r >= 24) {
      const nth = 33 - r;
      out.push({ kind: 'matchup', weight: 40 + r, fact: `${ctx.opponent} gives up the ${ordinal(nth)}-most points to ${posLabel}.`, numbers: [nth] });
    } else if (r <= 8) {
      out.push({ kind: 'matchup', weight: 50 - r, fact: `${ctx.opponent} is the ${ordinal(r)}-toughest defense against ${posLabel}.`, numbers: [r] });
    }
  }

  if (ctx.usageTrend && ctx.usageTrend.length >= 3) {
    const t = ctx.usageTrend;
    const first = t[0];
    const last = t[t.length - 1];
    const rising = t.every((v, i) => i === 0 || v > t[i - 1]);
    const falling = t.every((v, i) => i === 0 || v < t[i - 1]);
    if (rising || falling) {
      const what = position === 'RB' ? 'share of carries' : 'share of targets';
      out.push({
        kind: 'usage',
        weight: 45 + Math.abs(last - first),
        fact: `His ${what} has ${rising ? 'risen' : 'dropped'} ${t.length - 1} weeks straight (${first}% to ${last}%).`,
        numbers: [t.length - 1, first, last],
      });
    }
  }

  if (ctx.teammateOut) {
    out.push({ kind: 'teammate', weight: 60, fact: `With ${ctx.teammateOut} out, more of the work opens up for him.`, numbers: [] });
  }

  if (ctx.roleChange) {
    out.push({ kind: 'role', weight: 55, fact: `${ctx.roleChange}.`, numbers: [] });
  }

  if (ctx.windMph != null && ctx.windMph >= 15 && (position === 'QB' || position === 'WR')) {
    out.push({ kind: 'weather', weight: 35 + ctx.windMph / 2, fact: `Winds around ${ctx.windMph} mph are expected, which hurts deep passing.`, numbers: [ctx.windMph] });
  }

  if (ctx.recentVsProjection && ctx.recentVsProjection.length >= 4) {
    const r = ctx.recentVsProjection;
    const above = r.filter((v) => v > 0).length;
    const below = r.filter((v) => v < 0).length;
    if (above >= 3) out.push({ kind: 'form', weight: 38, fact: `He has beaten his projection in ${above} of his last ${r.length} games.`, numbers: [above, r.length] });
    if (below >= 3) out.push({ kind: 'form', weight: 38, fact: `He has fallen short of his projection in ${below} of his last ${r.length} games.`, numbers: [below, r.length] });
  }

  if (ctx.impliedTeamTotal != null && position !== 'DST') {
    const t = ctx.impliedTeamTotal;
    if (t >= 26) {
      out.push({ kind: 'vegas', weight: 42, fact: `His team is expected to score about ${t} points, one of the higher totals this week.`, numbers: [t] });
    } else if (t <= 19) {
      out.push({ kind: 'vegas', weight: 40, fact: `His team is expected to score only about ${t} points, one of the lower totals this week.`, numbers: [t] });
    }
  }

  return out.sort((a, b) => b.weight - a.weight);
}

/** One side of a head-to-head: a player with his computed call and reasons. */
export interface CompareSide {
  name: string;
  lean: Lean;
  points: number;
  /** Signal facts, strongest first (from computeSignals) */
  facts: string[];
}

/**
 * "Start A over B" for two players fighting over one lineup spot.
 * The winner is decided in code (availability, then projected points) and the
 * line only reuses existing signal facts — nothing new is invented.
 */
export function compareStart(a: CompareSide, b: CompareSide): { winner: 'a' | 'b'; line: string } {
  const out = (s: CompareSide) => s.lean === 'bye';
  const winner = out(a) !== out(b) ? (out(a) ? 'b' : 'a') : a.points >= b.points ? 'a' : 'b';
  const [w, l] = winner === 'a' ? [a, b] : [b, a];
  const last = (s: CompareSide) => s.name.split(' ').slice(-1)[0];
  const parts = [`Start ${w.name} over ${l.name} (${w.points} vs ${l.points} projected points).`];
  if (w.facts[0]) parts.push(`${last(w)}: ${w.facts[0]}`);
  if (l.facts[0]) parts.push(`${last(l)}: ${l.facts[0]}`);
  return { winner, line: parts.join(' ') };
}

/**
 * When this league's scoring flips the call (vs PPR or vs Standard), say so.
 * Only for pass catchers with projected catches; uses the same lean rule.
 */
export function formatSignal(ctx: PlayerContext, stats: StatLine, scoring: ScoringFormat, position: Position): Signal | null {
  if (!(position === 'RB' || position === 'WR' || position === 'TE') || !stats.rec) return null;
  const other: ScoringFormat = scoring === 'standard' ? 'ppr' : 'standard';
  if (decideLean(ctx, fantasyPoints(stats, scoring), position) === decideLean(ctx, fantasyPoints(stats, other), position)) return null;
  const rec = Math.round(stats.rec * 10) / 10;
  const fact = {
    ppr: `Catches count a full point in your league, and he's projected for about ${rec} catches.`,
    half: `Catches count half a point in your league, and he's projected for about ${rec} catches.`,
    standard: `Catches don't earn points in your league, so his ${rec} projected catches don't help much.`,
  }[scoring];
  return { kind: 'format', weight: 65, fact, numbers: [rec] };
}

/** The call itself is made in code from projections + status — never by the AI. */
export function decideLean(ctx: PlayerContext, projectedPoints: number, position: Position): Lean {
  if (ctx.onBye || ctx.injury === 'out') return 'bye';
  if (ctx.injury === 'questionable' || ctx.injury === 'doubtful') return 'check';
  // Rough start lines (projected points). With a full vendor feed, switch to
  // position rank: start if top 12 QB/TE, top 24 RB, top 30 WR.
  const startLine: Record<Position, number> = { QB: 17, RB: 11, WR: 11, TE: 8, K: 7, DST: 6 };
  return projectedPoints >= startLine[position] ? 'start' : 'sit';
}

export function topSignals(signals: Signal[], n = 3): Signal[] {
  return signals.slice(0, n);
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
