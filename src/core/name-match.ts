import type { Player } from './types';

/** Strip team/position tags and notes people paste along with names. */
export function cleanName(raw: string): string {
  return raw
    .replace(/\(.*?\)/g, ' ')
    .split(/\s[-–|]\s/)[0]
    .split(/\s+/)
    .filter((w) => !/^(QB|RB|WR|TE|K|DST|DEF|FLEX|BN|IR|[A-Z]{2,3})$/.test(w))
    .join(' ')
    .trim();
}

export type NameMatch = { line: string; player?: Player };

/** Matches pasted lines (one per line or comma-separated) to players. */
export async function matchNames(text: string, search: (q: string) => Promise<Player[]>): Promise<NameMatch[]> {
  const lines = text
    .split(/[\n,]/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: NameMatch[] = [];
  for (const line of lines) {
    const name = cleanName(line) || line;
    let found = await search(name);
    if (found.length === 0) found = await search(name.split(' ').slice(-1)[0]);
    const exact = found.find((p) => p.name.toLowerCase() === name.toLowerCase());
    out.push({ line, player: exact ?? found[0] });
  }
  return out;
}

/** Matched players, each once. */
export function uniqueMatches(results: NameMatch[]): Player[] {
  const matched = results.filter((r) => r.player).map((r) => r.player!);
  return matched.filter((p, i) => matched.findIndex((x) => x.id === p.id) === i);
}
