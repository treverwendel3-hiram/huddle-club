import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Body, Button, Card, CardTitle, Chip, Input, Label, Pill, Row, Screen, Subtitle, Title } from '@/components/ui';
import { getNoteWriter, getStatsProvider } from '@/config/services';
import * as remote from '@/core/backend/store';
import { LEVEL_ORDER } from '@/core/levels';
import { SCORINGS } from '@/core/league';
import { buildNotes } from '@/core/pipeline';
import { players as mockPlayers } from '@/core/stats/mock-data';
import type { Lean } from '@/core/types';
import { useAppState } from '@/state/app-state';

const LEANS: Lean[] = ['start', 'sit', 'check', 'bye'];
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Admin tools. Only reachable for profiles with role 'admin'; RLS enforces it on the server too. */
export default function Admin() {
  const { isAdmin, week } = useAppState();
  const [section, setSection] = useState<'users' | 'notes' | 'talk'>('users');

  if (!isAdmin) {
    return (
      <Screen>
        <Title>Admins only</Title>
        <Button kind="secondary" label="← Home" onPress={() => router.navigate('/')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Button kind="secondary" label="← Home" onPress={() => router.navigate('/')} />
      <Title>Admin</Title>
      <Row>
        <Pill radio label="Users & Season Pass" selected={section === 'users'} onPress={() => setSection('users')} />
        <Pill radio label="Notes" selected={section === 'notes'} onPress={() => setSection('notes')} />
        <Pill radio label="Talking points" selected={section === 'talk'} onPress={() => setSection('talk')} />
      </Row>
      {section === 'users' && <UsersSection />}
      {section === 'notes' && <NotesSection defaultWeek={week || 12} />}
      {section === 'talk' && <TalkSection defaultWeek={week || 12} />}
    </Screen>
  );
}

function UsersSection() {
  const [users, setUsers] = useState<remote.AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    remote.listUsers().then(setUsers, (e) => setError(errText(e)));
  }, []);
  useEffect(load, [load]);

  const act = (p: Promise<void>) => p.then(load, (e) => setError(errText(e)));

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const toggleSearch = () => {
    if (searchOpen) setQuery('');
    setSearchOpen(!searchOpen);
  };
  const q = query.trim().toLowerCase();
  const shown = (users ?? []).filter(
    (u) => !q || (u.firstName ?? '').toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q),
  );

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Subtitle>{users ? `${users.length} accounts` : 'Loading…'}</Subtitle>
        <Pressable
          onPress={toggleSearch}
          accessibilityRole="button"
          accessibilityLabel={searchOpen ? 'Close user search' : 'Search users'}
          hitSlop={8}
          style={({ pressed }) => ({ paddingHorizontal: 6, opacity: pressed ? 0.6 : 1 })}>
          <Text style={{ fontSize: 18 }}>{searchOpen ? '✕' : '🔍'}</Text>
        </Pressable>
      </View>
      {searchOpen && (
        <Input
          placeholder="Search by name or email"
          value={query}
          onChangeText={setQuery}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
        />
      )}
      {error && <Body>⚠️ {error}</Body>}
      {users && q !== '' && shown.length === 0 && <Body>No users match.</Body>}
      {shown.map((u) => (
        <Card key={u.id} tone="cream">
          <Row>
            {u.role === 'admin' && <Chip tone="gold">ADMIN</Chip>}
            <Chip tone={u.seasonPass ? 'mint' : 'butter'}>{u.seasonPass ? 'SEASON PASS' : 'NO PASS'}</Chip>
          </Row>
          <CardTitle>{u.firstName || u.email || u.id}</CardTitle>
          <Body>
            {u.email} · {u.leagueCount} {u.leagueCount === 1 ? 'league' : 'leagues'}
          </Body>
          <Row>
            <Button label={u.seasonPass ? 'Revoke pass' : 'Grant pass'} onPress={() => act(remote.setSeasonPass(u.id, !u.seasonPass))} />
            <Button kind="secondary" label={u.role === 'admin' ? 'Remove admin' : 'Make admin'} onPress={() => act(remote.setRole(u.id, u.role === 'admin' ? 'user' : 'admin'))} />
          </Row>
        </Card>
      ))}
    </>
  );
}

