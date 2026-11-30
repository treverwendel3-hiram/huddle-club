/**
 * SERVER ONLY. Run this from a Supabase scheduled function, never from the
 * app — the API key must not ship inside the app bundle.
 *
 * Off until `flags.notes === 'claude'` on the server and ANTHROPIC_API_KEY is set.
 * Use the Message Batches API for the weekly run to cut cost.
 */
import type { Note, NoteInput } from '../types';
import { CHIP, type NoteWriter } from './writer';

const MODEL = 'claude-haiku-5-5';

const SYSTEM = `You write tiny, warm, slightly spicy fantasy football notes for women who are newer to fantasy.
Rules:
- The start/sit call is already made. Never change it.
- Use ONLY the facts provided. Never add stats, injuries, news or opinions that are not in the facts.
- No betting language (odds, spread, parlay, lock, bet).
- Plain English. Explain any term in a few words.
- Reply as JSON: {"headline": string (max 12 words), "body": string (max 45 words)}.`;

export class ClaudeWriter implements NoteWriter {
  readonly name = 'claude' as const;

  constructor(
    private apiKey: string,
    private styleExamples: string[] = [], // Brandy's 30–50 example notes
  ) {}

  async write(input: NoteInput): Promise<Note> {
    const facts = input.signals.map((s) => `- ${s.fact}`).join('\n');
    const prompt = [
      this.styleExamples.length ? `Examples of the voice:\n${this.styleExamples.join('\n')}\n` : '',
      `Player: ${input.player.name} (${input.player.position}, ${input.player.team})`,
      `Call: ${input.lean.toUpperCase()}`,
      `Projected points (${input.scoring}): ${input.projectedPoints}`,
      `Guidance level: ${input.guidance}`,
      `Facts you may use:\n${facts}`,
    ].join('\n');

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        system: SYSTEM,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Claude API ${res.status}`);
    const data = (await res.json()) as { content: { type: string; text?: string }[] };
    const text = data.content.find((c) => c.type === 'text')?.text ?? '{}';
    const parsed = JSON.parse(text) as { headline: string; body: string };

    return {
      playerId: input.player.id,
      week: input.week,
      lean: input.lean,
      chip: CHIP[input.lean],
      headline: parsed.headline,
      body: parsed.body,
      signalsUsed: input.signals.map((s) => s.kind),
      writer: 'claude',
    };
  }
}
