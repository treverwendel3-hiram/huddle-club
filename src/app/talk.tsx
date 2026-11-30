import { Body, Card, CardTitle, Chip, Screen, Subtitle, Title } from '@/components/ui';
import { useAppState } from '@/state/app-state';

export default function Talk() {
  const { talk } = useAppState();
  return (
    <Screen>
      <Title>Huddle Talk</Title>
      <Subtitle>Talking points so you sound like you watched all week.</Subtitle>
      {talk.map((t) => (
        <Card key={t.id} tone="forest">
          <Chip tone="gold">SAY THIS</Chip>
          <CardTitle onDark>“{t.line}”</CardTitle>
          <Body onDark>{t.context}</Body>
        </Card>
      ))}
    </Screen>
  );
}
