import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { isStarter, SLOT_LABEL, STARTER_SLOTS, startComparisons } from '@/core/league';
import type { League, Note, Player } from '@/core/types';

import { Body, Card, CardTitle, Chip } from './ui';

const LEAN_CHIP = {
  start: { tone: 'mint', label: 'PLAY' },
  sit: { tone: 'butter', label: 'MAYBE SIT' },
  check: { tone: 'butter', label: 'CHECK' },
  bye: { tone: 'butter', label: 'SWAP OUT' },
} as const;

/**
 * 5-minute pre-game setup: every starter with the call and the reason,
 * bye/injury warnings, empty spots and "start A over B" comparisons.
 */
export function StartChecklist({ league, notes, players }: { league: League; notes: Note[]; players: Record<string, Player> }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const starters = STARTER_SLOTS.map((slot) => ({ slot, entry: league.roster.find((r) => r.slot === slot) }));
  const comparisons = startComparisons(league.roster, notes, players);
  const warnings = league.roster
    .filter((r) => isStarter(r.slot))
    .map((r) => ({ r, n: notes.find((n) => n.playerId === r.playerId) }))
    .filter(({ n }) => n && (n.lean === 'bye' || n.lean === 'check'));
  const empty = starters.filter((s) => !s.entry);

  return (
    <Card tone="lavender">
      <Chip tone="gold">5-MINUTE SETUP</Chip>
      <CardTitle>Before kickoff: {league.name}</CardTitle>

      {(warnings.length > 0 || empty.length > 0) && (
        <View style={{ gap: 4 }}>
          {warnings.map(({ r, n }) => (
            <Body key={r.playerId}>
              ⚠️ {players[r.playerId]?.name ?? 'Player'} ({SLOT_LABEL[r.slot]}):{' '}
              {n!.lean === 'bye' ? 'won’t play this week — put in a bench player.' : 'injury question — check back at 11:30am Sunday.'}
            </Body>
          ))}
          {empty.map((s) => (
            <Body key={s.slot}>⚠️ Nobody in your {SLOT_LABEL[s.slot]} spot yet.</Body>
          ))}
        </View>
      )}

      {starters.map(({ slot, entry }) => {
        if (!entry) return null;
        const p = players[entry.playerId];
        const n = notes.find((x) => x.playerId === entry.playerId);
        const chip = n ? LEAN_CHIP[n.lean] : null;
        const reason = n?.reasons?.[0] ?? (n?.projectedPoints != null ? `Projected for about ${n.projectedPoints} points.` : '');
        const key = `${league.id}-${slot}`;
        return (
          <Pressable key={slot} onPress={() => setDone((d) => ({ ...d, [key]: !d[key] }))} style={{ flexDirection: 'row', gap: 10, opacity: done[key] ? 0.55 : 1 }}>
            <Text style={{ fontSize: 18 }}>{done[key] ? '✅' : '⬜️'}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <Text style={{ fontWeight: '800', color: Brand.ink }}>
                  {SLOT_LABEL[slot]} · {p?.name ?? '…'}
                </Text>
                {chip && <Chip tone={chip.tone}>{chip.label}</Chip>}
              </View>
              {!!reason && <Body>{reason}</Body>}
            </View>
          </Pressable>
        );
      })}

      {comparisons.length > 0 && (
        <View style={{ gap: 6 }}>
          <CardTitle>Close calls</CardTitle>
          {comparisons.map((c) => (
            <Body key={c.slot}>
              {c.swap ? '🔁 ' : '✔️ '}
              {SLOT_LABEL[c.slot]}: {c.line}
            </Body>
          ))}
        </View>
      )}
      <Body>Tap each one once you’ve checked it in your league app.</Body>
    </Card>
  );
}
