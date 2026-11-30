import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { LeagueSwitcher } from '@/components/league-switcher';
import { Body, Button, Card, CardTitle, Chip, Input, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { canPlay, isStarter, SLOT_LABEL, STARTER_SLOTS, startComparisons } from '@/core/league';
import type { Lean, Player, Slot } from '@/core/types';
import { useAppState } from '@/state/app-state';

const LEAN_CHIP: Record<Lean, { tone: 'mint' | 'butter'; label: string }> = {
  start: { tone: 'mint', label: 'START' },
  sit: { tone: 'butter', label: 'SIT' },
  check: { tone: 'butter', label: 'CHECK' },
  bye: { tone: 'butter', label: 'OUT' },
};

export default function Lineup() {
  const { roster, players, allNotes, activeLeague, hasLeagues, addPlayer, movePlayer, dropPlayer, searchPlayers } = useAppState();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Player[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    searchPlayers(query).then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [query, searchPlayers]);

  if (!hasLeagues) {
    return (
      <Screen>
        <Title>Your lineup</Title>
        <Subtitle>Add a league first, then your players.</Subtitle>
        <LeagueSwitcher />
        <Button label="Import my roster →" onPress={() => router.navigate('/import-roster')} />
      </Screen>
    );
  }

  const noteOf = (id: string) => allNotes.find((n) => n.playerId === id);
  const bench = roster.filter((r) => r.slot === 'bench');
  const ir = roster.filter((r) => r.slot === 'ir');
  const close = startComparisons(roster, allNotes, players);

  const playerRow = (id: string, slot: Slot) => {
    const p = players[id];
    if (!p) return null;
    const n = noteOf(id);
    const key = `p-${id}`;
    const isOpen = open === key;
    // Spots this player can move to.
    const targets: Slot[] = [...STARTER_SLOTS.filter((s) => s !== slot && canPlay(p.position, s)), ...(['bench', 'ir'] as Slot[]).filter((s) => s !== slot)];
    return (
      <View key={key} style={{ gap: 8 }}>
        <Pressable onPress={() => setOpen(isOpen ? null : key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ width: 44, fontWeight: '800', color: Brand.inkSoft }}>{SLOT_LABEL[slot]}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: Brand.ink }}>{p.name}</Text>
            <Text style={{ fontSize: 12, color: Brand.inkSoft }}>
              {p.position} · {p.team}
            </Text>
          </View>
          <Text style={{ fontWeight: '800', color: Brand.ink }}>{slot === 'ir' || n?.projectedPoints == null ? '—' : `${n.projectedPoints} pts`}</Text>
          {n && slot !== 'ir' && <Chip tone={LEAN_CHIP[n.lean].tone}>{LEAN_CHIP[n.lean].label}</Chip>}
        </Pressable>
        {isOpen && (
          <View style={{ gap: 6, paddingLeft: 54 }}>
            {n?.reasons?.[0] && <Body>{n.reasons[0]}</Body>}
            <Row>
              {targets.map((t) => (
                <Pill
                  key={t}
                  label={`→ ${SLOT_LABEL[t]}${isStarter(t) && t.endsWith('2') ? ' 2' : ''}`}
                  onPress={() => {
                    movePlayer(id, t);
                    setOpen(null);
                  }}
                />
              ))}
              <Pill label="Drop" onPress={() => dropPlayer(id)} />
            </Row>
          </View>
        )}
      </View>
    );
  };

  const emptyRow = (slot: Slot) => {
    const key = `s-${slot}`;
    const isOpen = open === key;
    const fillers = bench.filter((b) => players[b.playerId] && canPlay(players[b.playerId].position, slot));
    return (
      <View key={key} style={{ gap: 8 }}>
        <Pressable onPress={() => setOpen(isOpen ? null : key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ width: 44, fontWeight: '800', color: Brand.inkSoft }}>{SLOT_LABEL[slot]}</Text>
          <Text style={{ flex: 1, fontSize: 15, color: Brand.inkSoft }}>Empty — tap to fill</Text>
        </Pressable>
        {isOpen && (
          <View style={{ paddingLeft: 54 }}>
            <Row>
              {fillers.length === 0 && <Body>No bench player can play here. Add one below.</Body>}
              {fillers.map((b) => (
                <Pill
                  key={b.playerId}
                  label={players[b.playerId].name}
                  onPress={() => {
                    movePlayer(b.playerId, slot);
                    setOpen(null);
                  }}
                />
              ))}
            </Row>
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen>
      <Title>Your lineup</Title>
      <Subtitle>Tap a player to move him, bench him or drop him.</Subtitle>
      <LeagueSwitcher />

      <Card>
        <CardTitle>Starters · {activeLeague.name}</CardTitle>
        {STARTER_SLOTS.map((slot) => {
          const e = roster.find((r) => r.slot === slot);
          return e ? playerRow(e.playerId, slot) : emptyRow(slot);
        })}
      </Card>

      {close.length > 0 && (
        <Card tone="cream">
          <CardTitle>Close calls</CardTitle>
          {close.map((c) => (
            <Body key={c.slot}>
              {c.swap ? '🔁 ' : '✔️ '}
              {SLOT_LABEL[c.slot]}: {c.line}
            </Body>
          ))}
        </Card>
      )}

      <Card>
        <CardTitle>Bench</CardTitle>
        {bench.length === 0 ? <Body>Nobody on the bench.</Body> : bench.map((b) => playerRow(b.playerId, 'bench'))}
      </Card>

      <Card>
        <CardTitle>IR</CardTitle>
        {ir.length === 0 ? <Body>Nobody on IR.</Body> : ir.map((b) => playerRow(b.playerId, 'ir'))}
      </Card>

      <Card tone="cream">
        <CardTitle>Add your player</CardTitle>
        <Input placeholder="Type a name, e.g. Puka" value={query} onChangeText={setQuery} />
        {results.map((p) => {
          const owned = roster.some((r) => r.playerId === p.id);
          return (
            <Pressable
              key={p.id}
              disabled={owned}
              onPress={() => {
                addPlayer(p);
                setQuery('');
              }}
              style={{ paddingVertical: 8, opacity: owned ? 0.5 : 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: Brand.ink }}>
                {owned ? '✓ ' : '+ '}
                {p.name} · {p.position} · {p.team}
              </Text>
            </Pressable>
          );
        })}
        <Button kind="secondary" label="Import a whole roster →" onPress={() => router.navigate('/import-roster')} />
      </Card>
      <View style={{ height: 8 }} />
    </Screen>
  );
}
