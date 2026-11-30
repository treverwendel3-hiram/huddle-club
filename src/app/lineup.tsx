import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Body, Card, CardTitle, Chip, Input, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { Brand } from '@/constants/theme';
import type { Player, Slot } from '@/core/types';
import { useAppState } from '@/state/app-state';

const SLOTS: { key: Slot; label: string }[] = [
  { key: 'starter', label: 'Starter' },
  { key: 'bench', label: 'Bench' },
  { key: 'ir', label: 'IR' },
];

export default function Lineup() {
  const { roster, rosterPlayers, addPlayer, setSlot, dropPlayer, searchPlayers } = useAppState();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Player[]>([]);

  useEffect(() => {
    let live = true;
    searchPlayers(query).then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [query, searchPlayers]);

  const slotOf = (id: string) => roster.find((r) => r.playerId === id)?.slot ?? 'bench';
  const sorted = [...rosterPlayers].sort((a, b) => SLOTS.findIndex((s) => s.key === slotOf(a.id)) - SLOTS.findIndex((s) => s.key === slotOf(b.id)));

  return (
    <Screen>
      <Title>Your lineup</Title>
      <Subtitle>Only your players. Add, drop, trade or move to IR anytime.</Subtitle>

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
                addPlayer(p.id);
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
        <Body>Screenshot import is coming later.</Body>
      </Card>

      {sorted.map((p) => (
        <Card key={p.id}>
          <Row>
            <Chip tone={slotOf(p.id) === 'starter' ? 'mint' : 'butter'}>{p.position}</Chip>
            <Text style={{ fontSize: 13, color: Brand.inkSoft, alignSelf: 'center' }}>{p.team}</Text>
          </Row>
          <CardTitle>{p.name}</CardTitle>
          <Row>
            {SLOTS.map((s) => (
              <Pill key={s.key} label={s.label} selected={slotOf(p.id) === s.key} onPress={() => setSlot(p.id, s.key)} />
            ))}
            <Pill label="Drop" onPress={() => dropPlayer(p.id)} />
          </Row>
        </Card>
      ))}
      <View style={{ height: 8 }} />
    </Screen>
  );
}
