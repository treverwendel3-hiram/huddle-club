import { notesForLevel } from '@/core/levels';
import type { Guidance, Note } from '@/core/types';

import { NoteCard } from './note-card';
import { Body, Card } from './ui';

/** A league's notes at her advice level, with the "everyone else" line. */
export function LeagueNotes({ notes, guidance }: { notes: Note[]; guidance: Guidance }) {
  const { shown, hidden } = notesForLevel(notes, guidance);
  return (
    <>
      {shown.map((n) => (
        <NoteCard key={n.playerId} note={n} />
      ))}
      {hidden > 0 && (
        <Card tone="cream">
          <Body>Everyone else: start as usual. ({hidden} {hidden === 1 ? 'player' : 'players'} with nothing to worry about.)</Body>
        </Card>
      )}
      {notes.length === 0 && (
        <Card tone="cream">
          <Body>No players yet. Add them on Lineup or import your roster.</Body>
        </Card>
      )}
    </>
  );
}