function NotesSection({ defaultWeek }: { defaultWeek: number }) {
  const [week, setWeek] = useState(String(defaultWeek));
  const [rows, setRows] = useState<remote.NoteRow[] | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [editing, setEditing] = useState<remote.NoteRow | null>(null);
  const [filter, setFilter] = useState('');
  const w = Number(week) || defaultWeek;

  const load = useCallback(() => {
    remote.listNotes(w).then(setRows, (e) => setStatus(errText(e)));
  }, [w]);
  useEffect(load, [load]);

  // Build mock notes for every player × scoring × level and save them, so there's something to edit.
  const seed = async () => {
    setStatus('Saving…');
    try {
      const stats = getStatsProvider();
      const writer = getNoteWriter();
      const ids = mockPlayers.map((p) => p.id);
      const rowsToSave = [];
      for (const s of SCORINGS) {
        for (const g of LEVEL_ORDER) {
          const notes = await buildNotes(stats, writer, ids, { scoring: s.key, guidance: g });
          rowsToSave.push(...notes.filter((n) => n.week === w).map((note) => ({ note, scoring: s.key, guidance: g })));
        }
      }
      if (rowsToSave.length === 0) {
        setStatus(`The mock data only has week ${await stats.currentWeek()}.`);
        return;
      }
      await remote.saveNotes(rowsToSave);
      setStatus(`Saved ${rowsToSave.length} notes for week ${w}.`);
      load();
    } catch (e) {
      setStatus(errText(e));
    }
  };

  const shown = (rows ?? []).filter((r) => !filter || (r.players?.name ?? r.player_id).toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <Card tone="lavender">
        <Row wrap={false}>
          <View style={{ width: 90, gap: 6 }}>
            <Label>Week</Label>
            <Input value={week} onChangeText={setWeek} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Label>Player</Label>
            <Input placeholder="Filter by name" value={filter} onChangeText={setFilter} />
          </View>
        </Row>
        <Button kind="secondary" label={`Save current mock notes for week ${w} to database`} onPress={seed} />
        <Body>{rows ? `${shown.length} of ${rows.length} notes` : 'Loading…'}</Body>
        {status && <Body>{status}</Body>}
      </Card>

      {editing && (
        <NoteEditor
          row={editing}
          onCancel={() => setEditing(null)}
          onSave={async (r) => {
            try {
              if (r.id) await remote.updateNote(r.id, { lean: r.lean, chip: r.chip, headline: r.headline, body: r.body });
              else await remote.createNote({ player_id: r.player_id, week: r.week, scoring: r.scoring, guidance: r.guidance, lean: r.lean, chip: r.chip, headline: r.headline, body: r.body });
              setEditing(null);
              load();
            } catch (e) {
              setStatus(errText(e));
            }
          }}
        />
      )}
      {!editing && (
        <Button
          label="+ New note"
          onPress={() => setEditing({ id: 0, player_id: 'p1', week: w, scoring: 'ppr', guidance: 'coach', lean: 'start', chip: 'START HIM', headline: '', body: '' })}
        />
      )}

      {shown.map((r) => (
        <Card key={r.id} tone="cream">
          <Row>
            <Chip tone={r.lean === 'start' ? 'mint' : 'butter'}>{r.chip}</Chip>
            <Chip tone="gold">
              {r.scoring.toUpperCase()} · {r.guidance.toUpperCase()}
            </Chip>
          </Row>
          <CardTitle>{r.headline}</CardTitle>
          <Body>{r.body}</Body>
          <Row>
            <Button kind="secondary" label="Edit" onPress={() => setEditing(r)} />
            <Button kind="secondary" label="Delete" onPress={() => remote.deleteNote(r.id).then(load, (e) => setStatus(errText(e)))} />
          </Row>
        </Card>
      ))}
    </>
  );
}

