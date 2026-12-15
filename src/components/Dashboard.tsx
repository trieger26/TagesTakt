import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Droplets,
  Dumbbell,
  FileSpreadsheet,
  Flag,
  Flame,
  HeartPulse,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Minus,
  Moon,
  Plus,
  Scale,
  Settings2,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  Trophy,
  Utensils,
} from 'lucide-react';
import {
  ACTIVITY_LEVEL_META,
  buildWeightTrendSeries,
  calculateDynamicDayNutrition,
  calculateNextMilestone,
  calculateNutritionSummary,
  calculateWaterTargetMl,
  calculateWeeklyRealityCheck,
} from '../lib/nutrition';
import {
  buildCoachMessages,
  calculateActivityStreak,
  evaluateAchievements,
} from '../lib/motivation';
import {
  EVENT_CATEGORY_META,
  calculateRoutineStreak,
  doesRoutineMatchDate,
  getDayConflictPairs,
  getDayScheduleOccurrences,
  summarizeDailySportCalories,
} from '../lib/schedule';
import { getLocalDateKey } from '../lib/healthApi';
import { normalizeFeatureSettings } from '../lib/featureSettings';
import { getThemeConfig, getThemeRankLabel } from '../lib/themes';
import { downloadJsonBackup, downloadMeasurementsCsv } from '../lib/exportBackup';
import { summarizeFoodLogDay } from '../lib/foodLog';
import type {
  BodyMeasurement,
  DailyCheckin,
  HealthProfile,
  NewBodyMeasurement,
} from '../types/health';
import type {
  AchievementItem,
  MotivationLink,
  MotivationThemeId,
  NewMotivationLink,
  PhotoPose,
  ProgressPhoto,
} from '../types/motivation';
import type {
  CalendarEvent,
  ExternalGoogleEvent,
  NewCalendarEvent,
  NewRoutine,
  Routine,
  RoutineCompletion,
} from '../types/schedule';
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
} from '../types/nutritionPlanner';
import type {
  ActiveWorkoutDraft,
  NewTrainingExerciseRecord,
  NewTrainingPlan,
  NewWorkoutPlaylist,
  TrainingExerciseRecord,
  TrainingPlan,
  WorkoutPlaylist,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';
import type { ThemeMode } from '../hooks/useTheme';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useFontScale, type FontScaleMode } from '../hooks/useFontScale';
import { RenphoMetricsGrid } from './RenphoMetricsGrid';
import { CoachBanner } from './CoachBanner';
import { DailyCheckinCard } from './DailyCheckinCard';
import type { NutritionSubTab } from './NutritionSection';
import type { FinishWorkoutSubmission } from './LiveWorkoutView';
import type { QuickFoodLogMode } from './QuickFoodLogModal';
import { AchievementToast } from './AchievementToast';
import { ThemePicker } from './ThemePicker';
import type { ProfileWizardStep } from './OnboardingWizard';

const QuickWeightModal = lazy(() =>
  import('./QuickWeightModal').then((m) => ({ default: m.QuickWeightModal })),
);
const RenphoImportModal = lazy(() =>
  import('./RenphoImportModal').then((m) => ({ default: m.RenphoImportModal })),
);
const WeightChartCard = lazy(() =>
  import('./WeightChartCard').then((m) => ({ default: m.WeightChartCard })),
);
const MotivationSection = lazy(() =>
  import('./MotivationSection').then((m) => ({ default: m.MotivationSection })),
);
const ScheduleSection = lazy(() =>
  import('./ScheduleSection').then((m) => ({ default: m.ScheduleSection })),
);
const NutritionSection = lazy(() =>
  import('./NutritionSection').then((m) => ({ default: m.NutritionSection })),
);
const TrainingSection = lazy(() =>
  import('./TrainingSection').then((m) => ({ default: m.TrainingSection })),
);

function SectionLoadingFallback({ label = 'Lade Bereich...' }: { label?: string }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      {label}
    </div>
  );
}

