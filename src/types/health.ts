import type { MotivationThemeId } from './motivation';
import type { FeatureVisibilitySettings } from './featureSettings';

export type BiologicalSex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active';

export type BmrFormula = 'mifflin_st_jeor' | 'katch_mcardle';

export type MeasurementSource = 'manual' | 'renpho_csv' | 'voice';

export interface HealthProfile {
  user_id: string;
  display_name: string;
  biological_sex: BiologicalSex;
  birth_date: string; // YYYY-MM-DD
  height_cm: number;
  start_weight_kg: number;
  target_weight_kg: number;
  activity_level: ActivityLevel;
  bmr_formula: BmrFormula;
  daily_deficit_kcal: number;
  protein_g_per_kg: number;
  fat_g_per_kg: number;
  personal_why?: string | null;
  motivation_theme?: MotivationThemeId;
  feature_settings?: FeatureVisibilitySettings;
  onboarding_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export type SleepQuality = 'short' | 'ok' | 'good';
export type MoodLevel = 'low' | 'ok' | 'high';

export interface DailyCheckin {
  user_id: string;
  checkin_date: string; // YYYY-MM-DD
  water_ml: number;
  sleep_quality: SleepQuality | null;
  mood_level: MoodLevel | null;
  updated_at?: string;
}

export interface NextMilestoneInfo {
  etappeIndex: number;
  nextWeightKg: number;
  remainingKg: number;
  etappeProgressPct: number;
}

export interface WeeklyRealityCheck {
  status: 'need_more_data' | 'on_track' | 'faster' | 'plateau';
  actualWeeklyChangeKg: number | null;
  daysSpan: number;
  summaryText: string;
}

export interface BodyMeasurement {
  id: string;
  user_id: string;
  measured_at: string; // ISO-8601
  source: MeasurementSource;
  weight_kg: number;
  bmi: number | null;
  body_fat_pct: number | null;
  fat_free_mass_kg: number | null;
  subcutaneous_fat_pct: number | null;
  visceral_fat: number | null;
  body_water_pct: number | null;
  skeletal_muscle_pct: number | null;
  muscle_mass_kg: number | null;
  bone_mass_kg: number | null;
  protein_pct: number | null;
  bmr_kcal: number | null;
  metabolic_age: number | null;
  notes: string | null;
  raw_data: Record<string, string | number | null> | null;
  created_at?: string;
}

export type NewBodyMeasurement = Omit<BodyMeasurement, 'id' | 'user_id' | 'created_at'>;

export interface MacroTargets {
  proteinGrams: number;
  proteinKcal: number;
  fatGrams: number;
  fatKcal: number;
  carbsGrams: number;
  carbsKcal: number;
  referenceWeightKg: number;
}

export interface NutritionSummary {
  ageYears: number;
  currentWeightKg: number;
  bmi: number;
  bmiCategory: string;
  bmrKcal: number;
  usedFormula: BmrFormula;
  formulaFallbackToMifflin: boolean;
  palFactor: number;
  restDayTdeeKcal: number;
  requestedDeficitKcal: number;
  effectiveDeficitKcal: number;
  restDayTargetKcal: number;
  safetyFloorKcal: number;
  safetyFloorApplied: boolean;
  macros: MacroTargets;
  remainingKgToTarget: number;
  expectedWeeklyChangeKg: number;
  estimatedWeeksToTarget: number | null;
  estimatedTargetDate: string | null;
}

export interface WeightTrendPoint {
  dateKey: string; // YYYY-MM-DD
  label: string; // DD.MM.
  measuredAt: string;
  weightKg: number;
  trend7dKg: number;
  bodyFatPct: number | null;
  muscleMassKg: number | null;
}

export interface RenphoParseResult {
  measurements: NewBodyMeasurement[];
  skippedRows: number;
  duplicateRowsInFile: number;
  detectedColumns: string[];
  warnings: string[];
}