function NoteEditor({ row, onSave, onCancel }: { row: remote.NoteRow; onSave: (r: remote.NoteRow) => void; onCancel: () => void }) {
  const [r, setR] = useState(row);
  return (
    <Card tone="lavender">
      <CardTitle>{row.id ? `Edit: ${row.players?.name ?? row.player_id}` : 'New note'}</CardTitle>
      {!row.id && (
        <>
          <Label>Player id (e.g. p1)</Label>
          <Input value={r.player_id} onChangeText={(player_id) => setR({ ...r, player_id })} autoCapitalize="none" />
          <Label>Scoring</Label>
          <Row>
            {SCORINGS.map((s) => (
              <Pill key={s.key} radio label={s.label} selected={r.scoring === s.key} onPress={() => setR({ ...r, scoring: s.key })} />
            ))}
          </Row>
          <Label>Level</Label>
          <Row>
            {LEVEL_ORDER.map((g) => (
              <Pill key={g} radio label={g} selected={r.guidance === g} onPress={() => setR({ ...r, guidance: g })} />
            ))}
          </Row>
        </>
      )}
      <Label>Lean</Label>
      <Row>
        {LEANS.map((l) => (
          <Pill key={l} radio label={l} selected={r.lean === l} onPress={() => setR({ ...r, lean: l })} />
        ))}
      </Row>
      <Label>Chip</Label>
      <Input value={r.chip} onChangeText={(chip) => setR({ ...r, chip })} />
      <Label>Headline</Label>
      <Input value={r.headline} onChangeText={(headline) => setR({ ...r, headline })} />
      <Label>Body</Label>
      <Input value={r.body} onChangeText={(body) => setR({ ...r, body })} multiline style={{ minHeight: 100, textAlignVertical: 'top' }} />
      <Row>
        <Button label="Save" onPress={() => onSave(r)} />
        <Button kind="secondary" label="Cancel" onPress={onCancel} />
      </Row>
    </Card>
  );
}

function TalkSection({ defaultWeek }: { defaultWeek: number }) {
  const { talk } = useAppState();
  const [week, setWeek] = useState(String(defaultWeek));
  const [rows, setRows] = useState<remote.TalkRow[] | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ id?: number; line: string; context: string } | null>(null);
  const w = Number(week) || defaultWeek;

  const load = useCallback(() => {
    remote.listTalk(w).then(setRows, (e) => setStatus(errText(e)));
  }, [w]);
  useEffect(load, [load]);

  const act = (p: Promise<void>) => p.then(load, (e) => setStatus(errText(e)));

  return (
    <>
      <Card tone="lavender">
        <View style={{ width: 90, gap: 6 }}>
          <Label>Week</Label>
          <Input value={week} onChangeText={setWeek} keyboardType="number-pad" />
        </View>
        <Body>{rows ? `${rows.length} talking points` : 'Loading…'}</Body>
        {rows?.length === 0 && <Button kind="secondary" label="Copy the mock talking points here" onPress={() => act(remote.saveTalk(w, talk))} />}
        {status && <Body>{status}</Body>}
      </Card>

      {draft ? (
        <Card tone="lavender">
          <Label>Line</Label>
          <Input value={draft.line} onChangeText={(line) => setDraft({ ...draft, line })} multiline />
          <Label>Context</Label>
          <Input value={draft.context} onChangeText={(context) => setDraft({ ...draft, context })} multiline />
          <Row>
            <Button
              label="Save"
              onPress={() =>
                act(remote.upsertTalk({ id: draft.id, week: w, line: draft.line, context: draft.context || null }).then(() => setDraft(null)))
              }
            />
            <Button kind="secondary" label="Cancel" onPress={() => setDraft(null)} />
          </Row>
        </Card>
      ) : (
        <Button label="+ New talking point" onPress={() => setDraft({ line: '', context: '' })} />
      )}

      {rows?.map((t) => (
        <Card key={t.id} tone="forest">
          <CardTitle onDark>“{t.line}”</CardTitle>
          {!!t.context && <Body onDark>{t.context}</Body>}
          <Row>
            <Button kind="secondary" label="Edit" onPress={() => setDraft({ id: t.id, line: t.line, context: t.context ?? '' })} />
            <Button kind="secondary" label="Delete" onPress={() => act(remote.deleteTalk(t.id))} />
          </Row>
        </Card>
      ))}
    </>
  );
}
