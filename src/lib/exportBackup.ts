import type { BodyMeasurement, DailyCheckin, HealthProfile } from '../types/health';
import type { MotivationLink, ProgressPhoto } from '../types/motivation';
import type { CalendarEvent, Routine, RoutineCompletion } from '../types/schedule';
import type {
  FoodLogEntry,
  MealPlanEntry,
  NutritionPreferences,
  Recipe,
  ShoppingListItem,
  StoreWeeklyDeal,
  TrendFeedback,
} from '../types/nutritionPlanner';
import type {
  TrainingExerciseRecord,
  TrainingPlan,
  WorkoutPlaylist,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(payload: {
  profile: HealthProfile;
  measurements: BodyMeasurement[];
  todayCheckin: DailyCheckin | null;
  motivationLinks: MotivationLink[];
  photos: ProgressPhoto[];
  calendarEvents?: CalendarEvent[];
  routines?: Routine[];
  routineCompletions?: RoutineCompletion[];
  nutritionPreferences?: NutritionPreferences | null;
  recipes?: Recipe[];
  trendFeedback?: TrendFeedback[];
  mealPlanEntries?: MealPlanEntry[];
  foodLogEntries?: FoodLogEntry[];
  shoppingListItems?: ShoppingListItem[];
  storeWeeklyDeals?: StoreWeeklyDeal[];
  trainingExercises?: TrainingExerciseRecord[];
  trainingPlans?: TrainingPlan[];
  workoutSessions?: WorkoutSession[];
  workoutSetLogs?: WorkoutSetLog[];
  workoutPlaylists?: WorkoutPlaylist[];
}) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const cleanPayload = {
    exported_at: new Date().toISOString(),
    app: 'TagesTakt – Gesundheitsorganisation',
    profile: payload.profile,
    today_checkin: payload.todayCheckin,
    measurements: payload.measurements,
    motivation_links: payload.motivationLinks.map(({ resolvedThumbnailUrl: _r, ...rest }) => rest),
    progress_photos_metadata: payload.photos.map(({ signedUrl: _s, ...rest }) => rest),
    calendar_events: payload.calendarEvents ?? [],
    routines: payload.routines ?? [],
    routine_completions: payload.routineCompletions ?? [],
    nutrition_preferences: payload.nutritionPreferences ?? null,
    recipes: (payload.recipes ?? []).map(({ signedImageUrl: _s, ...rest }) => rest),
    trend_feedback: payload.trendFeedback ?? [],
    meal_plan_entries: payload.mealPlanEntries ?? [],
    food_log_entries: (payload.foodLogEntries ?? []).map(({ signedImageUrl: _s, ...rest }) => rest),
    shopping_list_items: payload.shoppingListItems ?? [],
    store_weekly_deals: payload.storeWeeklyDeals ?? [],
    training_exercises: payload.trainingExercises ?? [],
    training_plans: payload.trainingPlans ?? [],
    workout_sessions: payload.workoutSessions ?? [],
    workout_set_logs: payload.workoutSetLogs ?? [],
    workout_playlists: payload.workoutPlaylists ?? [],
  };
  triggerDownload(
    `tagestakt-backup-${dateStamp}.json`,
    JSON.stringify(cleanPayload, null, 2),
    'application/json;charset=utf-8',
  );
}

export function downloadMeasurementsCsv(measurements: BodyMeasurement[]) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const headers = [
    'Datum',
    'Quelle',
    'Gewicht_kg',
    'BMI',
    'Koerperfett_pct',
    'Fettfreie_Masse_kg',
    'Muskelmasse_kg',
    'Skelettmuskel_pct',
    'Koerperwasser_pct',
    'Viszeralfett',
    'Subkutanes_Fett_pct',
    'Knochenmasse_kg',
    'Protein_pct',
    'Waagen_BMR_kcal',
    'Metabolisches_Alter',
    'Notiz',
  ];

  const escapeCell = (value: string | number | null | undefined) => {
    if (value == null) return '';
    const str = String(value).replace(/"/g, '""');
    return /[;"\n]/.test(str) ? `"${str}"` : str;
  };

  const rows = measurements.map((m) =>
    [
      m.measured_at,
      m.source,
      m.weight_kg,
      m.bmi,
      m.body_fat_pct,
      m.fat_free_mass_kg,
      m.muscle_mass_kg,
      m.skeletal_muscle_pct,
      m.body_water_pct,
      m.visceral_fat,
      m.subcutaneous_fat_pct,
      m.bone_mass_kg,
      m.protein_pct,
      m.bmr_kcal,
      m.metabolic_age,
      m.notes,
    ]
      .map(escapeCell)
      .join(';'),
  );

  // UTF-8 BOM für sauberes Öffnen in deutschem Excel
  const csvContent = `\uFEFF${[headers.join(';'), ...rows].join('\n')}`;
  triggerDownload(
    `tagestakt-messungen-${dateStamp}.csv`,
    csvContent,
    'text/csv;charset=utf-8',
  );
}
