import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { getNoteWriter, getStatsProvider } from '@/config/services';
import { placeAll, SLOT_LABEL } from '@/core/league';
import { banter, headToHead, outcome, summarizeSide, type OutcomeKind } from '@/core/matchup';
import { matchNames, uniqueMatches, type NameMatch } from '@/core/name-match';
import { buildNotes } from '@/core/pipeline';
import type { Matchup, Note, Player } from '@/core/types';
import { useAppState } from '@/state/app-state';

import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row } from './ui';

const OUTCOME_TONE: Record<OutcomeKind, 'mint' | 'butter' | 'gold'> = { favored: 'mint', tossup: 'butter', underdog: 'gold' };

/** Huddle → "Talk to your opponent": add this week's opponent, see the matchup, copy some banter. */
export function OpponentTalk() {
  const { leagues, hasLeagues, activeLeague, week, matchups, setMatchup, clearMatchup, notesByLeague, players, searchPlayers } = useAppState();
  const stats = useMemo(() => getStatsProvider(), []);
  const writer = useMemo(() => getNoteWriter(), []);

  const [pickedId, setPickedId] = useState(activeLeague.id);
  const league = leagues.find((l) => l.id === pickedId) ?? activeLeague;
  const matchup = matchups.find((m) => m.leagueId === league.id && m.week === week);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [results, setResults] = useState<NameMatch[] | null>(null);
  const [opp, setOpp] = useState<{ src: Matchup; scoring: string; notes: Note[]; players: Record<string, Player> } | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  // Project the opponent's lineup with her league's scoring.
  useEffect(() => {
    let live = true;
    if (!matchup) return;
    const ids = matchup.roster.map((r) => r.playerId);
    Promise.all([buildNotes(stats, writer, ids, { scoring: league.scoring, guidance: 'coach' }), stats.getPlayers(ids)]).then(([notes, list]) => {
      if (live) setOpp({ src: matchup, scoring: league.scoring, notes, players: Object.fromEntries(list.map((p) => [p.id, p])) });
    });
    return () => {
      live = false;
    };
  }, [matchup, league.scoring, stats, writer]);

  if (!hasLeagues) {
    return (
      <Card tone="lavender">
        <CardTitle>Talk to your opponent</CardTitle>
        <Body>Add a league first, then come back to size up this week’s opponent.</Body>
      </Card>
    );
  }

  const unique = uniqueMatches(results ?? []);
  const unmatched = (results ?? []).filter((r) => !r.player);
  const showForm = editing || !matchup;

  const startEdit = () => {
    setName(matchup?.opponentName ?? '');
    setText(matchup ? matchup.roster.map((r) => opp?.players[r.playerId]?.name ?? '').filter(Boolean).join('\n') : '');
    setResults(null);
    setEditing(true);
  };

  const save = () => {
    setMatchup({ leagueId: league.id, week, opponentName: name.trim(), roster: placeAll([], unique) });
    setEditing(false);
    setText('');
    setResults(null);
  };

  const mine = summarizeSide(league.roster, notesByLeague[league.id] ?? [], players);
  const fresh = opp && opp.src === matchup && opp.scoring === league.scoring ? opp : null;
  const theirs = matchup && fresh ? summarizeSide(matchup.roster, fresh.notes, fresh.players) : null;
  const oppName = matchup?.opponentName || 'Opponent';

  const copy = async (line: string, i: number) => {
    await Clipboard.setStringAsync(line);
    setCopied(i);
    setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
  };

  return (
    <>
      <Card tone="lavender">
        <CardTitle>Talk to your opponent</CardTitle>
        <Body>Add who you’re playing this week and get a few friendly lines to send them.</Body>
        {leagues.length > 1 && (
          <>
            <Label>Pick the league</Label>
            <Row>
              {leagues.map((l) => (
                <Pill
                  key={l.id}
                  radio
                  label={l.name}
                  selected={l.id === league.id}
                  onPress={() => {
                    setPickedId(l.id);
                    setEditing(false);
                    setResults(null);
                  }}
                />
              ))}
            </Row>
          </>
        )}

        {showForm && (
          <>
            <Label>Opponent or team name</Label>
            <Input placeholder="e.g. Jess · Hail Mary Had a Little Lamb" value={name} onChangeText={setName} />
            <Label>Their roster: paste names, one per line or separated by commas</Label>
            <Input
              multiline
              placeholder={'CeeDee Lamb\nDerrick Henry\nTravis Kelce'}
              value={text}
              onChangeText={(t) => {
                setText(t);
                setResults(null);
              }}
              style={{ minHeight: 120, textAlignVertical: 'top' }}
            />
            <Button label="Check names" onPress={async () => setResults(await matchNames(text, searchPlayers))} />
            {results && (
              <>
                <Body>
                  Found {unique.length} of {results.length}
                  {unique.length > 0 ? `: ${unique.map((p) => p.name).join(', ')}` : ''}
                </Body>
                {unmatched.length > 0 && <Body>Couldn’t find: {unmatched.map((r) => r.line).join(', ')}</Body>}
                {unique.length > 0 && <Button label="Save opponent →" onPress={save} />}
              </>
            )}
            {matchup && <Button kind="secondary" label="Cancel" onPress={() => setEditing(false)} />}
            <View style={{ opacity: 0.55 }}>
              <Row>
                <Chip tone="butter">COMING SOON</Chip>
                <Body>Import from Sleeper</Body>
              </Row>
            </View>
          </>
        )}
      </Card>

      {matchup && !editing && (
        <Card tone="cream">
          <CardTitle>
            You vs {oppName} · Week {week}
          </CardTitle>
          {!theirs ? (
            <Body>Running the numbers…</Body>
          ) : (
            <>
              <Row>
                <Chip tone={OUTCOME_TONE[outcome(mine.total, theirs.total).kind]}>{outcome(mine.total, theirs.total).label.toUpperCase()}</Chip>
              </Row>
              <Body>
                <Text style={{ fontWeight: '800', color: Brand.ink }}>You {mine.total.toFixed(1)}</Text>
                {'  ·  '}
                <Text style={{ fontWeight: '800', color: Brand.ink }}>
                  {oppName} {theirs.total.toFixed(1)}
                </Text>
                {'  projected'}
              </Body>
              <Label>Head to head</Label>
              {headToHead(mine, theirs).map((p) => (
                <Body key={p.slot}>
                  {SLOT_LABEL[p.slot]} · {p.mine.name} {p.mine.out ? '(out)' : p.mine.points.toFixed(1)}
                  {p.edge > 0 ? ' ✓' : ''} vs {p.theirs.name} {p.theirs.out ? '(out)' : p.theirs.points.toFixed(1)}
                  {p.edge < 0 ? ' ✓' : ''}
                </Body>
              ))}
              {mine.starters.length === 0 && <Body>Set your starters on Lineup to see your side.</Body>}
            </>
          )}
          <Row>
            <Button kind="secondary" label="Edit opponent" onPress={startEdit} />
            <Button kind="secondary" label="Remove" onPress={() => clearMatchup(league.id, week)} />
          </Row>
        </Card>
      )}

      {matchup &&
        !editing &&
        theirs &&
        banter(oppName, mine, theirs).map((line, i) => (
          <Card key={line} tone="forest">
            <Chip tone="gold">SEND THIS</Chip>
            <CardTitle onDark>“{line}”</CardTitle>
            <Button label={copied === i ? 'Copied ✓' : 'Copy'} onPress={() => copy(line, i)} />
          </Card>
        ))}
    </>
  );
}
