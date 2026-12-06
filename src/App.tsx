import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  addMeasurement,
  deleteMeasurement,
  fetchHealthProfile,
  fetchMeasurements,
  fetchTodayCheckin,
  getLocalDateKey,
  importRenphoMeasurements,
  upsertDailyCheckin,
  upsertHealthProfile,
} from './lib/healthApi';
import {
  addMotivationLink,
  deleteMotivationLink,
  deleteProgressPhoto,
  fetchMotivationLinks,
  fetchProgressPhotos,
  togglePinMotivationLink,
  updateMotivationLink,
  uploadProgressPhoto,
} from './lib/motivationApi';
import {
  createCalendarEvent,
  createRoutine,
  deleteCalendarEvent,
  deleteRoutine,
  fetchCalendarEvents,
  fetchRoutineCompletions,
  fetchRoutines,
  setRoutineCompletion,
  updateCalendarEvent,
  updateRoutine,
} from './lib/scheduleApi';
import {
  clearAllStoreWeeklyDeals,
  clearCheckedShoppingItems,
  createFoodLogEntry,
  createMealPlanEntry,
  createRecipe,
  createShoppingListItems,
  createStoreWeeklyDeal,
  createStoreWeeklyDealsBatch,
  deleteFoodLogEntry,
  deleteMealPlanEntry,
  deleteRecipe,
  deleteShoppingListItem,
  deleteStoreWeeklyDeal,
  fetchFoodLogEntries,
  fetchMealPlanEntries,
  fetchNutritionPreferences,
  fetchRecipes,
  fetchShoppingListItems,
  fetchStoreWeeklyDeals,
  fetchTrendFeedback,
  isPhase3SchemaMissingError,
  updateMealPlanEntry,
  updateRecipe,
  updateShoppingListItem,
  upsertNutritionPreferences,
  upsertTrendFeedback,
} from './lib/nutritionApi';
import {
  createWorkoutSessionWithSets,
  deleteTrainingExercise,
  deleteTrainingPlan,
  deleteWorkoutPlaylist,
  deleteWorkoutSession,
  fetchTrainingExercises,
  fetchTrainingPlans,
  fetchWorkoutPlaylists,
  fetchWorkoutSessions,
  fetchWorkoutSetLogs,
  isPhase4SchemaMissingError,
  saveTrainingExercise,
  saveTrainingPlan,
  saveWorkoutPlaylist,
} from './lib/trainingApi';
import { summarizeWorkoutSetDrafts } from './lib/training';
import { normalizeFeatureSettings } from './lib/featureSettings';
import { calculateBmi } from './lib/nutrition';
import { fetchRandomImageForLink } from './lib/linkPreviewClient';
import { useTheme } from './hooks/useTheme';
import { useGoogleCalendar } from './hooks/useGoogleCalendar';
import { SupabaseSetupGuide } from './components/SupabaseSetupGuide';
import { AuthScreen } from './components/AuthScreen';
import type { ProfileWizardStep } from './components/OnboardingWizard';
import { Dashboard } from './components/Dashboard';

