import { supabase } from './supabase';
import {
  normalizeFeatureSettings,
  readLocalFeatureSettings,
  saveLocalFeatureSettings,
} from './featureSettings';
import type {
  BodyMeasurement,
  DailyCheckin,
  HealthProfile,
  NewBodyMeasurement,
} from '../types/health';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase ist noch nicht konfiguriert.');
  }
  return supabase;
}

function isMissingFeatureSettingsColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const msg = 'message' in error ? String((error as { message?: unknown }).message ?? '') : '';
  const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  return (
    msg.includes('feature_settings') &&
    (msg.includes('schema cache') ||
      msg.includes('does not exist') ||
      msg.includes('Could not find') ||
      code === 'PGRST204' ||
      code === '42703')
  );
}

function hydrateProfileRow(data: Record<string, unknown>, userId: string): HealthProfile {
  const hasRemoteSettings =
    data.feature_settings != null &&
    typeof data.feature_settings === 'object' &&
    Object.keys(data.feature_settings as Record<string, unknown>).length > 0;

  const featureSettings = hasRemoteSettings
    ? normalizeFeatureSettings(data.feature_settings as Record<string, unknown>)
    : readLocalFeatureSettings(userId) ?? normalizeFeatureSettings(undefined);

  if (hasRemoteSettings) {
    saveLocalFeatureSettings(userId, featureSettings);
  }

  return {
    ...data,
    height_cm: Number(data.height_cm),
    start_weight_kg: Number(data.start_weight_kg),
    target_weight_kg: Number(data.target_weight_kg),
    daily_deficit_kcal: Number(data.daily_deficit_kcal),
    protein_g_per_kg: Number(data.protein_g_per_kg),
    fat_g_per_kg: Number(data.fat_g_per_kg),
    feature_settings: featureSettings,
  } as HealthProfile;
}

export async function fetchHealthProfile(userId: string): Promise<HealthProfile | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('health_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return hydrateProfileRow(data as Record<string, unknown>, userId);
}

export async function upsertHealthProfile(profile: HealthProfile): Promise<HealthProfile> {
  const client = requireClient();
  const normalizedFeatureSettings = normalizeFeatureSettings(profile.feature_settings);
  saveLocalFeatureSettings(profile.user_id, normalizedFeatureSettings);

  const payload: HealthProfile = {
    ...profile,
    feature_settings: normalizedFeatureSettings,
  };

  const { data, error } = await client
    .from('health_profiles')
    .upsert(payload, { onConflict: 'user_id' })
    .select('*')
    .single();

  if (error) {
    if (isMissingFeatureSettingsColumnError(error)) {
      const { feature_settings: _ignored, ...fallbackPayload } = payload;
      const fallbackRes = await client
        .from('health_profiles')
        .upsert(fallbackPayload, { onConflict: 'user_id' })
        .select('*')
        .single();

      if (fallbackRes.error) throw fallbackRes.error;
      return {
        ...hydrateProfileRow(fallbackRes.data as Record<string, unknown>, profile.user_id),
        feature_settings: normalizedFeatureSettings,
      };
    }
    throw error;
  }

  return {
    ...hydrateProfileRow(data as Record<string, unknown>, profile.user_id),
    feature_settings: normalizedFeatureSettings,
  };
}

function normalizeMeasurementRow(row: Record<string, unknown>): BodyMeasurement {
  const toNum = (v: unknown): number | null => (v == null ? null : Number(v));
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    measured_at: String(row.measured_at),
    source: row.source as BodyMeasurement['source'],
    weight_kg: Number(row.weight_kg),
    bmi: toNum(row.bmi),
    body_fat_pct: toNum(row.body_fat_pct),
    fat_free_mass_kg: toNum(row.fat_free_mass_kg),
    subcutaneous_fat_pct: toNum(row.subcutaneous_fat_pct),
    visceral_fat: toNum(row.visceral_fat),
    body_water_pct: toNum(row.body_water_pct),
    skeletal_muscle_pct: toNum(row.skeletal_muscle_pct),
    muscle_mass_kg: toNum(row.muscle_mass_kg),
    bone_mass_kg: toNum(row.bone_mass_kg),
    protein_pct: toNum(row.protein_pct),
    bmr_kcal: toNum(row.bmr_kcal),
    metabolic_age: toNum(row.metabolic_age),
    notes: row.notes != null ? String(row.notes) : null,
    raw_data: (row.raw_data as BodyMeasurement['raw_data']) ?? null,
    created_at: row.created_at != null ? String(row.created_at) : undefined,
  };
}

export async function fetchMeasurements(userId: string): Promise<BodyMeasurement[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('body_measurements')
    .select('*')
    .eq('user_id', userId)
    .order('measured_at', { ascending: false })
    .limit(1000);

  if (error) throw error;
  return (data ?? []).map((row) => normalizeMeasurementRow(row as Record<string, unknown>));
}

export async function addMeasurement(
  userId: string,
  measurement: NewBodyMeasurement,
): Promise<BodyMeasurement> {
  const client = requireClient();
  const { data, error } = await client
    .from('body_measurements')
    .upsert(
      {
        ...measurement,
        user_id: userId,
      },
      { onConflict: 'user_id,measured_at' },
    )
    .select('*')
    .single();

  if (error) throw error;
  return normalizeMeasurementRow(data as Record<string, unknown>);
}

export async function importRenphoMeasurements(
  userId: string,
  measurements: NewBodyMeasurement[],
): Promise<{ importedCount: number }> {
  if (measurements.length === 0) return { importedCount: 0 };
  const client = requireClient();

  const CHUNK_SIZE = 200;
  let importedCount = 0;

  for (let i = 0; i < measurements.length; i += CHUNK_SIZE) {
    const chunk = measurements.slice(i, i + CHUNK_SIZE).map((m) => ({
      ...m,
      user_id: userId,
    }));

    const { data, error } = await client
      .from('body_measurements')
      .upsert(chunk, {
        onConflict: 'user_id,measured_at',
        ignoreDuplicates: true,
      })
      .select('id');

    if (error) throw error;
    importedCount += data?.length ?? 0;
  }

  return { importedCount };
}

export async function deleteMeasurement(userId: string, id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('body_measurements')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export async function fetchTodayCheckin(
  userId: string,
  dateKey: string = getLocalDateKey(),
): Promise<DailyCheckin | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('daily_checkins')
    .select('*')
    .eq('user_id', userId)
    .eq('checkin_date', dateKey)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    user_id: String(data.user_id),
    checkin_date: String(data.checkin_date),
    water_ml: Number(data.water_ml ?? 0),
    sleep_quality: (data.sleep_quality as DailyCheckin['sleep_quality']) ?? null,
    mood_level: (data.mood_level as DailyCheckin['mood_level']) ?? null,
    updated_at: data.updated_at ? String(data.updated_at) : undefined,
  };
}

export async function upsertDailyCheckin(checkin: DailyCheckin): Promise<DailyCheckin> {
  const client = requireClient();
  const { data, error } = await client
    .from('daily_checkins')
    .upsert(checkin, { onConflict: 'user_id,checkin_date' })
    .select('*')
    .single();

  if (error) throw error;
  return {
    user_id: String(data.user_id),
    checkin_date: String(data.checkin_date),
    water_ml: Number(data.water_ml ?? 0),
    sleep_quality: (data.sleep_quality as DailyCheckin['sleep_quality']) ?? null,
    mood_level: (data.mood_level as DailyCheckin['mood_level']) ?? null,
    updated_at: data.updated_at ? String(data.updated_at) : undefined,
  };
}
