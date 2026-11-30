import { router } from 'expo-router';
import { Text } from 'react-native';

import { Brand } from '@/constants/theme';
import { GLOSSARY } from '@/core/glossary';
import { useAppState } from '@/state/app-state';

import { Body, Button, Card, CardTitle, Chip } from './ui';

/** Talking points + glossary. `compact` shows a short preview (Home). */
export function HuddleZone({ compact }: { compact?: boolean }) {
  const { talk } = useAppState();
  const points = compact ? talk.slice(0, 2) : talk;
  const terms = compact ? GLOSSARY.slice(0, 5) : GLOSSARY;

  return (
    <>
      {points.map((t) => (
        <Card key={t.id} tone="forest">
          <Chip tone="gold">SAY THIS</Chip>
          <CardTitle onDark>“{t.line}”</CardTitle>
          <Body onDark>{t.context}</Body>
        </Card>
      ))}
      <Card tone="cream">
        <CardTitle>Football in plain English</CardTitle>
        {terms.map(([term, meaning]) => (
          <Body key={term}>
            <Text style={{ fontWeight: '800', color: Brand.ink }}>{term}</Text>
            {' — '}
            {meaning}
          </Body>
        ))}
        {compact && <Button kind="secondary" label="All talking points & terms →" onPress={() => router.navigate('/huddle')} />}
      </Card>
    </>
  );
}
