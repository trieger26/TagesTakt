import { DEFAULT_FEATURE_SETTINGS, FEATURE_PRESETS } from './featureSettings';
import { buildStarterTrainingPlans } from './exerciseLibrary';
import { buildStarterRecipes } from './foodTrends';
import { getLocalDateKey } from './healthApi';
import { addDaysToDateKey } from './schedule';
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

export const DEMO_USER_ID = 'demo-user-local';

export interface DemoAppState {
  profile: HealthProfile;
  measurements: BodyMeasurement[];
  todayCheckin: DailyCheckin;
  photos: ProgressPhoto[];
  motivationLinks: MotivationLink[];
  calendarEvents: CalendarEvent[];
  routines: Routine[];
  routineCompletions: RoutineCompletion[];
  nutritionPreferences: NutritionPreferences;
  recipes: Recipe[];
  trendFeedback: TrendFeedback[];
  mealPlanEntries: MealPlanEntry[];
  foodLogEntries: FoodLogEntry[];
  shoppingListItems: ShoppingListItem[];
  storeWeeklyDeals: StoreWeeklyDeal[];
  trainingExercises: TrainingExerciseRecord[];
  trainingPlans: TrainingPlan[];
  workoutSessions: WorkoutSession[];
  workoutSetLogs: WorkoutSetLog[];
  workoutPlaylists: WorkoutPlaylist[];
}

