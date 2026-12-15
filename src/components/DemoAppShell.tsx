import { Suspense, lazy, useState } from 'react';
import { RotateCcw, Sparkles, UserPlus } from 'lucide-react';
import { createDemoAppState, DEMO_USER_ID, type DemoAppState } from '../lib/demoData';
import { getLocalDateKey } from '../lib/healthApi';
import {
  DEFAULT_FEATURE_SETTINGS,
  FEATURE_PRESETS,
  countActiveMainTabs,
  normalizeFeatureSettings,
} from '../lib/featureSettings';
import { summarizeWorkoutSetDrafts } from '../lib/training';
import type { ThemeMode } from '../hooks/useTheme';
import type { HealthProfile } from '../types/health';
import type { MotivationThemeId } from '../types/motivation';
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
import type {
  FoodLogEntry,
  MealPlanEntry,
  NewFoodLogEntry,
  NewMealPlanEntry,
  NewRecipe,
  NewShoppingListItem,
  NewStoreWeeklyDeal,
  Recipe,
  ShoppingListItem,
  StoreSplitOption,
  StoreWeeklyDeal,
} from '../types/nutritionPlanner';
import type { CalendarEvent, NewCalendarEvent, NewRoutine, Routine } from '../types/schedule';
import type { ProfileWizardStep } from './OnboardingWizard';
import type { FinishWorkoutSubmission } from './LiveWorkoutView';
import { Dashboard } from './Dashboard';

const OnboardingWizard = lazy(() =>
  import('./OnboardingWizard').then((m) => ({ default: m.OnboardingWizard })),
);

interface DemoAppShellProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  canCreateAccount: boolean;
  onExitDemo: () => void;
}

