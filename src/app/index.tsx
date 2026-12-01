import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { HuddleZone } from '@/components/huddle-zone';
import { LeagueNotes } from '@/components/league-notes';
import { LeagueSwitcher } from '@/components/league-switcher';
import { StartChecklist } from '@/components/start-checklist';
import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { flags } from '@/config/flags';
import { Brand } from '@/constants/theme';
import { hasSeasonPass } from '@/config/services';
import { LEVEL_ORDER, LEVELS } from '@/core/levels';
import { SCORINGS } from '@/core/league';
import type { Profile } from '@/core/types';
import { useAppState } from '@/state/app-state';

export default function Home() {
  const { account } = useAppState();
  // Remount on sign-in/out so the settings form picks up her saved profile.
  return <HomeBody key={account?.email ?? 'guest'} />;
}

function HomeBody() {
  const { profile, saveProfile, allNotes, activeLeague, hasLeagues, players, user, week, isAdmin, syncError } = useAppState();
  const [draft, setDraft] = useState<Profile>(profile);
  const [editing, setEditing] = useState(!profile.firstName);

  const greeting = profile.firstName ? `Hey ${profile.firstName} 👋` : 'Own your Sunday.';

  return (
    <Screen>
      <Title>{greeting}</Title>
      <Subtitle>{week ? `Week ${week}` : ''} · {activeLeague.name}</Subtitle>

      <AccountCard />
      {isAdmin && <Button kind="secondary" label="Admin tools →" onPress={() => router.navigate('/admin')} />}
      {syncError && (
        <Card tone="cream">
          <Body>Couldn’t save to your account: {syncError}</Body>
        </Card>
      )}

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
            {SCORINGS.map((s) => (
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

      {hasLeagues ? (
        <>
          <StartChecklist league={activeLeague} notes={allNotes} players={players} />

          <Title>Your notes</Title>
          <Subtitle>{LEVELS[user.guidance].label} · change it in settings</Subtitle>
          <LeagueNotes notes={allNotes} guidance={user.guidance} />
        </>
      ) : (
        <NoLeagues />
      )}

      <Title>Huddle Zone</Title>
      <Subtitle>How to talk football this week.</Subtitle>
      <HuddleZone compact />

      <SeasonPassCard />
    </Screen>
  );
}

/** Shown to a new account with no leagues yet. */
export function NoLeagues() {
  return (
    <Card tone="lavender">
      <CardTitle>Add your first league</CardTitle>
      <Body>Tap Manage above to add a league by name, or paste your roster and we’ll set it up.</Body>
      <Button label="Import my roster →" onPress={() => router.navigate('/import-roster')} />
    </Card>
  );
}

function AccountCard() {
  const { account, signIn, signOut, backend } = useAppState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  if (backend) return <RealAccountCard />;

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

/** Real email + password sign-in (Supabase). */
function RealAccountCard() {
  const { account, signInWithEmail, signUpWithEmail, signOut, requestPasswordReset } = useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  if (account) {
    return (
      <Row>
        <Body>
          Signed in as {account.email}
          {account.role === 'admin' ? ' · admin' : ''}
        </Body>
        <Button kind="secondary" label="Log out" onPress={signOut} />
      </Row>
    );
  }

  const run = async (fn: (e: string, p: string) => Promise<string | null>) => {
    if (!email.trim() || password.length < 6) {
      setMessage('Enter your email and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    setMessage(await fn(email.trim(), password));
    setBusy(false);
  };

  const sendReset = async () => {
    if (!email.trim()) {
      setMessage('Enter the email you signed up with.');
      return;
    }
    setBusy(true);
    setMessage(await requestPasswordReset(email.trim()));
    setBusy(false);
  };

  if (forgot) {
    return (
      <Card tone="cream">
        <CardTitle>Reset your password</CardTitle>
        <Body>We’ll email you a link to choose a new one.</Body>
        <Input placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
        <Row>
          <Button label={busy ? 'One sec…' : 'Send reset link'} onPress={sendReset} />
          <Button
            kind="secondary"
            label="Back to log in"
            onPress={() => {
              setForgot(false);
              setMessage(null);
            }}
          />
        </Row>
        {message && <Body>{message}</Body>}
      </Card>
    );
  }

  return (
    <Card tone="cream">
      <CardTitle>Log in or sign up</CardTitle>
      <Body>Save your leagues to your account so they’re there on any phone.</Body>
      <Input placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Input placeholder="Password (6+ characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <Row>
        <Button label={busy ? 'One sec…' : 'Log in'} onPress={() => run(signInWithEmail)} />
        <Button kind="secondary" label="Create account" onPress={() => run(signUpWithEmail)} />
      </Row>
      <Pressable
        accessibilityRole="link"
        onPress={() => {
          setForgot(true);
          setMessage(null);
        }}>
        <Text style={{ color: Brand.forest, fontWeight: '700', textDecorationLine: 'underline' }}>Forgot password?</Text>
      </Pressable>
      {message && <Body>{message}</Body>}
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
