import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { LeagueSwitcher } from '@/components/league-switcher';
import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { FEEDBACK_EMAIL } from '@/config/app';
import { hasSeasonPass } from '@/config/services';
import { flags } from '@/config/flags';
import { LEVEL_ORDER, LEVELS } from '@/core/levels';
import { useAppState } from '@/state/app-state';

import { AccountCard } from '@/components/account-card';

const version = Constants.expoConfig?.version ?? '1.0.0';

export default function Settings() {
  const { isAdmin } = useAppState();
  return (
    <Screen>
      <Title>Settings</Title>
      <Subtitle>Your profile, leagues and account.</Subtitle>

      <ProfileSection />

      <Card tone="lavender">
        <CardTitle>Leagues</CardTitle>
        <Body>Pick a league to rename it, change its scoring or platform, or remove it. Add new ones at the bottom.</Body>
        <LeagueSwitcher startManaging />
        <Button kind="secondary" label="Import a roster →" onPress={() => router.navigate('/import-roster')} />
      </Card>

      <AccountSection />

      <Card tone="cream">
        <CardTitle>Season Pass</CardTitle>
        <Row>
          <Chip tone="mint">{hasSeasonPass() ? 'UNLOCKED' : 'NOT ACTIVE'}</Chip>
        </Row>
        <Body>
          {flags.subscriptions === 'off'
            ? 'Everything is unlocked for free during the preview.'
            : hasSeasonPass()
              ? 'Your Season Pass is active.'
              : 'Get the Season Pass to unlock notes for every player.'}
        </Body>
      </Card>

      <Card tone="cream">
        <CardTitle>Help &amp; feedback</CardTitle>
        {FEEDBACK_EMAIL !== '' && (
          <Button
            label="Report a problem / send feedback"
            onPress={() =>
              Linking.openURL(
                `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent('Huddle Club feedback')}&body=${encodeURIComponent(
                  `\n\n—\nApp version ${version} · ${Platform.OS} ${String(Platform.Version)}`,
                )}`,
              )
            }
          />
        )}
        <Button kind="secondary" label="Football terms in plain English →" onPress={() => router.navigate('/huddle')} />
      </Card>

      <Card tone="cream">
        <CardTitle>Legal</CardTitle>
        <Row>
          <Button kind="secondary" label="Privacy policy" onPress={() => router.navigate({ pathname: '/legal', params: { doc: 'privacy' } })} />
          <Button kind="secondary" label="Terms of use" onPress={() => router.navigate({ pathname: '/legal', params: { doc: 'terms' } })} />
        </Row>
      </Card>

      {isAdmin && <Button kind="secondary" label="Admin tools →" onPress={() => router.navigate('/admin')} />}

      <Body>
        Huddle Club v{version} · Preview build
      </Body>
    </Screen>
  );
}

function ProfileSection() {
  const { profile, user, saveProfile } = useAppState();
  const [firstName, setFirstName] = useState(user.firstName);
  const [saved, setSaved] = useState(false);

  const save = (patch: Partial<typeof user>) => {
    saveProfile({ ...profile, firstName, ...patch });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <Card tone="forest">
      <CardTitle onDark>Profile</CardTitle>
      <Label onDark>First name</Label>
      <Input placeholder="e.g. Kyler" value={firstName} onChangeText={setFirstName} onBlur={() => save({})} />
      <Label onDark>How much guidance do you want?</Label>
      <Row>
        {LEVEL_ORDER.map((g) => (
          <Pill key={g} radio label={LEVELS[g].label} selected={user.guidance === g} onPress={() => save({ guidance: g })} />
        ))}
      </Row>
      <View style={{ gap: 4 }}>
        {LEVEL_ORDER.map((g) => (
          <Body key={g} onDark>
            {user.guidance === g ? '● ' : '○ '}
            {LEVELS[g].label}: {LEVELS[g].description}
          </Body>
        ))}
      </View>
      <Button label={saved ? 'Saved ✓' : 'Save'} onPress={() => save({})} />
    </Card>
  );
}

function AccountSection() {
  const { backend, account, signOut, changePassword, changeEmail, deleteAccount } = useAppState();
  const [open, setOpen] = useState<'password' | 'email' | 'delete' | null>(null);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!backend || !account) {
    return (
      <>
        <AccountCard />
      </>
    );
  }

  const toggle = (which: typeof open) => {
    setOpen(open === which ? null : which);
    setA('');
    setB('');
    setMessage(null);
  };

  const run = async (fn: () => Promise<string | null>, ok: string) => {
    setBusy(true);
    const err = await fn();
    setBusy(false);
    setMessage(err ?? ok);
    if (!err) {
      setA('');
      setB('');
    }
  };

  return (
    <Card tone="cream">
      <CardTitle>Account</CardTitle>
      <Body>
        Signed in as {account.email}
        {account.role === 'admin' ? ' · admin' : ''}
      </Body>
      <Row>
        <Button kind="secondary" label="Change password" onPress={() => toggle('password')} />
        <Button kind="secondary" label="Change email" onPress={() => toggle('email')} />
        <Button kind="secondary" label="Log out" onPress={signOut} />
      </Row>

      {open === 'password' && (
        <>
          <Input placeholder="New password (8+ characters)" value={a} onChangeText={setA} secureTextEntry autoComplete="new-password" />
          <Input placeholder="Type it again" value={b} onChangeText={setB} secureTextEntry autoComplete="new-password" />
          <Button
            label={busy ? 'One sec…' : 'Save new password'}
            onPress={() => {
              if (a.length < 8) return setMessage('Use at least 8 characters.');
              if (a !== b) return setMessage('The two passwords don’t match.');
              run(() => changePassword(a), 'Password updated ✓');
            }}
          />
        </>
      )}

      {open === 'email' && (
        <>
          <Input placeholder="New email" value={a} onChangeText={setA} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
          <Button
            label={busy ? 'One sec…' : 'Change email'}
            onPress={() => {
              if (!a.includes('@')) return setMessage('Enter a valid email.');
              run(() => changeEmail(a.trim()), 'Check your inbox: you may need to confirm the change from your new (and old) email.');
            }}
          />
        </>
      )}

      <Pill label="Delete my account" onPress={() => toggle('delete')} />
      {open === 'delete' && (
        <>
          <Body>This deletes your login, leagues, rosters and opponents for good. It can’t be undone. Type DELETE to confirm.</Body>
          <Input placeholder="DELETE" value={a} onChangeText={setA} autoCapitalize="characters" />
          <Button
            label={busy ? 'One sec…' : 'Delete my account forever'}
            onPress={() => {
              if (a.trim() !== 'DELETE') return setMessage('Type DELETE in capitals to confirm.');
              run(deleteAccount, 'Your account was deleted.');
            }}
          />
        </>
      )}

      {message && <Body>{message}</Body>}
    </Card>
  );
}
