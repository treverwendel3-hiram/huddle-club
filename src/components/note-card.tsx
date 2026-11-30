import { useState } from 'react';

import type { Note } from '@/core/types';

import { Body, Button, Card, CardTitle, Chip } from './ui';

const TONE = {
  start: { card: 'lavender', chip: 'mint' },
  sit: { card: 'lavender', chip: 'butter' },
  check: { card: 'cream', chip: 'butter' },
  bye: { card: 'cream', chip: 'butter' },
} as const;

const WHY_LABEL: Record<string, string> = {
  matchup: 'matchup',
  usage: 'how much he’s used',
  teammate: 'a teammate’s injury',
  health: 'his health',
  weather: 'weather',
  role: 'a role change',
  form: 'recent form',
  bye: 'bye week',
  format: 'your league’s scoring',
  vegas: 'how much his team is expected to score',
};

export function NoteCard({ note }: { note: Note }) {
  const [open, setOpen] = useState(false);
  const tone = TONE[note.lean];
  return (
    <Card tone={tone.card}>
      <Chip tone={tone.chip}>{note.chip}</Chip>
      <CardTitle>{note.headline}</CardTitle>
      <Body>{note.body}</Body>
      {open && note.signalsUsed.length > 0 && (
        <Body>Based on: {note.signalsUsed.map((k) => WHY_LABEL[k]).join(', ')}.</Body>
      )}
      <Button kind="secondary" label={open ? 'Got it ↑' : 'Why this call? ↓'} onPress={() => setOpen((o) => !o)} />
    </Card>
  );
}
