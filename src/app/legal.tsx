import { useLocalSearchParams } from 'expo-router';

import { Body, Card, CardTitle, Chip, Screen, Title } from '@/components/ui';

/** Placeholder for the privacy policy and terms until the real ones are written. */
export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const title = doc === 'terms' ? 'Terms of use' : 'Privacy policy';
  return (
    <Screen>
      <Title>{title}</Title>
      <Card tone="cream">
        <Chip tone="butter">COMING BEFORE LAUNCH</Chip>
        <CardTitle>{title}</CardTitle>
        <Body>We’re writing this now. It will be here before Huddle Club is in the app stores.</Body>
      </Card>
    </Screen>
  );
}
