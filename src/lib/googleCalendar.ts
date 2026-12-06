import {
  EVENT_CATEGORY_META,
  addDaysToDateKey,
  computeDurationMinutes,
  computeEndTime,
  formatDateKey,
  inferCategoryFromGoogleColor,
} from './schedule';
import type {
  CalendarEvent,
  EventCategory,
  ExternalGoogleEvent,
  IsoWeekday,
} from '../types/schedule';

const GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3';
const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const STORAGE_TOKEN_KEY = 'tagestakt_google_calendar_token_v1';

export const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
export const isGoogleCalendarConfigured = Boolean(googleClientId);

interface StoredGoogleToken {
  accessToken: string;
  expiresAt: number; // Epoch ms
}

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClientLike {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => GoogleTokenClientLike;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

const ISO_TO_RRULE_DAY: Record<IsoWeekday, string> = {
  1: 'MO',
  2: 'TU',
  3: 'WE',
  4: 'TH',
  5: 'FR',
  6: 'SA',
  7: 'SU',
};

export function loadStoredGoogleToken(): StoredGoogleToken | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredGoogleToken;
    if (!parsed.accessToken || typeof parsed.expiresAt !== 'number') return null;
    // 60 Sekunden Puffer vor Ablauf
    if (Date.now() >= parsed.expiresAt - 60_000) {
      window.localStorage.removeItem(STORAGE_TOKEN_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredGoogleToken(accessToken: string, expiresInSeconds: number): StoredGoogleToken {
  const token: StoredGoogleToken = {
    accessToken,
    expiresAt: Date.now() + Math.max(300, expiresInSeconds) * 1000,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_TOKEN_KEY, JSON.stringify(token));
    } catch {
      // ignore storage errors
    }
  }
  return token;
}

export function clearStoredGoogleToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_TOKEN_KEY);
  } catch {
    // ignore
  }
}

let gisScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google-Anmeldung ist nur im Browser verfügbar.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Google Identity Script konnte nicht geladen werden.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(
        new Error(
          'Google Identity Services konnte nicht geladen werden. Prüfe bitte deine Internetverbindung oder Blocker.',
        ),
      );
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export async function requestGoogleCalendarAccessToken(
  prompt: 'consent' | '' = 'consent',
): Promise<StoredGoogleToken> {
  if (!googleClientId) {
    throw new Error(
      'VITE_GOOGLE_CLIENT_ID ist noch nicht in der .env-Datei hinterlegt. Öffne die Einrichtungs-Anleitung für Google Kalender.',
    );
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth-Client konnte im Browser nicht initialisiert werden.');
  }

  return new Promise<StoredGoogleToken>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: googleClientId,
      scope: GOOGLE_CALENDAR_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ||
                response.error ||
                'Google-Kalender-Freigabe wurde abgebrochen.',
            ),
          );
          return;
        }
        const saved = saveStoredGoogleToken(
          response.access_token,
          Number(response.expires_in ?? 3600),
        );
        resolve(saved);
      },
      error_callback: (err) => {
        reject(
          new Error(
            err.message ||
              (err.type === 'popup_closed'
                ? 'Das Google-Anmeldefenster wurde geschlossen.'
                : 'Google-Verbindung konnte nicht gestartet werden.'),
          ),
        );
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}

export function revokeGoogleCalendarAccess(accessToken: string | null): void {
  clearStoredGoogleToken();
  if (accessToken && typeof window !== 'undefined' && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(accessToken);
    } catch {
      // ignore
    }
  }
}

export function buildGoogleRrule(event: Pick<CalendarEvent, 'recurrence_type' | 'recurrence_weekdays' | 'recurrence_end_date'>): string[] | undefined {
  if (event.recurrence_type === 'once') return undefined;

  const parts: string[] = [];
  if (event.recurrence_type === 'daily') {
    parts.push('FREQ=DAILY');
  } else if (event.recurrence_type === 'weekly') {
    parts.push('FREQ=WEEKLY');
    if (event.recurrence_weekdays.length > 0) {
      const days = event.recurrence_weekdays
        .map((d) => ISO_TO_RRULE_DAY[d])
        .filter(Boolean)
        .join(',');
      if (days) parts.push(`BYDAY=${days}`);
    }
  } else if (event.recurrence_type === 'monthly') {
    parts.push('FREQ=MONTHLY');
  }

  if (event.recurrence_end_date) {
    const until = event.recurrence_end_date.replace(/-/g, '');
    parts.push(`UNTIL=${until}T235959Z`);
  }

  return parts.length > 0 ? [`RRULE:${parts.join(';')}`] : undefined;
}

