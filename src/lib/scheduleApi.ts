import { supabase } from './supabase';
import type {
  CalendarEvent,
  IsoWeekday,
  NewCalendarEvent,
  NewRoutine,
  Routine,
  RoutineCompletion,
} from '../types/schedule';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase ist noch nicht konfiguriert.');
  }
  return supabase;
}

/**
 * Wandelt Supabase-PostgrestError-Objekte (die oft kein instanceof Error sind)
 * in verständliche deutsche Fehlermeldungen um.
 */
export function formatSupabaseError(err: unknown, fallback: string): string {
  const rawMessage =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';

  if (
    rawMessage.includes('calendar_events') ||
    rawMessage.includes('routines') ||
    rawMessage.includes('Could not find the table') ||
    rawMessage.includes('does not exist')
  ) {
    return 'Die Phase-2-Tabellen fehlen noch in Supabase. Bitte führe einmalig „supabase/migrations/005_phase2_schedule_routines.sql“ im Supabase SQL Editor aus und lade die Seite neu.';
  }

  return rawMessage || fallback;
}

function normalizeWeekdays(raw: unknown): IsoWeekday[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((n) => Number(n))
    .filter((n): n is IsoWeekday => Number.isInteger(n) && n >= 1 && n <= 7);
}

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => String(item)).filter(Boolean);
}

function normalizeEventRow(row: Record<string, unknown>): CalendarEvent {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title),
    category: row.category as CalendarEvent['category'],
    event_date: String(row.event_date),
    start_time: row.start_time != null ? String(row.start_time) : null,
    end_time: row.end_time != null ? String(row.end_time) : null,
    duration_minutes: Number(row.duration_minutes ?? 60),
    recurrence_type: (row.recurrence_type as CalendarEvent['recurrence_type']) ?? 'once',
    recurrence_weekdays: normalizeWeekdays(row.recurrence_weekdays),
    recurrence_end_date: row.recurrence_end_date != null ? String(row.recurrence_end_date) : null,
    excluded_dates: normalizeStringArray(row.excluded_dates),
    completed_dates: normalizeStringArray(row.completed_dates),
    sport_activity_id: row.sport_activity_id != null ? String(row.sport_activity_id) : null,
    met_value: row.met_value != null ? Number(row.met_value) : null,
    calories_override: row.calories_override != null ? Number(row.calories_override) : null,
    notes: row.notes != null ? String(row.notes) : null,
    sync_to_google: Boolean(row.sync_to_google ?? true),
    google_event_id: row.google_event_id != null ? String(row.google_event_id) : null,
    google_calendar_id: row.google_calendar_id != null ? String(row.google_calendar_id) : 'primary',
    last_synced_at: row.last_synced_at != null ? String(row.last_synced_at) : null,
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

function normalizeRoutineRow(row: Record<string, unknown>): Routine {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title),
    time_block: (row.time_block as Routine['time_block']) ?? 'morning',
    preferred_time: row.preferred_time != null ? String(row.preferred_time) : null,
    duration_minutes: row.duration_minutes != null ? Number(row.duration_minutes) : null,
    recurrence_type: (row.recurrence_type as Routine['recurrence_type']) ?? 'daily',
    recurrence_weekdays: normalizeWeekdays(row.recurrence_weekdays),
    start_date: String(row.start_date),
    notes: row.notes != null ? String(row.notes) : null,
    is_active: Boolean(row.is_active ?? true),
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

function normalizeCompletionRow(row: Record<string, unknown>): RoutineCompletion {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    routine_id: String(row.routine_id),
    completed_date: String(row.completed_date),
    created_at: row.created_at != null ? String(row.created_at) : undefined,
  };
}

export async function fetchCalendarEvents(userId: string): Promise<CalendarEvent[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('calendar_events')
    .select('*')
    .eq('user_id', userId)
    .order('event_date', { ascending: true })
    .order('start_time', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => normalizeEventRow(row as Record<string, unknown>));
}

export async function createCalendarEvent(
  userId: string,
  event: NewCalendarEvent,
): Promise<CalendarEvent> {
  const client = requireClient();
  const { data, error } = await client
    .from('calendar_events')
    .insert({
      ...event,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return normalizeEventRow(data as Record<string, unknown>);
}

export async function updateCalendarEvent(
  userId: string,
  id: string,
  patch: Partial<NewCalendarEvent>,
): Promise<CalendarEvent> {
  const client = requireClient();
  const { data, error } = await client
    .from('calendar_events')
    .update(patch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeEventRow(data as Record<string, unknown>);
}

export async function deleteCalendarEvent(userId: string, id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('calendar_events')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function fetchRoutines(userId: string): Promise<Routine[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('routines')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => normalizeRoutineRow(row as Record<string, unknown>));
}

export async function createRoutine(userId: string, routine: NewRoutine): Promise<Routine> {
  const client = requireClient();
  const { data, error } = await client
    .from('routines')
    .insert({
      ...routine,
      user_id: userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return normalizeRoutineRow(data as Record<string, unknown>);
}

export async function updateRoutine(
  userId: string,
  id: string,
  patch: Partial<NewRoutine>,
): Promise<Routine> {
  const client = requireClient();
  const { data, error } = await client
    .from('routines')
    .update(patch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeRoutineRow(data as Record<string, unknown>);
}

export async function deleteRoutine(userId: string, id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('routines')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function fetchRoutineCompletions(userId: string): Promise<RoutineCompletion[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('routine_completions')
    .select('*')
    .eq('user_id', userId)
    .order('completed_date', { ascending: false })
    .limit(2000);

  if (error) throw error;
  return (data ?? []).map((row) => normalizeCompletionRow(row as Record<string, unknown>));
}

export async function setRoutineCompletion(
  userId: string,
  routineId: string,
  dateKey: string,
  completed: boolean,
): Promise<RoutineCompletion | null> {
  const client = requireClient();
  if (completed) {
    const { data, error } = await client
      .from('routine_completions')
      .upsert(
        {
          user_id: userId,
          routine_id: routineId,
          completed_date: dateKey,
        },
        { onConflict: 'routine_id,completed_date' },
      )
      .select('*')
      .single();

    if (error) throw error;
    return normalizeCompletionRow(data as Record<string, unknown>);
  }

  const { error } = await client
    .from('routine_completions')
    .delete()
    .eq('user_id', userId)
    .eq('routine_id', routineId)
    .eq('completed_date', dateKey);

  if (error) throw error;
  return null;
}
