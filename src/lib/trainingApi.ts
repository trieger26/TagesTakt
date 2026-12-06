import { supabase } from './supabase';
import type { IsoWeekday } from '../types/schedule';
import type {
  EquipmentType,
  ExerciseIllustrationKey,
  ExerciseTrackingType,
  MuscleGroup,
  NewTrainingExerciseRecord,
  NewTrainingPlan,
  NewWorkoutPlaylist,
  NewWorkoutSession,
  NewWorkoutSetLog,
  SetLoggedVia,
  TrainingExerciseRecord,
  TrainingLocation,
  TrainingPlan,
  TrainingPlanExercise,
  WorkoutPlaylist,
  WorkoutPlaylistTrack,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase ist noch nicht konfiguriert.');
  }
  return supabase;
}

export function isPhase4SchemaMissingError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';

  if (code === 'PGRST205' || code === '42P01') {
    return true;
  }

  return (
    msg.includes('Could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

export function formatPhase4Error(err: unknown, fallback: string): string {
  const rawMsg =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '').trim()
        : '';

  if (isPhase4SchemaMissingError(err)) {
    const suffix = rawMsg ? ` (Supabase-Meldung: ${rawMsg})` : '';
    return `Die Phase-4-Tabellen fehlen noch in Supabase oder der Schema-Cache wurde noch nicht aktualisiert. Bitte führe einmalig „supabase/migrations/008_phase4_training_plans.sql“ im Supabase SQL Editor aus und lade die Seite neu.${suffix}`;
  }
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const msg = obj.message ? String(obj.message).trim() : '';
    const details = obj.details ? String(obj.details).trim() : '';
    const hint = obj.hint ? String(obj.hint).trim() : '';
    if (msg) {
      return [msg, details, hint].filter(Boolean).join(' · ');
    }
  }
  return fallback;
}

const NOTE_WEIGHT_TAG_RE = /\s*\[\[w:(\d+(?:\.\d+)?)\]\]\s*/i;

function extractWeightFromNoteFallback(rawNotes: string | null): {
  weightKg: number | null;
  cleanNotes: string | null;
} {
  if (!rawNotes) return { weightKg: null, cleanNotes: null };
  const match = rawNotes.match(NOTE_WEIGHT_TAG_RE);
  if (!match?.[1]) return { weightKg: null, cleanNotes: rawNotes };
  const parsed = Number(match[1]);
  const clean = rawNotes.replace(NOTE_WEIGHT_TAG_RE, ' ').trim();
  return {
    weightKg: Number.isFinite(parsed) ? parsed : null,
    cleanNotes: clean || null,
  };
}

function encodeWeightIntoNoteFallback(notes: string | null, weightKg: number | null): string | null {
  const base = (notes ?? '').replace(NOTE_WEIGHT_TAG_RE, ' ').trim();
  if (weightKg == null || !Number.isFinite(weightKg)) {
    return base || null;
  }
  const tag = `[[w:${Math.round(weightKg * 100) / 100}]]`;
  return base ? `${base} ${tag}` : tag;
}

function isMissingTargetWeightColumnError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  return (
    (code === '42703' || code === 'PGRST204' || msg.includes('target_weight_kg')) &&
    msg.toLowerCase().includes('target_weight_kg')
  );
}

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => String(v).trim()).filter(Boolean);
}

function normalizeWeekdays(raw: unknown): IsoWeekday[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((n) => Number(n))
    .filter((n): n is IsoWeekday => Number.isInteger(n) && n >= 1 && n <= 7);
}

function normalizeTracks(raw: unknown): WorkoutPlaylistTrack[] {
  if (!Array.isArray(raw)) return [];
  const list: WorkoutPlaylistTrack[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const youtubeVideoId = String(obj.youtubeVideoId ?? '').trim();
    const title = String(obj.title ?? '').trim();
    if (!youtubeVideoId || !title) return;
    const rawVol = Number(obj.volumePct ?? 80);
    const volumePct = Number.isFinite(rawVol) ? Math.min(100, Math.max(20, Math.round(rawVol))) : 80;
    list.push({
      id: String(obj.id ?? `track-${idx + 1}`),
      title,
      artist: String(obj.artist ?? '').trim() || 'YouTube',
      youtubeVideoId,
      youtubeUrl:
        String(obj.youtubeUrl ?? '').trim() ||
        `https://www.youtube.com/watch?v=${youtubeVideoId}`,
      thumbnailUrl:
        typeof obj.thumbnailUrl === 'string' && obj.thumbnailUrl.trim()
          ? obj.thumbnailUrl.trim()
          : `https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`,
      durationLabel:
        typeof obj.durationLabel === 'string' && obj.durationLabel.trim()
          ? obj.durationLabel.trim()
          : null,
      volumePct,
    });
  });
  return list;
}