export interface GoogleEventPayload {
  summary: string;
  description?: string;
  colorId: string;
  start: { dateTime: string; timeZone: string } | { date: string };
  end: { dateTime: string; timeZone: string } | { date: string };
  recurrence?: string[];
  extendedProperties: {
    private: {
      tagestaktId: string;
      tagestaktCategory: EventCategory;
      tagestaktSource: 'tagestakt';
    };
  };
}

export function buildGoogleEventPayload(
  event: CalendarEvent,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin',
): GoogleEventPayload {
  const categoryMeta = EVENT_CATEGORY_META[event.category] ?? EVENT_CATEGORY_META.other;
  const descriptionParts: string[] = [];
  if (event.notes?.trim()) {
    descriptionParts.push(event.notes.trim());
  }
  const tagLine =
    event.category === 'sport'
      ? `TagesTakt · ${categoryMeta.label}${event.met_value ? ` (MET ${event.met_value})` : ''}`
      : `TagesTakt · ${categoryMeta.label}`;
  descriptionParts.push(tagLine);

  const isTimed = Boolean(event.start_time);
  const start = isTimed
    ? {
        dateTime: `${event.event_date}T${event.start_time}:00`,
        timeZone,
      }
    : {
        date: event.event_date,
      };

  const endTime = isTimed
    ? event.end_time ?? computeEndTime(event.start_time, event.duration_minutes) ?? '23:59'
    : null;

  const end = isTimed
    ? {
        dateTime: `${event.event_date}T${endTime}:00`,
        timeZone,
      }
    : {
        date: addDaysToDateKey(event.event_date, 1),
      };

  const recurrence = buildGoogleRrule(event);

  return {
    summary: event.title,
    description: descriptionParts.join('\n\n'),
    colorId: categoryMeta.googleColorId,
    start,
    end,
    ...(recurrence ? { recurrence } : {}),
    extendedProperties: {
      private: {
        tagestaktId: event.id,
        tagestaktCategory: event.category,
        tagestaktSource: 'tagestakt',
      },
    },
  };
}

interface RawGoogleCalendarItem {
  id?: string;
  status?: string;
  summary?: string;
  description?: string;
  colorId?: string;
  htmlLink?: string;
  recurringEventId?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: {
    private?: Record<string, string>;
  };
}

function isValidEventCategory(value: string | undefined): value is EventCategory {
  return value === 'sport' || value === 'work' || value === 'nutrition' || value === 'other';
}

function formatLocalHHMM(isoDateTime: string): { dateKey: string; hhmm: string } {
  const dt = new Date(isoDateTime);
  if (Number.isNaN(dt.getTime())) {
    return {
      dateKey: isoDateTime.slice(0, 10),
      hhmm: isoDateTime.slice(11, 16) || '09:00',
    };
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    dateKey: formatDateKey(dt),
    hhmm: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
  };
}

