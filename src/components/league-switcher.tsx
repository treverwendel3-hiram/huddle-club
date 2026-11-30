import { useState } from 'react';
import { View } from 'react-native';

import { PLATFORMS } from '@/core/league';
import type { Platform } from '@/core/types';
import { useAppState } from '@/state/app-state';

import { Button, Input, Label, Pill, Row } from './ui';

/** Pick the active league; rename, remove or add one under "Manage". */
export function LeagueSwitcher() {
  const { leagues, activeLeague, setActiveLeague, addLeague, renameLeague, removeLeague } = useAppState();
  const [managing, setManaging] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPlatform, setNewPlatform] = useState<Platform>('sleeper');

  return (
    <View style={{ gap: 8 }}>
      <Row>
        {leagues.map((l) => (
          <Pill key={l.id} radio label={l.name} selected={l.id === activeLeague.id} onPress={() => setActiveLeague(l.id)} />
        ))}
        <Pill label={managing ? 'Done' : 'Manage'} onPress={() => setManaging((m) => !m)} />
      </Row>
      {managing && (
        <View style={{ gap: 8 }}>
          <Label>Rename “{activeLeague.name}”</Label>
          <Input value={activeLeague.name} onChangeText={(t) => renameLeague(activeLeague.id, t)} />
          {leagues.length > 1 && <Button kind="secondary" label={`Remove ${activeLeague.name}`} onPress={() => removeLeague(activeLeague.id)} />}
          <Label>Add a league</Label>
          <Input placeholder="League name" value={newName} onChangeText={setNewName} />
          <Row>
            {PLATFORMS.map((p) => (
              <Pill key={p.key} radio label={p.label} selected={newPlatform === p.key} onPress={() => setNewPlatform(p.key)} />
            ))}
          </Row>
          <Button
            label="Add league"
            onPress={() => {
              addLeague(newName.trim(), newPlatform);
              setNewName('');
            }}
          />
        </View>
      )}
    </View>
  );
}
