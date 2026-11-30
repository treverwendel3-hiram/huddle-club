import { Body, Card, CardTitle, Screen, Subtitle, Title } from '@/components/ui';

const TERMS = [
  ['PPR', 'Point per reception — every catch is worth 1 extra point. Half-PPR gives half a point.'],
  ['Start / Sit', 'Starters score for you this week. Bench players don’t, no matter how well they do.'],
  ['Bye week', 'His team has the week off, so he scores 0. Swap him out.'],
  ['IR', 'Injured reserve — a spot for hurt players that frees up a bench spot.'],
  ['Questionable', 'Might play, might not. We’ll tell you by kickoff.'],
  ['Waiver wire', 'Players nobody owns. You can claim them, usually midweek.'],
  ['Flex', 'A lineup spot that takes a running back, receiver or tight end.'],
  ['Target share', 'How often the ball is thrown his way. Rising = good sign.'],
];

export default function Guide() {
  return (
    <Screen>
      <Title>Quick guide</Title>
      <Subtitle>The terms you’ll hear, in plain English.</Subtitle>
      {TERMS.map(([term, meaning], i) => (
        <Card key={term} tone={i % 2 ? 'cream' : 'lavender'}>
          <CardTitle>{term}</CardTitle>
          <Body>{meaning}</Body>
        </Card>
      ))}
    </Screen>
  );
}