const OnboardingWizard = lazy(() =>
  import('./components/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard })),
);
const DemoAppShell = lazy(() =>
  import('./components/DemoAppShell').then((m) => ({ default: m.DemoAppShell })),
);
import type {
  BodyMeasurement,
  DailyCheckin,
  HealthProfile,
  NewBodyMeasurement,
} from './types/health';
import type {
  MotivationLink,
  MotivationThemeId,
  NewMotivationLink,
  PhotoPose,
  ProgressPhoto,
} from './types/motivation';
import type {
  CalendarEvent,
  NewCalendarEvent,
  NewRoutine,
  Routine,
  RoutineCompletion,
} from './types/schedule';
import type {
  FoodLogEntry,
  MealPlanEntry,
  NewFoodLogEntry,
  NewMealPlanEntry,
  NewRecipe,
  NewShoppingListItem,
  NewStoreWeeklyDeal,
  NutritionPreferences,
  Recipe,
  RecipeRating,
  ShoppingListItem,
  StoreSplitOption,
  StoreWeeklyDeal,
  TrendFeedback,
  TrendFeedbackStatus,
} from './types/nutritionPlanner';
import type {
  ActiveWorkoutDraft,
  NewTrainingExerciseRecord,
  NewTrainingPlan,
  NewWorkoutPlaylist,
  NewWorkoutSetLog,
  TrainingExerciseRecord,
  TrainingPlan,
  WorkoutPlaylist,
  WorkoutSession,
  WorkoutSetLog,
} from './types/training';
import type { FinishWorkoutSubmission } from './components/LiveWorkoutView';

const LOCAL_MOTIVATION_THEME_KEY = 'tagestakt_motivation_theme';
const LOCAL_ACTIVE_WORKOUT_KEY = 'tagestakt_active_workout_draft';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('demo') === '1' || params.get('demo') === 'true';
    } catch {
      return false;
    }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [profile, setProfile] = useState<HealthProfile | null>(null);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [todayCheckin, setTodayCheckin] = useState<DailyCheckin | null>(null);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [motivationLinks, setMotivationLinks] = useState<MotivationLink[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [routineCompletions, setRoutineCompletions] = useState<RoutineCompletion[]>([]);
  const [scheduleSchemaMissing, setScheduleSchemaMissing] = useState(false);

  // Phase 3: Ernährung, Kochbuch, Trends, Wochenplan & Einkauf
  const [nutritionPreferences, setNutritionPreferences] = useState<NutritionPreferences | null>(
    null,
  );
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [trendFeedback, setTrendFeedback] = useState<TrendFeedback[]>([]);
  const [mealPlanEntries, setMealPlanEntries] = useState<MealPlanEntry[]>([]);
  const [foodLogEntries, setFoodLogEntries] = useState<FoodLogEntry[]>([]);
  const [shoppingListItems, setShoppingListItems] = useState<ShoppingListItem[]>([]);
  const [storeWeeklyDeals, setStoreWeeklyDeals] = useState<StoreWeeklyDeal[]>([]);
  const [nutritionSchemaMissing, setNutritionSchemaMissing] = useState(false);

  // Phase 4: Trainingspläne, Übungen, Live-Workout, Verlauf & Playlists
  const [trainingExercises, setTrainingExercises] = useState<TrainingExerciseRecord[]>([]);
  const [trainingPlans, setTrainingPlans] = useState<TrainingPlan[]>([]);
  const [workoutSessions, setWorkoutSessions] = useState<WorkoutSession[]>([]);
  const [workoutSetLogs, setWorkoutSetLogs] = useState<WorkoutSetLog[]>([]);
  const [workoutPlaylists, setWorkoutPlaylists] = useState<WorkoutPlaylist[]>([]);
  const [trainingSchemaMissing, setTrainingSchemaMissing] = useState(false);
  const [activeWorkoutDraft, setActiveWorkoutDraftState] = useState<ActiveWorkoutDraft | null>(
    () => {
      try {
        const raw = localStorage.getItem(LOCAL_ACTIVE_WORKOUT_KEY);
        return raw ? (JSON.parse(raw) as ActiveWorkoutDraft) : null;
      } catch {
        return null;
      }
    },
  );

  const workoutDraftSaveTimerRef = useRef<number | null>(null);
  const pendingWorkoutDraftRef = useRef<ActiveWorkoutDraft | null | undefined>(undefined);

  const flushWorkoutDraftToStorage = useCallback(() => {
    if (workoutDraftSaveTimerRef.current != null) {
      window.clearTimeout(workoutDraftSaveTimerRef.current);
      workoutDraftSaveTimerRef.current = null;
    }
    if (pendingWorkoutDraftRef.current === undefined) return;
    const toPersist = pendingWorkoutDraftRef.current;
    pendingWorkoutDraftRef.current = undefined;
    try {
      if (toPersist) {
        localStorage.setItem(LOCAL_ACTIVE_WORKOUT_KEY, JSON.stringify(toPersist));
      } else {
        localStorage.removeItem(LOCAL_ACTIVE_WORKOUT_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const setActiveWorkoutDraft = useCallback(
    (next: ActiveWorkoutDraft | null) => {
      setActiveWorkoutDraftState(next);
      pendingWorkoutDraftRef.current = next;
      if (next === null) {
        flushWorkoutDraftToStorage();
        return;
      }
      if (workoutDraftSaveTimerRef.current != null) {
        window.clearTimeout(workoutDraftSaveTimerRef.current);
      }
      workoutDraftSaveTimerRef.current = window.setTimeout(() => {
        flushWorkoutDraftToStorage();
      }, 350);
    },
    [flushWorkoutDraftToStorage],
  );

  // Check-in-DB-Writes bündeln (z. B. 4× schnell auf +250 ml tippen -> 1 statt 4 Netzwerk-Requests)
  const checkinDebounceRef = useRef<number | null>(null);
  const pendingCheckinRef = useRef<DailyCheckin | null>(null);

  const flushPendingCheckin = useCallback(() => {
    if (checkinDebounceRef.current != null) {
      window.clearTimeout(checkinDebounceRef.current);
      checkinDebounceRef.current = null;
    }
    const pending = pendingCheckinRef.current;
    if (!pending) return;
    pendingCheckinRef.current = null;
    void upsertDailyCheckin(pending).catch((err) => {
      console.error('Check-in konnte nicht gespeichert werden:', err);
    });
  }, []);

  useEffect(() => {
    const handleFlushOnLeave = () => {
      flushWorkoutDraftToStorage();
      flushPendingCheckin();
    };
    const handleVisibility = () => {
      if (document.hidden) {
        handleFlushOnLeave();
      }
    };
    window.addEventListener('pagehide', handleFlushOnLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', handleFlushOnLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      handleFlushOnLeave();
    };
  }, [flushWorkoutDraftToStorage, flushPendingCheckin]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getLocalDateKey());
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileEditStep, setProfileEditStep] = useState<ProfileWizardStep>(1);

  const activeFeatureSettings = normalizeFeatureSettings(profile?.feature_settings);
  const googleCalendar = useGoogleCalendar(
    selectedDateKey,
    Boolean(profile?.onboarding_completed) &&
      activeFeatureSettings.tab_schedule &&
      activeFeatureSettings.schedule_google_sync,
  );

  const { acceptExternalAccessToken } = googleCalendar;

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.provider_token) {
        acceptExternalAccessToken(data.session.provider_token, 3500);
      }
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.provider_token) {
        acceptExternalAccessToken(nextSession.provider_token, 3500);
      }
    });

    return () => subscription.unsubscribe();
  }, [acceptExternalAccessToken]);

  const loadUserData = useCallback(async (userId: string) => {
    setDataLoading(true);
    setDataError(null);
    setScheduleSchemaMissing(false);
    setNutritionSchemaMissing(false);
    setTrainingSchemaMissing(false);
    const todayKey = getLocalDateKey();
    try {
      let missingPhase2Schema = false;
      let missingPhase3Schema = false;
      let missingPhase4Schema = false;
      const handlePhase2Error = <T,>(fallback: T) => (err: unknown): T => {
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message?: string }).message ?? '')
            : '';
        if (
          msg.includes('calendar_events') ||
          msg.includes('routines') ||
          msg.includes('does not exist') ||
          msg.includes('Could not find the table')
        ) {
          missingPhase2Schema = true;
        }
        return fallback;
      };
      const handlePhase3Error = <T,>(fallback: T) => (err: unknown): T => {
        if (isPhase3SchemaMissingError(err)) {
          missingPhase3Schema = true;
        }
        return fallback;
      };
      const handlePhase4Error = <T,>(fallback: T) => (err: unknown): T => {
        if (isPhase4SchemaMissingError(err)) {
          missingPhase4Schema = true;
        }
        return fallback;
      };

      // Schritt 1: Profil & schlanke Übersicht-Kerndaten zuerst laden
      const [loadedProfile, loadedMeasurements, loadedCheckin] = await Promise.all([
        fetchHealthProfile(userId),
        fetchMeasurements(userId),
        fetchTodayCheckin(userId, todayKey).catch(() => null),
      ]);

      // Schritt 2: Nur Bereiche laden, die im Profil aktiviert sind (spart Smartphone-Funkmodul & Daten!)
      const fs = normalizeFeatureSettings(loadedProfile?.feature_settings);
      const needPhotos = fs.tab_motivation && fs.motivation_photos;
      const needLinks = fs.overview_coach || (fs.tab_motivation && fs.motivation_links) || fs.tab_training;
      const needEvents = fs.tab_schedule || fs.tab_nutrition || fs.tab_training || fs.overview_calories;
      const needRoutines = (fs.tab_schedule && fs.schedule_routines) || fs.motivation_achievements;
      const needNutritionBase = fs.tab_nutrition;
      const needRecipes = fs.tab_nutrition && (fs.nutrition_cookbook || fs.nutrition_planner || fs.nutrition_shopping || fs.nutrition_trends);
      const needTrends = fs.tab_nutrition && fs.nutrition_trends;
      const needMealPlan = fs.tab_nutrition && (fs.nutrition_planner || fs.nutrition_eaten || fs.nutrition_shopping);
      const needFoodLog = fs.tab_nutrition && fs.nutrition_eaten;
      const needShopping = fs.tab_nutrition && fs.nutrition_shopping;
      const needDeals = fs.tab_nutrition && fs.nutrition_shopping && fs.nutrition_price_optimizer;
      const needTrainingCore = fs.tab_training;
      const needWorkoutSessions = fs.tab_training || fs.motivation_achievements;
      const needPlaylists = fs.tab_training && fs.training_playlists;

      const [
        loadedPhotos,
        loadedLinks,
        loadedEvents,
        loadedRoutines,
        loadedCompletions,
        loadedNutritionPrefs,
        loadedRecipes,
        loadedTrendFeedback,
        loadedMealPlan,
        loadedFoodLog,
        loadedShopping,
        loadedDeals,
        loadedTrainingExercises,
        loadedTrainingPlans,
        loadedWorkoutSessions,
        loadedWorkoutSetLogs,
        loadedWorkoutPlaylists,
      ] = await Promise.all([
        needPhotos ? fetchProgressPhotos(userId).catch(() => [] as ProgressPhoto[]) : Promise.resolve([] as ProgressPhoto[]),
        needLinks ? fetchMotivationLinks(userId).catch(() => [] as MotivationLink[]) : Promise.resolve([] as MotivationLink[]),
        needEvents ? fetchCalendarEvents(userId).catch(handlePhase2Error([] as CalendarEvent[])) : Promise.resolve([] as CalendarEvent[]),
        needRoutines ? fetchRoutines(userId).catch(handlePhase2Error([] as Routine[])) : Promise.resolve([] as Routine[]),
        needRoutines ? fetchRoutineCompletions(userId).catch(handlePhase2Error([] as RoutineCompletion[])) : Promise.resolve([] as RoutineCompletion[]),
        needNutritionBase
          ? fetchNutritionPreferences(userId).catch(handlePhase3Error(null as NutritionPreferences | null))
          : Promise.resolve(null as NutritionPreferences | null),
        needRecipes ? fetchRecipes(userId).catch(handlePhase3Error([] as Recipe[])) : Promise.resolve([] as Recipe[]),
        needTrends ? fetchTrendFeedback(userId).catch(handlePhase3Error([] as TrendFeedback[])) : Promise.resolve([] as TrendFeedback[]),
        needMealPlan ? fetchMealPlanEntries(userId).catch(handlePhase3Error([] as MealPlanEntry[])) : Promise.resolve([] as MealPlanEntry[]),
        needFoodLog ? fetchFoodLogEntries(userId).catch(() => [] as FoodLogEntry[]) : Promise.resolve([] as FoodLogEntry[]),
        needShopping ? fetchShoppingListItems(userId).catch(handlePhase3Error([] as ShoppingListItem[])) : Promise.resolve([] as ShoppingListItem[]),
        needDeals ? fetchStoreWeeklyDeals(userId).catch(handlePhase3Error([] as StoreWeeklyDeal[])) : Promise.resolve([] as StoreWeeklyDeal[]),
        needTrainingCore ? fetchTrainingExercises(userId).catch(handlePhase4Error([] as TrainingExerciseRecord[])) : Promise.resolve([] as TrainingExerciseRecord[]),
        needTrainingCore ? fetchTrainingPlans(userId).catch(handlePhase4Error([] as TrainingPlan[])) : Promise.resolve([] as TrainingPlan[]),
        needWorkoutSessions ? fetchWorkoutSessions(userId).catch(handlePhase4Error([] as WorkoutSession[])) : Promise.resolve([] as WorkoutSession[]),
        needTrainingCore ? fetchWorkoutSetLogs(userId).catch(handlePhase4Error([] as WorkoutSetLog[])) : Promise.resolve([] as WorkoutSetLog[]),
        needPlaylists ? fetchWorkoutPlaylists(userId).catch(handlePhase4Error([] as WorkoutPlaylist[])) : Promise.resolve([] as WorkoutPlaylist[]),
      ]);
      setProfile(loadedProfile);
      setMeasurements(loadedMeasurements);
      setTodayCheckin(
        loadedCheckin ?? {
          user_id: userId,
          checkin_date: todayKey,
          water_ml: 0,
          sleep_quality: null,
          mood_level: null,
        },
      );
      setPhotos(loadedPhotos);
      setMotivationLinks(loadedLinks);
      setCalendarEvents(loadedEvents);
      setRoutines(loadedRoutines);
      setRoutineCompletions(loadedCompletions);
      setScheduleSchemaMissing(missingPhase2Schema);
      setNutritionPreferences(loadedNutritionPrefs);
      setRecipes(loadedRecipes);
      setTrendFeedback(loadedTrendFeedback);
      setMealPlanEntries(loadedMealPlan);
      setFoodLogEntries(loadedFoodLog);
      setShoppingListItems(loadedShopping);
      setStoreWeeklyDeals(loadedDeals);
      setNutritionSchemaMissing(missingPhase3Schema);
      setTrainingExercises(loadedTrainingExercises);
      setTrainingPlans(loadedTrainingPlans);
      setWorkoutSessions(loadedWorkoutSessions);
      setWorkoutSetLogs(loadedWorkoutSetLogs);
      setWorkoutPlaylists(loadedWorkoutPlaylists);
      setTrainingSchemaMissing(missingPhase4Schema);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'Daten konnten nicht geladen werden. Wurde das SQL-Schema in Supabase schon ausgeführt?',
      );
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user.id) {
      void loadUserData(session.user.id);
    } else {
      setProfile(null);
      setMeasurements([]);
      setTodayCheckin(null);
      setPhotos([]);
      setMotivationLinks([]);
      setCalendarEvents([]);
      setRoutines([]);
      setRoutineCompletions([]);
      setScheduleSchemaMissing(false);
      setNutritionPreferences(null);
      setRecipes([]);
      setTrendFeedback([]);
      setMealPlanEntries([]);
      setFoodLogEntries([]);
      setShoppingListItems([]);
      setStoreWeeklyDeals([]);
      setNutritionSchemaMissing(false);
      setTrainingExercises([]);
      setTrainingPlans([]);
      setWorkoutSessions([]);
      setWorkoutSetLogs([]);
      setWorkoutPlaylists([]);
      setTrainingSchemaMissing(false);
      setEditingProfile(false);
    }
  }, [session?.user.id, loadUserData]);

  if (demoMode) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            Lade Demo-Modus...
          </div>
        }
      >
        <DemoAppShell
          theme={theme}
          onToggleTheme={toggleTheme}
          canCreateAccount={isSupabaseConfigured}
          onExitDemo={() => {
            setDemoMode(false);
            if (typeof window !== 'undefined' && window.location.search.includes('demo=')) {
              const url = new URL(window.location.href);
              url.searchParams.delete('demo');
              window.history.replaceState({}, '', url.toString());
            }
          }}
        />
      </Suspense>
    );
  }

  if (!isSupabaseConfigured) {
    return <SupabaseSetupGuide onStartDemo={() => setDemoMode(true)} />;
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Lade TagesTakt...
      </div>
    );
  }

  if (!session) {
    return (
      <AuthScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartDemo={() => setDemoMode(true)}
      />
    );
  }

  const userId = session.user.id;

  if (dataLoading && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Lade deine Gesundheitsdaten...
      </div>
    );
  }

  if (dataError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm dark:border-rose-900/50 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-rose-600 dark:text-rose-400">
            Datenbank noch nicht bereit
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{dataError}</p>
          <p className="mt-2 text-xs text-slate-500">
            Prüfe bitte, ob du <code>supabase/migrations/001_phase1_health_schema.sql</code> im
            Supabase SQL Editor ausgeführt hast.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => void loadUserData(userId)}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Erneut versuchen
            </button>
            <button
              type="button"
              onClick={() => void supabase?.auth.signOut()}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Abmelden
            </button>
          </div>
        </div>
      </div>
    );
  }

  async function handleCompleteOnboarding(
    nextProfile: HealthProfile,
    initialBodyFatPct: number | null,
  ) {
    const prevFeaturesJson = JSON.stringify(normalizeFeatureSettings(profile?.feature_settings));
    const nextFeaturesJson = JSON.stringify(normalizeFeatureSettings(nextProfile.feature_settings));
    const savedProfile = await upsertHealthProfile(nextProfile);
    setProfile(savedProfile);

    if (measurements.length === 0) {
      const startMeasurement = await addMeasurement(userId, {
        measured_at: new Date().toISOString(),
        source: 'manual',
        weight_kg: savedProfile.start_weight_kg,
        bmi: calculateBmi(savedProfile.start_weight_kg, savedProfile.height_cm),
        body_fat_pct: initialBodyFatPct,
        fat_free_mass_kg:
          initialBodyFatPct != null
            ? Number((savedProfile.start_weight_kg * (1 - initialBodyFatPct / 100)).toFixed(2))
            : null,
        subcutaneous_fat_pct: null,
        visceral_fat: null,
        body_water_pct: null,
        skeletal_muscle_pct: null,
        muscle_mass_kg: null,
        bone_mass_kg: null,
        protein_pct: null,
        bmr_kcal: null,
        metabolic_age: null,
        notes: 'Startwert aus Onboarding',
        raw_data: null,
      });
      setMeasurements([startMeasurement]);
    }
    setEditingProfile(false);

    // Wenn im Profil neue Bereiche aktiviert wurden, deren Daten im Hintergrund sauber nachladen
    if (prevFeaturesJson !== nextFeaturesJson) {
      void loadUserData(userId);
    }
  }

  if (!profile?.onboarding_completed || editingProfile) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            Lade Profil-Einstellungen...
          </div>
        }
      >
        <OnboardingWizard
          userId={userId}
          existingProfile={profile}
          latestWeightKg={measurements[0]?.weight_kg ?? null}
          initialStep={editingProfile ? profileEditStep : 1}
          onComplete={handleCompleteOnboarding}
          onCancel={editingProfile ? () => setEditingProfile(false) : undefined}
        />
      </Suspense>
    );
  }

  async function handleAddMeasurement(newMeasurement: NewBodyMeasurement) {
    await addMeasurement(userId, newMeasurement);
    const updated = await fetchMeasurements(userId);
    setMeasurements(updated);
  }

  async function handleImportRenpho(newMeasurements: NewBodyMeasurement[]) {
    const result = await importRenphoMeasurements(userId, newMeasurements);
    const updated = await fetchMeasurements(userId);
    setMeasurements(updated);
    return result;
  }

  async function handleDeleteMeasurement(id: string) {
    await deleteMeasurement(userId, id);
    setMeasurements((prev) => prev.filter((m) => m.id !== id));
  }

  async function handleUploadPhoto(
    file: File,
    meta: {
      takenAt: string;
      pose: PhotoPose;
      weightKg: number | null;
      bodyFatPct: number | null;
      notes: string | null;
    },
  ) {
    const uploaded = await uploadProgressPhoto(userId, file, meta);
    setPhotos((prev) =>
      [uploaded, ...prev].sort(
        (a, b) => new Date(b.taken_at).getTime() - new Date(a.taken_at).getTime(),
      ),
    );
  }

  async function handleDeletePhoto(photo: ProgressPhoto) {
    await deleteProgressPhoto(userId, photo);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
  }

  async function handleAddLink(link: NewMotivationLink, imageFile?: File | null) {
    const created = await addMotivationLink(userId, link, imageFile);
    setMotivationLinks((prev) => [created, ...prev]);
  }

  async function handleUpdateLink(
    existing: MotivationLink,
    patch: Partial<NewMotivationLink>,
    imageFile?: File | null,
  ) {
    const updated = await updateMotivationLink(userId, existing, patch, imageFile);
    setMotivationLinks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function handleShuffleLinkImage(
    link: MotivationLink,
  ): Promise<{ ok: boolean; message?: string }> {
    if (!link.url) {
      return { ok: false, message: 'Kein Profil-Link hinterlegt.' };
    }
    const result = await fetchRandomImageForLink(link.id, link.url, link.thumbnail_url);
    if (!result.imageUrl) {
      return {
        ok: false,
        message: 'Für diesen Link konnten leider keine weiteren öffentlichen Bilder abgerufen werden.',
      };
    }
    if (result.totalCandidates <= 1) {
      return {
        ok: false,
        message:
          'Diese Plattform liefert leider nur 1 öffentliches Bild (bei YouTube-Kanälen stehen meist 15+ Bilder bereit).',
      };
    }
    await handleUpdateLink(
      link,
      { thumbnail_url: result.file ? null : result.imageUrl },
      result.file,
    );
    return { ok: true };
  }

  async function handleTogglePinLink(id: string, isPinned: boolean) {
    await togglePinMotivationLink(userId, id, isPinned);
    setMotivationLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_pinned: isPinned } : item)),
    );
  }

  async function handleDeleteLink(link: MotivationLink) {
    await deleteMotivationLink(userId, link);
    setMotivationLinks((prev) => prev.filter((item) => item.id !== link.id));
  }

  async function handleSavePersonalWhy(why: string) {
    if (!profile) return;
    const saved = await upsertHealthProfile({
      ...profile,
      personal_why: why || null,
    });
    setProfile(saved);
  }

  function handleChangeMotivationTheme(nextTheme: MotivationThemeId) {
    try {
      window.localStorage.setItem(LOCAL_MOTIVATION_THEME_KEY, nextTheme);
    } catch {
      // ignore
    }
    if (!profile) return;
    const optimistic: HealthProfile = { ...profile, motivation_theme: nextTheme };
    setProfile(optimistic);
    void upsertHealthProfile(optimistic)
      .then((saved) => setProfile(saved))
      .catch((err) => {
        console.error('Motivations-Welt konnte nicht gespeichert werden:', err);
      });
  }

  const activeMotivationTheme: MotivationThemeId =
    profile.motivation_theme ??
    ((typeof window !== 'undefined'
      ? (window.localStorage.getItem(LOCAL_MOTIVATION_THEME_KEY) as MotivationThemeId | null)
      : null) ?? 'dungeon_ai');

  function handleUpdateCheckin(
    patch: Partial<Pick<DailyCheckin, 'water_ml' | 'sleep_quality' | 'mood_level'>>,
  ) {
    const base: DailyCheckin = pendingCheckinRef.current ??
      todayCheckin ?? {
        user_id: userId,
        checkin_date: getLocalDateKey(),
        water_ml: 0,
        sleep_quality: null,
        mood_level: null,
      };
    const next: DailyCheckin = {
      ...base,
      ...patch,
    };
    setTodayCheckin(next);
    pendingCheckinRef.current = next;
    if (checkinDebounceRef.current != null) {
      window.clearTimeout(checkinDebounceRef.current);
    }
    checkinDebounceRef.current = window.setTimeout(() => {
      flushPendingCheckin();
    }, 600);
  }

  const activeCheckin: DailyCheckin = todayCheckin ?? {
    user_id: userId,
    checkin_date: getLocalDateKey(),
    water_ml: 0,
    sleep_quality: null,
    mood_level: null,
  };

  async function handleSaveEvent(eventData: NewCalendarEvent, existingId?: string) {
    let saved: CalendarEvent;
    if (existingId) {
      saved = await updateCalendarEvent(userId, existingId, eventData);
    } else {
      saved = await createCalendarEvent(userId, eventData);
    }

    // Zwei-Wege-Sync mit Google Hauptkalender (primary)
    if (googleCalendar.isConnected) {
      if (saved.sync_to_google) {
        const synced = await googleCalendar.pushEventToGoogle(saved);
        if (synced) {
          saved = await updateCalendarEvent(userId, saved.id, {
            google_event_id: synced.googleEventId,
            last_synced_at: new Date().toISOString(),
          });
        }
      } else if (saved.google_event_id) {
        await googleCalendar.removeEventFromGoogle(saved.google_event_id);
        saved = await updateCalendarEvent(userId, saved.id, {
          google_event_id: null,
          last_synced_at: null,
        });
      }
      void googleCalendar.refreshEvents(undefined, selectedDateKey, { force: true });
    }

    setCalendarEvents((prev) =>
      existingId ? prev.map((ev) => (ev.id === saved.id ? saved : ev)) : [...prev, saved],
    );
  }

  async function handleDeleteEvent(event: CalendarEvent) {
    await deleteCalendarEvent(userId, event.id);
    setCalendarEvents((prev) => prev.filter((ev) => ev.id !== event.id));
    if (event.google_event_id && googleCalendar.isConnected) {
      await googleCalendar.removeEventFromGoogle(event.google_event_id);
      void googleCalendar.refreshEvents(undefined, selectedDateKey, { force: true });
    }
  }

  async function handleSkipEventDate(event: CalendarEvent, dateKey: string) {
    const nextExcluded = Array.from(new Set([...event.excluded_dates, dateKey]));
    const updated = await updateCalendarEvent(userId, event.id, {
      excluded_dates: nextExcluded,
    });
    setCalendarEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
  }

  async function handleToggleEventComplete(event: CalendarEvent, dateKey: string) {
    const isDone = event.completed_dates.includes(dateKey);
    const nextCompleted = isDone
      ? event.completed_dates.filter((d) => d !== dateKey)
      : [...event.completed_dates, dateKey];

    // Optimistisches Update
    setCalendarEvents((prev) =>
      prev.map((ev) => (ev.id === event.id ? { ...ev, completed_dates: nextCompleted } : ev)),
    );

    try {
      const updated = await updateCalendarEvent(userId, event.id, {
        completed_dates: nextCompleted,
      });
      setCalendarEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
    } catch (err) {
      console.error('Termin-Status konnte nicht gespeichert werden:', err);
      setCalendarEvents((prev) => prev.map((ev) => (ev.id === event.id ? event : ev)));
    }
  }

  async function handleGoogleSyncNow(tokenOverride?: string | null) {
    const activeToken = tokenOverride ?? googleCalendar.accessToken;
    if (!activeToken) return;
    // Offene lokale Termine mit sync_to_google automatisch farbcodiert in Google primary übertragen
    const unsynced = calendarEvents.filter((ev) => ev.sync_to_google && !ev.google_event_id);
    if (unsynced.length > 0) {
      const updatedMap = new Map<string, CalendarEvent>();
      for (const ev of unsynced) {
        const pushed = await googleCalendar.pushEventToGoogle(ev, activeToken);
        if (pushed) {
          const updated = await updateCalendarEvent(userId, ev.id, {
            google_event_id: pushed.googleEventId,
            last_synced_at: new Date().toISOString(),
          });
          updatedMap.set(updated.id, updated);
        }
      }
      if (updatedMap.size > 0) {
        setCalendarEvents((prev) => prev.map((ev) => updatedMap.get(ev.id) ?? ev));
      }
    }
    await googleCalendar.refreshEvents(activeToken, selectedDateKey, { force: true });
  }

  async function handleSaveRoutine(routineData: NewRoutine, existingId?: string) {
    if (existingId) {
      const updated = await updateRoutine(userId, existingId, routineData);
      setRoutines((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } else {
      const created = await createRoutine(userId, routineData);
      setRoutines((prev) => [...prev, created]);
    }
  }

  async function handleDeleteRoutine(routine: Routine) {
    await deleteRoutine(userId, routine.id);
    setRoutines((prev) => prev.filter((r) => r.id !== routine.id));
    setRoutineCompletions((prev) => prev.filter((c) => c.routine_id !== routine.id));
  }

  async function handleToggleRoutineComplete(
    routineId: string,
    dateKey: string,
    completed: boolean,
  ) {
    const tempId = `optimistic:${routineId}:${dateKey}`;
    if (completed) {
      setRoutineCompletions((prev) => {
        if (prev.some((c) => c.routine_id === routineId && c.completed_date === dateKey)) {
          return prev;
        }
        return [
          { id: tempId, user_id: userId, routine_id: routineId, completed_date: dateKey },
          ...prev,
        ];
      });
    } else {
      setRoutineCompletions((prev) =>
        prev.filter((c) => !(c.routine_id === routineId && c.completed_date === dateKey)),
      );
    }

    try {
      const saved = await setRoutineCompletion(userId, routineId, dateKey, completed);
      if (completed && saved) {
        setRoutineCompletions((prev) =>
          prev.map((c) => (c.id === tempId ? saved : c)),
        );
      }
    } catch (err) {
      console.error('Routine-Status konnte nicht gespeichert werden:', err);
      const reloaded = await fetchRoutineCompletions(userId).catch(() => routineCompletions);
      setRoutineCompletions(reloaded);
    }
  }

  // Phase 3 Handler: Ernährungsprofil, Kochbuch, Trends, Wochenplan & Einkauf
  async function handleSaveNutritionPreferences(prefs: NutritionPreferences) {
    const saved = await upsertNutritionPreferences(prefs);
    setNutritionPreferences(saved);
  }

  async function handleSaveRecipe(
    recipeData: NewRecipe,
    imageFile?: File | null,
    removeImage = false,
    existingRecipe?: Recipe | null,
  ): Promise<Recipe> {
    if (existingRecipe) {
      const updated = await updateRecipe(
        userId,
        existingRecipe,
        recipeData,
        imageFile,
        removeImage,
      );
      setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      return updated;
    }
    const created = await createRecipe(userId, recipeData, imageFile);
    setRecipes((prev) => [created, ...prev]);
    return created;
  }

  async function handleRateRecipe(
    recipe: Recipe,
    rating: RecipeRating | null,
    tasteNotes: string | null,
  ) {
    const updated = await updateRecipe(
      userId,
      recipe,
      {
        rating,
        taste_notes: tasteNotes,
        rated_at: rating ? new Date().toISOString() : null,
      },
      null,
      false,
    );
    setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  async function handleDeleteRecipe(recipe: Recipe) {
    await deleteRecipe(userId, recipe);
    setRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
  }

  async function handleSetTrendFeedback(
    trendId: string,
    status: TrendFeedbackStatus,
    notes: string | null = null,
  ) {
    const saved = await upsertTrendFeedback(userId, trendId, status, notes);
    setTrendFeedback((prev) => {
      const exists = prev.some((f) => f.trend_id === trendId);
      return exists ? prev.map((f) => (f.trend_id === trendId ? saved : f)) : [...prev, saved];
    });
  }

  async function handleAddMealPlanEntry(entry: NewMealPlanEntry) {
    const created = await createMealPlanEntry(userId, entry);
    setMealPlanEntries((prev) =>
      [...prev, created].sort((a, b) => a.plan_date.localeCompare(b.plan_date)),
    );
  }

  async function handleToggleMealConsumed(entry: MealPlanEntry) {
    const nextVal = !entry.is_consumed;
    setMealPlanEntries((prev) =>
      prev.map((m) => (m.id === entry.id ? { ...m, is_consumed: nextVal } : m)),
    );
    try {
      const updated = await updateMealPlanEntry(userId, entry.id, { is_consumed: nextVal });
      setMealPlanEntries((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    } catch {
      setMealPlanEntries((prev) => prev.map((m) => (m.id === entry.id ? entry : m)));
    }
  }

  async function handleDeleteMealPlanEntry(entryId: string) {
    await deleteMealPlanEntry(userId, entryId);
    setMealPlanEntries((prev) => prev.filter((m) => m.id !== entryId));
  }

  // Phase 3.5 Handler: "Wirklich gegessen" (Tatsächliches Ernährungstagebuch + Foto-KI)
  async function handleAddFoodLogEntry(entry: NewFoodLogEntry, imageFile?: File | null) {
    const created = await createFoodLogEntry(userId, entry, imageFile);
    setFoodLogEntries((prev) => [created, ...prev]);
  }

  async function handleLogPlannedMeal(planEntry: MealPlanEntry, servingsEaten: number) {
    const created = await createFoodLogEntry(userId, {
      log_date: planEntry.plan_date,
      meal_slot: planEntry.meal_slot,
      title: planEntry.title,
      servings: servingsEaten,
      calories_kcal: planEntry.calories_kcal,
      protein_g: planEntry.protein_g,
      carbs_g: planEntry.carbs_g,
      fat_g: planEntry.fat_g,
      source: 'planned',
      occasion: 'regular',
      meal_plan_entry_id: planEntry.id,
      recipe_id: planEntry.recipe_id,
      image_path: null,
      notes: planEntry.notes,
    });
    setFoodLogEntries((prev) => [created, ...prev]);

    if (!planEntry.is_consumed) {
      setMealPlanEntries((prev) =>
        prev.map((m) => (m.id === planEntry.id ? { ...m, is_consumed: true } : m)),
      );
      void updateMealPlanEntry(userId, planEntry.id, { is_consumed: true }).catch(() => {
        // Ignorieren, falls Planzeile zwischenzeitlich gelöscht wurde
      });
    }
  }

  async function handleDeleteFoodLogEntry(entry: FoodLogEntry) {
    await deleteFoodLogEntry(userId, entry);
    setFoodLogEntries((prev) => prev.filter((item) => item.id !== entry.id));

    if (entry.meal_plan_entry_id) {
      const linkedId = entry.meal_plan_entry_id;
      setMealPlanEntries((prev) =>
        prev.map((m) => (m.id === linkedId ? { ...m, is_consumed: false } : m)),
      );
      void updateMealPlanEntry(userId, linkedId, { is_consumed: false }).catch(() => {
        // Ignorieren
      });
    }
  }

  async function handleAddShoppingItems(
    items: NewShoppingListItem[],
  ): Promise<ShoppingListItem[]> {
    const created = await createShoppingListItems(userId, items);
    setShoppingListItems((prev) => [...prev, ...created]);
    return created;
  }

  async function handleToggleShoppingChecked(item: ShoppingListItem) {
    const nextVal = !item.is_checked;
    setShoppingListItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_checked: nextVal } : i)),
    );
    try {
      const updated = await updateShoppingListItem(userId, item.id, { is_checked: nextVal });
      setShoppingListItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch {
      setShoppingListItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
    }
  }

  async function handleDeleteShoppingItem(item: ShoppingListItem) {
    await deleteShoppingListItem(userId, item.id);
    setShoppingListItems((prev) => prev.filter((i) => i.id !== item.id));
  }

  async function handleClearCheckedShopping() {
    await clearCheckedShoppingItems(userId);
    setShoppingListItems((prev) => prev.filter((i) => !i.is_checked));
  }

  async function handleApplyStoreSplit(option: StoreSplitOption) {
    const assignmentMap = new Map(option.assignments.map((a) => [a.itemId, a]));
    const updatedList: ShoppingListItem[] = [];
    for (const item of shoppingListItems) {
      const assigned = assignmentMap.get(item.id);
      if (!assigned || item.is_checked) {
        updatedList.push(item);
        continue;
      }
      if (
        item.store !== assigned.chosenStore ||
        item.estimated_price_eur !== assigned.priceEur
      ) {
        const saved = await updateShoppingListItem(userId, item.id, {
          store: assigned.chosenStore,
          estimated_price_eur: assigned.priceEur,
        });
        updatedList.push(saved);
      } else {
        updatedList.push(item);
      }
    }
    setShoppingListItems(updatedList);
  }

  async function handleAddWeeklyDeal(deal: NewStoreWeeklyDeal) {
    const created = await createStoreWeeklyDeal(userId, deal);
    setStoreWeeklyDeals((prev) => [created, ...prev]);
  }

  async function handleImportWeeklyDeals(
    deals: NewStoreWeeklyDeal[],
    replaceExisting = true,
  ): Promise<{ savedCount: number }> {
    if (deals.length === 0) return { savedCount: 0 };
    if (replaceExisting) {
      await clearAllStoreWeeklyDeals(userId);
      const saved = await createStoreWeeklyDealsBatch(userId, deals);
      setStoreWeeklyDeals(saved);
      return { savedCount: saved.length };
    }
    const existingKeys = new Set(
      storeWeeklyDeals.map((d) => `${d.store.toLowerCase()}::${d.item_name.toLowerCase()}`),
    );
    const fresh = deals.filter(
      (d) => !existingKeys.has(`${d.store.toLowerCase()}::${d.item_name.toLowerCase()}`),
    );
    const saved = await createStoreWeeklyDealsBatch(userId, fresh);
    setStoreWeeklyDeals((prev) => [...saved, ...prev]);
    return { savedCount: saved.length };
  }

  async function handleDeleteWeeklyDeal(dealId: string) {
    await deleteStoreWeeklyDeal(userId, dealId);
    setStoreWeeklyDeals((prev) => prev.filter((d) => d.id !== dealId));
  }

  async function handleClearAllWeeklyDeals() {
    await clearAllStoreWeeklyDeals(userId);
    setStoreWeeklyDeals([]);
  }

  // --- Phase 4: Trainingspläne, Übungen, Live-Workout & Playlists ---
  async function handleSaveTrainingExercise(
    payload: NewTrainingExerciseRecord,
    existingId?: string | null,
  ): Promise<TrainingExerciseRecord> {
    const saved = await saveTrainingExercise(userId, payload, existingId);
    setTrainingExercises((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      return exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...prev];
    });
    return saved;
  }

  async function handleDeleteTrainingExercise(exerciseId: string) {
    await deleteTrainingExercise(userId, exerciseId);
    setTrainingExercises((prev) => prev.filter((e) => e.id !== exerciseId));
  }

  async function handleSaveTrainingPlan(
    planData: NewTrainingPlan,
    existingId?: string | null,
  ) {
    const saved = await saveTrainingPlan(userId, planData, existingId);
    setTrainingPlans((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
  }

  async function handleDeleteTrainingPlan(planId: string) {
    await deleteTrainingPlan(userId, planId);
    setTrainingPlans((prev) => prev.filter((p) => p.id !== planId));
  }

  async function handleFinishWorkout(submission: FinishWorkoutSubmission) {
    const todayKey = getLocalDateKey();
    const now = new Date();
    const startDate = new Date(submission.draft.startedAtIso);
    const pad = (n: number) => String(n).padStart(2, '0');
    const startTimeStr = `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`;
    const endTimeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

    const setLogsPayload: NewWorkoutSetLog[] = [];
    for (const ex of submission.draft.exercises) {
      for (const s of ex.sets) {
        if (!s.completed) continue;
        setLogsPayload.push({
          exercise_key: ex.exerciseKey,
          exercise_name: ex.exerciseName,
          muscle_group: ex.muscleGroup,
          set_number: s.setNumber,
          weight_kg: s.weightKg,
          reps: s.reps,
          duration_seconds: s.durationSeconds,
          distance_km: s.distanceKm,
          is_warmup: s.isWarmup,
          completed: true,
          logged_via: s.loggedVia,
          notes: s.notes.trim() || null,
        });
      }
    }

    const totals = summarizeWorkoutSetDrafts(setLogsPayload);

    // Optional direkt als erledigte Sporteinheit in Phase 2 verbuchen (aktualisiert sofort das dynamische Tagesziel!)
    let linkedCalendarEventId: string | null = null;
    if (submission.addToDailyScheduleCalories && !scheduleSchemaMissing) {
      try {
        const sportEventPayload: NewCalendarEvent = {
          title: submission.draft.planTitle,
          category: 'sport',
          event_date: todayKey,
          start_time: startTimeStr,
          end_time: endTimeStr,
          duration_minutes: Math.max(5, submission.durationMinutes),
          recurrence_type: 'once',
          recurrence_weekdays: [],
          recurrence_end_date: null,
          excluded_dates: [],
          completed_dates: [todayKey],
          sport_activity_id: submission.draft.location === 'home' ? 'bodyweight' : 'strength',
          met_value: submission.metValue,
          calories_override: submission.caloriesBurnedKcal,
          notes: submission.notes
            ? `Phase-4-Workout (${totals.totalSets} Sätze): ${submission.notes}`
            : `Phase-4-Workout (${totals.totalSets} Sätze · ${Math.round(totals.totalVolumeKg)} kg Volumen)`,
          sync_to_google: submission.syncToGoogleCalendar,
          google_event_id: null,
          google_calendar_id: 'primary',
          last_synced_at: null,
        };
        let createdEvent = await createCalendarEvent(userId, sportEventPayload);
        if (submission.syncToGoogleCalendar && googleCalendar.isConnected) {
          const pushed = await googleCalendar.pushEventToGoogle(createdEvent);
          if (pushed) {
            createdEvent = await updateCalendarEvent(userId, createdEvent.id, {
              google_event_id: pushed.googleEventId,
              last_synced_at: new Date().toISOString(),
            });
          }
          void googleCalendar.refreshEvents(undefined, selectedDateKey, { force: true });
        }
        linkedCalendarEventId = createdEvent.id;
        setCalendarEvents((prev) => [...prev, createdEvent]);
      } catch (err) {
        console.error('Sport-Kalorien konnten nicht in Phase 2 verbucht werden:', err);
      }
    }

    const { session: savedSession, setLogs: savedLogs } = await createWorkoutSessionWithSets(
      userId,
      {
        plan_id: submission.draft.planId,
        plan_title: submission.draft.planTitle,
        session_date: todayKey,
        started_at: submission.draft.startedAtIso,
        finished_at: now.toISOString(),
        duration_minutes: submission.durationMinutes,
        location: submission.draft.location,
        met_value: submission.metValue,
        calories_burned_kcal: submission.caloriesBurnedKcal,
        total_sets: totals.totalSets,
        total_reps: totals.totalReps,
        total_volume_kg: totals.totalVolumeKg,
        feeling_rating: submission.feelingRating,
        notes: submission.notes || null,
        calendar_event_id: linkedCalendarEventId,
      },
      setLogsPayload,
    );

    setWorkoutSessions((prev) => [savedSession, ...prev]);
    setWorkoutSetLogs((prev) => [...savedLogs, ...prev]);
    setActiveWorkoutDraft(null);
  }

  async function handleDeleteWorkoutSession(sessionId: string) {
    const targetSession = workoutSessions.find((s) => s.id === sessionId);
    await deleteWorkoutSession(userId, sessionId);
    setWorkoutSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setWorkoutSetLogs((prev) => prev.filter((l) => l.session_id !== sessionId));

    // Zugehörigen Sport-Kalendereintrag (Phase 2) mit aufräumen, damit keine Geister-Kalorien bleiben
    if (targetSession?.calendar_event_id) {
      const linkedEvent = calendarEvents.find((ev) => ev.id === targetSession.calendar_event_id);
      if (linkedEvent) {
        try {
          await handleDeleteEvent(linkedEvent);
        } catch (err) {
          console.error('Verknüpfter Sport-Termin konnte nicht mitgelöscht werden:', err);
        }
      }
    }
  }

  async function handleSaveWorkoutPlaylist(
    data: NewWorkoutPlaylist,
    existingId?: string | null,
  ): Promise<WorkoutPlaylist> {
    const saved = await saveWorkoutPlaylist(userId, data, existingId);
    setWorkoutPlaylists((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
    return saved;
  }

  async function handleDeleteWorkoutPlaylist(playlistId: string) {
    await deleteWorkoutPlaylist(userId, playlistId);
    setWorkoutPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
  }

  return (
    <Dashboard
      userId={userId}
      profile={profile}
      measurements={measurements}
      todayCheckin={activeCheckin}
      photos={photos}
      motivationLinks={motivationLinks}
      calendarEvents={calendarEvents}
      routines={routines}
      routineCompletions={routineCompletions}
      scheduleSchemaMissing={scheduleSchemaMissing}
      nutritionPreferences={nutritionPreferences}
      recipes={recipes}
      trendFeedback={trendFeedback}
      mealPlanEntries={mealPlanEntries}
      foodLogEntries={foodLogEntries}
      shoppingListItems={shoppingListItems}
      storeWeeklyDeals={storeWeeklyDeals}
      nutritionSchemaMissing={nutritionSchemaMissing}
      trainingExercises={trainingExercises}
      trainingPlans={trainingPlans}
      workoutSessions={workoutSessions}
      workoutSetLogs={workoutSetLogs}
      workoutPlaylists={workoutPlaylists}
      trainingSchemaMissing={trainingSchemaMissing}
      activeWorkoutDraft={activeWorkoutDraft}
      onChangeActiveWorkoutDraft={setActiveWorkoutDraft}
      onSaveTrainingExercise={handleSaveTrainingExercise}
      onDeleteTrainingExercise={handleDeleteTrainingExercise}
      onSaveTrainingPlan={handleSaveTrainingPlan}
      onDeleteTrainingPlan={handleDeleteTrainingPlan}
      onFinishWorkout={handleFinishWorkout}
      onDeleteWorkoutSession={handleDeleteWorkoutSession}
      onSaveWorkoutPlaylist={handleSaveWorkoutPlaylist}
      onDeleteWorkoutPlaylist={handleDeleteWorkoutPlaylist}
      selectedDateKey={selectedDateKey}
      onSelectDateKey={setSelectedDateKey}
      googleCalendar={{
        isConfigured: googleCalendar.isConfigured,
        isConnected: googleCalendar.isConnected,
        externalEvents: googleCalendar.externalEvents,
        syncing: googleCalendar.syncing,
        lastSyncedAt: googleCalendar.lastSyncedAt,
        error: googleCalendar.error,
        onConnect: async () => {
          const token = await googleCalendar.connect();
          if (token) {
            await handleGoogleSyncNow(token);
          }
        },
        onDisconnect: googleCalendar.disconnect,
        onSyncNow: () => handleGoogleSyncNow(),
      }}
      theme={theme}
      motivationTheme={activeMotivationTheme}
      onToggleTheme={toggleTheme}
      onChangeMotivationTheme={handleChangeMotivationTheme}
      onEditProfile={(step = 1) => {
        setProfileEditStep(step);
        setEditingProfile(true);
      }}
      onSavePersonalWhy={handleSavePersonalWhy}
      onUpdateCheckin={handleUpdateCheckin}
      onAddMeasurement={handleAddMeasurement}
      onImportRenpho={handleImportRenpho}
      onDeleteMeasurement={handleDeleteMeasurement}
      onUploadPhoto={handleUploadPhoto}
      onDeletePhoto={handleDeletePhoto}
      onAddLink={handleAddLink}
      onUpdateLink={handleUpdateLink}
      onShuffleLinkImage={handleShuffleLinkImage}
      onTogglePinLink={handleTogglePinLink}
      onDeleteLink={handleDeleteLink}
      onSaveEvent={handleSaveEvent}
      onDeleteEvent={handleDeleteEvent}
      onSkipEventDate={handleSkipEventDate}
      onToggleEventComplete={handleToggleEventComplete}
      onSaveRoutine={handleSaveRoutine}
      onDeleteRoutine={handleDeleteRoutine}
      onToggleRoutineComplete={handleToggleRoutineComplete}
      onSaveNutritionPreferences={handleSaveNutritionPreferences}
      onSaveRecipe={handleSaveRecipe}
      onRateRecipe={handleRateRecipe}
      onDeleteRecipe={handleDeleteRecipe}
      onSetTrendFeedback={handleSetTrendFeedback}
      onAddMealPlanEntry={handleAddMealPlanEntry}
      onToggleMealConsumed={handleToggleMealConsumed}
      onDeleteMealPlanEntry={handleDeleteMealPlanEntry}
      onAddFoodLogEntry={handleAddFoodLogEntry}
      onLogPlannedMeal={handleLogPlannedMeal}
      onDeleteFoodLogEntry={handleDeleteFoodLogEntry}
      onAddShoppingItems={handleAddShoppingItems}
      onToggleShoppingChecked={handleToggleShoppingChecked}
      onDeleteShoppingItem={handleDeleteShoppingItem}
      onClearCheckedShopping={handleClearCheckedShopping}
      onApplyStoreSplit={handleApplyStoreSplit}
      onAddWeeklyDeal={handleAddWeeklyDeal}
      onImportWeeklyDeals={handleImportWeeklyDeals}
      onDeleteWeeklyDeal={handleDeleteWeeklyDeal}
      onClearAllWeeklyDeals={handleClearAllWeeklyDeals}
      onSignOut={async () => {
        googleCalendar.disconnect();
        await supabase?.auth.signOut();
      }}
    />
  );
}

export default App;
