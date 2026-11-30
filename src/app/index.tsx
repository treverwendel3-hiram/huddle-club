import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { HuddleZone } from '@/components/huddle-zone';
import { LeagueNotes } from '@/components/league-notes';
import { LeagueSwitcher } from '@/components/league-switcher';
import { StartChecklist } from '@/components/start-checklist';
import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { flags } from '@/config/flags';
import { hasSeasonPass } from '@/config/services';
import { LEVEL_ORDER, LEVELS } from '@/core/levels';
import type { Profile, ScoringFormat } from '@/core/types';
import { useAppState } from '@/state/app-state';

const SCORING: { key: ScoringFormat; label: string }[] = [
  { key: 'ppr', label: 'PPR' },
  { key: 'half', label: 'Half-PPR' },
  { key: 'standard', label: 'Standard' },
];

export default function Home() {
  const { profile, saveProfile, allNotes, activeLeague, players, user, week } = useAppState();
  const [draft, setDraft] = useState<Profile>(profile);
  const [editing, setEditing] = useState(!profile.firstName);

  const greeting = profile.firstName ? `Hey ${profile.firstName} 👋` : 'Own your Sunday.';

  return (
    <Screen>
      <Title>{greeting}</Title>
      <Subtitle>{week ? `Week ${week}` : ''} · {activeLeague.name}</Subtitle>

      <AccountCard />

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
            {LEVEL_ORDER.map((g) => (
              <Pill key={g} radio label={LEVELS[g].label} selected={draft.guidance === g} onPress={() => setDraft({ ...draft, guidance: g })} />
            ))}
          </Row>
          <View style={{ gap: 4 }}>
            {LEVEL_ORDER.map((g) => (
              <Body key={g} onDark>
                {draft.guidance === g ? '● ' : '○ '}
                {LEVELS[g].label}: {LEVELS[g].description}
              </Body>
            ))}
          </View>
          <Button
            label="Save & make it mine →"
            onPress={() => {
              saveProfile(draft);
              setEditing(false);
              router.navigate('/leagues');
            }}
          />
        </Card>
      ) : (
        <Row>
          <Button
            kind="secondary"
            label="Edit my settings"
            onPress={() => {
              setDraft(profile);
              setEditing(true);
            }}
          />
          <Button kind="secondary" label="Your leagues →" onPress={() => router.navigate('/leagues')} />
          <Button kind="secondary" label="Import a roster" onPress={() => router.navigate('/import-roster')} />
        </Row>
      )}

      <LeagueSwitcher />

      <StartChecklist league={activeLeague} notes={allNotes} players={players} />

      <Title>Your notes</Title>
      <Subtitle>{LEVELS[user.guidance].label} · change it in settings</Subtitle>
      <LeagueNotes notes={allNotes} guidance={user.guidance} />

      <Title>Huddle Zone</Title>
      <Subtitle>How to talk football this week.</Subtitle>
      <HuddleZone compact />

      <SeasonPassCard />
    </Screen>
  );
}

function AccountCard() {
  const { account, signIn, signOut } = useAppState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  if (account) {
    return (
      <Row>
        <Body>Signed in as {account.name} (preview)</Body>
        <Button kind="secondary" label="Sign out" onPress={signOut} />
      </Row>
    );
  }
  return (
    <Card tone="cream">
      <Chip tone="butter">PREVIEW · NOT REAL SIGN-IN YET</Chip>
      <CardTitle>Log in or sign up</CardTitle>
      <Input placeholder="Your name" value={name} onChangeText={setName} />
      <Input placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Button label="Continue" onPress={() => name.trim() && signIn({ name: name.trim(), email: email.trim() })} />
      <Body>Nothing is sent anywhere yet — this only lives on your phone until real accounts are switched on.</Body>
    </Card>
  );
}

function SeasonPassCard() {
  const [tapped, setTapped] = useState(false);
  const unlocked = hasSeasonPass();
  return (
    <Card tone="forest">
      <Chip tone="gold">SEASON PASS</Chip>
      <CardTitle onDark>$34.99 / year</CardTitle>
      <Body onDark>Weekly notes on every player, all your leagues, the 5-minute setup and Huddle Zone. Renews each August.</Body>
      <Button label={tapped ? 'Unlocked free during preview 🎉' : 'Subscribe'} onPress={() => setTapped(true)} />
      {flags.subscriptions === 'off' && unlocked && <Body onDark>Everything is unlocked free while we’re in preview.</Body>}
    </Card>
  );
}