interface DashboardProps {
  userId: string;
  profile: HealthProfile;
  measurements: BodyMeasurement[];
  todayCheckin: DailyCheckin;
  photos: ProgressPhoto[];
  motivationLinks: MotivationLink[];
  calendarEvents: CalendarEvent[];
  routines: Routine[];
  routineCompletions: RoutineCompletion[];
  scheduleSchemaMissing: boolean;
  nutritionPreferences: NutritionPreferences | null;
  recipes: Recipe[];
  trendFeedback: TrendFeedback[];
  mealPlanEntries: MealPlanEntry[];
  foodLogEntries: FoodLogEntry[];
  shoppingListItems: ShoppingListItem[];
  storeWeeklyDeals: StoreWeeklyDeal[];
  nutritionSchemaMissing: boolean;
  trainingExercises: TrainingExerciseRecord[];
  trainingPlans: TrainingPlan[];
  workoutSessions: WorkoutSession[];
  workoutSetLogs: WorkoutSetLog[];
  workoutPlaylists: WorkoutPlaylist[];
  trainingSchemaMissing: boolean;
  activeWorkoutDraft: ActiveWorkoutDraft | null;
  onChangeActiveWorkoutDraft: (draft: ActiveWorkoutDraft | null) => void;
  onSaveTrainingExercise: (
    payload: NewTrainingExerciseRecord,
    existingId?: string | null,
  ) => Promise<TrainingExerciseRecord>;
  onDeleteTrainingExercise: (exerciseId: string) => Promise<void>;
  onSaveTrainingPlan: (planData: NewTrainingPlan, existingId?: string | null) => Promise<void>;
  onDeleteTrainingPlan: (planId: string) => Promise<void>;
  onFinishWorkout: (submission: FinishWorkoutSubmission) => Promise<void>;
  onDeleteWorkoutSession: (sessionId: string) => Promise<void>;
  onSaveWorkoutPlaylist: (
    data: NewWorkoutPlaylist,
    existingId?: string | null,
  ) => Promise<WorkoutPlaylist>;
  onDeleteWorkoutPlaylist: (playlistId: string) => Promise<void>;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  googleCalendar: {
    isConfigured: boolean;
    isConnected: boolean;
    externalEvents: ExternalGoogleEvent[];
    syncing: boolean;
    lastSyncedAt: string | null;
    error: string | null;
    onConnect: () => Promise<void>;
    onDisconnect: () => void;
    onSyncNow: () => Promise<void>;
  };
  theme: ThemeMode;
  motivationTheme: MotivationThemeId;
  onToggleTheme: () => void;
  onChangeMotivationTheme: (themeId: MotivationThemeId) => void;
  onEditProfile: (step?: ProfileWizardStep) => void;
  onSavePersonalWhy: (why: string) => Promise<void>;
  onUpdateCheckin: (
    patch: Partial<Pick<DailyCheckin, 'water_ml' | 'sleep_quality' | 'mood_level'>>,
  ) => void;
  onAddMeasurement: (measurement: NewBodyMeasurement) => Promise<void>;
  onImportRenpho: (measurements: NewBodyMeasurement[]) => Promise<{ importedCount: number }>;
  onDeleteMeasurement: (id: string) => Promise<void>;
  onUploadPhoto: (
    file: File,
    meta: {
      takenAt: string;
      pose: PhotoPose;
      weightKg: number | null;
      bodyFatPct: number | null;
      notes: string | null;
    },
  ) => Promise<void>;
  onDeletePhoto: (photo: ProgressPhoto) => Promise<void>;
  onAddLink: (link: NewMotivationLink, imageFile?: File | null) => Promise<void>;
  onUpdateLink: (
    existing: MotivationLink,
    patch: Partial<NewMotivationLink>,
    imageFile?: File | null,
  ) => Promise<void>;
  onShuffleLinkImage: (link: MotivationLink) => Promise<{ ok: boolean; message?: string }>;
  onTogglePinLink: (id: string, isPinned: boolean) => Promise<void>;
  onDeleteLink: (link: MotivationLink) => Promise<void>;
  onSaveEvent: (eventData: NewCalendarEvent, existingId?: string) => Promise<void>;
  onDeleteEvent: (event: CalendarEvent) => Promise<void>;
  onSkipEventDate: (event: CalendarEvent, dateKey: string) => Promise<void>;
  onToggleEventComplete: (event: CalendarEvent, dateKey: string) => Promise<void>;
  onSaveRoutine: (routineData: NewRoutine, existingId?: string) => Promise<void>;
  onDeleteRoutine: (routine: Routine) => Promise<void>;
  onToggleRoutineComplete: (routineId: string, dateKey: string, completed: boolean) => Promise<void>;
  onSaveNutritionPreferences: (prefs: NutritionPreferences) => Promise<void>;
  onSaveRecipe: (
    recipeData: NewRecipe,
    imageFile?: File | null,
    removeImage?: boolean,
    existingRecipe?: Recipe | null,
  ) => Promise<Recipe>;
  onRateRecipe: (
    recipe: Recipe,
    rating: RecipeRating | null,
    tasteNotes: string | null,
  ) => Promise<void>;
  onDeleteRecipe: (recipe: Recipe) => Promise<void>;
  onSetTrendFeedback: (
    trendId: string,
    status: TrendFeedbackStatus,
    notes?: string | null,
  ) => Promise<void>;
  onAddMealPlanEntry: (entry: NewMealPlanEntry) => Promise<void>;
  onToggleMealConsumed: (entry: MealPlanEntry) => Promise<void>;
  onDeleteMealPlanEntry: (entryId: string) => Promise<void>;
  onAddFoodLogEntry: (entry: NewFoodLogEntry, imageFile?: File | null) => Promise<void>;
  onLogPlannedMeal: (planEntry: MealPlanEntry, servingsEaten: number) => Promise<void>;
  onDeleteFoodLogEntry: (entry: FoodLogEntry) => Promise<void>;
  onAddShoppingItems: (items: NewShoppingListItem[]) => Promise<ShoppingListItem[]>;
  onToggleShoppingChecked: (item: ShoppingListItem) => Promise<void>;
  onDeleteShoppingItem: (item: ShoppingListItem) => Promise<void>;
  onClearCheckedShopping: () => Promise<void>;
  onApplyStoreSplit: (option: StoreSplitOption) => Promise<void>;
  onAddWeeklyDeal: (deal: NewStoreWeeklyDeal) => Promise<void>;
  onImportWeeklyDeals: (
    deals: NewStoreWeeklyDeal[],
    replaceExisting?: boolean,
  ) => Promise<{ savedCount: number }>;
  onDeleteWeeklyDeal: (dealId: string) => Promise<void>;
  onClearAllWeeklyDeals: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const SOURCE_LABELS: Record<BodyMeasurement['source'], string> = {
  renpho_csv: 'RENPHO CSV',
  voice: 'Sprache',
  manual: 'Manuell',
};

const THEME_RING_STROKE: Record<MotivationThemeId, string> = {
  calm_science: 'stroke-teal-600 dark:stroke-teal-400',
  dungeon_ai: 'stroke-amber-600 dark:stroke-amber-400',
  solo_leveling: 'stroke-indigo-600 dark:stroke-sky-400',
  demon_slayer: 'stroke-emerald-600 dark:stroke-emerald-400',
  the_division: 'stroke-orange-600 dark:stroke-orange-400',
};

type DashboardTab = 'overview' | 'schedule' | 'training' | 'nutrition' | 'motivation';

export function Dashboard({
  userId,
  profile,
  measurements,
  todayCheckin,
  photos,
  motivationLinks,
  calendarEvents,
  routines,
  routineCompletions,
  scheduleSchemaMissing,
  nutritionPreferences,
  recipes,
  trendFeedback,
  mealPlanEntries,
  foodLogEntries,
  shoppingListItems,
  storeWeeklyDeals,
  nutritionSchemaMissing,
  trainingExercises,
  trainingPlans,
  workoutSessions,
  workoutSetLogs,
  workoutPlaylists,
  trainingSchemaMissing,
  activeWorkoutDraft,
  onChangeActiveWorkoutDraft,
  onSaveTrainingExercise,
  onDeleteTrainingExercise,
  onSaveTrainingPlan,
  onDeleteTrainingPlan,
  onFinishWorkout,
  onDeleteWorkoutSession,
  onSaveWorkoutPlaylist,
  onDeleteWorkoutPlaylist,
  selectedDateKey,
  onSelectDateKey,
  googleCalendar,
  theme,
  motivationTheme,
  onToggleTheme,
  onChangeMotivationTheme,
  onEditProfile,
  onSavePersonalWhy,
  onUpdateCheckin,
  onAddMeasurement,
  onImportRenpho,
  onDeleteMeasurement,
  onUploadPhoto,
  onDeletePhoto,
  onAddLink,
  onUpdateLink,
  onShuffleLinkImage,
  onTogglePinLink,
  onDeleteLink,
  onSaveEvent,
  onDeleteEvent,
  onSkipEventDate,
  onToggleEventComplete,
  onSaveRoutine,
  onDeleteRoutine,
  onToggleRoutineComplete,
  onSaveNutritionPreferences,
  onSaveRecipe,
  onRateRecipe,
  onDeleteRecipe,
  onSetTrendFeedback,
  onAddMealPlanEntry,
  onToggleMealConsumed,
  onDeleteMealPlanEntry,
  onAddFoodLogEntry,
  onLogPlannedMeal,
  onDeleteFoodLogEntry,
  onAddShoppingItems,
  onToggleShoppingChecked,
  onDeleteShoppingItem,
  onClearCheckedShopping,
  onApplyStoreSplit,
  onAddWeeklyDeal,
  onImportWeeklyDeals,
  onDeleteWeeklyDeal,
  onClearAllWeeklyDeals,
  onSignOut,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [overviewSubView, setOverviewSubView] = useState<'today' | 'body'>('today');
  const [openVoiceInSchedule, setOpenVoiceInSchedule] = useState(false);
  const [nutritionInitialSubTab, setNutritionInitialSubTab] = useState<NutritionSubTab | null>(
    null,
  );
  const [nutritionInitialQuickLog, setNutritionInitialQuickLog] =
    useState<QuickFoodLogMode | null>(null);
  const [showQuickWeight, setShowQuickWeight] = useState(false);
  const [showRenphoImport, setShowRenphoImport] = useState(false);
  const [showScienceInfo, setShowScienceInfo] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showInstallHint, setShowInstallHint] = useState(false);
  const headerMenuRef = useRef<HTMLDivElement | null>(null);
  const pwaInstall = usePwaInstall();
  const { fontScale, setFontScale } = useFontScale();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toastAchievement, setToastAchievement] = useState<AchievementItem | null>(null);