function isoDateOffset(daysOffset: number, hour = 7, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createDemoAppState(): DemoAppState {
  const todayKey = getLocalDateKey();
  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  const compactPreset =
    FEATURE_PRESETS.find((p) => p.id === 'fitness_nutrition')?.settings ??
    DEFAULT_FEATURE_SETTINGS;

  const profile: HealthProfile = {
    user_id: DEMO_USER_ID,
    display_name: 'Alex',
    biological_sex: 'male',
    birth_date: '1993-05-14',
    height_cm: 180,
    start_weight_kg: 91.5,
    target_weight_kg: 80.0,
    activity_level: 'sedentary',
    bmr_formula: 'mifflin_st_jeor',
    daily_deficit_kcal: 500,
    protein_g_per_kg: 1.8,
    fat_g_per_kg: 0.85,
    personal_why:
      'Wieder leichter und fitter fühlen, ohne komplizierte Verbote – Schritt für Schritt in den Alltag integriert.',
    motivation_theme: 'calm_science',
    feature_settings: {
      ...compactPreset,
      overview_renpho: false,
      overview_coach: false,
    },
    onboarding_completed: true,
  };

  // 14 realistische Waagen-Messungen über die letzten 3 Wochen (neueste zuerst!)
  const weightSeries = [
    { offset: 0, w: 87.4, bf: 22.8, mm: 64.1, water: 56.4, vf: 9 },
    { offset: -1, w: 87.7, bf: 23.0, mm: 64.0, water: 56.2, vf: 9 },
    { offset: -3, w: 87.9, bf: 23.1, mm: 63.9, water: 56.1, vf: 9 },
    { offset: -5, w: 88.3, bf: 23.3, mm: 63.9, water: 55.9, vf: 10 },
    { offset: -7, w: 88.5, bf: 23.4, mm: 63.8, water: 55.8, vf: 10 },
    { offset: -9, w: 89.0, bf: 23.7, mm: 63.7, water: 55.6, vf: 10 },
    { offset: -12, w: 89.4, bf: 23.9, mm: 63.7, water: 55.5, vf: 10 },
    { offset: -15, w: 90.1, bf: 24.3, mm: 63.6, water: 55.2, vf: 11 },
    { offset: -18, w: 90.7, bf: 24.6, mm: 63.6, water: 55.0, vf: 11 },
    { offset: -21, w: 91.5, bf: 25.0, mm: 63.5, water: 54.8, vf: 11 },
  ];

  const measurements: BodyMeasurement[] = weightSeries.map((pt, idx) => {
    const bmi = Number((pt.w / (1.8 * 1.8)).toFixed(1));
    const ffm = Number((pt.w * (1 - pt.bf / 100)).toFixed(1));
    return {
      id: `demo-m-${idx + 1}`,
      user_id: DEMO_USER_ID,
      measured_at: isoDateOffset(pt.offset, 7, 15),
      source: idx === 0 ? 'voice' : 'renpho_csv',
      weight_kg: pt.w,
      bmi,
      body_fat_pct: pt.bf,
      fat_free_mass_kg: ffm,
      subcutaneous_fat_pct: Number((pt.bf * 0.86).toFixed(1)),
      visceral_fat: pt.vf,
      body_water_pct: pt.water,
      skeletal_muscle_pct: Number(((pt.mm / pt.w) * 76).toFixed(1)),
      muscle_mass_kg: pt.mm,
      bone_mass_kg: 3.4,
      protein_pct: 17.6,
      bmr_kcal: 1845,
      metabolic_age: 31,
      notes: idx === 0 ? 'Morgens vor dem Frühstück' : null,
      raw_data: null,
    };
  });

  const todayCheckin: DailyCheckin = {
    user_id: DEMO_USER_ID,
    checkin_date: todayKey,
    water_ml: 1500,
    sleep_quality: 'good',
    mood_level: 'high',
  };

  // Phase 2: Beispiel-Termine & Routinen
  const calendarEvents: CalendarEvent[] = [
    {
      id: 'demo-ev-1',
      user_id: DEMO_USER_ID,
      title: 'Gym Ganzkörper-Training',
      category: 'sport',
      event_date: todayKey,
      start_time: '18:00',
      end_time: '18:50',
      duration_minutes: 50,
      recurrence_type: 'weekly',
      recurrence_weekdays: [1, 3, 5],
      recurrence_end_date: null,
      excluded_dates: [],
      completed_dates: [addDaysToDateKey(todayKey, -2), addDaysToDateKey(todayKey, -4)],
      sport_activity_id: 'strength_training',
      met_value: 5.0,
      calories_override: null,
      notes: 'Aufwärmen nicht vergessen',
      sync_to_google: false,
      google_event_id: null,
      google_calendar_id: 'primary',
      last_synced_at: null,
    },
    {
      id: 'demo-ev-2',
      user_id: DEMO_USER_ID,
      title: 'Wocheneinkauf (Lidl & Penny)',
      category: 'nutrition',
      event_date: tomorrowKey,
      start_time: '17:30',
      end_time: '18:15',
      duration_minutes: 45,
      recurrence_type: 'once',
      recurrence_weekdays: [],
      recurrence_end_date: null,
      excluded_dates: [],
      completed_dates: [],
      sport_activity_id: null,
      met_value: null,
      calories_override: null,
      notes: 'Einkaufsliste aus dem Wochenplan abhaken',
      sync_to_google: false,
      google_event_id: null,
      google_calendar_id: 'primary',
      last_synced_at: null,
    },
  ];

  const routines: Routine[] = [
    {
      id: 'demo-rt-1',
      user_id: DEMO_USER_ID,
      title: '10 Min. Dehnen & Mobilität',
      time_block: 'morning',
      preferred_time: '07:30',
      duration_minutes: 10,
      recurrence_type: 'daily',
      recurrence_weekdays: [],
      start_date: addDaysToDateKey(todayKey, -14),
      notes: 'Schultern, Hüfte & Rücken kurz lockern',
      is_active: true,
      sort_order: 1,
    },
    {
      id: 'demo-rt-2',
      user_id: DEMO_USER_ID,
      title: '8.000 Schritte im Alltag',
      time_block: 'flexible',
      preferred_time: null,
      duration_minutes: 30,
      recurrence_type: 'daily',
      recurrence_weekdays: [],
      start_date: addDaysToDateKey(todayKey, -14),
      notes: 'Kurzer Spaziergang nach dem Mittagessen',
      is_active: true,
      sort_order: 2,
    },
    {
      id: 'demo-rt-3',
      user_id: DEMO_USER_ID,
      title: '20 Liegestütze',
      time_block: 'evening',
      preferred_time: '19:30',
      duration_minutes: 5,
      recurrence_type: 'weekly',
      recurrence_weekdays: [1, 2, 3, 4, 5],
      start_date: addDaysToDateKey(todayKey, -14),
      notes: null,
      is_active: true,
      sort_order: 3,
    },
  ];

  const routineCompletions: RoutineCompletion[] = [
    { id: 'demo-rc-1', user_id: DEMO_USER_ID, routine_id: 'demo-rt-1', completed_date: todayKey },
    { id: 'demo-rc-2', user_id: DEMO_USER_ID, routine_id: 'demo-rt-1', completed_date: addDaysToDateKey(todayKey, -1) },
    { id: 'demo-rc-3', user_id: DEMO_USER_ID, routine_id: 'demo-rt-1', completed_date: addDaysToDateKey(todayKey, -2) },
    { id: 'demo-rc-4', user_id: DEMO_USER_ID, routine_id: 'demo-rt-1', completed_date: addDaysToDateKey(todayKey, -3) },
    { id: 'demo-rc-5', user_id: DEMO_USER_ID, routine_id: 'demo-rt-2', completed_date: addDaysToDateKey(todayKey, -1) },
    { id: 'demo-rc-6', user_id: DEMO_USER_ID, routine_id: 'demo-rt-2', completed_date: addDaysToDateKey(todayKey, -2) },
  ];

  // Phase 3 & 3.5: Ernährungsprofil, Kochbuch, Wochenplan, Gegessen, Einkauf & Deals
  const nutritionPreferences: NutritionPreferences = {
    user_id: DEMO_USER_ID,
    diet_style: 'high_protein',
    liked_foods: ['Hähnchen', 'Skyr', 'Haferflocken', 'Beeren', 'Reis', 'Brokkoli'],
    disliked_foods: ['Oliven', 'Rosenkohl'],
    guilty_pleasures: ['Pizza', 'Döner', 'Käsekuchen'],
    guilty_pleasure_note: 'Am Wochenende bewusst einplanen statt verbieten',
    preferred_stores: ['Penny', 'Aldi', 'Rewe', 'Lidl'],
    max_stores_preference: 2,
    onboarding_completed: true,
  };

  const recipes: Recipe[] = buildStarterRecipes().map((r, idx) => ({
    ...r,
    id: `demo-recipe-${idx + 1}`,
    user_id: DEMO_USER_ID,
  }));

  const mealPlanEntries: MealPlanEntry[] = [
    {
      id: 'demo-mp-1',
      user_id: DEMO_USER_ID,
      plan_date: todayKey,
      meal_slot: 'breakfast',
      recipe_id: recipes[0]?.id ?? null,
      title: recipes[0]?.title ?? 'Protein-Skyr-Bowl',
      servings: 1,
      calories_kcal: recipes[0]?.calories_kcal ?? 390,
      protein_g: recipes[0]?.protein_g ?? 34,
      carbs_g: recipes[0]?.carbs_g ?? 44,
      fat_g: recipes[0]?.fat_g ?? 7,
      is_consumed: true,
      is_guilty_pleasure: false,
      notes: null,
    },
    {
      id: 'demo-mp-2',
      user_id: DEMO_USER_ID,
      plan_date: todayKey,
      meal_slot: 'lunch',
      recipe_id: recipes[1]?.id ?? null,
      title: recipes[1]?.title ?? 'Hähnchen-Gemüse-Pfanne mit Basmatireis',
      servings: 1,
      calories_kcal: recipes[1]?.calories_kcal ?? 530,
      protein_g: recipes[1]?.protein_g ?? 49,
      carbs_g: recipes[1]?.carbs_g ?? 55,
      fat_g: recipes[1]?.fat_g ?? 11,
      is_consumed: true,
      is_guilty_pleasure: false,
      notes: null,
    },
    {
      id: 'demo-mp-3',
      user_id: DEMO_USER_ID,
      plan_date: todayKey,
      meal_slot: 'dinner',
      recipe_id: recipes[2]?.id ?? null,
      title: recipes[2]?.title ?? 'Schoko-Quark-Mousse (Diät-Nachtisch)',
      servings: 1,
      calories_kcal: recipes[2]?.calories_kcal ?? 245,
      protein_g: recipes[2]?.protein_g ?? 31,
      carbs_g: recipes[2]?.carbs_g ?? 18,
      fat_g: recipes[2]?.fat_g ?? 4,
      is_consumed: false,
      is_guilty_pleasure: false,
      notes: 'Abends nach dem Training',
    },
  ];

  const foodLogEntries: FoodLogEntry[] = [
    {
      id: 'demo-fl-1',
      user_id: DEMO_USER_ID,
      log_date: todayKey,
      meal_slot: 'breakfast',
      title: mealPlanEntries[0].title,
      servings: 1,
      calories_kcal: mealPlanEntries[0].calories_kcal,
      protein_g: mealPlanEntries[0].protein_g,
      carbs_g: mealPlanEntries[0].carbs_g,
      fat_g: mealPlanEntries[0].fat_g,
      source: 'planned',
      occasion: 'regular',
      meal_plan_entry_id: mealPlanEntries[0].id,
      recipe_id: mealPlanEntries[0].recipe_id,
      image_path: null,
      notes: null,
      logged_at: isoDateOffset(0, 8, 10),
    },
    {
      id: 'demo-fl-2',
      user_id: DEMO_USER_ID,
      log_date: todayKey,
      meal_slot: 'lunch',
      title: mealPlanEntries[1].title,
      servings: 1,
      calories_kcal: mealPlanEntries[1].calories_kcal,
      protein_g: mealPlanEntries[1].protein_g,
      carbs_g: mealPlanEntries[1].carbs_g,
      fat_g: mealPlanEntries[1].fat_g,
      source: 'planned',
      occasion: 'regular',
      meal_plan_entry_id: mealPlanEntries[1].id,
      recipe_id: mealPlanEntries[1].recipe_id,
      image_path: null,
      notes: null,
      logged_at: isoDateOffset(0, 12, 45),
    },
    {
      id: 'demo-fl-3',
      user_id: DEMO_USER_ID,
      log_date: todayKey,
      meal_slot: 'snack',
      title: 'Cappuccino im Büro',
      servings: 1,
      calories_kcal: 110,
      protein_g: 6,
      carbs_g: 10,
      fat_g: 5,
      source: 'voice',
      occasion: 'spontaneous',
      meal_plan_entry_id: null,
      recipe_id: null,
      image_path: null,
      notes: 'Per Spracheingabe geloggt',
      logged_at: isoDateOffset(0, 15, 0),
    },
  ];

  const shoppingListItems: ShoppingListItem[] = [
    {
      id: 'demo-sh-1',
      user_id: DEMO_USER_ID,
      name: 'Skyr natur',
      amount: 500,
      unit: 'g',
      store: 'Lidl',
      estimated_price_eur: 1.49,
      is_checked: false,
      source_week_start: todayKey,
      recipe_titles: [recipes[0]?.title ?? 'Skyr-Bowl'],
    },
    {
      id: 'demo-sh-2',
      user_id: DEMO_USER_ID,
      name: 'Hähnchenbrustfilet',
      amount: 400,
      unit: 'g',
      store: 'Lidl',
      estimated_price_eur: 4.49,
      is_checked: false,
      source_week_start: todayKey,
      recipe_titles: [recipes[1]?.title ?? 'Hähnchen-Pfanne'],
    },
    {
      id: 'demo-sh-3',
      user_id: DEMO_USER_ID,
      name: 'Brokkoli',
      amount: 500,
      unit: 'g',
      store: 'Penny',
      estimated_price_eur: 1.29,
      is_checked: false,
      source_week_start: todayKey,
      recipe_titles: [recipes[1]?.title ?? 'Hähnchen-Pfanne'],
    },
    {
      id: 'demo-sh-4',
      user_id: DEMO_USER_ID,
      name: 'Magerquark',
      amount: 500,
      unit: 'g',
      store: 'Penny',
      estimated_price_eur: 1.39,
      is_checked: false,
      source_week_start: todayKey,
      recipe_titles: [recipes[2]?.title ?? 'Schoko-Quark-Mousse'],
    },
    {
      id: 'demo-sh-5',
      user_id: DEMO_USER_ID,
      name: 'Tiefkühl-Beerenmix',
      amount: 300,
      unit: 'g',
      store: 'Aldi',
      estimated_price_eur: 2.29,
      is_checked: true,
      source_week_start: todayKey,
      recipe_titles: [recipes[0]?.title ?? 'Skyr-Bowl'],
    },
  ];

  const storeWeeklyDeals: StoreWeeklyDeal[] = [
    {
      id: 'demo-deal-1',
      user_id: DEMO_USER_ID,
      store: 'Lidl',
      item_name: 'Hähnchenbrustfilet',
      price_eur: 3.79,
      regular_price_eur: 4.99,
      unit_label: '400 g',
      valid_until: addDaysToDateKey(todayKey, 4),
    },
    {
      id: 'demo-deal-2',
      user_id: DEMO_USER_ID,
      store: 'Penny',
      item_name: 'Skyr natur',
      price_eur: 1.19,
      regular_price_eur: 1.59,
      unit_label: '500 g',
      valid_until: addDaysToDateKey(todayKey, 4),
    },
    {
      id: 'demo-deal-3',
      user_id: DEMO_USER_ID,
      store: 'Aldi',
      item_name: 'Brokkoli',
      price_eur: 0.99,
      regular_price_eur: 1.49,
      unit_label: '500 g',
      valid_until: addDaysToDateKey(todayKey, 4),
    },
  ];

  // Phase 4: Starter-Trainingspläne, 2 historische Sessions für Tagesvergleich & Kraftkurve
  const starterPlans = buildStarterTrainingPlans();
  const trainingPlans: TrainingPlan[] = starterPlans.map((plan, pIdx) => {
    const planId = `demo-plan-${pIdx + 1}`;
    return {
      ...plan,
      id: planId,
      user_id: DEMO_USER_ID,
      exercises: plan.exercises.map((ex, eIdx) => ({
        ...ex,
        id: `${planId}-ex-${eIdx + 1}`,
        user_id: DEMO_USER_ID,
        plan_id: planId,
        target_weight_kg: ex.target_weight_kg ?? null,
      })),
    };
  });

  const firstPlan = trainingPlans[0];
  const sessionDate1 = addDaysToDateKey(todayKey, -7);
  const sessionDate2 = addDaysToDateKey(todayKey, -3);

  const workoutSessions: WorkoutSession[] = [
    {
      id: 'demo-ws-2',
      user_id: DEMO_USER_ID,
      plan_id: firstPlan?.id ?? null,
      plan_title: firstPlan?.title ?? 'Gym Ganzkörper-Start',
      session_date: sessionDate2,
      started_at: isoDateOffset(-3, 18, 0),
      finished_at: isoDateOffset(-3, 18, 48),
      duration_minutes: 48,
      location: 'gym',
      met_value: 5.0,
      calories_burned_kcal: 280,
      total_sets: 9,
      total_reps: 92,
      total_volume_kg: 5260,
      feeling_rating: 4,
      notes: 'Brustpresse sauber gesteigert',
      calendar_event_id: null,
    },
    {
      id: 'demo-ws-1',
      user_id: DEMO_USER_ID,
      plan_id: firstPlan?.id ?? null,
      plan_title: firstPlan?.title ?? 'Gym Ganzkörper-Start',
      session_date: sessionDate1,
      started_at: isoDateOffset(-7, 18, 0),
      finished_at: isoDateOffset(-7, 18, 45),
      duration_minutes: 45,
      location: 'gym',
      met_value: 5.0,
      calories_burned_kcal: 265,
      total_sets: 9,
      total_reps: 88,
      total_volume_kg: 4890,
      feeling_rating: 4,
      notes: 'Guter Einstieg',
      calendar_event_id: null,
    },
  ];

  const workoutSetLogs: WorkoutSetLog[] = [
    // Ältere Session (-7 Tage)
    {
      id: 'demo-sl-1',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-1',
      exercise_key: 'builtin:chest_press_machine',
      exercise_name: 'Brustpresse (Gerät)',
      muscle_group: 'chest',
      set_number: 1,
      weight_kg: 50,
      reps: 10,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'touch',
      notes: null,
    },
    {
      id: 'demo-sl-2',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-1',
      exercise_key: 'builtin:chest_press_machine',
      exercise_name: 'Brustpresse (Gerät)',
      muscle_group: 'chest',
      set_number: 2,
      weight_kg: 50,
      reps: 10,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'touch',
      notes: null,
    },
    {
      id: 'demo-sl-3',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-1',
      exercise_key: 'builtin:lat_pulldown',
      exercise_name: 'Latzug zur Brust',
      muscle_group: 'back',
      set_number: 1,
      weight_kg: 45,
      reps: 10,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'touch',
      notes: null,
    },
    // Neuere Session (-3 Tage -> wird im Live-Workout direkt als "Letztes Mal" angezeigt!)
    {
      id: 'demo-sl-4',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-2',
      exercise_key: 'builtin:chest_press_machine',
      exercise_name: 'Brustpresse (Gerät)',
      muscle_group: 'chest',
      set_number: 1,
      weight_kg: 55,
      reps: 10,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'voice_count',
      notes: null,
    },
    {
      id: 'demo-sl-5',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-2',
      exercise_key: 'builtin:chest_press_machine',
      exercise_name: 'Brustpresse (Gerät)',
      muscle_group: 'chest',
      set_number: 2,
      weight_kg: 55,
      reps: 10,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'voice_count',
      notes: null,
    },
    {
      id: 'demo-sl-6',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-2',
      exercise_key: 'builtin:lat_pulldown',
      exercise_name: 'Latzug zur Brust',
      muscle_group: 'back',
      set_number: 1,
      weight_kg: 50,
      reps: 10,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'touch',
      notes: null,
    },
    {
      id: 'demo-sl-7',
      user_id: DEMO_USER_ID,
      session_id: 'demo-ws-2',
      exercise_key: 'builtin:leg_press',
      exercise_name: 'Beinpresse',
      muscle_group: 'legs',
      set_number: 1,
      weight_kg: 100,
      reps: 12,
      duration_seconds: null,
      distance_km: null,
      is_warmup: false,
      completed: true,
      logged_via: 'touch',
      notes: null,
    },
  ];

  const workoutPlaylists: WorkoutPlaylist[] = [
    {
      id: 'demo-pl-1',
      user_id: DEMO_USER_ID,
      name: 'Gym Fokus-Mix (Demo)',
      description: 'Beispiel-Playlist mit eigener Song-Lautstärke & Auto-Ducking',
      external_url: null,
      master_volume: 80,
      auto_duck_on_voice: true,
      tracks: [],
    },
  ];

  const motivationLinks: MotivationLink[] = [
    {
      id: 'demo-link-1',
      user_id: DEMO_USER_ID,
      title: 'Sascha Huber (Home & Fitness)',
      creator_name: 'Sascha Huber',
      url: 'https://www.youtube.com/@SaschaHuber',
      platform: 'youtube',
      category: 'workout',
      why_it_motivates: 'Klare Technik-Tipps und ehrliche Motivation ohne Schnickschnack',
      thumbnail_url: null,
      is_pinned: true,
    },
  ];

  return {
    profile,
    measurements,
    todayCheckin,
    photos: [],
    motivationLinks,
    calendarEvents,
    routines,
    routineCompletions,
    nutritionPreferences,
    recipes,
    trendFeedback: [],
    mealPlanEntries,
    foodLogEntries,
    shoppingListItems,
    storeWeeklyDeals,
    trainingExercises: [],
    trainingPlans,
    workoutSessions,
    workoutSetLogs,
    workoutPlaylists,
  };
}
