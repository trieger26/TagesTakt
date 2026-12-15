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
  Moon,
  Plus,
  Scale,
  Settings2,
  SlidersHorizontal,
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
  const headerMenuRef = useRef<HTMLDivElement | null>(null);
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

  const visibleMetricCardCount =
    Number(featureSettings.overview_calories) +
    Number(featureSettings.overview_macros) +
    Number(featureSettings.overview_weight_progress);

  const metricGridColsClass =
    visibleMetricCardCount === 1
      ? 'md:grid-cols-1'
      : visibleMetricCardCount === 2
        ? 'md:grid-cols-2'
        : 'md:grid-cols-3';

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
            {/* Kompakter Tages-Kopf mit Heute / Waage-&-Verlauf-Switch & max. 3 klaren Aktionen */}
            <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                    Hallo {profile.display_name || 'du'}!
                  </h2>
                  {featureSettings.motivation_achievements && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${themeCfg.streakBadgeClass}`}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      {activityStreak} {activityStreak === 1 ? 'Tag' : 'Tage'} {themeCfg.streakLabel}
                    </span>
                  )}
                </div>

                {hasBodyHistorySection && (
                  <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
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
                      <span>Waage &amp; Verlauf</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickWeight(true)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold shadow-xs transition sm:flex-none sm:text-sm ${themeCfg.primaryButtonBg}`}
                >
                  <Plus className="h-4 w-4" />
                  <span>Gewicht</span>
                  <Mic className="h-3.5 w-3.5 opacity-80" />
                </button>

                {featureSettings.tab_nutrition && featureSettings.nutrition_eaten && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDateKey(todayDateKey);
                      setNutritionInitialSubTab('eaten');
                      setNutritionInitialQuickLog('photo');
                      setActiveTab('nutrition');
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 sm:flex-none sm:text-sm dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Essen / Foto</span>
                  </button>
                )}

                {featureSettings.tab_training && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('training')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:flex-none sm:text-sm dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950"
                  >
                    <Dumbbell className="h-4 w-4" />
                    <span>{activeWorkoutDraft ? 'Live-Workout' : 'Workout'}</span>
                  </button>
                )}
              </div>
            </section>

            {overviewSubView === 'today' ? (
              <>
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

                {/* Kennzahlen-Karten: Heute auf einen Blick */}
                {visibleMetricCardCount > 0 && (
                <section className={`grid gap-4 ${metricGridColsClass}`}>
                  {/* Karte 1: Dynamisches Tages-Kalorienziel (+ Live-Restbudget wenn gegessen geloggt) */}
                  {featureSettings.overview_calories && (
                  <div
                    className={`rounded-3xl bg-gradient-to-br p-5 text-white shadow-sm sm:p-6 ${themeCfg.heroCardGradient}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wider ${themeCfg.heroSubtleText}`}
                      >
                        {featureSettings.tab_nutrition &&
                        featureSettings.nutrition_eaten &&
                        todayFoodLogSummary.entryCount > 0
                          ? todayFoodLogSummary.remainingCaloriesKcal >= 0
                            ? 'Noch offen heute'
                            : 'Über Tagesziel'
                          : todaySportSummary.totalKcal > 0
                            ? 'Tagesziel (inkl. Sport)'
                            : 'Kalorienziel heute'}
                      </span>
                      <Flame className={`h-5 w-5 ${themeCfg.heroSubtleText}`} />
                    </div>
                    <p className="mt-2.5 text-4xl font-extrabold tracking-tight">
                      {featureSettings.tab_nutrition &&
                      featureSettings.nutrition_eaten &&
                      todayFoodLogSummary.entryCount > 0
                        ? Math.abs(todayFoodLogSummary.remainingCaloriesKcal)
                        : todayDynamicNutrition.dynamicTargetKcal}{' '}
                      <span className={`text-lg font-medium ${themeCfg.heroSubtleText}`}>kcal</span>
                    </p>
                    <p className={`mt-2 text-xs opacity-95 ${themeCfg.heroSubtleText}`}>
                      {featureSettings.tab_nutrition &&
                      featureSettings.nutrition_eaten &&
                      todayFoodLogSummary.entryCount > 0 ? (
                        <>
                          <strong>{todayFoodLogSummary.eatenCaloriesKcal}</strong> /{' '}
                          {todayDynamicNutrition.dynamicTargetKcal} kcal gegessen
                          {todaySportSummary.totalKcal > 0
                            ? ` (inkl. +${todaySportSummary.totalKcal} Sport)`
                            : ''}
                        </>
                      ) : todaySportSummary.totalKcal > 0 ? (
                        <>
                          Ruhetag ({summary.restDayTargetKcal}) +{' '}
                          <strong>{todaySportSummary.totalKcal} kcal Sport</strong>
                        </>
                      ) : (
                        <>
                          Ruhetag-Bedarf {summary.restDayTdeeKcal} − {summary.effectiveDeficitKcal} kcal
                          Defizit
                        </>
                      )}
                    </p>
                    <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/15 px-3.5 py-2 text-xs">
                      <span>Grundumsatz (BMR)</span>
                      <span className="font-bold">{summary.bmrKcal} kcal</span>
                    </div>
                  </div>
                  )}

              {/* Karte 2: Makronährstoffe (dynamisch angepasst) */}
              {featureSettings.overview_macros && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Tages-Makros (Muskelerhalt)
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Basis: {todayDynamicNutrition.macros.referenceWeightKg} kg
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-teal-700 dark:text-teal-400">Protein</span>
                      <span className="font-bold">
                        {todayDynamicNutrition.macros.proteinGrams} g{' '}
                        <span className="text-xs font-normal text-slate-400">({proteinPct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-teal-500"
                        style={{ width: `${proteinPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-amber-600 dark:text-amber-400">
                        Gesunde Fette
                      </span>
                      <span className="font-bold">
                        {todayDynamicNutrition.macros.fatGrams} g{' '}
                        <span className="text-xs font-normal text-slate-400">({fatPct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${fatPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-sky-600 dark:text-sky-400">
                        Kohlenhydrate
                      </span>
                      <span className="font-bold">
                        {todayDynamicNutrition.macros.carbsGrams} g{' '}
                        <span className="text-xs font-normal text-slate-400">({carbsPct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${carbsPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* Karte 3: Zielgewicht & Prognose */}
              {featureSettings.overview_weight_progress && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Fortschritt zum Ziel
                  </span>
                  <Scale className="h-4 w-4 text-slate-400" />
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <p className="text-3xl font-extrabold">{summary.currentWeightKg} kg</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      BMI {summary.bmi} · {summary.bmiCategory}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      Ziel {profile.target_weight_kg} kg
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {summary.remainingKgToTarget > 0
                        ? `noch ${summary.remainingKgToTarget} kg`
                        : 'Ziel erreicht!'}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Start: {profile.start_weight_kg} kg</span>
                    <span>{progressPct} %</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {nextMilestone && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Flag className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Etappe {nextMilestone.etappeIndex}: {nextMilestone.nextWeightKg.toFixed(1)} kg
                    </span>
                    <span className="font-bold">noch {nextMilestone.remainingKg.toFixed(1)} kg</span>
                  </div>
                )}

                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  {weeklyCheck.status !== 'need_more_data' ? (
                    <span
                      className={
                        weeklyCheck.status === 'on_track'
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : weeklyCheck.status === 'plateau'
                            ? 'font-medium text-amber-700 dark:text-amber-300'
                            : 'font-medium text-sky-700 dark:text-sky-300'
                      }
                    >
                      {weeklyCheck.summaryText}
                    </span>
                  ) : summary.estimatedWeeksToTarget != null && summary.estimatedTargetDate ? (
                    <>
                      Prognose bei konstantem Defizit: ca.{' '}
                      <strong>{Math.abs(summary.expectedWeeklyChangeKg).toFixed(2)} kg/Woche</strong>{' '}
                      → ca. <strong>{summary.estimatedWeeksToTarget} Wochen</strong> (
                      {new Date(summary.estimatedTargetDate).toLocaleDateString('de-DE')}).
                    </>
                  ) : (
                    'Halte dein Gewicht stabil oder passe dein Defizit im Profil an.'
                  )}
                </p>
              </div>
              )}
            </section>
            )}

            {/* Phase 2: Kompaktes "Heute im Takt"-Widget (Termine, Sport & Routinen direkt abhakbar) */}
            {featureSettings.tab_schedule && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                    <CalendarClock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <span>
                      {featureSettings.schedule_routines
                        ? `Heute im Takt: Termine, Sport & ${themeCfg.routinesTitle}`
                        : 'Heute im Takt: Termine & Sport'}
                    </span>
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {todaySportSummary.totalKcal > 0
                      ? `Heute +${todaySportSummary.totalKcal} kcal Sport-Bonus (${todaySportSummary.completedSessions}/${todaySportSummary.totalSessions} erledigt)`
                      : featureSettings.schedule_routines
                        ? 'Plane Sport, Termine oder hake deine täglichen Routinen direkt hier ab.'
                        : 'Plane Sport und Termine für deinen Tag.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenVoiceInSchedule(true);
                      setActiveTab('schedule');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>Termin / Routine einsprechen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('schedule')}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                  >
                    <span>Zum {themeCfg.scheduleTabLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {todayConflictPairs.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/45 dark:text-amber-100">
                  <span className="font-semibold">
                    Achtung Termin-Kollision heute:{' '}
                    <strong>{todayConflictPairs[0].first.title}</strong> (
                    {todayConflictPairs[0].first.startTime}) überschneidet sich mit{' '}
                    <strong>{todayConflictPairs[0].second.title}</strong> (
                    {todayConflictPairs[0].second.startTime}).
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('schedule')}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                  >
                    Im Tagesplan lösen
                  </button>
                </div>
              )}

              <div className={`mt-4 grid gap-4 ${featureSettings.schedule_routines ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
                {/* Heutige Termine */}
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Heutige Termine ({todayOccurrences.length})
                  </p>
                  {todayOccurrences.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Noch keine Termine für heute eingetragen.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {todayOccurrences.slice(0, 4).map((occ) => {
                        const meta = EVENT_CATEGORY_META[occ.category];
                        return (
                          <li
                            key={occ.occurrenceKey}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-2xs dark:bg-slate-900"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`} />
                              <span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400">
                                {occ.startTime ?? 'Tag'}
                              </span>
                              <span
                                className={`truncate font-semibold ${
                                  occ.isCompleted ? 'line-through opacity-60' : ''
                                }`}
                              >
                                {occ.title}
                              </span>
                            </div>
                            {occ.sportCaloriesKcal > 0 && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                                <Dumbbell className="h-3 w-3" />+{occ.sportCaloriesKcal}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Heutige Routinen zum 1-Klick-Abhaken */}
                {featureSettings.schedule_routines && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <p className="font-bold text-slate-600 dark:text-slate-300">
                      Heutige Routinen ({todayRoutinesDoneCount}/{todayDueRoutines.length})
                    </p>
                    <span className="text-[11px] text-slate-400">nur in TagesTakt</span>
                  </div>
                  {todayDueRoutines.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Lege im {themeCfg.scheduleTabLabel} z. B. Dehnen oder Liegestütze an.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {todayDueRoutines.slice(0, 4).map((routine) => {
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
                                void onToggleRoutineComplete(routine.id, todayDateKey, !isDone)
                              }
                              className="flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-left text-xs transition hover:bg-slate-100/70 dark:bg-slate-900 dark:hover:bg-slate-800"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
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
                              <span
                                className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${themeCfg.streakBadgeClass}`}
                              >
                                <Flame className="h-2.5 w-2.5" />
                                {streak.currentStreak}×
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                )}
              </div>
            </section>
            )}

            {/* Ultraleichtes freiwilliges Check-in */}
            {featureSettings.overview_checkin && (
              <DailyCheckinCard
                themeId={effectiveMotivationTheme}
                checkin={todayCheckin}
                waterTargetMl={waterTargetMl}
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
              </>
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
