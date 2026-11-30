import { router } from 'expo-router';
import { View } from 'react-native';

import { LeagueNotes } from '@/components/league-notes';
import { Body, Button, Card, CardTitle, Chip, Row, Screen, Subtitle, Title } from '@/components/ui';
import { platformLabel, SLOT_LABEL, startComparisons } from '@/core/league';
import { LEVELS } from '@/core/levels';
import type { ScoringFormat } from '@/core/types';
import { useAppState } from '@/state/app-state';

const SCORING_LABEL: Record<ScoringFormat, string> = { ppr: 'PPR', half: 'Half-PPR', standard: 'Standard' };

export default function Leagues() {
  const { leagues, notesByLeague, players, user, week, setActiveLeague } = useAppState();

  return (
    <Screen>
      <Button kind="secondary" label="← Home" onPress={() => router.navigate('/')} />
      <Title>Your leagues</Title>
      <Subtitle>
        Week {week} · {LEVELS[user.guidance].label}
      </Subtitle>

      {leagues.map((l) => {
        const notes = notesByLeague[l.id] ?? [];
        const close = startComparisons(l.roster, notes, players);
        return (
          <View key={l.id} style={{ gap: 12 }}>
            <Card tone="forest">
              <Row>
                <Chip tone="gold">{platformLabel(l.platform).toUpperCase()}</Chip>
                <Chip tone="mint">{SCORING_LABEL[l.scoring].toUpperCase()}</Chip>
              </Row>
              <CardTitle onDark>{l.name}</CardTitle>
              <Body onDark>
                Week {week} · {l.roster.length} players
              </Body>
              {close.map((c) => (
                <Body key={c.slot} onDark>
                  {c.swap ? '🔁 ' : '✔️ '}
                  {SLOT_LABEL[c.slot]}: {c.line}
                </Body>
              ))}
              <Button
                label="Open lineup →"
                onPress={() => {
                  setActiveLeague(l.id);
                  router.navigate('/lineup');
                }}
              />
            </Card>
            <LeagueNotes notes={notes} guidance={user.guidance} />
          </View>
        );
      })}

      <Button kind="secondary" label="+ Import another league" onPress={() => router.navigate('/import-roster')} />
    </Screen>
  );
}
