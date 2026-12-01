# Huddle Club — context for Claude Code

Also read `AGENTS.md` (Expo rules) and `README.md` (how to run, file map).

## The product
Fantasy football companion app for women (designed by Brandy, Trever's sister). Not a league: she keeps her league on Sleeper/ESPN/Yahoo and adds her players here by hand. She gets tiny, plain-English notes on only her players.
Planning hub (costs, vendors, decisions): https://claude.ai/artifact/L9vMx81RZ8GQZ25b1r8SNh

## Who builds it
Trever, solo, nights and weekends. Tests on Android. Brandy reviews on iPhone via Expo Go or web. Keep answers short unless he asks for more.

## Decisions so far
- Stack: Expo (SDK 58, expo-router, TypeScript). Expo org slug: `womens-fantasy-football`.
- Backend later: Supabase (`supabase/schema.sql`, row-level security; notes only for active Season Pass).
- Subscriptions later: RevenueCat, entitlement `season_pass`, $34.99 yearly auto-renew timed to August. Store billing in-app; web checkout maybe later.
- Build before paying: every paid piece has a free stand-in, switched in `src/config/flags.ts`.
- Notes pipeline (`src/core/pipeline.ts`): projections → lean decided in CODE → reason signals in CODE → writer → checker. The AI never predicts and may only use the given facts.
- Notes are made per player per week (not per user); runs server-side in production.
- AI: Claude Haiku 5.5 via `ClaudeWriter`, server only, off for now. Never put API keys in the app.
- Stats vendor: not chosen. Candidates: FantasyPros (commercial), SportsDataIO, PFF/RotoBaller. Personal-use keys are not allowed in the paid app.
- v1 scope: Home (setup + notes), Lineup, Talk, Guide. Later: screenshot import, College Corner, League, Moves.
- Brand colors in `src/constants/theme.ts` (sampled from Brandy's prototype; approximate).

## Mock data
`src/core/stats/mock-data.ts` — week 12, real player names, made-up numbers.

## Before going public (launch checklist)
- **Turn Supabase "Confirm email" back ON** (Authentication → Sign In / Providers → Email). It was switched off 2026-11-30 for testing only. When re-enabling: set up a real SMTP sender (built-in mailer is rate-limited), set Site URL / redirect URLs so the confirm link opens the app (`huddleclub://`), and make sure the app handles the "check your email" state.
- **Yahoo Fantasy connection**: OAuth via a Yahoo Developer app; server-side token exchange in a Supabase Edge Function (secret never in the app); import her roster and opponent rosters.
  - Related import work: **Sleeper** (public read-only API by league ID, no auth; easy), **ESPN** (public leagues only without her cookies; private leagues need espn_s2/SWID, avoid).

## Web only for now
Brandy uses https://huddle-club.expo.app (no Expo Go preview). Trever deploys with `npx expo export -p web` then `npx eas-cli@latest deploy --prod` (eas-cli is blocked for Claude on his PC).

## Later (not urgent)
1. Delete the unused Expo Go "preview" update branch: `npx eas-cli@latest branch:delete preview` (or expo.dev → Updates → Branches → preview → Delete). Optionally then remove `expo-updates` and `updates`/`runtimeVersion` from app.json.
2. Decide on auto-deploy: GitHub branches `ci/auto-publish` and `ci/auto-deploy` are parked. Merge one, otherwise delete both.
3. Run `supabase/migrations/003_delete_account.sql` and set Supabase Auth → URL Configuration (Site URL `https://huddle-club.expo.app`, redirect URLs incl. `https://huddle-club.expo.app/**`) so Delete account and Forgot password work. Also run `002_matchups.sql` if not done.
4. Make Brandy an admin after she signs up (`update public.profiles set role = 'admin' where email = '<her email>';`).

## Next steps
1. Run on Android (`npx expo start`, press `a`), get Brandy's feedback via Expo Go.
2. Save profile/roster on device, then Supabase auth + tables.
3. Paywall screen + RevenueCat sandbox.
4. Notes test run: Brandy's 30–50 example notes, ~20 players from a past week, she grades them.