function mapExerciseRecord(row: Record<string, unknown>): TrainingExerciseRecord {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    builtin_key: row.builtin_key ? String(row.builtin_key) : null,
    name: String(row.name ?? ''),
    muscle_group: (String(row.muscle_group ?? 'full_body') as MuscleGroup) || 'full_body',
    secondary_muscles: normalizeStringArray(row.secondary_muscles) as MuscleGroup[],
    equipment: (String(row.equipment ?? 'machine') as EquipmentType) || 'machine',
    location: (String(row.location ?? 'gym') as TrainingLocation) || 'gym',
    tracking_type: (String(row.tracking_type ?? 'weight_reps') as ExerciseTrackingType) || 'weight_reps',
    default_met: Number(row.default_met ?? 5.0),
    cues: normalizeStringArray(row.cues),
    common_mistakes: normalizeStringArray(row.common_mistakes),
    video_url: row.video_url ? String(row.video_url) : null,
    video_creator: row.video_creator ? String(row.video_creator) : null,
    video_start_seconds: Math.max(0, Number(row.video_start_seconds ?? 0)),
    illustration_key:
      (String(row.illustration_key ?? 'full_body') as ExerciseIllustrationKey) || 'full_body',
    notes: row.notes ? String(row.notes) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapPlaylist(row: Record<string, unknown>): WorkoutPlaylist {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name ?? ''),
    description: row.description ? String(row.description) : null,
    external_url: row.external_url ? String(row.external_url) : null,
    master_volume: Math.min(100, Math.max(0, Number(row.master_volume ?? 80))),
    auto_duck_on_voice: Boolean(row.auto_duck_on_voice ?? true),
    tracks: normalizeTracks(row.tracks),
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapPlanExercise(row: Record<string, unknown>): TrainingPlanExercise {
  const rawNotes = row.notes ? String(row.notes) : null;
  const fallback = extractWeightFromNoteFallback(rawNotes);
  const directWeight =
    row.target_weight_kg != null && row.target_weight_kg !== ''
      ? Number(row.target_weight_kg)
      : null;

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    plan_id: String(row.plan_id),
    exercise_key: String(row.exercise_key),
    exercise_name: String(row.exercise_name ?? ''),
    muscle_group: (String(row.muscle_group ?? 'full_body') as MuscleGroup) || 'full_body',
    equipment: (String(row.equipment ?? 'machine') as EquipmentType) || 'machine',
    tracking_type: (String(row.tracking_type ?? 'weight_reps') as ExerciseTrackingType) || 'weight_reps',
    sort_order: Number(row.sort_order ?? 0),
    target_sets: Math.max(1, Number(row.target_sets ?? 3)),
    target_weight_kg:
      directWeight != null && Number.isFinite(directWeight) ? directWeight : fallback.weightKg,
    target_reps_min: row.target_reps_min != null ? Number(row.target_reps_min) : null,
    target_reps_max: row.target_reps_max != null ? Number(row.target_reps_max) : null,
    target_duration_seconds:
      row.target_duration_seconds != null ? Number(row.target_duration_seconds) : null,
    rest_seconds: Math.max(10, Number(row.rest_seconds ?? 90)),
    notes: fallback.cleanNotes,
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapSession(row: Record<string, unknown>): WorkoutSession {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    plan_id: row.plan_id ? String(row.plan_id) : null,
    plan_title: String(row.plan_title ?? ''),
    session_date: String(row.session_date),
    started_at: String(row.started_at),
    finished_at: String(row.finished_at),
    duration_minutes: Math.max(1, Number(row.duration_minutes ?? 45)),
    location: (String(row.location ?? 'gym') as TrainingLocation) || 'gym',
    met_value: Number(row.met_value ?? 5.0),
    calories_burned_kcal: Math.max(0, Number(row.calories_burned_kcal ?? 0)),
    total_sets: Math.max(0, Number(row.total_sets ?? 0)),
    total_reps: Math.max(0, Number(row.total_reps ?? 0)),
    total_volume_kg: Math.max(0, Number(row.total_volume_kg ?? 0)),
    feeling_rating: row.feeling_rating != null ? Number(row.feeling_rating) : null,
    notes: row.notes ? String(row.notes) : null,
    calendar_event_id: row.calendar_event_id ? String(row.calendar_event_id) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapSetLog(row: Record<string, unknown>): WorkoutSetLog {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    session_id: String(row.session_id),
    exercise_key: String(row.exercise_key),
    exercise_name: String(row.exercise_name ?? ''),
    muscle_group: (String(row.muscle_group ?? 'full_body') as MuscleGroup) || 'full_body',
    set_number: Math.max(1, Number(row.set_number ?? 1)),
    weight_kg: row.weight_kg != null ? Number(row.weight_kg) : null,
    reps: row.reps != null ? Number(row.reps) : null,
    duration_seconds: row.duration_seconds != null ? Number(row.duration_seconds) : null,
    distance_km: row.distance_km != null ? Number(row.distance_km) : null,
    is_warmup: Boolean(row.is_warmup),
    completed: Boolean(row.completed ?? true),
    logged_via: (String(row.logged_via ?? 'touch') as SetLoggedVia) || 'touch',
    notes: row.notes ? String(row.notes) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

// =============================================================================
// ÜBUNGEN
// =============================================================================
export async function fetchTrainingExercises(userId: string): Promise<TrainingExerciseRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('training_exercises')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => mapExerciseRecord(row as Record<string, unknown>));
}

export async function saveTrainingExercise(
  userId: string,
  payload: NewTrainingExerciseRecord,
  existingId?: string | null,
): Promise<TrainingExerciseRecord> {
  const client = requireClient();

  if (existingId) {
    const { data, error } = await client
      .from('training_exercises')
      .update({ ...payload })
      .eq('id', existingId)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapExerciseRecord(data as Record<string, unknown>);
  }

  if (payload.builtin_key) {
    // Prüfen, ob schon ein Override für diese Basis-Übung existiert
    const { data: existing } = await client
      .from('training_exercises')
      .select('id')
      .eq('user_id', userId)
      .eq('builtin_key', payload.builtin_key)
      .maybeSingle();

    if (existing?.id) {
      const { data, error } = await client
        .from('training_exercises')
        .update({ ...payload })
        .eq('id', existing.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) throw error;
      return mapExerciseRecord(data as Record<string, unknown>);
    }
  }

  const { data, error } = await client
    .from('training_exercises')
    .insert({ ...payload, user_id: userId })
    .select('*')
    .single();
  if (error) throw error;
  return mapExerciseRecord(data as Record<string, unknown>);
}

export async function deleteTrainingExercise(userId: string, exerciseId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('training_exercises')
    .delete()
    .eq('id', exerciseId)
    .eq('user_id', userId);
  if (error) throw error;
}

// =============================================================================
// TRAININGSPLÄNE
// =============================================================================
export async function fetchTrainingPlans(userId: string): Promise<TrainingPlan[]> {
  const client = requireClient();
  const [{ data: plansData, error: plansErr }, { data: exData, error: exErr }] = await Promise.all([
    client
      .from('training_plans')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    client
      .from('training_plan_exercises')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
  ]);

  if (plansErr) throw plansErr;
  if (exErr) throw exErr;

  const exercisesByPlan = new Map<string, TrainingPlanExercise[]>();
  for (const row of exData ?? []) {
    const mapped = mapPlanExercise(row as Record<string, unknown>);
    const list = exercisesByPlan.get(mapped.plan_id) ?? [];
    list.push(mapped);
    exercisesByPlan.set(mapped.plan_id, list);
  }

  return (plansData ?? []).map((raw) => {
    const row = raw as Record<string, unknown>;
    const id = String(row.id);
    return {
      id,
      user_id: String(row.user_id),
      title: String(row.title ?? ''),
      description: row.description ? String(row.description) : null,
      location: (String(row.location ?? 'gym') as TrainingLocation) || 'gym',
      available_equipment: normalizeStringArray(row.available_equipment) as EquipmentType[],
      focus_tag: String(row.focus_tag ?? 'Ganzkörper'),
      scheduled_weekdays: normalizeWeekdays(row.scheduled_weekdays),
      estimated_duration_minutes: Math.max(5, Number(row.estimated_duration_minutes ?? 50)),
      default_met: Number(row.default_met ?? 5.0),
      playlist_id: row.playlist_id ? String(row.playlist_id) : null,
      external_music_url: row.external_music_url ? String(row.external_music_url) : null,
      is_archived: Boolean(row.is_archived),
      sort_order: Number(row.sort_order ?? 0),
      exercises: (exercisesByPlan.get(id) ?? []).sort((a, b) => a.sort_order - b.sort_order),
      created_at: row.created_at ? String(row.created_at) : undefined,
      updated_at: row.updated_at ? String(row.updated_at) : undefined,
    };
  });
}

export async function saveTrainingPlan(
  userId: string,
  planData: NewTrainingPlan,
  existingPlanId?: string | null,
): Promise<TrainingPlan> {
  const client = requireClient();
  const { exercises, ...planFields } = planData;

  let savedPlanRow: Record<string, unknown>;
  if (existingPlanId) {
    const { data, error } = await client
      .from('training_plans')
      .update({ ...planFields })
      .eq('id', existingPlanId)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    savedPlanRow = data as Record<string, unknown>;

    const { error: delErr } = await client
      .from('training_plan_exercises')
      .delete()
      .eq('plan_id', existingPlanId)
      .eq('user_id', userId);
    if (delErr) throw delErr;
  } else {
    const { data, error } = await client
      .from('training_plans')
      .insert({ ...planFields, user_id: userId })
      .select('*')
      .single();
    if (error) throw error;
    savedPlanRow = data as Record<string, unknown>;
  }

  const planId = String(savedPlanRow.id);
  let savedExercises: TrainingPlanExercise[] = [];

  if (exercises.length > 0) {
    const buildRows = (includeWeightColumn: boolean) =>
      exercises.map((ex, idx) => {
        const clampedSets = Math.min(20, Math.max(1, Math.round(ex.target_sets || 3)));
        const clampedRest = Math.min(600, Math.max(10, Math.round(ex.rest_seconds || 90)));
        const clampedRepsMin =
          ex.target_reps_min != null
            ? Math.min(200, Math.max(1, Math.round(ex.target_reps_min)))
            : null;
        const clampedRepsMax =
          ex.target_reps_max != null
            ? Math.min(200, Math.max(1, Math.round(ex.target_reps_max)))
            : null;
        const clampedDuration =
          ex.target_duration_seconds != null
            ? Math.min(7200, Math.max(5, Math.round(ex.target_duration_seconds)))
            : null;
        const clampedWeight =
          ex.target_weight_kg != null && Number.isFinite(ex.target_weight_kg)
            ? Math.min(1000, Math.max(0, Math.round(ex.target_weight_kg * 100) / 100))
            : null;

        const baseRow = {
          user_id: userId,
          plan_id: planId,
          exercise_key: ex.exercise_key,
          exercise_name: ex.exercise_name,
          muscle_group: ex.muscle_group,
          equipment: ex.equipment,
          tracking_type: ex.tracking_type,
          sort_order: idx,
          target_sets: clampedSets,
          target_reps_min: clampedRepsMin,
          target_reps_max: clampedRepsMax,
          target_duration_seconds: clampedDuration,
          rest_seconds: clampedRest,
          notes: includeWeightColumn
            ? ex.notes?.trim() || null
            : encodeWeightIntoNoteFallback(ex.notes, clampedWeight),
        };

        return includeWeightColumn
          ? { ...baseRow, target_weight_kg: clampedWeight }
          : baseRow;
      });

    let insertedEx: unknown[] | null = null;
    const firstTry = await client
      .from('training_plan_exercises')
      .insert(buildRows(true))
      .select('*');

    if (firstTry.error && isMissingTargetWeightColumnError(firstTry.error)) {
      // Abwärtskompatibler Fallback: falls 008 schon ohne target_weight_kg ausgeführt wurde,
      // speichern wir das Zielgewicht nahtlos mit in notes (keine neue Migration nötig!).
      const fallbackTry = await client
        .from('training_plan_exercises')
        .insert(buildRows(false))
        .select('*');
      if (fallbackTry.error) throw fallbackTry.error;
      insertedEx = fallbackTry.data;
    } else if (firstTry.error) {
      throw firstTry.error;
    } else {
      insertedEx = firstTry.data;
    }

    savedExercises = (insertedEx ?? [])
      .map((r) => mapPlanExercise(r as Record<string, unknown>))
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  return {
    id: planId,
    user_id: String(savedPlanRow.user_id),
    title: String(savedPlanRow.title ?? ''),
    description: savedPlanRow.description ? String(savedPlanRow.description) : null,
    location: (String(savedPlanRow.location ?? 'gym') as TrainingLocation) || 'gym',
    available_equipment: normalizeStringArray(savedPlanRow.available_equipment) as EquipmentType[],
    focus_tag: String(savedPlanRow.focus_tag ?? 'Ganzkörper'),
    scheduled_weekdays: normalizeWeekdays(savedPlanRow.scheduled_weekdays),
    estimated_duration_minutes: Math.max(5, Number(savedPlanRow.estimated_duration_minutes ?? 50)),
    default_met: Number(savedPlanRow.default_met ?? 5.0),
    playlist_id: savedPlanRow.playlist_id ? String(savedPlanRow.playlist_id) : null,
    external_music_url: savedPlanRow.external_music_url
      ? String(savedPlanRow.external_music_url)
      : null,
    is_archived: Boolean(savedPlanRow.is_archived),
    sort_order: Number(savedPlanRow.sort_order ?? 0),
    exercises: savedExercises,
    created_at: savedPlanRow.created_at ? String(savedPlanRow.created_at) : undefined,
    updated_at: savedPlanRow.updated_at ? String(savedPlanRow.updated_at) : undefined,
  };
}

export async function deleteTrainingPlan(userId: string, planId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('training_plans')
    .delete()
    .eq('id', planId)
    .eq('user_id', userId);
  if (error) throw error;
}

// =============================================================================
// WORKOUT-SESSIONS & SATZ-LOGS
// =============================================================================
export async function fetchWorkoutSessions(userId: string): Promise<WorkoutSession[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('workout_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('session_date', { ascending: false })
    .order('finished_at', { ascending: false })
    .limit(180);
  if (error) throw error;
  return (data ?? []).map((r) => mapSession(r as Record<string, unknown>));
}

export async function fetchWorkoutSetLogs(userId: string): Promise<WorkoutSetLog[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('workout_set_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw error;
  return (data ?? []).map((r) => mapSetLog(r as Record<string, unknown>));
}

export async function createWorkoutSessionWithSets(
  userId: string,
  sessionData: NewWorkoutSession,
  sets: NewWorkoutSetLog[],
): Promise<{ session: WorkoutSession; setLogs: WorkoutSetLog[] }> {
  const client = requireClient();
  const { data: sessionRow, error: sessErr } = await client
    .from('workout_sessions')
    .insert({ ...sessionData, user_id: userId })
    .select('*')
    .single();
  if (sessErr) throw sessErr;

  const session = mapSession(sessionRow as Record<string, unknown>);
  let setLogs: WorkoutSetLog[] = [];

  if (sets.length > 0) {
    const payload = sets.map((s) => ({
      ...s,
      user_id: userId,
      session_id: session.id,
    }));
    const { data: logsData, error: logsErr } = await client
      .from('workout_set_logs')
      .insert(payload)
      .select('*');
    if (logsErr) throw logsErr;
    setLogs = (logsData ?? []).map((r) => mapSetLog(r as Record<string, unknown>));
  }

  return { session, setLogs };
}

export async function deleteWorkoutSession(userId: string, sessionId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('workout_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', userId);
  if (error) throw error;
}

// =============================================================================
// TRAININGS-PLAYLISTS
// =============================================================================
export async function fetchWorkoutPlaylists(userId: string): Promise<WorkoutPlaylist[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('workout_playlists')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => mapPlaylist(r as Record<string, unknown>));
}

export async function saveWorkoutPlaylist(
  userId: string,
  playlistData: NewWorkoutPlaylist,
  existingId?: string | null,
): Promise<WorkoutPlaylist> {
  const client = requireClient();

  if (existingId) {
    const { data, error } = await client
      .from('workout_playlists')
      .update({ ...playlistData })
      .eq('id', existingId)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapPlaylist(data as Record<string, unknown>);
  }

  const { data, error } = await client
    .from('workout_playlists')
    .insert({ ...playlistData, user_id: userId })
    .select('*')
    .single();
  if (error) throw error;
  return mapPlaylist(data as Record<string, unknown>);
}

export async function deleteWorkoutPlaylist(userId: string, playlistId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('workout_playlists')
    .delete()
    .eq('id', playlistId)
    .eq('user_id', userId);
  if (error) throw error;
}
