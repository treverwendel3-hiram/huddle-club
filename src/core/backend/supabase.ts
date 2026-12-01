import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { flags } from '@/config/flags';

/**
 * Supabase client. Only the public URL + anon (publishable) key live in the
 * app, read from .env.local. Row-level security protects the data.
 * Never put the service_role key here.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Supabase is used when the flag allows it and both env vars are set. */
export const backendEnabled = flags.backend !== 'local' && !!url && !!anonKey;

export const supabase: SupabaseClient | null = backendEnabled
  ? createClient(url, anonKey, {
      auth: {
        // Web uses the browser's localStorage by default.
        ...(Platform.OS === 'web' ? {} : { storage: AsyncStorage }),
        autoRefreshToken: true,
        persistSession: true,
        // Web: pick up the session from email links (password reset, confirm).
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

/**
 * Where the password-reset email link sends her. Must be listed under
 * Supabase → Authentication → URL Configuration → Redirect URLs.
 */
export function resetRedirectUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}/reset-password`;
  return Linking.createURL('reset-password');
}
