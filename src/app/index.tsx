import { useState } from 'react';
import { View } from 'react-native';

import { NoteCard } from '@/components/note-card';
import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import type { Guidance, Profile, ScoringFormat } from '@/core/types';
import { useAppState } from '@/state/app-state';

const SCORING: { key: ScoringFormat; label: string }[] = [
  { key: 'ppr', label: 'PPR' },
  { key: 'half', label: 'Half-PPR' },
  { key: 'standard', label: 'Standard' },
];
const GUIDANCE: { key: Guidance; label: string }[] = [
  { key: 'coach', label: 'Coach me closely' },
  { key: 'tiny', label: 'Just the tiny notes' },
  { key: 'big', label: 'Only the big stuff' },
];

export default function Home() {
  const { profile, saveProfile, notes, talk, week } = useAppState();
  const [draft, setDraft] = useState<Profile>(profile);
  const [editing, setEditing] = useState(!profile.firstName);

  const greeting = profile.firstName ? `Hey ${profile.firstName} 👋` : 'Own your Sunday.';

  return (
    <Screen>
      <Title>{greeting}</Title>
      <Subtitle>{week ? `Week ${week}` : ''}{profile.leagueName ? ` · ${profile.leagueName}` : ''}</Subtitle>

      {editing ? (
        <Card tone="forest">
          <CardTitle onDark>Make it yours · 20 seconds</CardTitle>
          <Row wrap={false}>
            <View style={{ flex: 1, gap: 6 }}>
              <Label onDark>First name</Label>
              <Input placeholder="e.g. Kyler" value={draft.firstName} onChangeText={(firstName) => setDraft({ ...draft, firstName })} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Label onDark>League name</Label>
              <Input placeholder="e.g. Sunday Social" value={draft.leagueName} onChangeText={(leagueName) => setDraft({ ...draft, leagueName })} />
            </View>
          </Row>
          <Label onDark>Scoring format</Label>
          <Row>
            {SCORING.map((s) => (
              <Pill key={s.key} radio label={s.label} selected={draft.scoring === s.key} onPress={() => setDraft({ ...draft, scoring: s.key })} />
            ))}
          </Row>
          <Label onDark>How much guidance do you want?</Label>
          <Row>
            {GUIDANCE.map((g) => (
              <Pill key={g.key} radio label={g.label} selected={draft.guidance === g.key} onPress={() => setDraft({ ...draft, guidance: g.key })} />
            ))}
          </Row>
          <Button
            label="Save & make it mine →"
            onPress={() => {
              saveProfile(draft);
              setEditing(false);
            }}
          />
        </Card>
      ) : (
        <Button kind="secondary" label="Edit my settings" onPress={() => setEditing(true)} />
      )}

      {notes.map((n) => (
        <NoteCard key={n.playerId} note={n} />
      ))}

      {talk[0] && (
        <Card tone="forest">
          <Chip tone="gold">HUDDLE TALK PREVIEW</Chip>
          <CardTitle onDark>“{talk[0].line}”</CardTitle>
          <Body onDark>Drop that in the league chat. You’ll sound like you’ve been watching film all week.</Body>
        </Card>
      )}
    </Screen>
  );
}