function demoId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function DemoAppShell({
  theme,
  onToggleTheme,
  canCreateAccount,
  onExitDemo,
}: DemoAppShellProps) {
  const [state, setState] = useState<DemoAppState>(() => createDemoAppState());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getLocalDateKey());
  const [activeWorkoutDraft, setActiveWorkoutDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileEditStep, setProfileEditStep] = useState<ProfileWizardStep>(1);

  const activeTheme: MotivationThemeId = state.profile.motivation_theme ?? 'calm_science';
  const currentFeatureSettings = normalizeFeatureSettings(state.profile.feature_settings);
  const isFullDemoView = countActiveMainTabs(currentFeatureSettings) >= 5;

  function applyDemoViewMode(mode: 'compact' | 'full') {
    if (mode === 'full') {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          feature_settings: { ...DEFAULT_FEATURE_SETTINGS },
        },
      }));
      return;
    }
    const baseCompact =
      FEATURE_PRESETS.find((p) => p.id === 'fitness_nutrition')?.settings ??
      DEFAULT_FEATURE_SETTINGS;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        feature_settings: {
          ...baseCompact,
          overview_renpho: false,
          overview_coach: false,
        },
      },
    }));
  }

  function handleResetDemo() {
    setState(createDemoAppState());
    setActiveWorkoutDraft(null);
    setSelectedDateKey(getLocalDateKey());
    setEditingProfile(false);
  }

  if (editingProfile) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            Lade Profil-Einstellungen...
          </div>
        }
      >
        <OnboardingWizard
          userId={DEMO_USER_ID}
          existingProfile={state.profile}
          latestWeightKg={state.measurements[0]?.weight_kg ?? null}
          initialStep={profileEditStep}
          onComplete={async (nextProfile: HealthProfile) => {
            setState((prev) => ({
              ...prev,
              profile: {
                ...nextProfile,
                feature_settings: normalizeFeatureSettings(nextProfile.feature_settings),
              },
            }));
            setEditingProfile(false);
          }}
          onCancel={() => setEditingProfile(false)}
        />
      </Suspense>
    );
  }

  return (
    <div>
      {/* Kompakter Demo-Modus-Hinweis ganz oben inkl. 1-Klick-Umschalter Kompakt / Alles */}
      <div className="border-b border-teal-200/80 bg-teal-50/95 px-4 py-2 text-xs text-teal-950 dark:border-teal-900/60 dark:bg-teal-950/70 dark:text-teal-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
            <span>
              <strong>Demo-Modus</strong> (Beispieldaten lokal im Browser)
            </span>
            <div className="inline-flex rounded-lg border border-teal-300/70 bg-white/85 p-0.5 text-[11px] font-semibold dark:border-teal-800 dark:bg-slate-900/75">
              <button
                type="button"
                onClick={() => applyDemoViewMode('compact')}
                className={`rounded-md px-2 py-0.5 transition ${
                  !isFullDemoView
                    ? 'bg-teal-600 text-white'
                    : 'text-teal-900 hover:bg-teal-50 dark:text-teal-200 dark:hover:bg-slate-800'
                }`}
              >
                Kompakt
              </button>
              <button
                type="button"
                onClick={() => applyDemoViewMode('full')}
                className={`rounded-md px-2 py-0.5 transition ${
                  isFullDemoView
                    ? 'bg-teal-600 text-white'
                    : 'text-teal-900 hover:bg-teal-50 dark:text-teal-200 dark:hover:bg-slate-800'
                }`}
              >
                Alles zeigen
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-300/80 bg-white/80 px-2.5 py-1 font-semibold text-teal-900 hover:bg-white dark:border-teal-800 dark:bg-slate-900/70 dark:text-teal-200"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Zurücksetzen</span>
            </button>
            <button
              type="button"
              onClick={onExitDemo}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 font-semibold text-white hover:bg-teal-700"
            >
              <UserPlus className="h-3 w-3" />
              <span>{canCreateAccount ? 'Eigenes Konto / Login' : 'Demo beenden'}</span>
            </button>
          </div>
        </div>
      </div>

      <Dashboard
        userId={DEMO_USER_ID}
        profile={state.profile}
        measurements={state.measurements}
        todayCheckin={state.todayCheckin}
        photos={state.photos}
        motivationLinks={state.motivationLinks}
        calendarEvents={state.calendarEvents}
        routines={state.routines}
        routineCompletions={state.routineCompletions}
        scheduleSchemaMissing={false}
        nutritionPreferences={state.nutritionPreferences}
        recipes={state.recipes}
        trendFeedback={state.trendFeedback}
        mealPlanEntries={state.mealPlanEntries}
        foodLogEntries={state.foodLogEntries}
        shoppingListItems={state.shoppingListItems}
        storeWeeklyDeals={state.storeWeeklyDeals}
        nutritionSchemaMissing={false}
        trainingExercises={state.trainingExercises}
        trainingPlans={state.trainingPlans}
        workoutSessions={state.workoutSessions}
        workoutSetLogs={state.workoutSetLogs}
        workoutPlaylists={state.workoutPlaylists}
        trainingSchemaMissing={false}
        activeWorkoutDraft={activeWorkoutDraft}
        onChangeActiveWorkoutDraft={setActiveWorkoutDraft}
        selectedDateKey={selectedDateKey}
        onSelectDateKey={setSelectedDateKey}
        googleCalendar={{
          isConfigured: false,
          isConnected: false,
          externalEvents: [],
          syncing: false,
          lastSyncedAt: null,
          error: null,
          onConnect: async () => {},
          onDisconnect: () => {},
          onSyncNow: async () => {},
        }}
        theme={theme}
        motivationTheme={activeTheme}
        onToggleTheme={onToggleTheme}
        onChangeMotivationTheme={(themeId) => {
          setState((prev) => ({
            ...prev,
            profile: { ...prev.profile, motivation_theme: themeId },
          }));
        }}
        onEditProfile={(step = 1) => {
          setProfileEditStep(step);
          setEditingProfile(true);
        }}
        onSavePersonalWhy={async (why) => {
          setState((prev) => ({
            ...prev,
            profile: { ...prev.profile, personal_why: why || null },
          }));
        }}
        onUpdateCheckin={(patch) => {
          setState((prev) => ({
            ...prev,
            todayCheckin: { ...prev.todayCheckin, ...patch },
          }));
        }}
        onAddMeasurement={async (m) => {
          const created = { ...m, id: demoId('demo-m'), user_id: DEMO_USER_ID };
          setState((prev) => ({
            ...prev,
            measurements: [created, ...prev.measurements].sort(
              (a, b) => new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime(),
            ),
          }));
        }}
        onImportRenpho={async (items) => {
          const created = items.map((m) => ({
            ...m,
            id: demoId('demo-renpho'),
            user_id: DEMO_USER_ID,
          }));
          setState((prev) => ({
            ...prev,
            measurements: [...created, ...prev.measurements].sort(
              (a, b) => new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime(),
            ),
          }));
          return { importedCount: created.length };
        }}
        onDeleteMeasurement={async (id) => {
          setState((prev) => ({
            ...prev,
            measurements: prev.measurements.filter((m) => m.id !== id),
          }));
        }}
        onUploadPhoto={async (file, meta) => {
          const localUrl = URL.createObjectURL(file);
          setState((prev) => ({
            ...prev,
            photos: [
              {
                id: demoId('demo-photo'),
                user_id: DEMO_USER_ID,
                storage_path: localUrl,
                taken_at: meta.takenAt,
                pose: meta.pose,
                weight_kg: meta.weightKg,
                body_fat_pct: meta.bodyFatPct,
                notes: meta.notes,
                signedUrl: localUrl,
              },
              ...prev.photos,
            ],
          }));
        }}
        onDeletePhoto={async (photo) => {
          setState((prev) => ({
            ...prev,
            photos: prev.photos.filter((p) => p.id !== photo.id),
          }));
        }}
        onAddLink={async (link, imageFile) => {
          const thumb = imageFile ? URL.createObjectURL(imageFile) : link.thumbnail_url;
          setState((prev) => ({
            ...prev,
            motivationLinks: [
              {
                ...link,
                id: demoId('demo-link'),
                user_id: DEMO_USER_ID,
                thumbnail_url: thumb,
                resolvedThumbnailUrl: thumb,
              },
              ...prev.motivationLinks,
            ],
          }));
        }}
        onUpdateLink={async (existing, patch, imageFile) => {
          const nextThumb = imageFile
            ? URL.createObjectURL(imageFile)
            : patch.thumbnail_url !== undefined
              ? patch.thumbnail_url
              : existing.thumbnail_url;
          setState((prev) => ({
            ...prev,
            motivationLinks: prev.motivationLinks.map((item) =>
              item.id === existing.id
                ? { ...item, ...patch, thumbnail_url: nextThumb, resolvedThumbnailUrl: nextThumb }
                : item,
            ),
          }));
        }}
        onShuffleLinkImage={async () => ({
          ok: false,
          message: 'Im Demo-Modus werden keine externen Profilbilder nachgeladen.',
        })}
        onTogglePinLink={async (id, isPinned) => {
          setState((prev) => ({
            ...prev,
            motivationLinks: prev.motivationLinks.map((l) =>
              l.id === id ? { ...l, is_pinned: isPinned } : l,
            ),
          }));
        }}
        onDeleteLink={async (link) => {
          setState((prev) => ({
            ...prev,
            motivationLinks: prev.motivationLinks.filter((l) => l.id !== link.id),
          }));
        }}
        onSaveEvent={async (eventData: NewCalendarEvent, existingId?: string) => {
          setState((prev) => {
            if (existingId) {
              return {
                ...prev,
                calendarEvents: prev.calendarEvents.map((e) =>
                  e.id === existingId ? { ...e, ...eventData } : e,
                ),
              };
            }
            const created: CalendarEvent = {
              ...eventData,
              id: demoId('demo-ev'),
              user_id: DEMO_USER_ID,
            };
            return { ...prev, calendarEvents: [...prev.calendarEvents, created] };
          });
        }}
        onDeleteEvent={async (event) => {
          setState((prev) => ({
            ...prev,
            calendarEvents: prev.calendarEvents.filter((e) => e.id !== event.id),
          }));
        }}
        onSkipEventDate={async (event, dateKey) => {
          setState((prev) => ({
            ...prev,
            calendarEvents: prev.calendarEvents.map((e) =>
              e.id === event.id
                ? { ...e, excluded_dates: Array.from(new Set([...e.excluded_dates, dateKey])) }
                : e,
            ),
          }));
        }}
        onToggleEventComplete={async (event, dateKey) => {
          setState((prev) => ({
            ...prev,
            calendarEvents: prev.calendarEvents.map((e) => {
              if (e.id !== event.id) return e;
              const exists = e.completed_dates.includes(dateKey);
              return {
                ...e,
                completed_dates: exists
                  ? e.completed_dates.filter((d) => d !== dateKey)
                  : [...e.completed_dates, dateKey],
              };
            }),
          }));
        }}
        onSaveRoutine={async (routineData: NewRoutine, existingId?: string) => {
          setState((prev) => {
            if (existingId) {
              return {
                ...prev,
                routines: prev.routines.map((r) =>
                  r.id === existingId ? { ...r, ...routineData } : r,
                ),
              };
            }
            const created: Routine = {
              ...routineData,
              id: demoId('demo-rt'),
              user_id: DEMO_USER_ID,
            };
            return { ...prev, routines: [...prev.routines, created] };
          });
        }}
        onDeleteRoutine={async (routine) => {
          setState((prev) => ({
            ...prev,
            routines: prev.routines.filter((r) => r.id !== routine.id),
            routineCompletions: prev.routineCompletions.filter((c) => c.routine_id !== routine.id),
          }));
        }}
        onToggleRoutineComplete={async (routineId, dateKey, completed) => {
          setState((prev) => {
            if (completed) {
              const already = prev.routineCompletions.some(
                (c) => c.routine_id === routineId && c.completed_date === dateKey,
              );
              if (already) return prev;
              return {
                ...prev,
                routineCompletions: [
                  ...prev.routineCompletions,
                  {
                    id: demoId('demo-rc'),
                    user_id: DEMO_USER_ID,
                    routine_id: routineId,
                    completed_date: dateKey,
                  },
                ],
              };
            }
            return {
              ...prev,
              routineCompletions: prev.routineCompletions.filter(
                (c) => !(c.routine_id === routineId && c.completed_date === dateKey),
              ),
            };
          });
        }}
        onSaveNutritionPreferences={async (prefs) => {
          setState((prev) => ({
            ...prev,
            nutritionPreferences: { ...prefs, user_id: DEMO_USER_ID },
          }));
        }}
        onSaveRecipe={async (
          recipeData: NewRecipe,
          imageFile?: File | null,
          removeImage?: boolean,
          existingRecipe?: Recipe | null,
        ) => {
          const nextSigned = removeImage
            ? null
            : imageFile
              ? URL.createObjectURL(imageFile)
              : existingRecipe?.signedImageUrl ?? null;
          const saved: Recipe = {
            ...recipeData,
            id: existingRecipe?.id ?? demoId('demo-recipe'),
            user_id: DEMO_USER_ID,
            image_path: nextSigned,
            signedImageUrl: nextSigned ?? undefined,
          };
          setState((prev) => ({
            ...prev,
            recipes: existingRecipe
              ? prev.recipes.map((r) => (r.id === existingRecipe.id ? saved : r))
              : [saved, ...prev.recipes],
          }));
          return saved;
        }}
        onRateRecipe={async (recipe, rating, tasteNotes) => {
          setState((prev) => ({
            ...prev,
            recipes: prev.recipes.map((r) =>
              r.id === recipe.id
                ? { ...r, rating, taste_notes: tasteNotes, rated_at: new Date().toISOString() }
                : r,
            ),
          }));
        }}
        onDeleteRecipe={async (recipe) => {
          setState((prev) => ({
            ...prev,
            recipes: prev.recipes.filter((r) => r.id !== recipe.id),
          }));
        }}
        onSetTrendFeedback={async (trendId, status, notes = null) => {
          setState((prev) => {
            const exists = prev.trendFeedback.some((f) => f.trend_id === trendId);
            const updated = {
              user_id: DEMO_USER_ID,
              trend_id: trendId,
              status,
              notes,
              updated_at: new Date().toISOString(),
            };
            return {
              ...prev,
              trendFeedback: exists
                ? prev.trendFeedback.map((f) => (f.trend_id === trendId ? updated : f))
                : [...prev.trendFeedback, updated],
            };
          });
        }}
        onAddMealPlanEntry={async (entry: NewMealPlanEntry) => {
          const created: MealPlanEntry = {
            ...entry,
            id: demoId('demo-mp'),
            user_id: DEMO_USER_ID,
          };
          setState((prev) => ({
            ...prev,
            mealPlanEntries: [...prev.mealPlanEntries, created],
          }));
        }}
        onToggleMealConsumed={async (entry) => {
          setState((prev) => ({
            ...prev,
            mealPlanEntries: prev.mealPlanEntries.map((m) =>
              m.id === entry.id ? { ...m, is_consumed: !m.is_consumed } : m,
            ),
          }));
        }}
        onDeleteMealPlanEntry={async (entryId) => {
          setState((prev) => ({
            ...prev,
            mealPlanEntries: prev.mealPlanEntries.filter((m) => m.id !== entryId),
          }));
        }}
        onAddFoodLogEntry={async (entry: NewFoodLogEntry, imageFile?: File | null) => {
          const localUrl = imageFile ? URL.createObjectURL(imageFile) : null;
          const created: FoodLogEntry = {
            ...entry,
            id: demoId('demo-fl'),
            user_id: DEMO_USER_ID,
            logged_at: entry.logged_at ?? new Date().toISOString(),
            image_path: localUrl,
            signedImageUrl: localUrl ?? undefined,
          };
          setState((prev) => ({
            ...prev,
            foodLogEntries: [created, ...prev.foodLogEntries],
          }));
        }}
        onLogPlannedMeal={async (planEntry, servingsEaten) => {
          const factor = servingsEaten / Math.max(0.1, planEntry.servings);
          const created: FoodLogEntry = {
            id: demoId('demo-fl'),
            user_id: DEMO_USER_ID,
            log_date: planEntry.plan_date,
            meal_slot: planEntry.meal_slot,
            title: planEntry.title,
            servings: servingsEaten,
            calories_kcal: Math.round(planEntry.calories_kcal * factor),
            protein_g: Number((planEntry.protein_g * factor).toFixed(1)),
            carbs_g: Number((planEntry.carbs_g * factor).toFixed(1)),
            fat_g: Number((planEntry.fat_g * factor).toFixed(1)),
            source: 'planned',
            occasion: 'regular',
            meal_plan_entry_id: planEntry.id,
            recipe_id: planEntry.recipe_id,
            image_path: null,
            notes: planEntry.notes,
            logged_at: new Date().toISOString(),
          };
          setState((prev) => ({
            ...prev,
            foodLogEntries: [created, ...prev.foodLogEntries],
            mealPlanEntries: prev.mealPlanEntries.map((m) =>
              m.id === planEntry.id ? { ...m, is_consumed: true } : m,
            ),
          }));
        }}
        onDeleteFoodLogEntry={async (entry) => {
          setState((prev) => ({
            ...prev,
            foodLogEntries: prev.foodLogEntries.filter((f) => f.id !== entry.id),
          }));
        }}
        onAddShoppingItems={async (items: NewShoppingListItem[]) => {
          const created: ShoppingListItem[] = items.map((item) => ({
            ...item,
            id: demoId('demo-sh'),
            user_id: DEMO_USER_ID,
          }));
          setState((prev) => ({
            ...prev,
            shoppingListItems: [...created, ...prev.shoppingListItems],
          }));
          return created;
        }}
        onToggleShoppingChecked={async (item) => {
          setState((prev) => ({
            ...prev,
            shoppingListItems: prev.shoppingListItems.map((i) =>
              i.id === item.id ? { ...i, is_checked: !i.is_checked } : i,
            ),
          }));
        }}
        onDeleteShoppingItem={async (item) => {
          setState((prev) => ({
            ...prev,
            shoppingListItems: prev.shoppingListItems.filter((i) => i.id !== item.id),
          }));
        }}
        onClearCheckedShopping={async () => {
          setState((prev) => ({
            ...prev,
            shoppingListItems: prev.shoppingListItems.filter((i) => !i.is_checked),
          }));
        }}
        onApplyStoreSplit={async (option: StoreSplitOption) => {
          const assignmentMap = new Map(option.assignments.map((a) => [a.itemId, a]));
          setState((prev) => ({
            ...prev,
            shoppingListItems: prev.shoppingListItems.map((item) => {
              const hit = assignmentMap.get(item.id);
              return hit
                ? { ...item, store: hit.chosenStore, estimated_price_eur: hit.priceEur }
                : item;
            }),
          }));
        }}
        onAddWeeklyDeal={async (deal: NewStoreWeeklyDeal) => {
          const created: StoreWeeklyDeal = {
            ...deal,
            id: demoId('demo-deal'),
            user_id: DEMO_USER_ID,
          };
          setState((prev) => ({
            ...prev,
            storeWeeklyDeals: [created, ...prev.storeWeeklyDeals],
          }));
        }}
        onImportWeeklyDeals={async (deals, replaceExisting) => {
          const created: StoreWeeklyDeal[] = deals.map((d) => ({
            ...d,
            id: demoId('demo-deal'),
            user_id: DEMO_USER_ID,
          }));
          setState((prev) => ({
            ...prev,
            storeWeeklyDeals: replaceExisting
              ? created
              : [...created, ...prev.storeWeeklyDeals],
          }));
          return { savedCount: created.length };
        }}
        onDeleteWeeklyDeal={async (dealId) => {
          setState((prev) => ({
            ...prev,
            storeWeeklyDeals: prev.storeWeeklyDeals.filter((d) => d.id !== dealId),
          }));
        }}
        onClearAllWeeklyDeals={async () => {
          setState((prev) => ({ ...prev, storeWeeklyDeals: [] }));
        }}
        onSaveTrainingExercise={async (
          payload: NewTrainingExerciseRecord,
          existingId?: string | null,
        ) => {
          const saved: TrainingExerciseRecord = {
            ...payload,
            id: existingId ?? demoId('demo-ex'),
            user_id: DEMO_USER_ID,
          };
          setState((prev) => {
            const exists = prev.trainingExercises.some((e) => e.id === saved.id);
            return {
              ...prev,
              trainingExercises: exists
                ? prev.trainingExercises.map((e) => (e.id === saved.id ? saved : e))
                : [saved, ...prev.trainingExercises],
            };
          });
          return saved;
        }}
        onDeleteTrainingExercise={async (exerciseId) => {
          setState((prev) => ({
            ...prev,
            trainingExercises: prev.trainingExercises.filter((e) => e.id !== exerciseId),
          }));
        }}
        onSaveTrainingPlan={async (planData: NewTrainingPlan, existingId?: string | null) => {
          const planId = existingId ?? demoId('demo-plan');
          const saved: TrainingPlan = {
            ...planData,
            id: planId,
            user_id: DEMO_USER_ID,
            exercises: planData.exercises.map((ex, idx) => ({
              ...ex,
              id: `${planId}-ex-${idx + 1}`,
              user_id: DEMO_USER_ID,
              plan_id: planId,
              target_weight_kg: ex.target_weight_kg ?? null,
              sort_order: idx,
            })),
          };
          setState((prev) => {
            const exists = prev.trainingPlans.some((p) => p.id === planId);
            return {
              ...prev,
              trainingPlans: exists
                ? prev.trainingPlans.map((p) => (p.id === planId ? saved : p))
                : [saved, ...prev.trainingPlans],
            };
          });
        }}
        onDeleteTrainingPlan={async (planId) => {
          setState((prev) => ({
            ...prev,
            trainingPlans: prev.trainingPlans.filter((p) => p.id !== planId),
          }));
        }}
        onFinishWorkout={async (submission: FinishWorkoutSubmission) => {
          const todayKey = getLocalDateKey();
          const allSetsFlat = submission.draft.exercises.flatMap((ex) => ex.sets);
          const totals = summarizeWorkoutSetDrafts(allSetsFlat);
          const sessionId = demoId('demo-ws');

          let linkedEventId: string | null = null;
          let createdEvent: CalendarEvent | null = null;
          if (submission.addToDailyScheduleCalories) {
            linkedEventId = demoId('demo-ev-ws');
            createdEvent = {
              id: linkedEventId,
              user_id: DEMO_USER_ID,
              title: submission.draft.planTitle,
              category: 'sport',
              event_date: todayKey,
              start_time: null,
              end_time: null,
              duration_minutes: submission.durationMinutes,
              recurrence_type: 'once',
              recurrence_weekdays: [],
              recurrence_end_date: null,
              excluded_dates: [],
              completed_dates: [todayKey],
              sport_activity_id: 'strength_training',
              met_value: submission.metValue,
              calories_override: submission.caloriesBurnedKcal,
              notes: submission.notes.trim() || null,
              sync_to_google: false,
              google_event_id: null,
              google_calendar_id: 'primary',
              last_synced_at: null,
            };
          }

          const newSession: WorkoutSession = {
            id: sessionId,
            user_id: DEMO_USER_ID,
            plan_id: submission.draft.planId,
            plan_title: submission.draft.planTitle,
            session_date: todayKey,
            started_at: submission.draft.startedAtIso,
            finished_at: new Date().toISOString(),
            duration_minutes: submission.durationMinutes,
            location: submission.draft.location,
            met_value: submission.metValue,
            calories_burned_kcal: submission.caloriesBurnedKcal,
            total_sets: totals.totalSets,
            total_reps: totals.totalReps,
            total_volume_kg: totals.totalVolumeKg,
            feeling_rating: submission.feelingRating,
            notes: submission.notes.trim() || null,
            calendar_event_id: linkedEventId,
          };

          const newLogs: WorkoutSetLog[] = submission.draft.exercises.flatMap((ex) =>
            ex.sets
              .filter((s) => s.completed)
              .map((s) => ({
                id: demoId('demo-sl'),
                user_id: DEMO_USER_ID,
                session_id: sessionId,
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
              })),
          );

          setState((prev) => ({
            ...prev,
            workoutSessions: [newSession, ...prev.workoutSessions],
            workoutSetLogs: [...newLogs, ...prev.workoutSetLogs],
            calendarEvents: createdEvent
              ? [...prev.calendarEvents, createdEvent]
              : prev.calendarEvents,
          }));
          setActiveWorkoutDraft(null);
        }}
        onDeleteWorkoutSession={async (sessionId) => {
          setState((prev) => {
            const target = prev.workoutSessions.find((s) => s.id === sessionId);
            return {
              ...prev,
              workoutSessions: prev.workoutSessions.filter((s) => s.id !== sessionId),
              workoutSetLogs: prev.workoutSetLogs.filter((l) => l.session_id !== sessionId),
              calendarEvents: target?.calendar_event_id
                ? prev.calendarEvents.filter((e) => e.id !== target.calendar_event_id)
                : prev.calendarEvents,
            };
          });
        }}
        onSaveWorkoutPlaylist={async (data: NewWorkoutPlaylist, existingId?: string | null) => {
          const saved: WorkoutPlaylist = {
            ...data,
            id: existingId ?? demoId('demo-pl'),
            user_id: DEMO_USER_ID,
          };
          setState((prev) => {
            const exists = prev.workoutPlaylists.some((p) => p.id === saved.id);
            return {
              ...prev,
              workoutPlaylists: exists
                ? prev.workoutPlaylists.map((p) => (p.id === saved.id ? saved : p))
                : [saved, ...prev.workoutPlaylists],
            };
          });
          return saved;
        }}
        onDeleteWorkoutPlaylist={async (playlistId) => {
          setState((prev) => ({
            ...prev,
            workoutPlaylists: prev.workoutPlaylists.filter((p) => p.id !== playlistId),
          }));
        }}
        onSignOut={async () => {
          onExitDemo();
        }}
      />
    </div>
  );
}
