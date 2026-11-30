# Huddle Club

Fantasy football companion app for women. Expo (React Native) for Android, iOS and web.

Everything runs on **free mock data** today. Each paid service has a stand-in behind a swappable connector, switched in `src/config/flags.ts`.

## Run it

```bash
npm install
npx expo start          # press "a" for Android, "w" for web
```

Your sister on iPhone: install **Expo Go** from the App Store and scan the QR code, or open the web link.

## Where things live

| Path | What |
| --- | --- |
| `src/app/` | Screens: Home (setup, notes, 5-minute setup, Huddle Zone, Season Pass), Leagues, Lineup, Huddle, Import (`import-roster`) |
| `src/core/levels.ts` | Advice levels (coach / tiny / big): labels, descriptions and rules in one place |
| `src/core/league.ts` | Lineup slots, platforms, moving players, "start A over B" close calls |
| `src/components/ui.tsx` | Cards, chips, pills, buttons in the brand style |
| `src/constants/theme.ts` | Color palette from the prototype |
| `src/core/stats/` | `StatsProvider` interface + `MockStats` (fake week 12 data) |
| `src/core/signals.ts` | Start/sit call + reason signals (the "why") — plain code |
| `src/core/notes/` | `NoteWriter` interface, `TemplateWriter` (free), `ClaudeWriter` (server only), `checker` |
| `src/core/pipeline.ts` | feed → points → call → signals → writer → checker |
| `src/config/` | Feature flags + the one place that picks mock vs real |
| `supabase/schema.sql` | Database tables + row-level security |

## Switching on paid pieces

| Piece | Now | Later |
| --- | --- | --- |
| Stats | `MockStats` | Add `vendor-stats.ts` implementing `StatsProvider`; set `flags.stats = 'vendor'` |
| Notes | `TemplateWriter` | Supabase scheduled function runs `buildNotes` with `ClaudeWriter`, saves to `notes` table |
| Backend | In-memory demo when no keys | Supabase: run `supabase/schema.sql` then `seed.sql`, put URL + anon key in `.env.local` (see `.env.example`), restart `npx expo start`. Picked up automatically (`flags.backend = 'auto'`) |
| Subscriptions | Off (all unlocked) | RevenueCat entitlement `season_pass`; webhook updates `entitlements`; set `flags.subscriptions = 'revenuecat'` |

API keys (stats vendor, Anthropic) live only on the server, never in the app.

## Expo organization

`app.json` has `"owner": "womens-fantasy-football"`, the Expo organization the app belongs to.
