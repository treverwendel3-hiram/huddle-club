import { HuddleZone } from '@/components/huddle-zone';
import { OpponentTalk } from '@/components/opponent-talk';
import { Screen, Subtitle, Title } from '@/components/ui';

export default function Huddle() {
  return (
    <Screen>
      <Title>Huddle Zone</Title>
      <Subtitle>Talking points and plain-English terms so you sound like you watched all week.</Subtitle>
      <OpponentTalk />
      <HuddleZone />
    </Screen>
  );
}
