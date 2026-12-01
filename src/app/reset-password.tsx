import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { Body, Button, Card, CardTitle, Input, Screen, Subtitle, Title } from '@/components/ui';
import { supabase } from '@/core/backend/supabase';

type Phase = 'checking' | 'ready' | 'done' | 'invalid';

/** Reads tokens from a reset link (hash `#access_token=…` or PKCE `?code=…`) and starts the session. Native only; web does this itself. */
async function startSessionFromUrl(url: string | null): Promise<boolean> {
  if (!supabase || !url) return false;
  const [, hash = ''] = url.split('#');
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const params = new URLSearchParams(hash || query);
  const code = new URLSearchParams(query).get('code');
  if (code) return !(await supabase.auth.exchangeCodeForSession(code)).error;
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (access_token && refresh_token) return !(await supabase.auth.setSession({ access_token, refresh_token })).error;
  return false;
}

export default function ResetPassword() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let live = true;
    const { data: sub } = client.auth.onAuthStateChange((event) => {
      if (live && event === 'PASSWORD_RECOVERY') setPhase('ready');
    });
    (async () => {
      if (Platform.OS !== 'web') await startSessionFromUrl(await Linking.getInitialURL());
      const { data } = await client.auth.getSession();
      if (live) setPhase((p) => (p === 'checking' ? (data.session ? 'ready' : 'invalid') : p));
    })();
    const urlSub = Linking.addEventListener('url', async ({ url }) => {
      if ((await startSessionFromUrl(url)) && live) setPhase('ready');
    });
    return () => {
      live = false;
      sub.subscription.unsubscribe();
      urlSub.remove();
    };
  }, []);

  const save = async () => {
    if (password.length < 8) return setMessage('Use at least 8 characters.');
    if (password !== confirm) return setMessage('The two passwords don’t match.');
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMessage(error.message);
    setMessage(null);
    setPhase('done');
  };

  return (
    <Screen>
      <Title>New password</Title>
      <Subtitle>Choose a new password for your Huddle Club account.</Subtitle>
      <Card tone="cream">
        {phase === 'checking' && <Body>Checking your reset link…</Body>}
        {phase === 'invalid' && (
          <>
            <CardTitle>That link didn’t work</CardTitle>
            <Body>Reset links expire after a while and only work once. Ask for a new one from the log-in card on Home.</Body>
            <Button label="Go to Home" onPress={() => router.replace('/')} />
          </>
        )}
        {phase === 'ready' && (
          <>
            <Input placeholder="New password (8+ characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
            <Input placeholder="Type it again" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" />
            <Button label={busy ? 'One sec…' : 'Save new password'} onPress={save} />
          </>
        )}
        {phase === 'done' && (
          <>
            <CardTitle>Password updated ✓</CardTitle>
            <Body>You’re signed in. Use the new password next time you log in.</Body>
            <Button label="Go to Home" onPress={() => router.replace('/')} />
          </>
        )}
        {message && <Body>{message}</Body>}
      </Card>
    </Screen>
  );
}
