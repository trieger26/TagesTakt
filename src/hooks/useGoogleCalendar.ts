import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearStoredGoogleToken,
  deleteGooglePrimaryEvent,
  fetchGooglePrimaryEvents,
  isGoogleCalendarConfigured,
  loadStoredGoogleToken,
  requestGoogleCalendarAccessToken,
  revokeGoogleCalendarAccess,
  saveStoredGoogleToken,
  upsertGooglePrimaryEvent,
} from '../lib/googleCalendar';
import { isSupabaseGoogleProviderEnabled, supabase } from '../lib/supabase';
import { addDaysToDateKey, formatDateKey } from '../lib/schedule';
import type { CalendarEvent, ExternalGoogleEvent } from '../types/schedule';

const WINDOW_CACHE_TTL_MS = 5 * 60 * 1000;

export function useGoogleCalendar(anchorDateKey: string, autoFetchEnabled = true) {
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    return loadStoredGoogleToken()?.accessToken ?? null;
  });
  const [externalEvents, setExternalEvents] = useState<ExternalGoogleEvent[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fetchedWindowRef = useRef<{
    token: string;
    fromKey: string;
    toKey: string;
    fetchedAtMs: number;
  } | null>(null);

  const isConnected = Boolean(accessToken);

  const refreshEvents = useCallback(
    async (
      tokenOverride?: string | null,
      centerDateKey = anchorDateKey,
      options?: { force?: boolean },
    ): Promise<ExternalGoogleEvent[]> => {
      const token = tokenOverride ?? accessToken;
      if (!token) return [];
      const fromKey = addDaysToDateKey(centerDateKey, -14);
      const toKey = addDaysToDateKey(centerDateKey, 28);

      // Akku- & Daten-Schonung: Wenn der gewählte Tag bereits im geladenen 42-Tage-Fenster
      // (mit 7 Tagen Puffer) liegt und frisch ist, keinen redundanten Google-API-Call ausführen.
      const cached = fetchedWindowRef.current;
      if (
        !options?.force &&
        cached &&
        cached.token === token &&
        Date.now() - cached.fetchedAtMs < WINDOW_CACHE_TTL_MS &&
        centerDateKey >= addDaysToDateKey(cached.fromKey, 7) &&
        centerDateKey <= addDaysToDateKey(cached.toKey, -7)
      ) {
        return externalEvents;
      }

      setSyncing(true);
      setError(null);
      try {
        const loaded = await fetchGooglePrimaryEvents(token, fromKey, toKey);
        fetchedWindowRef.current = {
          token,
          fromKey,
          toKey,
          fetchedAtMs: Date.now(),
        };
        setExternalEvents(loaded);
        setLastSyncedAt(new Date().toISOString());
        return loaded;
      } catch (err) {
        if (err instanceof Error && err.message === 'GOOGLE_AUTH_EXPIRED') {
          fetchedWindowRef.current = null;
          setAccessToken(null);
          setExternalEvents([]);
          setError('Google-Sitzung abgelaufen – bitte kurz erneut verbinden.');
        } else {
          setError(err instanceof Error ? err.message : 'Google-Sync fehlgeschlagen.');
        }
        return [];
      } finally {
        setSyncing(false);
      }
    },
    [accessToken, anchorDateKey, externalEvents],
  );

  // Automatisch laden, wenn verbunden, Tagesplan-Sync aktiv ist und der gewählte Tag außerhalb des Caches liegt
  useEffect(() => {
    if (!accessToken || !autoFetchEnabled) return;
    void refreshEvents(accessToken, anchorDateKey);
  }, [accessToken, anchorDateKey, autoFetchEnabled, refreshEvents]);

  const acceptExternalAccessToken = useCallback((token: string, expiresInSeconds = 3500) => {
    const saved = saveStoredGoogleToken(token, expiresInSeconds);
    setAccessToken(saved.accessToken);
    setError(null);
  }, []);

  const connect = useCallback(async (): Promise<string | null> => {
    setError(null);
    setSyncing(true);
    try {
      // Weg 1: Direktes Google-Popup (GIS), wenn VITE_GOOGLE_CLIENT_ID in .env gesetzt ist
      if (isGoogleCalendarConfigured) {
        const token = await requestGoogleCalendarAccessToken('consent');
        setAccessToken(token.accessToken);
        await refreshEvents(token.accessToken, anchorDateKey || formatDateKey(new Date()));
        return token.accessToken;
      }

      // Weg 2: Direkt über Supabase Google OAuth (inkl. Calendar-Scope) verbinden
      if (supabase) {
        const googleEnabled = await isSupabaseGoogleProviderEnabled();
        if (!googleEnabled) {
          setError(
            'Google-Anmeldung ist in deinem Supabase-Projekt noch nicht aktiviert. Klicke rechts auf „Google Sync einrichten“ für die 2-Minuten-Anleitung.',
          );
          return null;
        }
        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}${window.location.pathname}`,
            scopes: 'https://www.googleapis.com/auth/calendar.events',
            queryParams: {
              access_type: 'offline',
              prompt: 'consent',
            },
          },
        });
        if (oauthError) throw oauthError;
        return null;
      }

      throw new Error('Google-Kalender-Anbindung ist noch nicht eingerichtet.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verbindung zu Google Kalender fehlgeschlagen.';
      if (msg.toLowerCase().includes('provider is not enabled') || msg.toLowerCase().includes('unsupported provider')) {
        setError(
          'Google-Anmeldung ist in deinem Supabase-Projekt noch nicht aktiviert. Klicke auf „Google Sync einrichten“ für die 2-Minuten-Anleitung.',
        );
      } else {
        setError(msg);
      }
      return null;
    } finally {
      setSyncing(false);
    }
  }, [anchorDateKey, refreshEvents]);

  const disconnect = useCallback(() => {
    revokeGoogleCalendarAccess(accessToken);
    fetchedWindowRef.current = null;
    setAccessToken(null);
    setExternalEvents([]);
    setLastSyncedAt(null);
    setError(null);
  }, [accessToken]);

  const pushEventToGoogle = useCallback(
    async (
      event: CalendarEvent,
      tokenOverride?: string | null,
    ): Promise<{ googleEventId: string } | null> => {
      const token = tokenOverride ?? accessToken;
      if (!token || !event.sync_to_google) return null;
      try {
        const result = await upsertGooglePrimaryEvent(token, event);
        return { googleEventId: result.googleEventId };
      } catch (err) {
        if (err instanceof Error && err.message === 'GOOGLE_AUTH_EXPIRED') {
          clearStoredGoogleToken();
          setAccessToken(null);
          setError('Google-Sitzung abgelaufen – lokal gespeichert, bitte kurz erneut verbinden.');
        } else {
          setError(err instanceof Error ? err.message : 'Termin konnte nicht zu Google gesynct werden.');
        }
        return null;
      }
    },
    [accessToken],
  );

  const removeEventFromGoogle = useCallback(
    async (googleEventId: string | null): Promise<void> => {
      if (!accessToken || !googleEventId) return;
      try {
        await deleteGooglePrimaryEvent(accessToken, googleEventId);
      } catch (err) {
        if (err instanceof Error && err.message === 'GOOGLE_AUTH_EXPIRED') {
          clearStoredGoogleToken();
          setAccessToken(null);
        } else {
          setError(err instanceof Error ? err.message : 'Google-Termin konnte nicht gelöscht werden.');
        }
      }
    },
    [accessToken],
  );

  return {
    isConfigured: isGoogleCalendarConfigured || Boolean(supabase),
    hasDirectClientId: isGoogleCalendarConfigured,
    isConnected,
    accessToken,
    externalEvents,
    syncing,
    lastSyncedAt,
    error,
    acceptExternalAccessToken,
    connect,
    disconnect,
    refreshEvents,
    pushEventToGoogle,
    removeEventFromGoogle,
  };
}
