import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('DEIN-PROJEKT-ID') &&
    !supabaseAnonKey.includes('DEIN-SUPABASE-ANON-PUBLIC-KEY'),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Prüft vorab über den öffentlichen Supabase-Auth-Settings-Endpunkt, ob der Google-Provider
 * bereits im Supabase-Dashboard aktiviert wurde (verhindert Weiterleitung auf eine rohe 400-JSON-Seite).
 */
export async function isSupabaseGoogleProviderEnabled(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      headers: {
        apikey: supabaseAnonKey,
      },
    });
    if (!res.ok) return true; // Im Zweifel nicht blockieren
    const data = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(data.external?.google);
  } catch {
    return true;
  }
}