  useEffect(() => {
    if (!showHeaderMenu) return;
    function handleOutsideClick(event: MouseEvent) {
      if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
        setShowHeaderMenu(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showHeaderMenu]);

  const todayDateKey = getLocalDateKey();

  const latestMeasurement = measurements[0] ?? null;
  const summary = useMemo(
    () => calculateNutritionSummary(profile, latestMeasurement),
    [profile, latestMeasurement],
  );
  const trendSeries = useMemo(() => buildWeightTrendSeries(measurements), [measurements]);
  const latestTrend = trendSeries[trendSeries.length - 1] ?? null;
  const waterTargetMl = useMemo(
    () => calculateWaterTargetMl(summary.currentWeightKg),
    [summary.currentWeightKg],
  );
  const nextMilestone = useMemo(
    () =>
      calculateNextMilestone(
        profile.start_weight_kg,
        summary.currentWeightKg,
        profile.target_weight_kg,
        2,
      ),
    [profile.start_weight_kg, summary.currentWeightKg, profile.target_weight_kg],
  );
  const weeklyCheck = useMemo(
    () => calculateWeeklyRealityCheck(trendSeries, summary.expectedWeeklyChangeKg),
    [trendSeries, summary.expectedWeeklyChangeKg],
  );

  const featureSettings = useMemo(
    () => normalizeFeatureSettings(profile.feature_settings),
    [profile.feature_settings],
  );
  const effectiveMotivationTheme: MotivationThemeId = featureSettings.motivation_themes
    ? motivationTheme
    : 'calm_science';
  const themeCfg = useMemo(
    () => getThemeConfig(effectiveMotivationTheme),
    [effectiveMotivationTheme],
  );

  // Wenn ein gerade geöffneter Haupt-Tab im Profil deaktiviert wurde, sauber zur Übersicht wechseln
  useEffect(() => {
    if (
      (activeTab === 'schedule' && !featureSettings.tab_schedule) ||
      (activeTab === 'training' && !featureSettings.tab_training) ||
      (activeTab === 'nutrition' && !featureSettings.tab_nutrition) ||
      (activeTab === 'motivation' && !featureSettings.tab_motivation)
    ) {
      setActiveTab('overview');
    }
  }, [activeTab, featureSettings]);

  // Phase 2: Heutige Termine, dynamische Sport-Kalorien & Routinen
  const todayOccurrences = useMemo(
    () =>
      getDayScheduleOccurrences(
        todayDateKey,
        calendarEvents,
        googleCalendar.externalEvents,
        summary.currentWeightKg,
      ),
    [todayDateKey, calendarEvents, googleCalendar.externalEvents, summary.currentWeightKg],
  );

  const todaySportSummary = useMemo(
    () => summarizeDailySportCalories(todayOccurrences),
    [todayOccurrences],
  );

  const todayConflictPairs = useMemo(
    () => getDayConflictPairs(todayOccurrences),
    [todayOccurrences],
  );

  const todayDynamicNutrition = useMemo(
    () => calculateDynamicDayNutrition(summary, profile, todaySportSummary.totalKcal),
    [summary, profile, todaySportSummary.totalKcal],
  );

  // Phase 3.5: Heute tatsächlich gegessen & Live-Kalorien-Countdown
  const todayFoodLogEntries = useMemo(
    () => foodLogEntries.filter((e) => e.log_date === todayDateKey),
    [foodLogEntries, todayDateKey],
  );

  const todayFoodLogSummary = useMemo(
    () => summarizeFoodLogDay(todayFoodLogEntries, todayDynamicNutrition),
    [todayFoodLogEntries, todayDynamicNutrition],
  );

  const openShoppingCount = useMemo(
    () => shoppingListItems.filter((i) => !i.is_checked).length,
    [shoppingListItems],
  );

  const todayDueRoutines = useMemo(
    () => routines.filter((r) => doesRoutineMatchDate(r, todayDateKey)),
    [routines, todayDateKey],
  );

  const todayDoneRoutineIds = useMemo(() => {
    const set = new Set<string>();
    for (const c of routineCompletions) {
      if (c.completed_date === todayDateKey) set.add(c.routine_id);
    }
    return set;
  }, [routineCompletions, todayDateKey]);

  const todayRoutinesDoneCount = useMemo(
    () => todayDueRoutines.filter((r) => todayDoneRoutineIds.has(r.id)).length,
    [todayDueRoutines, todayDoneRoutineIds],
  );

  const needAchievementsData =
    featureSettings.motivation_achievements || featureSettings.tab_motivation;
  const needCoachData = featureSettings.overview_coach || featureSettings.tab_motivation;

  const maxRoutineStreak = useMemo(() => {
    if (!needAchievementsData) return 0;
    let best = 0;
    for (const r of routines) {
      const st = calculateRoutineStreak(r, routineCompletions, todayDateKey);
      if (st.bestStreak > best) best = st.bestStreak;
    }
    return best;
  }, [needAchievementsData, routines, routineCompletions, todayDateKey]);

  const activityStreak = useMemo(
    () =>
      needAchievementsData
        ? calculateActivityStreak(
            measurements,
            todayCheckin,
            new Date(),
            routineCompletions,
            calendarEvents,
            workoutSessions,
          )
        : 0,
    [needAchievementsData, measurements, todayCheckin, routineCompletions, calendarEvents, workoutSessions],
  );

  const achievements = useMemo(
    () =>
      needAchievementsData
        ? evaluateAchievements(
            profile,
            measurements,
            trendSeries,
            photos,
            motivationLinks,
            todayCheckin,
            waterTargetMl,
            effectiveMotivationTheme,
            {
              calendarEvents,
              routines,
              routineCompletions,
              maxRoutineStreak,
              workoutSessions,
            },
          )
        : [],
    [
      needAchievementsData,
      profile,
      measurements,
      trendSeries,
      photos,
      motivationLinks,
      todayCheckin,
      waterTargetMl,
      effectiveMotivationTheme,
      calendarEvents,
      routines,
      routineCompletions,
      maxRoutineStreak,
      workoutSessions,
    ],
  );

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements],
  );

  const rankLabel = useMemo(
    () =>
      needAchievementsData || featureSettings.motivation_themes
        ? getThemeRankLabel(effectiveMotivationTheme, unlockedCount, achievements.length)
        : '',
    [
      needAchievementsData,
      featureSettings.motivation_themes,
      effectiveMotivationTheme,
      unlockedCount,
      achievements.length,
    ],
  );

  const coachMessages = useMemo(
    () =>
      needCoachData
        ? buildCoachMessages(
            profile,
            summary,
            trendSeries,
            photos.length,
            motivationLinks.length,
            todayCheckin,
            effectiveMotivationTheme,
            {
              sportKcal: todaySportSummary.totalKcal,
              completedSportSessions: todaySportSummary.completedSessions,
              plannedSportSessions: todaySportSummary.totalSessions,
              routinesDone: todayRoutinesDoneCount,
              routinesTotal: todayDueRoutines.length,
            },
          )
        : [],
    [
      needCoachData,
      profile,
      summary,
      trendSeries,
      photos.length,
      motivationLinks.length,
      todayCheckin,
      effectiveMotivationTheme,
      todaySportSummary,
      todayRoutinesDoneCount,
      todayDueRoutines.length,
    ],
  );

  const spotlightLinks = useMemo(() => {
    const pinned = motivationLinks.filter((l) => l.is_pinned);
    return pinned.length > 0 ? pinned : motivationLinks.slice(0, 3);
  }, [motivationLinks]);

  // Neu freigeschaltete Achievements während der Sitzung als "NEUES ACHIEVEMENT!"-Toast anzeigen
  const knownUnlockedIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const currentUnlocked = achievements.filter((a) => a.unlocked);
    if (knownUnlockedIdsRef.current === null) {
      knownUnlockedIdsRef.current = new Set(currentUnlocked.map((a) => a.id));
      return;
    }

