import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { Brand } from '@/constants/theme';
import { useAppState } from '@/state/app-state';

import { Body, Button, Card, CardTitle, Chip, Input, Row } from './ui';

/** Log in / sign up, or who is signed in. Preview-only sign-in when Supabase is off. */
export function AccountCard() {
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
