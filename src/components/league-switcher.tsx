import { useState } from 'react';
import { View } from 'react-native';

import { PLATFORMS, SCORINGS, scoringLabel } from '@/core/league';
import type { Platform, ScoringFormat } from '@/core/types';
import { useAppState } from '@/state/app-state';

import { Button, Input, Label, Pill, Row } from './ui';

/** Pick the active league; rename, rescore, remove or add one under "Manage". */
export function LeagueSwitcher({ startManaging = false }: { startManaging?: boolean }) {
  const { leagues, activeLeague, setActiveLeague, addLeague, renameLeague, setLeagueScoring, setLeaguePlatform, removeLeague } = useAppState();
  const [managing, setManaging] = useState(startManaging);
  const [newName, setNewName] = useState('');
  const [newPlatform, setNewPlatform] = useState<Platform>('sleeper');
  const [newScoring, setNewScoring] = useState<ScoringFormat>('ppr');

  return (
    <View style={{ gap: 8 }}>
      <Row>
        {leagues.map((l) => (
          <Pill key={l.id} radio label={`${l.name} · ${scoringLabel(l.scoring)}`} selected={l.id === activeLeague.id} onPress={() => setActiveLeague(l.id)} />
        ))}
        <Pill label={managing ? 'Done' : 'Manage'} onPress={() => setManaging((m) => !m)} />
      </Row>
      {managing && (
        <View style={{ gap: 8 }}>
          <Label>Rename “{activeLeague.name}”</Label>
          <Input value={activeLeague.name} onChangeText={(t) => renameLeague(activeLeague.id, t)} />
          <Label>Scoring for {activeLeague.name}</Label>
          <Row>
            {SCORINGS.map((s) => (
              <Pill key={s.key} radio label={s.label} selected={activeLeague.scoring === s.key} onPress={() => setLeagueScoring(activeLeague.id, s.key)} />
            ))}
          </Row>
          <Label>Where {activeLeague.name} is played</Label>
          <Row>
            {PLATFORMS.map((p) => (
              <Pill key={p.key} radio label={p.label} selected={activeLeague.platform === p.key} onPress={() => setLeaguePlatform(activeLeague.id, p.key)} />
            ))}
          </Row>
          {leagues.length > 1 && <Button kind="secondary" label={`Remove ${activeLeague.name}`} onPress={() => removeLeague(activeLeague.id)} />}
          <Label>Add a league</Label>
          <Input placeholder="League name" value={newName} onChangeText={setNewName} />
          <Row>
            {PLATFORMS.map((p) => (
              <Pill key={p.key} radio label={p.label} selected={newPlatform === p.key} onPress={() => setNewPlatform(p.key)} />
            ))}
          </Row>
          <Row>
            {SCORINGS.map((s) => (
              <Pill key={s.key} radio label={s.label} selected={newScoring === s.key} onPress={() => setNewScoring(s.key)} />
            ))}
          </Row>
          <Button
            label="Add league"
            onPress={() => {
              addLeague(newName.trim(), newPlatform, newScoring);
              setNewName('');
            }}
          />
        </View>
      )}
    </View>
  );
}