export function mapGoogleApiItemsToExternalEvents(
  items: RawGoogleCalendarItem[],
): ExternalGoogleEvent[] {
  const results: ExternalGoogleEvent[] = [];

  for (const item of items) {
    if (!item.id || item.status === 'cancelled') continue;
    const priv = item.extendedProperties?.private;
    const tagestaktId = priv?.tagestaktId ?? null;
    const category: EventCategory = isValidEventCategory(priv?.tagestaktCategory)
      ? priv.tagestaktCategory
      : inferCategoryFromGoogleColor(item.colorId);

    if (item.start?.dateTime) {
      const startParsed = formatLocalHHMM(item.start.dateTime);
      const endParsed = item.end?.dateTime ? formatLocalHHMM(item.end.dateTime) : null;
      const endTime =
        endParsed && endParsed.dateKey === startParsed.dateKey
          ? endParsed.hhmm
          : computeEndTime(startParsed.hhmm, 60);
      const durationMinutes = computeDurationMinutes(startParsed.hhmm, endTime, 60);

      results.push({
        googleEventId: item.id,
        title: item.summary?.trim() || '(Ohne Titel)',
        dateKey: startParsed.dateKey,
        startTime: startParsed.hhmm,
        endTime,
        durationMinutes,
        isAllDay: false,
        colorId: item.colorId ?? null,
        category,
        notes: item.description ?? null,
        htmlLink: item.htmlLink ?? null,
        tagestaktId,
        recurringEventId: item.recurringEventId ?? null,
      });
    } else if (item.start?.date) {
      // Ganztagestermin (end.date ist bei Google exklusiv)
      const startKey = item.start.date;
      const endKeyExclusive = item.end?.date || addDaysToDateKey(startKey, 1);
      let cursor = startKey;
      let guard = 0;
      while (cursor < endKeyExclusive && guard < 14) {
        results.push({
          googleEventId: guard === 0 ? item.id : `${item.id}_${cursor}`,
          title: item.summary?.trim() || '(Ganztägig)',
          dateKey: cursor,
          startTime: null,
          endTime: null,
          durationMinutes: 60,
          isAllDay: true,
          colorId: item.colorId ?? null,
          category,
          notes: item.description ?? null,
          htmlLink: item.htmlLink ?? null,
          tagestaktId,
          recurringEventId: item.recurringEventId ?? null,
        });
        cursor = addDaysToDateKey(cursor, 1);
        guard += 1;
      }
    }
  }

  return results;
}

export async function fetchGooglePrimaryEvents(
  accessToken: string,
  fromDateKey: string,
  toDateKey: string,
): Promise<ExternalGoogleEvent[]> {
  const timeMin = new Date(`${fromDateKey}T00:00:00`).toISOString();
  const timeMax = new Date(`${toDateKey}T23:59:59`).toISOString();

  const url = new URL(`${GOOGLE_CALENDAR_API}/calendars/primary/events`);
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');
  url.searchParams.set('maxResults', '250');
  url.searchParams.set('timeMin', timeMin);
  url.searchParams.set('timeMax', timeMax);

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    clearStoredGoogleToken();
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Google Kalender konnte nicht geladen werden (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as { items?: RawGoogleCalendarItem[] };
  return mapGoogleApiItemsToExternalEvents(data.items ?? []);
}

export async function upsertGooglePrimaryEvent(
  accessToken: string,
  event: CalendarEvent,
): Promise<{ googleEventId: string; htmlLink: string | null }> {
  const payload = buildGoogleEventPayload(event);

  if (event.google_event_id) {
    const updateRes = await fetch(
      `${GOOGLE_CALENDAR_API}/calendars/primary/events/${encodeURIComponent(event.google_event_id)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    );

    if (updateRes.status === 401) {
      clearStoredGoogleToken();
      throw new Error('GOOGLE_AUTH_EXPIRED');
    }

    if (updateRes.ok) {
      const updated = (await updateRes.json()) as { id: string; htmlLink?: string };
      return { googleEventId: updated.id, htmlLink: updated.htmlLink ?? null };
    }

    // Falls der Termin in Google gelöscht wurde (404/410), neu anlegen
    if (updateRes.status !== 404 && updateRes.status !== 410) {
      const errText = await updateRes.text().catch(() => '');
      throw new Error(`Google-Termin konnte nicht aktualisiert werden (${updateRes.status}): ${errText}`);
    }
  }

  const createRes = await fetch(`${GOOGLE_CALENDAR_API}/calendars/primary/events`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (createRes.status === 401) {
    clearStoredGoogleToken();
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`Google-Termin konnte nicht angelegt werden (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as { id: string; htmlLink?: string };
  return { googleEventId: created.id, htmlLink: created.htmlLink ?? null };
}

export async function deleteGooglePrimaryEvent(
  accessToken: string,
  googleEventId: string,
): Promise<void> {
  const res = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events/${encodeURIComponent(googleEventId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (res.status === 401) {
    clearStoredGoogleToken();
    throw new Error('GOOGLE_AUTH_EXPIRED');
  }
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google-Termin konnte nicht gelöscht werden (${res.status}): ${errText}`);
  }
}
