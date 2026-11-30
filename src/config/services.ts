import { TemplateWriter } from '@/core/notes/template-writer';
import type { NoteWriter } from '@/core/notes/writer';
import { MockStats } from '@/core/stats/mock-stats';
import type { StatsProvider } from '@/core/stats/provider';

import { flags } from './flags';

/** The only place that picks real vs mock services. */
export function getStatsProvider(): StatsProvider {
  switch (flags.stats) {
    case 'mock':
    default:
      return new MockStats();
  }
}

export function getNoteWriter(): NoteWriter {
  // ClaudeWriter is server-only; the app always reads finished notes.
  return new TemplateWriter();
}

/** Paywall check. Returns true for everyone until RevenueCat is switched on. */
export function hasSeasonPass(): boolean {
  if (flags.subscriptions === 'off') return true;
  // Later: Purchases.getCustomerInfo() → entitlements.active['season_pass']
  return false;
}