    const newlyUnlocked = currentUnlocked.find((a) => !knownUnlockedIdsRef.current!.has(a.id));
    for (const item of currentUnlocked) {
      knownUnlockedIdsRef.current.add(item.id);
    }
    if (newlyUnlocked && featureSettings.motivation_achievements) {
      setToastAchievement(newlyUnlocked);
    }
  }, [achievements, featureSettings.motivation_achievements]);

  const hasSecondaryTabs =
    featureSettings.tab_schedule ||
    featureSettings.tab_training ||
    featureSettings.tab_nutrition ||
    featureSettings.tab_motivation;

  const totalToLose = profile.start_weight_kg - profile.target_weight_kg;
  const lostSoFar = profile.start_weight_kg - summary.currentWeightKg;
  const progressPct =
    totalToLose > 0.1
      ? Math.max(0, Math.min(100, Math.round((lostSoFar / totalToLose) * 100)))
      : 100;

  const totalMacroKcal = Math.max(
    1,
    todayDynamicNutrition.macros.proteinKcal +
      todayDynamicNutrition.macros.fatKcal +
      todayDynamicNutrition.macros.carbsKcal,
  );
  const proteinPct = Math.round((todayDynamicNutrition.macros.proteinKcal / totalMacroKcal) * 100);
  const fatPct = Math.round((todayDynamicNutrition.macros.fatKcal / totalMacroKcal) * 100);
  const carbsPct = Math.max(0, 100 - proteinPct - fatPct);

  const hasTodayFoodLog =
    featureSettings.tab_nutrition &&
    featureSettings.nutrition_eaten &&
    todayFoodLogSummary.entryCount > 0;
  const calorieTargetKcal = Math.max(1, todayDynamicNutrition.dynamicTargetKcal);
  const calorieUsedPct = hasTodayFoodLog
    ? Math.round((todayFoodLogSummary.eatenCaloriesKcal / calorieTargetKcal) * 100)
    : 0;
  const calorieRingCircumference = 2 * Math.PI * 34;
  const calorieRingOffset =
    calorieRingCircumference * (1 - Math.min(100, Math.max(0, calorieUsedPct)) / 100);
  const isOverCalorieTarget = hasTodayFoodLog && todayFoodLogSummary.remainingCaloriesKcal < 0;

  const proteinBarPct = hasTodayFoodLog
    ? Math.min(
        100,
        Math.round(
          (todayFoodLogSummary.eatenProteinG /
            Math.max(1, todayDynamicNutrition.macros.proteinGrams)) *
            100,
        ),
      )
    : proteinPct;
  const fatBarPct = hasTodayFoodLog
    ? Math.min(
        100,
        Math.round(
          (todayFoodLogSummary.eatenFatG / Math.max(1, todayDynamicNutrition.macros.fatGrams)) *
            100,
        ),
      )
    : fatPct;
  const carbsBarPct = hasTodayFoodLog
    ? Math.min(
        100,
        Math.round(
          (todayFoodLogSummary.eatenCarbsG /
            Math.max(1, todayDynamicNutrition.macros.carbsGrams)) *
            100,
        ),
      )
    : carbsPct;

  const waterPct = Math.min(
    100,
    Math.round((todayCheckin.water_ml / Math.max(1, waterTargetMl)) * 100),
  );
  const waterGoalReached = todayCheckin.water_ml >= waterTargetMl;
  const todayDateLabel = new Date().toLocaleDateString('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  function adjustWater(deltaMl: number) {
    const next = Math.max(0, Math.min(15000, todayCheckin.water_ml + deltaMl));
    onUpdateCheckin({ water_ml: next });
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteMeasurement(id);
    } finally {
      setDeletingId(null);
    }
  }

  const hasBodyHistorySection =
    featureSettings.overview_weight_progress ||
    featureSettings.overview_renpho ||
    featureSettings.overview_measurement_history ||
    featureSettings.overview_science_info;

  useEffect(() => {
    if (overviewSubView === 'body' && !hasBodyHistorySection) {
      setOverviewSubView('today');
    }
  }, [overviewSubView, hasBodyHistorySection]);

  return (
    <div
      className={`min-h-screen text-slate-900 transition-colors duration-300 dark:text-slate-100 ${
        hasSecondaryTabs ? 'pb-24 md:pb-16' : 'pb-16'
      } ${themeCfg.pageBgClass}`}
    >
      {/* Schlanke, ruhige Kopfzeile */}
      <header
        className={`sticky top-0 z-30 border-b bg-white/90 backdrop-blur-md dark:bg-slate-900/90 ${themeCfg.headerBorderClass}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ${themeCfg.brandIconBg}`}
            >
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold leading-tight sm:text-lg">
                TagesTakt
              </h1>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {featureSettings.motivation_themes && featureSettings.motivation_achievements
                  ? `${themeCfg.name} · ${rankLabel}`
                  : featureSettings.motivation_themes
                    ? themeCfg.name
                    : 'Gesundheitsorganisation'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Direkter 1-Klick-Zugang zu den Ansicht-/Bereichs-Haken */}
            <button
              type="button"
              onClick={() => onEditProfile(4)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Bereiche & Werte per Haken ein- oder ausblenden"
            >
              <SlidersHorizontal className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>Ansicht</span>
            </button>

            {/* Aufgeräumtes Menü-Popover für Profil, Theme, Hell/Dunkel, Backup & Abmelden */}
            <div className="relative" ref={headerMenuRef}>
              <button
                type="button"
                onClick={() => setShowHeaderMenu((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                aria-label="Menü öffnen"
                title="Profil, Design, Backup & Konto"
              >
                <Menu className="h-4 w-4" />
                <span className="hidden sm:inline">Menü</span>
              </button>

              {showHeaderMenu && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHeaderMenu(false);
                        onEditProfile(1);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Settings2 className="h-4 w-4 text-slate-400" />
                      <span>Profil &amp; Ziele bearbeiten</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowHeaderMenu(false);
                        onEditProfile(4);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                      <span>Bereiche &amp; Ansicht (Haken)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onToggleTheme();
                        setShowHeaderMenu(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {theme === 'light' ? (
                          <Moon className="h-4 w-4 text-slate-400" />
                        ) : (
                          <Sun className="h-4 w-4 text-amber-400" />
                        )}
                        <span>{theme === 'light' ? 'Dark Mode aktivieren' : 'Hellen Modus aktivieren'}</span>
                      </span>
                    </button>

                    {!pwaInstall.isInstalled && (
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const result = await pwaInstall.triggerInstall();
                            if (result === 'manual') {
                              setShowInstallHint((prev) => !prev);
                            } else {
                              setShowInstallHint(false);
                              setShowHeaderMenu(false);
                            }
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
                        >
                          <Smartphone className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                          <span>Als App auf Handy installieren</span>
                        </button>
                        {showInstallHint && (
                          <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] leading-snug text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
                            {pwaInstall.isIos
                              ? 'Tippe unten in Safari auf Teilen (□↑) → „Zum Home-Bildschirm“.'
                              : 'Tippe oben rechts im Browser auf ⋮ → „App installieren“ oder „Zum Startbildschirm hinzufügen“.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Schriftgröße pro Gerät (für bessere Lesbarkeit am Smartphone) */}
                  <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Schriftgröße (dieses Gerät)
                    </p>
                    <div className="grid grid-cols-3 gap-1 px-1.5">
                      {(
                        [
                          { id: 'normal', label: 'Normal' },
                          { id: 'large', label: 'Groß' },
                          { id: 'xlarge', label: 'Sehr groß' },
                        ] as Array<{ id: FontScaleMode; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFontScale(opt.id)}
                          className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                            fontScale === opt.id
                              ? 'bg-teal-600 text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {featureSettings.motivation_themes && (
                    <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                      <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Motivations-Welt
                      </p>
                      <div className="px-1.5">
                        <ThemePicker
                          value={motivationTheme}
                          onChange={(next) => {
                            onChangeMotivationTheme(next);
                            setShowHeaderMenu(false);
                          }}
                          variant="dropdown"
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Datensicherung
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        downloadJsonBackup({
                          profile,
                          measurements,
                          todayCheckin,
                          motivationLinks,
                          photos,
                          calendarEvents,
                          routines,
                          routineCompletions,
                          nutritionPreferences,
                          recipes,
                          trendFeedback,
                          mealPlanEntries,
                          foodLogEntries,
                          shoppingListItems,
                          storeWeeklyDeals,
                          trainingExercises,
                          trainingPlans,
                          workoutSessions,
                          workoutSetLogs,
                          workoutPlaylists,
                        });
                        setShowHeaderMenu(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Download className="h-3.5 w-3.5 text-slate-400" />
                        Komplettes Backup
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        downloadMeasurementsCsv(measurements);
                        setShowHeaderMenu(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileSpreadsheet className="h-3.5 w-3.5 text-slate-400" />
                        Waagendaten (Excel)
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">CSV</span>
                    </button>
                  </div>

                  <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHeaderMenu(false);
                        void onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Abmelden</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bereichs-Navigation (Desktop/Tablet – auf Smartphone als feste Bottom-Bar unten!) */}
        {hasSecondaryTabs && (
        <div className="mx-auto hidden max-w-6xl px-4 pb-2.5 sm:px-6 md:block">
          <nav className="inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100/90 p-1 text-xs font-semibold sm:text-sm dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 transition ${
                activeTab === 'overview'
                  ? themeCfg.tabOverviewActive
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Heute</span>
            </button>

            {featureSettings.tab_schedule && (
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 transition ${
                activeTab === 'schedule'
                  ? themeCfg.tabScheduleActive
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <CalendarClock className="h-4 w-4" />
              <span>{themeCfg.scheduleTabLabel}</span>
              {todayOccurrences.length > 0 && (
                <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {todayOccurrences.length}
                </span>
              )}
            </button>
            )}

            {featureSettings.tab_training && (
            <button
              type="button"
              onClick={() => setActiveTab('training')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 transition ${
                activeTab === 'training'
                  ? themeCfg.tabTrainingActive
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Dumbbell className="h-4 w-4" />
              <span>{themeCfg.trainingTabLabel}</span>
              {activeWorkoutDraft && (
                <span className="h-2 w-2 rounded-full bg-emerald-500" title="Live-Workout aktiv" />
              )}
            </button>
            )}

            {featureSettings.tab_nutrition && (
            <button
              type="button"
              onClick={() => setActiveTab('nutrition')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 transition ${
                activeTab === 'nutrition'
                  ? themeCfg.tabNutritionActive
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Utensils className="h-4 w-4" />
              <span>{themeCfg.nutritionTabLabel}</span>
              {featureSettings.nutrition_shopping && openShoppingCount > 0 && (
                <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {openShoppingCount}
                </span>
              )}
            </button>
            )}

            {featureSettings.tab_motivation && (
            <button
              type="button"
              onClick={() => setActiveTab('motivation')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 transition ${
                activeTab === 'motivation'
                  ? themeCfg.tabMotivationActive
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Trophy className="h-4 w-4" />
              <span>{themeCfg.motivationTabLabel}</span>
            </button>
            )}
          </nav>
        </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {activeTab === 'schedule' && featureSettings.tab_schedule ? (
          <Suspense fallback={<SectionLoadingFallback label="Lade Tagesplan..." />}>
            <ScheduleSection
              profile={profile}
              summary={summary}
              themeId={effectiveMotivationTheme}
              todayDateKey={todayDateKey}
              selectedDateKey={selectedDateKey}
              onSelectDateKey={onSelectDateKey}
              events={calendarEvents}
              routines={routines}
              routineCompletions={routineCompletions}
              schemaMissing={scheduleSchemaMissing}
              google={googleCalendar}
              onSaveEvent={onSaveEvent}
              onDeleteEvent={onDeleteEvent}
              onSkipEventDate={onSkipEventDate}
              onToggleEventComplete={onToggleEventComplete}
              onSaveRoutine={onSaveRoutine}
              onDeleteRoutine={onDeleteRoutine}
              onToggleRoutineComplete={onToggleRoutineComplete}
              openVoiceOnMount={openVoiceInSchedule}
              onConsumeOpenVoice={() => setOpenVoiceInSchedule(false)}
              featureSettings={featureSettings}
            />
          </Suspense>
        ) : activeTab === 'training' && featureSettings.tab_training ? (
          <Suspense fallback={<SectionLoadingFallback label="Lade Training..." />}>
            <TrainingSection
              themeId={effectiveMotivationTheme}
              todayDateKey={todayDateKey}
              bodyWeightKg={summary.currentWeightKg}
              exercises={trainingExercises}
              plans={trainingPlans}
              sessions={workoutSessions}
              setLogs={workoutSetLogs}
              playlists={workoutPlaylists}
              motivationLinks={motivationLinks}
              schemaMissing={trainingSchemaMissing}
              googleCalendarConnected={googleCalendar.isConnected}
              activeWorkoutDraft={activeWorkoutDraft}
              onChangeActiveWorkoutDraft={onChangeActiveWorkoutDraft}
              onSaveExercise={onSaveTrainingExercise}
              onDeleteExercise={onDeleteTrainingExercise}
              onSavePlan={onSaveTrainingPlan}
              onDeletePlan={onDeleteTrainingPlan}
              onFinishWorkout={onFinishWorkout}
              onDeleteWorkoutSession={onDeleteWorkoutSession}
              onSavePlaylist={onSaveWorkoutPlaylist}
              onDeletePlaylist={onDeleteWorkoutPlaylist}
              featureSettings={featureSettings}
            />
          </Suspense>
        ) : activeTab === 'nutrition' && featureSettings.tab_nutrition ? (
          <Suspense fallback={<SectionLoadingFallback label="Lade Ernährung..." />}>
            <NutritionSection
              userId={userId}
              profile={profile}
              summary={summary}
              themeId={effectiveMotivationTheme}
              todayDateKey={todayDateKey}
              selectedDateKey={selectedDateKey}
              onSelectDateKey={onSelectDateKey}
              calendarEvents={calendarEvents}
              externalGoogleEvents={googleCalendar.externalEvents}
              preferences={nutritionPreferences}
              recipes={recipes}
              trendFeedback={trendFeedback}
              mealPlanEntries={mealPlanEntries}
              foodLogEntries={foodLogEntries}
              shoppingListItems={shoppingListItems}
              storeWeeklyDeals={storeWeeklyDeals}
              schemaMissing={nutritionSchemaMissing}
              initialSubTab={nutritionInitialSubTab}
              initialQuickLogMode={nutritionInitialQuickLog}
              onConsumeInitialAction={() => {
                setNutritionInitialSubTab(null);
                setNutritionInitialQuickLog(null);
              }}
              onSavePreferences={onSaveNutritionPreferences}
              onSaveRecipe={onSaveRecipe}
              onRateRecipe={onRateRecipe}
              onDeleteRecipe={onDeleteRecipe}
              onSetTrendFeedback={onSetTrendFeedback}
              onAddMealPlanEntry={onAddMealPlanEntry}
              onToggleMealConsumed={onToggleMealConsumed}
              onDeleteMealPlanEntry={onDeleteMealPlanEntry}
              onAddFoodLogEntry={onAddFoodLogEntry}
              onLogPlannedMeal={onLogPlannedMeal}
              onDeleteFoodLogEntry={onDeleteFoodLogEntry}
              onAddShoppingItems={onAddShoppingItems}
              onToggleShoppingChecked={onToggleShoppingChecked}
              onDeleteShoppingItem={onDeleteShoppingItem}
              onClearCheckedShopping={onClearCheckedShopping}
              onApplyStoreSplit={onApplyStoreSplit}
              onAddWeeklyDeal={onAddWeeklyDeal}
              onImportWeeklyDeals={onImportWeeklyDeals}
              onDeleteWeeklyDeal={onDeleteWeeklyDeal}
              onClearAllWeeklyDeals={onClearAllWeeklyDeals}
              featureSettings={featureSettings}
              onOpenFeatureSettings={() => onEditProfile(4)}
            />
          </Suspense>
        ) : activeTab === 'motivation' && featureSettings.tab_motivation ? (
          <Suspense fallback={<SectionLoadingFallback label="Lade Motivation..." />}>
            <MotivationSection
              themeId={effectiveMotivationTheme}
              activityStreak={activityStreak}
              personalWhy={profile.personal_why}
              achievements={achievements}
              coachMessages={coachMessages}
              photos={photos}
              links={motivationLinks}
              latestWeightKg={summary.currentWeightKg}
              latestBodyFatPct={latestMeasurement?.body_fat_pct ?? null}
              onChangeTheme={onChangeMotivationTheme}
              onSavePersonalWhy={onSavePersonalWhy}
              onUploadPhoto={onUploadPhoto}
              onDeletePhoto={onDeletePhoto}
              onAddLink={onAddLink}
              onUpdateLink={onUpdateLink}
              onShuffleLinkImage={onShuffleLinkImage}
              onTogglePinLink={onTogglePinLink}
              onDeleteLink={onDeleteLink}
              featureSettings={featureSettings}
              onOpenFeatureSettings={() => onEditProfile(4)}
            />
          </Suspense>
        ) : (
          <>
            {/* Ruhige Kopfzeile ohne Extra-Kasten: Begrüßung links, Heute / Verlauf rechts */}
            <section
              className={`flex flex-wrap items-center justify-between gap-3 ${
                overviewSubView === 'today' ? 'mx-auto max-w-3xl' : ''
              }`}
            >
              <div className="min-w-0">
                <h2 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">
                  Hallo {profile.display_name || 'du'}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>{todayDateLabel}</span>
                  {featureSettings.motivation_achievements && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                        <Flame className="h-3.5 w-3.5 text-amber-500" />
                        {activityStreak} {activityStreak === 1 ? 'Tag' : 'Tage'}{' '}
                        {themeCfg.streakLabel}
                      </span>
                    </>
                  )}
                </p>
              </div>

              {hasBodyHistorySection && (
                <div className="inline-flex shrink-0 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 text-xs font-semibold dark:border-slate-800 dark:bg-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setOverviewSubView('today')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                      overviewSubView === 'today'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    <span>Heute</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverviewSubView('body')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                      overviewSubView === 'body'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span className="sm:hidden">Verlauf</span>
                    <span className="hidden sm:inline">Waage &amp; Verlauf</span>
                  </button>
                </div>
              )}
            </section>

            {overviewSubView === 'today' ? (
              <div className="mx-auto max-w-3xl space-y-4 sm:space-y-5">
                {/* Warnungen (Sicherheitsuntergrenze / Katch-McArdle-Fallback) */}
                {(summary.safetyFloorApplied || summary.formulaFallbackToMifflin) && (
                  <div className="space-y-2">
                    {summary.safetyFloorApplied && (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          Gesundheitlicher Schutz aktiv: Dein gewähltes Defizit von{' '}
                          {summary.requestedDeficitKcal} kcal wurde auf die sinnvolle Untergrenze von{' '}
                          <strong>{summary.safetyFloorKcal} kcal/Tag</strong> begrenzt (effektives
                          Ruhetag-Defizit: {summary.effectiveDeficitKcal} kcal).
                        </span>
                      </div>
                    )}
                    {summary.formulaFallbackToMifflin && (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                          Du hast Katch-McArdle gewählt, aber noch keinen Körperfettanteil hinterlegt.
                          Bis zum ersten RENPHO-Import rechnet TagesTakt automatisch mit Mifflin-St Jeor.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Tages-Cockpit: EIN gemeinsamer, ruhiger Energie- & Makro-Block */}
                {(featureSettings.overview_calories || featureSettings.overview_macros) && (
                  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    {featureSettings.overview_calories && (
                      <div className="flex items-center gap-4 sm:gap-6">
                        {/* Fortschritts-Ring */}
                        <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">
                          <svg
                            viewBox="0 0 84 84"
                            className="h-full w-full -rotate-90"
                            aria-hidden="true"
                          >
                            <circle
                              cx="42"
                              cy="42"
                              r="34"
                              fill="none"
                              strokeWidth="7"
                              className="stroke-slate-100 dark:stroke-slate-800"
                            />
                            <circle
                              cx="42"
                              cy="42"
                              r="34"
                              fill="none"
                              strokeWidth="7"
                              strokeLinecap="round"
                              strokeDasharray={calorieRingCircumference}
                              strokeDashoffset={calorieRingOffset}
                              className={`transition-all duration-500 ${
                                isOverCalorieTarget
                                  ? 'stroke-rose-500 dark:stroke-rose-400'
                                  : THEME_RING_STROKE[effectiveMotivationTheme]
                              }`}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-base font-extrabold tabular-nums leading-none sm:text-lg">
                              {hasTodayFoodLog ? `${calorieUsedPct}%` : '0%'}
                            </span>
                            <span className="mt-0.5 text-[10px] font-medium text-slate-400">
                              {hasTodayFoodLog ? 'genutzt' : 'offen'}
                            </span>
                          </div>
                        </div>

                        {/* Kalorien-Hauptwert & Kontext */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              {hasTodayFoodLog
                                ? isOverCalorieTarget
                                  ? 'Über Tagesziel'
                                  : 'Noch offen heute'
                                : todaySportSummary.totalKcal > 0
                                  ? 'Tagesziel (inkl. Sport)'
                                  : 'Kalorienziel heute'}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              BMR {summary.bmrKcal} kcal
                            </span>
                          </div>

                          <p
                            className={`mt-0.5 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl ${
                              isOverCalorieTarget ? 'text-rose-600 dark:text-rose-400' : ''
                            }`}
                          >
                            {hasTodayFoodLog
                              ? Math.abs(todayFoodLogSummary.remainingCaloriesKcal)
                              : todayDynamicNutrition.dynamicTargetKcal}{' '}
                            <span className="text-base font-semibold text-slate-400">kcal</span>
                          </p>

                          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                            {hasTodayFoodLog ? (
                              <>
                                <strong className="text-slate-700 dark:text-slate-200">
                                  {todayFoodLogSummary.eatenCaloriesKcal}
                                </strong>{' '}
                                / {todayDynamicNutrition.dynamicTargetKcal} kcal gegessen
                                {todaySportSummary.totalKcal > 0 && (
                                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    {' '}
                                    · +{todaySportSummary.totalKcal} Sport
                                  </span>
                                )}
                              </>
                            ) : todaySportSummary.totalKcal > 0 ? (
                              <>
                                Ruhetag {summary.restDayTargetKcal} +{' '}
                                <strong className="text-emerald-600 dark:text-emerald-400">
                                  {todaySportSummary.totalKcal} kcal Sport
                                </strong>
                              </>
                            ) : (
                              <>
                                Ruhetag {summary.restDayTdeeKcal} − {summary.effectiveDeficitKcal}{' '}
                                kcal Defizit
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Integrierte 3-Spalten-Makros */}
                    {featureSettings.overview_macros && (
                      <div
                        className={
                          featureSettings.overview_calories
                            ? 'mt-5 border-t border-slate-100 pt-4 dark:border-slate-800'
                            : ''
                        }
                      >
                        <div className="mb-2.5 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {hasTodayFoodLog ? 'Makros heute (gegessen / Ziel)' : 'Tages-Makros'}
                          </span>
                          <span>Basis {todayDynamicNutrition.macros.referenceWeightKg} kg</span>
                        </div>

                        <div className="grid grid-cols-3 gap-3 sm:gap-5">
                          <div>
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                                Protein
                              </span>
                              {!hasTodayFoodLog && (
                                <span className="text-[11px] text-slate-400">{proteinPct}%</span>
                              )}
                            </div>
                            <p className="mt-0.5 text-sm font-extrabold tabular-nums sm:text-base">
                              {hasTodayFoodLog ? (
                                <>
                                  {Math.round(todayFoodLogSummary.eatenProteinG)}
                                  <span className="text-xs font-normal text-slate-400">
                                    /{todayDynamicNutrition.macros.proteinGrams}g
                                  </span>
                                </>
                              ) : (
                                `${todayDynamicNutrition.macros.proteinGrams} g`
                              )}
                            </p>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-teal-500 transition-all"
                                style={{ width: `${proteinBarPct}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                                Fette
                              </span>
                              {!hasTodayFoodLog && (
                                <span className="text-[11px] text-slate-400">{fatPct}%</span>
                              )}
                            </div>
                            <p className="mt-0.5 text-sm font-extrabold tabular-nums sm:text-base">
                              {hasTodayFoodLog ? (
                                <>
                                  {Math.round(todayFoodLogSummary.eatenFatG)}
                                  <span className="text-xs font-normal text-slate-400">
                                    /{todayDynamicNutrition.macros.fatGrams}g
                                  </span>
                                </>
                              ) : (
                                `${todayDynamicNutrition.macros.fatGrams} g`
                              )}
                            </p>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-amber-500 transition-all"
                                style={{ width: `${fatBarPct}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="truncate text-xs font-semibold text-sky-600 dark:text-sky-400">
                                Kohlenh.
                              </span>
                              {!hasTodayFoodLog && (
                                <span className="text-[11px] text-slate-400">{carbsPct}%</span>
                              )}
                            </div>
                            <p className="mt-0.5 text-sm font-extrabold tabular-nums sm:text-base">
                              {hasTodayFoodLog ? (
                                <>
                                  {Math.round(todayFoodLogSummary.eatenCarbsG)}
                                  <span className="text-xs font-normal text-slate-400">
                                    /{todayDynamicNutrition.macros.carbsGrams}g
                                  </span>
                                </>
                              ) : (
                                `${todayDynamicNutrition.macros.carbsGrams} g`
                              )}
                            </p>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-sky-500 transition-all"
                                style={{ width: `${carbsBarPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* Ruhige Schnell-Aktionen direkt unter dem Energie-Block */}
                <section className="flex flex-wrap gap-2">
                  {featureSettings.tab_nutrition && featureSettings.nutrition_eaten && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDateKey(todayDateKey);
                        setNutritionInitialSubTab('eaten');
                        setNutritionInitialQuickLog('photo');
                        setActiveTab('nutrition');
                      }}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold shadow-xs transition sm:text-sm ${themeCfg.primaryButtonBg}`}
                    >
                      <Camera className="h-4 w-4" />
                      <span>+ Essen / Foto</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowQuickWeight(true)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                      featureSettings.tab_nutrition && featureSettings.nutrition_eaten
                        ? 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                        : `shadow-xs ${themeCfg.primaryButtonBg}`
                    }`}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Gewicht</span>
                    <Mic className="h-3.5 w-3.5 opacity-60" />
                  </button>

                  {featureSettings.tab_training && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('training')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      {activeWorkoutDraft ? (
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      ) : (
                        <Dumbbell className="h-4 w-4 text-slate-400" />
                      )}
                      <span>{activeWorkoutDraft ? 'Live-Workout' : 'Workout'}</span>
                    </button>
                  )}
                </section>

                {/* Kompakte 2-Spalten-Kacheln: Gewicht & Wasser nebeneinander */}
                {(featureSettings.overview_weight_progress || featureSettings.overview_checkin) && (
                  <section
                    className={`grid gap-3 sm:gap-4 ${
                      featureSettings.overview_weight_progress && featureSettings.overview_checkin
                        ? 'grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    {/* Kachel 1: Gewicht & Etappe */}
                    {featureSettings.overview_weight_progress && (
                      <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                              <Scale className="h-3.5 w-3.5 text-emerald-500" />
                              Gewicht
                            </span>
                            <span className="text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                              {progressPct}%
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-baseline gap-1.5">
                            <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                              {summary.currentWeightKg}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">kg</span>
                          </div>

                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            Ziel {profile.target_weight_kg} kg · BMI {summary.bmi}
                          </p>
                        </div>

                        <div className="mt-3">
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {nextMilestone ? (
                              <span className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-emerald-700 dark:text-emerald-400">
                                <Flag className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  Etappe {nextMilestone.nextWeightKg.toFixed(1)} kg
                                </span>
                              </span>
                            ) : (
                              <span className="truncate">
                                {weeklyCheck.status !== 'need_more_data'
                                  ? weeklyCheck.summaryText
                                  : summary.remainingKgToTarget > 0
                                    ? `noch ${summary.remainingKgToTarget} kg`
                                    : 'Ziel erreicht!'}
                              </span>
                            )}
                            {hasBodyHistorySection && (
                              <button
                                type="button"
                                onClick={() => setOverviewSubView('body')}
                                className="shrink-0 font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                              >
                                Kurve →
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Kachel 2: Wasser mit 1-Tap +250 ml */}
                    {featureSettings.overview_checkin && (
                      <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div>
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                              <Droplets className="h-3.5 w-3.5 text-sky-500" />
                              Wasser
                            </span>
                            <div className="flex items-center gap-1">
                              {todayCheckin.water_ml > 0 && (
                                <button
                                  type="button"
                                  onClick={() => adjustWater(-250)}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                  title="250 ml abziehen"
                                  aria-label="250 ml abziehen"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => adjustWater(250)}
                                className="inline-flex items-center gap-0.5 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700 transition hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                              >
                                <Plus className="h-3 w-3" />
                                <span>250</span>
                              </button>
                            </div>
                          </div>

                          <div className="mt-1.5 flex items-baseline gap-1">
                            <span className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                              {(todayCheckin.water_ml / 1000).toFixed(2).replace('.', ',')}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">
                              / {(waterTargetMl / 1000).toFixed(1).replace('.', ',')} L
                            </span>
                          </div>

                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {waterGoalReached ? 'Wasserziel erreicht!' : `${waterPct}% vom Tagesziel`}
                          </p>
                        </div>

                        <div className="mt-3">
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-sky-500 transition-all"
                              style={{ width: `${waterPct}%` }}
                            />
                          </div>

                          <div className="mt-2 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Schnell-Trinklog</span>
                            <button
                              type="button"
                              onClick={() => adjustWater(500)}
                              className="font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400"
                            >
                              +500 ml
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* EINE ruhige Tagesliste „Heute dran“ ohne Box-in-Box */}
                {featureSettings.tab_schedule && (
                  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                          <CalendarClock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                          <span>Heute dran</span>
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {todaySportSummary.totalKcal > 0
                            ? `+${todaySportSummary.totalKcal} kcal Sport eingeplant · ${todayRoutinesDoneCount}/${todayDueRoutines.length} Routinen erledigt`
                            : featureSettings.schedule_routines && todayDueRoutines.length > 0
                              ? `${todayRoutinesDoneCount} von ${todayDueRoutines.length} Routinen erledigt`
                              : 'Termine, Sport und tägliche Routinen im Blick'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenVoiceInSchedule(true);
                            setActiveTab('schedule');
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                          title="Termin oder Routine einsprechen"
                          aria-label="Termin oder Routine einsprechen"
                        >
                          <Mic className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('schedule')}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40"
                        >
                          <span>{themeCfg.scheduleTabLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {todayConflictPairs.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/45 dark:text-amber-100">
                        <span className="font-semibold">
                          Überschneidung:{' '}
                          <strong>{todayConflictPairs[0].first.title}</strong> (
                          {todayConflictPairs[0].first.startTime}) &amp;{' '}
                          <strong>{todayConflictPairs[0].second.title}</strong> (
                          {todayConflictPairs[0].second.startTime})
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('schedule')}
                          className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                        >
                          Lösen
                        </button>
                      </div>
                    )}

                    {todayOccurrences.length === 0 &&
                    (!featureSettings.schedule_routines || todayDueRoutines.length === 0) ? (
                      <p className="mt-4 border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        Für heute sind noch keine Termine oder Routinen eingetragen.
                      </p>
                    ) : (
                      <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                        {todayOccurrences.slice(0, 4).map((occ) => {
                          const meta = EVENT_CATEGORY_META[occ.category];
                          return (
                            <li
                              key={occ.occurrenceKey}
                              className="flex items-center justify-between gap-3 py-2.5 text-xs sm:text-sm"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`}
                                />
                                <span className="shrink-0 font-semibold tabular-nums text-slate-400">
                                  {occ.startTime ?? 'Tag'}
                                </span>
                                <span
                                  className={`truncate font-semibold ${
                                    occ.isCompleted ? 'line-through opacity-55' : ''
                                  }`}
                                >
                                  {occ.title}
                                </span>
                              </div>
                              {occ.sportCaloriesKcal > 0 && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                  +{occ.sportCaloriesKcal} kcal
                                </span>
                              )}
                            </li>
                          );
                        })}

                        {featureSettings.schedule_routines &&
                          todayDueRoutines.slice(0, 4).map((routine) => {
                            const isDone = todayDoneRoutineIds.has(routine.id);
                            const streak = calculateRoutineStreak(
                              routine,
                              routineCompletions,
                              todayDateKey,
                            );
                            return (
                              <li key={routine.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onToggleRoutineComplete(
                                      routine.id,
                                      todayDateKey,
                                      !isDone,
                                    )
                                  }
                                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-xs transition hover:opacity-90 sm:text-sm"
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    <span
                                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition ${
                                        isDone
                                          ? 'border-emerald-500 bg-emerald-500 text-white'
                                          : 'border-slate-300 dark:border-slate-600'
                                      }`}
                                    >
                                      {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                                    </span>
                                    <span
                                      className={`truncate font-semibold ${
                                        isDone ? 'text-slate-400 line-through' : ''
                                      }`}
                                    >
                                      {routine.title}
                                    </span>
                                  </span>
                                  <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-400">
                                    {streak.currentStreak}×
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                      </ul>
                    )}
                  </section>
                )}

                {/* Kompakte Schlaf- & Energie-Zeile (Wasser liegt bereits oben neben Gewicht) */}
                {featureSettings.overview_checkin && (
                  <DailyCheckinCard
                    themeId={effectiveMotivationTheme}
                    checkin={todayCheckin}
                    waterTargetMl={waterTargetMl}
                    variant="compact-row"
                    onUpdate={onUpdateCheckin}
                  />
                )}

                {/* Kompakter Tages-Impuls (großes Artwork & Vorbild bleiben im Motivations-Tab) */}
                {featureSettings.overview_coach && (
                  <CoachBanner
                    themeId={effectiveMotivationTheme}
                    messages={coachMessages}
                    unlockedCount={unlockedCount}
                    totalAchievements={achievements.length}
                    spotlightLinks={featureSettings.motivation_links ? spotlightLinks : []}
                    showAchievements={featureSettings.motivation_achievements}
                    compact
                    onShuffleIdolImage={onShuffleLinkImage}
                    onOpenMotivationTab={
                      featureSettings.tab_motivation ? () => setActiveTab('motivation') : undefined
                    }
                  />
                )}
              </div>
            ) : (
              <>
                {/* Aktions-Leiste für Waage & Verlauf */}
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <h3 className="text-sm font-bold">Waage, Körperanalyse &amp; Verlauf</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Aktuell <strong>{summary.currentWeightKg} kg</strong>
                      {latestTrend ? ` · 7-Tage-Trend: ${latestTrend.trend7dKg} kg` : ''} ·{' '}
                      {measurements.length} Messungen
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuickWeight(true)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-xs ${themeCfg.primaryButtonBg}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Gewicht eintragen</span>
                    </button>
                    {featureSettings.overview_renpho && (
                      <button
                        type="button"
                        onClick={() => setShowRenphoImport(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>RENPHO CSV-Import</span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Gewichtskurve mit 7-Tage-Trend */}
                {featureSettings.overview_weight_progress && (
                  <Suspense fallback={<SectionLoadingFallback label="Lade Gewichtskurve..." />}>
                    <WeightChartCard series={trendSeries} targetWeightKg={profile.target_weight_kg} />
                  </Suspense>
                )}

                {/* Vollständiges RENPHO-Körperprofil */}
                {featureSettings.overview_renpho && <RenphoMetricsGrid latest={latestMeasurement} />}

                {/* Letzte Messungen */}
                {featureSettings.overview_measurement_history && (
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-bold">Messhistorie ({measurements.length})</h2>
                  </div>

                  {measurements.length === 0 ? (
                    <p className="text-sm text-slate-500">Noch keine Messungen gespeichert.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <th className="pb-2.5 pr-4 font-medium">Datum</th>
                            <th className="pb-2.5 pr-4 font-medium">Gewicht</th>
                            {featureSettings.overview_renpho && (
                              <>
                                <th className="pb-2.5 pr-4 font-medium">Körperfett</th>
                                <th className="pb-2.5 pr-4 font-medium">Muskelmasse</th>
                              </>
                            )}
                            <th className="pb-2.5 pr-4 font-medium">Quelle</th>
                            <th className="pb-2.5 text-right font-medium">Aktion</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          {measurements.slice(0, 15).map((m) => (
                            <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300">
                                {new Date(m.measured_at).toLocaleString('de-DE', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                              <td className="py-2.5 pr-4 font-semibold">{m.weight_kg.toFixed(1)} kg</td>
                              {featureSettings.overview_renpho && (
                                <>
                                  <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                                    {m.body_fat_pct != null ? `${m.body_fat_pct.toFixed(1)} %` : '–'}
                                  </td>
                                  <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                                    {m.muscle_mass_kg != null ? `${m.muscle_mass_kg.toFixed(1)} kg` : '–'}
                                  </td>
                                </>
                              )}
                              <td className="py-2.5 pr-4">
                                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {SOURCE_LABELS[m.source]}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  disabled={deletingId === m.id}
                                  onClick={() => handleDelete(m.id)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/40"
                                  title="Messung löschen"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {measurements.length > 15 && (
                        <p className="mt-3 text-xs text-slate-400">
                          Zeige die neuesten 15 von {measurements.length} gespeicherten Messungen (alle
                          fließen in die Verlaufskurve ein).
                        </p>
                      )}
                    </div>
                  )}
                </section>
                )}

                {/* Aufklappbare wissenschaftliche Erklärung */}
                {featureSettings.overview_science_info && (
                <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setShowScienceInfo((prev) => !prev)}
                    className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2">
                      <Info className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                      Wissenschaftliche Grundlage: Wie werden deine Werte berechnet?
                    </span>
                    {showScienceInfo ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  {showScienceInfo && (
                    <div className="grid gap-4 border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-slate-600 sm:grid-cols-3 dark:border-slate-800 dark:text-slate-300">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          1. Grundumsatz (
                          {summary.usedFormula === 'katch_mcardle'
                            ? 'Katch-McArdle'
                            : 'Mifflin-St Jeor'}
                          )
                        </p>
                        <p className="mt-1">
                          Berechnet deinen Energieverbrauch in völliger Ruhe ({summary.bmrKcal} kcal/Tag)
                          auf Basis von Alter ({summary.ageYears} J.), Größe ({profile.height_cm} cm)
                          und deinem aktuellen Gewicht ({summary.currentWeightKg} kg).
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          2. Ruhetag-PAL ({ACTIVITY_LEVEL_META[profile.activity_level].shortLabel} · ×
                          {summary.palFactor.toFixed(2)})
                        </p>
                        <p className="mt-1">
                          Multipliziert den Grundumsatz mit deiner Alltagsbewegung ohne Sport (={' '}
                          {summary.restDayTdeeKcal} kcal). So addiert TagesTakt jede geplante &amp; erledigte
                          Sporteinheit sauber nach Netto-MET (MET − 1) ohne Doppelzählung.
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          3. Nachhaltiges Defizit &amp; Muskelerhalt
                        </p>
                        <p className="mt-1">
                          1 kg Körperfett entspricht ~7.700 kcal. Ausreichend Protein (
                          {profile.protein_g_per_kg} g/kg Zielgewicht) schützt beim Abnehmen deine
                          Muskulatur und sorgt für längere Sättigung.
                        </p>
                      </div>
                    </div>
                  )}
                </section>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Feste, daumenfreundliche Smartphone-Navigationsleiste am unteren Rand */}
      {hasSecondaryTabs && (
        <nav
          aria-label="Hauptnavigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5 shadow-lg backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-900/95"
        >
          <div className="mx-auto flex max-w-lg items-center justify-around gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                activeTab === 'overview'
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <LayoutDashboard className="h-5 w-5" />
              <span>Heute</span>
            </button>

            {featureSettings.tab_schedule && (
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  activeTab === 'schedule'
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <CalendarClock className="h-5 w-5" />
                <span>Plan</span>
              </button>
            )}

            {featureSettings.tab_training && (
              <button
                type="button"
                onClick={() => setActiveTab('training')}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  activeTab === 'training'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Dumbbell className="h-5 w-5" />
                {activeWorkoutDraft && (
                  <span className="absolute right-1/4 top-1 h-2 w-2 rounded-full bg-emerald-500" />
                )}
                <span>Training</span>
              </button>
            )}

            {featureSettings.tab_nutrition && (
              <button
                type="button"
                onClick={() => setActiveTab('nutrition')}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  activeTab === 'nutrition'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Utensils className="h-5 w-5" />
                <span>Essen</span>
              </button>
            )}

            {featureSettings.tab_motivation && (
              <button
                type="button"
                onClick={() => setActiveTab('motivation')}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  activeTab === 'motivation'
                    ? 'text-purple-700 dark:text-purple-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Trophy className="h-5 w-5" />
                <span>Erfolge</span>
              </button>
            )}
          </div>
        </nav>
      )}

      {showQuickWeight && (
        <Suspense fallback={null}>
          <QuickWeightModal
            heightCm={profile.height_cm}
            lastWeightKg={summary.currentWeightKg}
            onSave={onAddMeasurement}
            onClose={() => setShowQuickWeight(false)}
          />
        </Suspense>
      )}

      {showRenphoImport && (
        <Suspense fallback={null}>
          <RenphoImportModal
            onImport={onImportRenpho}
            onClose={() => setShowRenphoImport(false)}
          />
        </Suspense>
      )}

      {featureSettings.motivation_achievements && toastAchievement && (
        <AchievementToast
          achievement={toastAchievement}
          themeId={effectiveMotivationTheme}
          onDismiss={() => setToastAchievement(null)}
        />
      )}
    </div>
  );
}
