/**
 * Feature flags: flip a paid service on here once it's bought and tested.
 * Every paid piece has a free stand-in so the app runs end to end today.
 */
export const flags = {
  /** 'mock' → local JSON. Later: 'vendor' (server reads the paid feed). */
  stats: 'mock' as 'mock' | 'vendor',
  /** 'template' → free notes. Later: 'claude' (server-side only). */
  notes: 'template' as 'template' | 'claude',
  /** 'off' → everything unlocked for testing. Later: 'revenuecat'. */
  subscriptions: 'off' as 'off' | 'revenuecat',
  /**
   * 'auto' → Supabase when EXPO_PUBLIC_SUPABASE_URL + _ANON_KEY are set in
   * .env.local, otherwise in-memory demo. 'local' forces in-memory.
   */
  backend: 'auto' as 'local' | 'auto' | 'supabase',
};
