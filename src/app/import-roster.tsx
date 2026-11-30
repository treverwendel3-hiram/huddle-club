import { router } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { PLATFORMS, SCORINGS } from '@/core/league';
import type { Platform, Player, ScoringFormat } from '@/core/types';
import { useAppState } from '@/state/app-state';

/** Strip team/position tags and notes people paste along with names. */
function cleanName(raw: string): string {
  return raw
    .replace(/\(.*?\)/g, ' ')
    .split(/\s[-–|]\s/)[0]
    .split(/\s+/)
    .filter((w) => !/^(QB|RB|WR|TE|K|DST|DEF|FLEX|BN|IR|[A-Z]{2,3})$/.test(w))
    .join(' ')
    .trim();
}

type Result = { line: string; player?: Player };

export default function Import() {
  const { activeLeague, hasLeagues, searchPlayers, importPlayers } = useAppState();
  const [platform, setPlatform] = useState<Platform>('sleeper');
  const [text, setText] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  const [pickedTarget, setTarget] = useState<'active' | 'new'>('active');
  const target = hasLeagues ? pickedTarget : 'new';
  const [newName, setNewName] = useState('');
  const [newScoring, setNewScoring] = useState<ScoringFormat>('ppr');

  const check = async () => {
    const lines = text
      .split(/[\n,]/)
      .map((l) => l.trim())
      .filter(Boolean);
    const out: Result[] = [];
    for (const line of lines) {
      const name = cleanName(line) || line;
      let found = await searchPlayers(name);
      if (found.length === 0) found = await searchPlayers(name.split(' ').slice(-1)[0]);
      const exact = found.find((p) => p.name.toLowerCase() === name.toLowerCase());
      out.push({ line, player: exact ?? found[0] });
    }
    setResults(out);
  };

  const matched = (results ?? []).filter((r) => r.player).map((r) => r.player!);
  const unique = matched.filter((p, i) => matched.findIndex((x) => x.id === p.id) === i);
  const unmatched = (results ?? []).filter((r) => !r.player);

  return (
    <Screen>
      <Title>Import your roster</Title>
      <Subtitle>Copy your team from your league app and paste it here.</Subtitle>

      <Card tone="lavender">
        <Label>Where is your league?</Label>
        <Row>
          {PLATFORMS.map((p) => (
            <Pill key={p.key} radio label={p.label} selected={platform === p.key} onPress={() => setPlatform(p.key)} />
          ))}
        </Row>
        <Label>Paste names — one per line, or separated by commas</Label>
        <Input
          multiline
          placeholder={'Josh Allen\nBijan Robinson\nJa’Marr Chase'}
          value={text}
          onChangeText={(t) => {
            setText(t);
            setResults(null);
          }}
          style={{ minHeight: 140, textAlignVertical: 'top' }}
        />
        <Button label="Check names" onPress={check} />
      </Card>

      {results && (
        <Card tone="cream">
          <CardTitle>
            Found {unique.length} of {results.length}
          </CardTitle>
          {unique.map((p) => (
            <Body key={p.id}>
              ✓ {p.name} · {p.position} · {p.team}
            </Body>
          ))}
          {unmatched.length > 0 && (
            <>
              <Label>Couldn’t find these — check the spelling or add them on Lineup:</Label>
              {unmatched.map((r, i) => (
                <Body key={`${r.line}-${i}`}>✗ {r.line}</Body>
              ))}
            </>
          )}

          {unique.length > 0 && (
            <>
              <Label>Import into</Label>
              <Row>
                {hasLeagues && <Pill radio label={activeLeague.name} selected={target === 'active'} onPress={() => setTarget('active')} />}
                <Pill radio label="A new league" selected={target === 'new'} onPress={() => setTarget('new')} />
              </Row>
              {target === 'new' && (
                <>
                  <Input placeholder="New league name" value={newName} onChangeText={setNewName} />
                  <Label>Scoring</Label>
                  <Row>
                    {SCORINGS.map((s) => (
                      <Pill key={s.key} radio label={s.label} selected={newScoring === s.key} onPress={() => setNewScoring(s.key)} />
                    ))}
                  </Row>
                </>
              )}
              <Button
                label={`Import ${unique.length} ${unique.length === 1 ? 'player' : 'players'} →`}
                onPress={() => {
                  importPlayers(unique, target === 'active' ? { leagueId: activeLeague.id } : { name: newName.trim(), platform, scoring: newScoring });
                  setText('');
                  setResults(null);
                  router.navigate('/lineup');
                }}
              />
            </>
          )}
        </Card>
      )}

      <Card tone="cream">
        <Chip tone="butter">COMING SOON</Chip>
        <CardTitle>Screenshot import</CardTitle>
        <Body>Snap your lineup in your league app and we’ll read the names for you.</Body>
      </Card>
    </Screen>
  );
}
