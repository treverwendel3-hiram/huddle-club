import type { Note, NoteInput } from '../types';

/**
 * The one door to note writing. TemplateWriter today; ClaudeWriter once the
 * AI is switched on (server-side only).
 */
export interface NoteWriter {
  readonly name: Note['writer'];
  write(input: NoteInput): Promise<Note>;
}

export const CHIP: Record<NoteInput['lean'], string> = {
  start: 'START HIM',
  sit: 'BENCH HIM',
  check: 'CHECK SUNDAY 11:30AM',
  bye: 'BYE WEEK SAVE',
};
