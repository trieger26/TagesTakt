import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Heart,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBasket,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  DIET_STYLE_META,
  MEAL_SLOT_META,
  MEAL_SLOT_ORDER,
  RECIPE_CATEGORY_META,
  RECIPE_CATEGORY_ORDER,
  RECIPE_RATING_META,
  buildShoppingItemsFromMealPlan,
  summarizeDayMealNutrition,
} from '../lib/nutritionPlanner';
import {
  DEFAULT_TRENDS_SCHEDULE_LABEL,
  FOOD_TREND_CATALOG,
  buildStarterRecipes,
  computeNextWeeklyTrendUpdate,
  getTrendImageUrl,
  loadLiveFoodTrendsFeed,
  mergeLiveAndCuratedTrends,
  rankFoodTrendsForUser,
  trendToNewRecipe,
} from '../lib/foodTrends';
import { parseVoiceTasteFeedback } from '../lib/nutritionVoiceParser';
import { calculateDynamicDayNutrition } from '../lib/nutrition';
import {
  WEEKDAY_OPTIONS,
  addDaysToDateKey,
  formatGermanDateLong,
  formatGermanDateShort,
  getDayScheduleOccurrences,
  getIsoWeekday,
  getWeekDateKeys,
  summarizeDailySportCalories,
} from '../lib/schedule';
import { getThemeConfig } from '../lib/themes';
import { resolvePublicAssetUrl } from '../lib/assetUrl';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { HealthProfile, NutritionSummary } from '../types/health';
import type { FeatureVisibilitySettings } from '../types/featureSettings';
import type { MotivationThemeId } from '../types/motivation';
import type { CalendarEvent, ExternalGoogleEvent } from '../types/schedule';
import { summarizeFoodLogDay } from '../lib/foodLog';
import type {
  FoodLogEntry,
  FoodTrendIdea,
  LiveFoodTrendsFeed,
  MealPlanEntry,
  MealSlot,
  NewFoodLogEntry,
  NewMealPlanEntry,
  NewRecipe,
  NewShoppingListItem,
  NewStoreWeeklyDeal,
  NutritionPreferences,
  Recipe,
  RecipeCategory,
  RecipeRating,
  ShoppingListItem,
  StoreSplitOption,
  StoreWeeklyDeal,
  TrendFeedback,
  TrendFeedbackStatus,
} from '../types/nutritionPlanner';
import { NutritionPreferencesModal } from './NutritionPreferencesModal';
import { RecipeEditorModal } from './RecipeEditorModal';
import { RecipeDetailModal } from './RecipeDetailModal';
import { MealPlanSlotModal } from './MealPlanSlotModal';
import { ShoppingListPanel } from './ShoppingListPanel';
import { FoodLogPanel } from './FoodLogPanel';
import { QuickFoodLogModal, type QuickFoodLogMode } from './QuickFoodLogModal';

export type NutritionSubTab = 'eaten' | 'planner' | 'cookbook' | 'trends' | 'shopping';

interface NutritionSectionProps {
  userId: string;
  profile: HealthProfile;
  summary: NutritionSummary;
  themeId: MotivationThemeId;
  todayDateKey: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  calendarEvents: CalendarEvent[];
  externalGoogleEvents: ExternalGoogleEvent[];
  preferences: NutritionPreferences | null;
  recipes: Recipe[];
  trendFeedback: TrendFeedback[];
  mealPlanEntries: MealPlanEntry[];
  foodLogEntries: FoodLogEntry[];
  shoppingListItems: ShoppingListItem[];
  storeWeeklyDeals: StoreWeeklyDeal[];
  schemaMissing: boolean;
  initialSubTab?: NutritionSubTab | null;
  initialQuickLogMode?: QuickFoodLogMode | null;
  onConsumeInitialAction?: () => void;
  onSavePreferences: (prefs: NutritionPreferences) => Promise<void>;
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
  featureSettings?: FeatureVisibilitySettings;
  onOpenFeatureSettings?: () => void;
}

export function NutritionSection({
  userId,
  profile,
  summary,
  themeId,
  todayDateKey,
  selectedDateKey,
  onSelectDateKey,
  calendarEvents,
  externalGoogleEvents,
  preferences,
  recipes,
  trendFeedback,
  mealPlanEntries,
  foodLogEntries,
  shoppingListItems,
  storeWeeklyDeals,
  schemaMissing,
  initialSubTab = null,
  initialQuickLogMode = null,
  onConsumeInitialAction,
  onSavePreferences,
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
  featureSettings,
  onOpenFeatureSettings,
}: NutritionSectionProps) {
  const themeCfg = getThemeConfig(themeId);
  const showEaten = featureSettings?.nutrition_eaten ?? true;
  const showPlanner = featureSettings?.nutrition_planner ?? true;
  const showCookbook = featureSettings?.nutrition_cookbook ?? true;
  const showTrends = featureSettings?.nutrition_trends ?? true;
  const showShopping = featureSettings?.nutrition_shopping ?? true;
  const showPriceOptimizer = featureSettings?.nutrition_price_optimizer ?? true;

  const visibleSubTabs = useMemo<NutritionSubTab[]>(() => {
    const list: NutritionSubTab[] = [];
    if (showEaten) list.push('eaten');
    if (showPlanner) list.push('planner');
    if (showCookbook) list.push('cookbook');
    if (showTrends) list.push('trends');
    if (showShopping) list.push('shopping');
    return list;
  }, [showEaten, showPlanner, showCookbook, showTrends, showShopping]);

  const [subTab, setSubTab] = useState<NutritionSubTab>(
    initialSubTab && visibleSubTabs.includes(initialSubTab)
      ? initialSubTab
      : visibleSubTabs[0] ?? 'eaten',
  );
  const [quickFoodLogMode, setQuickFoodLogMode] = useState<QuickFoodLogMode | null>(
    initialQuickLogMode,
  );
  const [weekendOnly, setWeekendOnly] = useState(false);

  useEffect(() => {
    if (visibleSubTabs.length > 0 && !visibleSubTabs.includes(subTab)) {
      setSubTab(visibleSubTabs[0]);
    }
  }, [visibleSubTabs, subTab]);

  useEffect(() => {
    if (initialSubTab && visibleSubTabs.includes(initialSubTab)) {
      setSubTab(initialSubTab);
    }
    if (initialQuickLogMode && showEaten) {
      setQuickFoodLogMode(initialQuickLogMode);
    }
    if (initialSubTab || initialQuickLogMode) {
      onConsumeInitialAction?.();
    }
  }, [initialSubTab, initialQuickLogMode, visibleSubTabs, showEaten, onConsumeInitialAction]);

  // Modals
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [showRecipeEditor, setShowRecipeEditor] = useState(false);
  const [startRecipeWithVoice, setStartRecipeWithVoice] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null);
  const [planModalState, setPlanModalState] = useState<{
    dateKey: string;
    slot: MealSlot;
    recipe?: Recipe | null;
  } | null>(null);

  // Kochbuch-Filter & Status
  const [categoryFilter, setCategoryFilter] = useState<RecipeCategory | 'all'>('all');
  const [ratingFilter, setRatingFilter] = useState<RecipeRating | 'all'>('all');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [loadingStarters, setLoadingStarters] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  // Trend-Filter & Planer-Einkaufszettel-Status
  const [hideDislikedTrends, setHideDislikedTrends] = useState(true);
  const [liveTrendsFeed, setLiveTrendsFeed] = useState<LiveFoodTrendsFeed | null>(null);

  useEffect(() => {
    if (!showTrends) return;
    let active = true;
    void loadLiveFoodTrendsFeed().then((feed) => {
      if (active && feed) {
        setLiveTrendsFeed(feed);
      }
    });
    return () => {
      active = false;
    };
  }, [showTrends]);
  const [savingTrendId, setSavingTrendId] = useState<string | null>(null);
  const [expandedTrendId, setExpandedTrendId] = useState<string | null>(null);
  const [plannerShoppingBusy, setPlannerShoppingBusy] = useState<'day' | 'week' | null>(null);
  const [plannerShoppingNotice, setPlannerShoppingNotice] = useState<string | null>(null);

  const preferredStores = useMemo(
    () =>
      preferences?.preferred_stores?.length
        ? preferences.preferred_stores
        : ['Penny', 'Aldi', 'Rewe', 'Lidl'],
    [preferences],
  );

  const weekKeys = useMemo(() => getWeekDateKeys(selectedDateKey), [selectedDateKey]);
  const visibleWeekKeys = useMemo(
    () => (weekendOnly ? weekKeys.slice(5, 7) : weekKeys),
    [weekKeys, weekendOnly],
  );

  // Pro Tag: dynamisches Kalorienziel (Phase 1 & 2 Sport-MET) + geplante Mahlzeiten
  const weekDayInfoMap = useMemo(() => {
    const map = new Map<
      string,
      {
        dateKey: string;
        weekdayShort: string;
        dayNumber: string;
        sportKcal: number;
        dynamicTarget: ReturnType<typeof calculateDynamicDayNutrition>;
        entries: MealPlanEntry[];
        totals: ReturnType<typeof summarizeDayMealNutrition>;
      }
    >();

    for (const dk of weekKeys) {
      const occs = getDayScheduleOccurrences(
        dk,
        calendarEvents,
        externalGoogleEvents,
        summary.currentWeightKg,
      );
      const sport = summarizeDailySportCalories(occs);
      const dynamicTarget = calculateDynamicDayNutrition(summary, profile, sport.totalKcal);
      const entries = mealPlanEntries.filter((e) => e.plan_date === dk);
      const totals = summarizeDayMealNutrition(entries);
      map.set(dk, {
        dateKey: dk,
        weekdayShort: WEEKDAY_OPTIONS[getIsoWeekday(dk) - 1]?.short ?? '',
        dayNumber: dk.slice(8, 10),
        sportKcal: sport.totalKcal,
        dynamicTarget,
        entries,
        totals,
      });
    }
    return map;
  }, [weekKeys, calendarEvents, externalGoogleEvents, summary, profile, mealPlanEntries]);

  const selectedDayInfo = useMemo(() => {
    const fromWeek = weekDayInfoMap.get(selectedDateKey);
    if (fromWeek) return fromWeek;
    const occs = getDayScheduleOccurrences(
      selectedDateKey,
      calendarEvents,
      externalGoogleEvents,
      summary.currentWeightKg,
    );
    const sport = summarizeDailySportCalories(occs);
    const dynamicTarget = calculateDynamicDayNutrition(summary, profile, sport.totalKcal);
    const entries = mealPlanEntries.filter((e) => e.plan_date === selectedDateKey);
    return {
      dateKey: selectedDateKey,
      weekdayShort: WEEKDAY_OPTIONS[getIsoWeekday(selectedDateKey) - 1]?.short ?? '',
      dayNumber: selectedDateKey.slice(8, 10),
      sportKcal: sport.totalKcal,
      dynamicTarget,
      entries,
      totals: summarizeDayMealNutrition(entries),
    };
  }, [
    weekDayInfoMap,
    selectedDateKey,
    calendarEvents,
    externalGoogleEvents,
    summary,
    profile,
    mealPlanEntries,
  ]);

  const remainingKcalSelectedDay =
    selectedDayInfo.dynamicTarget.dynamicTargetKcal - selectedDayInfo.totals.caloriesKcal;

  // Phase 3.5: Tatsächlich gegessene Einträge & Live-Countdown für ausgewählten Tag
  const selectedDayFoodLog = useMemo(
    () => foodLogEntries.filter((e) => e.log_date === selectedDateKey),
    [foodLogEntries, selectedDateKey],
  );

  const selectedDayFoodSummary = useMemo(
    () => summarizeFoodLogDay(selectedDayFoodLog, selectedDayInfo.dynamicTarget),
    [selectedDayFoodLog, selectedDayInfo.dynamicTarget],
  );

  // Globale Sprachbewertung im Kochbuch
  const cookbookVoice = useVoiceInput((transcript) => {
    const parsed = parseVoiceTasteFeedback(transcript, recipes);
    if (parsed.matchedRecipeId && parsed.rating) {
      const target = recipes.find((r) => r.id === parsed.matchedRecipeId);
      if (target) {
        void onRateRecipe(target, parsed.rating, parsed.note || target.taste_notes);
        setVoiceStatus(
          `Gespeichert für „${target.title}“: ${RECIPE_RATING_META[parsed.rating].emoji} ${
            RECIPE_RATING_META[parsed.rating].label
          }${parsed.note ? ` · „${parsed.note}“` : ''}`,
        );
        return;
      }
    }
    setVoiceStatus(
      `Verstanden: „${parsed.transcript}“ – nenne am besten Rezeptname + Bewertung (z. B. „Skyr-Bowl Liebling, sehr lecker“).`,
    );
  });

  // Gefilterte Rezepte fürs Kochbuch
  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return recipes.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (ratingFilter !== 'all' && r.rating !== ratingFilter) return false;
      if (q) {
        const hay = `${r.title} ${r.description ?? ''} ${r.taste_notes ?? ''} ${r.ingredients
          .map((i) => i.name)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recipes, categoryFilter, ratingFilter, recipeSearch]);

  // Personalisierte Social-Media-Food-Trends
  const existingSourceTrendIds = useMemo(
    () => new Set(recipes.map((r) => r.source_trend_id).filter((id): id is string => Boolean(id))),
    [recipes],
  );

  const activeTrendCatalog = useMemo(
    () =>
      liveTrendsFeed && liveTrendsFeed.trends.length > 0
        ? mergeLiveAndCuratedTrends(liveTrendsFeed.trends, FOOD_TREND_CATALOG)
        : FOOD_TREND_CATALOG,
    [liveTrendsFeed],
  );

  const rankedTrends = useMemo(() => {
    const all = rankFoodTrendsForUser(
      preferences,
      trendFeedback,
      existingSourceTrendIds,
      remainingKcalSelectedDay,
      activeTrendCatalog,
    );
    return hideDislikedTrends
      ? all.filter((item) => item.feedback?.status !== 'disliked')
      : all;
  }, [
    preferences,
    trendFeedback,
    existingSourceTrendIds,
    remainingKcalSelectedDay,
    activeTrendCatalog,
    hideDislikedTrends,
  ]);

  const trendsUpdateInfo = useMemo(() => {
    const nextDate = liveTrendsFeed?.nextUpdateAt
      ? new Date(liveTrendsFeed.nextUpdateAt)
      : computeNextWeeklyTrendUpdate();
    const updatedLabel = liveTrendsFeed?.updatedAt
      ? new Date(liveTrendsFeed.updatedAt).toLocaleDateString('de-DE', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      : null;
    const nextLabel = nextDate.toLocaleDateString('de-DE', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    return {
      scheduleLabel: liveTrendsFeed?.scheduleLabel ?? DEFAULT_TRENDS_SCHEDULE_LABEL,
      weekLabel: liveTrendsFeed?.weekLabel ?? '',
      updatedLabel,
      nextLabel,
      freshCount: liveTrendsFeed?.trends.length ?? 0,
    };
  }, [liveTrendsFeed]);

  const openShoppingCount = useMemo(
    () => shoppingListItems.filter((i) => !i.is_checked).length,
    [shoppingListItems],
  );

  async function handleLoadStarterRecipes() {
    setLoadingStarters(true);
    try {
      const starters = buildStarterRecipes();
      for (const r of starters) {
        await onSaveRecipe(r, null, false, null);
      }
    } finally {
      setLoadingStarters(false);
    }
  }

  async function handleAdoptTrend(trend: FoodTrendIdea) {
    setSavingTrendId(trend.id);
    try {
      await onSaveRecipe(trendToNewRecipe(trend), null, false, null);
      await onSetTrendFeedback(trend.id, 'saved', null);
    } finally {
      setSavingTrendId(null);
    }
  }

  async function pushMealEntriesToShoppingList(
    entriesToExport: MealPlanEntry[],
    sourceWeekStart: string | null,
  ): Promise<{ addedCount: number }> {
    const generated = buildShoppingItemsFromMealPlan(entriesToExport, recipes, sourceWeekStart);
    if (generated.length === 0) {
      return { addedCount: 0 };
    }

    // Duplikate gegen bereits offene Einkaufslisten-Artikel vermeiden
    const existingOpenKeys = new Set(
      shoppingListItems
        .filter((i) => !i.is_checked)
        .map((i) => `${i.name.toLowerCase()}::${i.store.toLowerCase()}`),
    );
    const toInsert = generated.filter(
      (item) => !existingOpenKeys.has(`${item.name.toLowerCase()}::${item.store.toLowerCase()}`),
    );

    if (toInsert.length === 0) {
      return { addedCount: 0 };
    }

    const created = await onAddShoppingItems(toInsert);
    return { addedCount: created.length };
  }

  async function handleGenerateShoppingFromScope(
    scope: 'day' | 'week' | 'weekend' | 'next_week',
  ) {
    let targetKeys = weekKeys;
    if (scope === 'day') {
      targetKeys = [selectedDateKey];
    } else if (scope === 'weekend') {
      targetKeys = weekKeys.slice(5, 7);
    } else if (scope === 'next_week') {
      targetKeys = getWeekDateKeys(addDaysToDateKey(selectedDateKey, 7));
    }
    const keySet = new Set(targetKeys);
    const matchingEntries = mealPlanEntries.filter((e) => keySet.has(e.plan_date));
    return pushMealEntriesToShoppingList(matchingEntries, targetKeys[0] ?? null);
  }

  async function handlePlannerShoppingClick(scope: 'day' | 'week') {
    setPlannerShoppingBusy(scope);
    setPlannerShoppingNotice(null);
    try {
      const { addedCount } = await handleGenerateShoppingFromScope(scope);
      if (addedCount > 0) {
        setPlannerShoppingNotice(
          `${addedCount} neue ${addedCount === 1 ? 'Zutat' : 'Zutaten'} aus ${
            scope === 'day' ? 'diesem Tag' : 'dieser Woche'
          } auf den Einkaufszettel übernommen!`,
        );
      } else {
        setPlannerShoppingNotice(
          scope === 'day'
            ? 'Alle Rezept-Zutaten dieses Tages stehen bereits auf deinem Einkaufszettel (oder es ist noch kein Rezept eingeplant).'
            : 'Alle Rezept-Zutaten dieser Woche stehen bereits auf deinem Einkaufszettel (oder es ist noch kein Rezept eingeplant).',
        );
      }
    } finally {
      setPlannerShoppingBusy(null);
    }
  }

  async function handleSaveMealFromModal(
    entry: NewMealPlanEntry,
    options?: { addToShoppingList?: boolean },
  ) {
    await onAddMealPlanEntry(entry);
    if (options?.addToShoppingList && entry.recipe_id) {
      const syntheticEntry: MealPlanEntry = {
        ...entry,
        id: `new-${Date.now()}`,
        user_id: userId,
      };
      const { addedCount } = await pushMealEntriesToShoppingList(
        [syntheticEntry],
        weekKeys[0] ?? null,
      );
      if (addedCount > 0) {
        setPlannerShoppingNotice(
          `„${entry.title}“ geplant & ${addedCount} ${
            addedCount === 1 ? 'Zutat' : 'Zutaten'
          } direkt auf den Einkaufszettel übernommen!`,
        );
      }
    }
  }

  const kcalProgressPct = Math.min(
    120,
    Math.round(
      (selectedDayInfo.totals.caloriesKcal /
        Math.max(1, selectedDayInfo.dynamicTarget.dynamicTargetKcal)) *
        100,
    ),
  );
  const proteinPct = Math.min(
    100,
    Math.round(
      (selectedDayInfo.totals.proteinG /
        Math.max(1, selectedDayInfo.dynamicTarget.macros.proteinGrams)) *
        100,
    ),
  );
  const carbsPct = Math.min(
    100,
    Math.round(
      (selectedDayInfo.totals.carbsG /
        Math.max(1, selectedDayInfo.dynamicTarget.macros.carbsGrams)) *
        100,
    ),
  );
  const fatPct = Math.min(
    100,
    Math.round(
      (selectedDayInfo.totals.fatG / Math.max(1, selectedDayInfo.dynamicTarget.macros.fatGrams)) *
        100,
    ),
  );

  const weekLabel = `${formatGermanDateShort(weekKeys[0])}–${formatGermanDateShort(weekKeys[6])}`;

  return (
    <div className="space-y-6">
      {schemaMissing && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Phase-3-Datenbankschema noch nicht in Supabase ausgeführt</p>
            <p className="mt-1">
              Führe bitte einmalig{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900/60">
                supabase/migrations/006_phase3_nutrition_shopping.sql
              </code>{' '}
              im Supabase SQL Editor aus, damit Ernährungsprofil, Kochbuch, Trends, Wochenplan und
              Einkaufsliste gespeichert werden.
            </p>
          </div>
        </div>
      )}

      {/* Ernährungsprofil / Vorlieben & Guilty Pleasure Banner */}
      {!preferences?.onboarding_completed ? (
        <section className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-teal-50 p-5 shadow-xs sm:p-6 dark:border-amber-900/50 dark:from-amber-950/30 dark:via-slate-900 dark:to-teal-950/30">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Start in Phase 3 · Dein Geschmack zählt</span>
              </div>
              <h2 className="mt-1.5 text-lg font-bold tracking-tight sm:text-xl">
                Sag TagesTakt kurz, wie du dich ernähren möchtest
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Ernährungsstil, Lieblingszutaten, absolute No-Gos, dein{' '}
                <strong>Guilty Pleasure</strong> für besondere Anlässe & deine Supermärkte in der
                Nähe (z. B. Penny, Aldi, Rewe, Lidl).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPreferencesModal(true)}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-xs transition ${themeCfg.primaryButtonBg}`}
            >
              <Settings2 className="h-4 w-4" />
              <span>Ernährungsprofil einrichten</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-teal-100 px-2.5 py-1 font-bold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
              {DIET_STYLE_META[preferences.diet_style].shortLabel}
            </span>
            {preferences.liked_foods.length > 0 && (
              <span className="text-slate-600 dark:text-slate-300">
                ❤️ {preferences.liked_foods.slice(0, 4).join(', ')}
                {preferences.liked_foods.length > 4 ? ` +${preferences.liked_foods.length - 4}` : ''}
              </span>
            )}
            {preferences.disliked_foods.length > 0 && (
              <span className="text-rose-600 dark:text-rose-400">
                ✕ No-Go: {preferences.disliked_foods.slice(0, 3).join(', ')}
              </span>
            )}
            {preferences.guilty_pleasures.length > 0 && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                ★ Guilty Pleasure: {preferences.guilty_pleasures.slice(0, 2).join(', ')}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPreferencesModal(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Vorlieben & Märkte</span>
          </button>
        </section>
      )}

      {/* Unter-Navigation: Gegessen | Wochenplan | Kochbuch | Trend-Ideen | Einkauf */}
      {visibleSubTabs.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Alle Unterbereiche von Ernährung sind aktuell ausgeblendet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Hake im Profil einfach an, was du nutzen möchtest (z. B. „Wirklich gegessen“,
            Kochbuch oder Einkaufsliste).
          </p>
          {onOpenFeatureSettings && (
            <button
              type="button"
              onClick={onOpenFeatureSettings}
              className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Bereiche im Profil anpassen
            </button>
          )}
        </section>
      ) : (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1 text-xs font-bold sm:text-sm dark:bg-slate-800/80">
          {showEaten && (
          <button
            type="button"
            onClick={() => setSubTab('eaten')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              subTab === 'eaten'
                ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Gegessen</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                selectedDayFoodSummary.remainingCaloriesKcal < 0
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
              }`}
            >
              {selectedDayFoodSummary.remainingCaloriesKcal >= 0
                ? `${selectedDayFoodSummary.remainingCaloriesKcal} offen`
                : `+${Math.abs(selectedDayFoodSummary.remainingCaloriesKcal)}`}
            </span>
          </button>
          )}

          {showPlanner && (
          <button
            type="button"
            onClick={() => setSubTab('planner')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              subTab === 'planner'
                ? 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Wochenplan</span>
          </button>
          )}

          {showCookbook && (
          <button
            type="button"
            onClick={() => setSubTab('cookbook')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              subTab === 'cookbook'
                ? 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Mein Kochbuch</span>
            <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">
              {recipes.length}
            </span>
          </button>
          )}

          {showTrends && (
          <button
            type="button"
            onClick={() => setSubTab('trends')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              subTab === 'trends'
                ? 'bg-white text-fuchsia-700 shadow-xs dark:bg-slate-900 dark:text-fuchsia-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            <span>Trend-Ideen</span>
            <span className="rounded-full bg-fuchsia-100 px-1.5 py-0.5 text-[10px] text-fuchsia-800 dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
              {rankedTrends.length}
            </span>
          </button>
          )}

          {showShopping && (
          <button
            type="button"
            onClick={() => setSubTab('shopping')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
              subTab === 'shopping'
                ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-900 dark:text-sky-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <ShoppingBasket className="h-4 w-4" />
            <span>Einkauf</span>
            {openShoppingCount > 0 && (
              <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                {openShoppingCount}
              </span>
            )}
          </button>
          )}
        </nav>

        {/* Kontextbezogene Primär-Aktion: immer nur das, was zum aktuellen Bereich passt */}
        <div className="flex flex-wrap gap-2">
          {showEaten && subTab === 'eaten' && (
            <button
              type="button"
              onClick={() => setQuickFoodLogMode('photo')}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${themeCfg.primaryButtonBg}`}
            >
              <Camera className="h-4 w-4" />
              <span>Foto / Gegessen</span>
            </button>
          )}
          {showCookbook && subTab === 'cookbook' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingRecipe(null);
                  setStartRecipeWithVoice(true);
                  setShowRecipeEditor(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                title="Rezept per Sprache einsprechen"
              >
                <Mic className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span className="hidden sm:inline">Einsprechen</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingRecipe(null);
                  setStartRecipeWithVoice(false);
                  setShowRecipeEditor(true);
                }}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${themeCfg.primaryButtonBg}`}
              >
                <Plus className="h-4 w-4" />
                <span>Neues Rezept</span>
              </button>
            </>
          )}
          {showPlanner && subTab === 'planner' && (
            <button
              type="button"
              onClick={() =>
                setPlanModalState({
                  dateKey: selectedDateKey,
                  slot: 'lunch',
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${themeCfg.primaryButtonBg}`}
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Mahlzeit planen</span>
            </button>
          )}
        </div>
      </div>
      )}

      {/* ===================================================================== */}
      {/* UNTERANSICHT 0: WIRKLICH GEGESSEN (LIVE-KALORIEN-COUNTDOWN & FOTO-KI) */}
      {/* ===================================================================== */}
      {showEaten && subTab === 'eaten' && (
        <FoodLogPanel
          themeId={themeId}
          todayDateKey={todayDateKey}
          selectedDateKey={selectedDateKey}
          onSelectDateKey={onSelectDateKey}
          dynamicTarget={selectedDayInfo.dynamicTarget}
          sportKcal={selectedDayInfo.sportKcal}
          plannedEntries={selectedDayInfo.entries}
          foodLogEntries={selectedDayFoodLog}
          onOpenQuickLog={(mode) => setQuickFoodLogMode(mode)}
          onLogPlannedMeal={onLogPlannedMeal}
          onDeleteFoodLogEntry={onDeleteFoodLogEntry}
        />
      )}

      {/* ===================================================================== */}
      {/* UNTERANSICHT 1: WOCHEN- & WOCHENEND-MAHLZEITENPLANER                  */}
      {/* ===================================================================== */}
      {showPlanner && subTab === 'planner' && (
        <div className="space-y-5">
          {/* Wochen-Navigation + 7-Tage-Leiste mit dynamischem Zielabgleich */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold tracking-tight">
                  {selectedDateKey === todayDateKey ? 'Heute · ' : ''}
                  {formatGermanDateLong(selectedDateKey)}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Woche {weekLabel} · automatischer Abgleich mit deinem dynamischen Tagesziel aus
                  Phase 1 & 2
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectDateKey(todayDateKey)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Diese Woche
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDateKey(addDaysToDateKey(weekKeys[0], 7))}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Nächste Woche
                </button>
                <button
                  type="button"
                  onClick={() => setWeekendOnly((prev) => !prev)}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    weekendOnly
                      ? 'bg-amber-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {weekendOnly ? 'Nur Sa–So ✓' : 'Wochenende'}
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectDateKey(addDaysToDateKey(selectedDateKey, -7))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                title="Vorherige Woche"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div
                className={`grid flex-1 gap-1.5 ${
                  weekendOnly ? 'grid-cols-2' : 'grid-cols-7'
                }`}
              >
                {visibleWeekKeys.map((dk) => {
                  const info = weekDayInfoMap.get(dk);
                  if (!info) return null;
                  const isSelected = dk === selectedDateKey;
                  const isToday = dk === todayDateKey;
                  const ratio =
                    info.totals.caloriesKcal /
                    Math.max(1, info.dynamicTarget.dynamicTargetKcal);
                  const dotColor =
                    info.totals.mealCount === 0
                      ? 'bg-slate-200 dark:bg-slate-700'
                      : ratio > 1.06
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';

                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => onSelectDateKey(dk)}
                      className={`flex flex-col items-center rounded-2xl border px-1.5 py-2 text-center transition ${
                        isSelected
                          ? 'border-teal-500 bg-teal-50/80 ring-1 ring-teal-500 dark:border-teal-400 dark:bg-teal-950/50'
                          : 'border-slate-200/80 bg-slate-50/50 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-950/40'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {info.weekdayShort}
                      </span>
                      <span
                        className={`mt-0.5 text-sm font-extrabold ${
                          isToday ? 'text-teal-600 dark:text-teal-400' : ''
                        }`}
                      >
                        {info.dayNumber}
                      </span>
                      <span className={`mt-1 h-1.5 w-6 rounded-full ${dotColor}`} />
                      <span className="mt-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {info.totals.caloriesKcal > 0 ? `${info.totals.caloriesKcal}` : '–'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onSelectDateKey(addDaysToDateKey(selectedDateKey, 7))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                title="Nächste Woche"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </section>

          {/* Tages-Abgleich gegen dynamisches Ziel (Kalorien + Protein/KH/Fett) */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-500" />
                <h4 className="text-sm font-bold sm:text-base">
                  Tagesabgleich gegen dein dynamisches Ziel
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {selectedDayInfo.sportKcal > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    inkl. +{selectedDayInfo.sportKcal} kcal Sport-Bonus
                  </span>
                )}
                <button
                  type="button"
                  disabled={plannerShoppingBusy !== null}
                  onClick={() => void handlePlannerShoppingClick('day')}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-60 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-300"
                >
                  <ShoppingBasket className="h-3.5 w-3.5" />
                  <span>
                    {plannerShoppingBusy === 'day' ? 'Erstelle...' : 'Einkaufszettel (Tag)'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={plannerShoppingBusy !== null}
                  onClick={() => void handlePlannerShoppingClick('week')}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-2.5 py-1.5 font-bold text-white shadow-2xs hover:bg-sky-700 disabled:opacity-60"
                >
                  <ShoppingBasket className="h-3.5 w-3.5" />
                  <span>
                    {plannerShoppingBusy === 'week' ? 'Erstelle...' : 'Einkaufszettel (Woche)'}
                  </span>
                </button>
              </div>
            </div>

            {plannerShoppingNotice && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50/80 px-3.5 py-2 text-xs font-medium text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
                <span>{plannerShoppingNotice}</span>
                <button
                  type="button"
                  onClick={() => setSubTab('shopping')}
                  className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700"
                >
                  Zur Einkaufsliste →
                </button>
              </div>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {/* Kalorien-Balken */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Geplante Kalorien
                  </span>
                  <span className="text-sm font-extrabold">
                    {selectedDayInfo.totals.caloriesKcal}{' '}
                    <span className="font-normal text-slate-400">
                      / {selectedDayInfo.dynamicTarget.dynamicTargetKcal} kcal
                    </span>
                  </span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      remainingKcalSelectedDay < -100
                        ? 'bg-amber-500'
                        : remainingKcalSelectedDay <= 200
                          ? 'bg-emerald-500'
                          : 'bg-teal-500'
                    }`}
                    style={{ width: `${Math.min(100, kcalProgressPct)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {remainingKcalSelectedDay >= 0 ? (
                    <>
                      Noch <strong>{remainingKcalSelectedDay} kcal</strong> frei (Ruhetag:{' '}
                      {summary.restDayTargetKcal} kcal
                      {selectedDayInfo.sportKcal > 0 ? ` + ${selectedDayInfo.sportKcal} Sport` : ''})
                    </>
                  ) : (
                    <>
                      <strong>+{Math.abs(remainingKcalSelectedDay)} kcal</strong> über dem Tagesziel
                      {selectedDayInfo.totals.guiltyPleasureCount > 0
                        ? ' (bewusster Genuss-Anlass enthalten)'
                        : ''}
                    </>
                  )}
                </p>
              </div>

              {/* Makros */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/25">
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    Protein
                  </p>
                  <p className="mt-1 text-base font-extrabold">
                    {selectedDayInfo.totals.proteinG} g
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Ziel: {selectedDayInfo.dynamicTarget.macros.proteinGrams} g
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-950">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${proteinPct}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3 dark:border-sky-900/40 dark:bg-sky-950/25">
                  <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                    Kohlenhydrate
                  </p>
                  <p className="mt-1 text-base font-extrabold">
                    {selectedDayInfo.totals.carbsG} g
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Ziel: {selectedDayInfo.dynamicTarget.macros.carbsGrams} g
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-200/70 dark:bg-sky-950">
                    <div
                      className="h-full rounded-full bg-sky-500"
                      style={{ width: `${carbsPct}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3 dark:border-amber-900/40 dark:bg-amber-950/25">
                  <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">Fett</p>
                  <p className="mt-1 text-base font-extrabold">{selectedDayInfo.totals.fatG} g</p>
                  <p className="text-[10px] text-slate-500">
                    Ziel: {selectedDayInfo.dynamicTarget.macros.fatGrams} g
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-200/70 dark:bg-amber-950">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${fatPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Mahlzeiten-Slots für den gewählten Tag */}
          <section className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {MEAL_SLOT_ORDER.map((slot) => {
              const slotMeta = MEAL_SLOT_META[slot];
              const slotEntries = selectedDayInfo.entries.filter((e) => e.meal_slot === slot);
              const slotKcal = slotEntries.reduce(
                (sum, e) => sum + Math.round(e.calories_kcal * e.servings),
                0,
              );

              return (
                <div
                  key={slot}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold">{slotMeta.label}</h4>
                        <p className="text-[11px] text-slate-400">
                          {slotEntries.length > 0 ? `${slotKcal} kcal geplant` : 'Noch nichts geplant'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPlanModalState({
                            dateKey: selectedDateKey,
                            slot,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Planen</span>
                      </button>
                    </div>

                    {slotEntries.length > 0 && (
                      <ul className="space-y-2">
                        {slotEntries.map((entry) => {
                          const totalKcal = Math.round(entry.calories_kcal * entry.servings);
                          const totalP = Number((entry.protein_g * entry.servings).toFixed(1));
                          const linkedRecipe = entry.recipe_id
                            ? recipes.find((r) => r.id === entry.recipe_id)
                            : null;

                          return (
                            <li
                              key={entry.id}
                              className={`flex items-start justify-between gap-2 rounded-2xl border p-2.5 transition ${
                                entry.is_consumed
                                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                                  : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
                              }`}
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => void onToggleMealConsumed(entry)}
                                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                    entry.is_consumed
                                      ? 'border-emerald-500 bg-emerald-500 text-white'
                                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                                  }`}
                                  title={
                                    entry.is_consumed ? 'Als gegessen markiert' : 'Als gegessen abhaken'
                                  }
                                >
                                  {entry.is_consumed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                </button>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => linkedRecipe && setViewingRecipe(linkedRecipe)}
                                    className={`truncate text-left text-xs font-bold sm:text-sm ${
                                      linkedRecipe ? 'hover:text-teal-600 hover:underline' : ''
                                    } ${entry.is_consumed ? 'line-through text-slate-400' : ''}`}
                                  >
                                    {entry.title}
                                  </button>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {entry.servings !== 1 ? `${entry.servings}× · ` : ''}
                                    <strong>{totalKcal} kcal</strong> · {totalP} g P
                                    {entry.is_guilty_pleasure ? ' · ★ Genuss' : ''}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => void onDeleteMealPlanEntry(entry.id)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                                title="Aus Plan entfernen"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* UNTERANSICHT 2: MEIN KOCHBUCH (REZEPTE, BILDER & GESCHMACKS-FEEDBACK) */}
      {/* ===================================================================== */}
      {showCookbook && subTab === 'cookbook' && (
        <div className="space-y-4">
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  placeholder="Im Kochbuch suchen (Gericht, Zutat, Notiz)..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              {cookbookVoice.isSupported && recipes.length > 0 && (
                <button
                  type="button"
                  onClick={cookbookVoice.isListening ? cookbookVoice.stop : cookbookVoice.start}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    cookbookVoice.isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300'
                  }`}
                >
                  {cookbookVoice.isListening ? (
                    <MicOff className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {cookbookVoice.isListening ? 'Stopp' : 'Gericht per Sprache bewerten'}
                  </span>
                </button>
              )}
            </div>

            {(voiceStatus || cookbookVoice.error) && (
              <p className="mt-2.5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 dark:bg-teal-950/50 dark:text-teal-200">
                {cookbookVoice.error ?? voiceStatus}
              </p>
            )}

            {/* Kategorie-Filter inkl. Hauptmahlzeit & Nachtisch */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-teal-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Alle Kategorien
              </button>
              {RECIPE_CATEGORY_ORDER.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    categoryFilter === cat
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {RECIPE_CATEGORY_META[cat].label}
                </button>
              ))}
            </div>

            {/* Bewertungs-Filter */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400">Bewertung:</span>
              {(['all', 'favorite', 'good', 'skip'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRatingFilter(r)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                    ratingFilter === r
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {r === 'all'
                    ? 'Alle'
                    : `${RECIPE_RATING_META[r].emoji} ${RECIPE_RATING_META[r].label}`}
                </button>
              ))}
            </div>
          </section>

          {recipes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-8 text-center dark:border-slate-700 dark:bg-slate-900/60">
              <BookOpen className="mx-auto h-11 w-11 text-amber-500/70" />
              <h3 className="mt-3 text-base font-bold">Dein persönliches Kochbuch ist noch leer</h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Lege dein erstes eigenes Gericht mit Foto & Nährwerten an, übernimm virale
                Trend-Ideen oder starte mit 3 gesunden Starter-Rezepten zum direkten Ausprobieren.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRecipe(null);
                    setStartRecipeWithVoice(true);
                    setShowRecipeEditor(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <Mic className="h-4 w-4" />
                  <span>Rezept direkt einsprechen</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingRecipe(null);
                    setStartRecipeWithVoice(false);
                    setShowRecipeEditor(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Plus className="h-4 w-4" />
                  <span>Manuell anlegen</span>
                </button>
                <button
                  type="button"
                  disabled={loadingStarters}
                  onClick={() => void handleLoadStarterRecipes()}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {loadingStarters ? 'Lade Starter...' : '3 gesunde Starter-Rezepte laden'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('trends')}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-fuchsia-200 bg-fuchsia-50 px-4 py-2.5 text-xs font-bold text-fuchsia-800 hover:bg-fuchsia-100 dark:border-fuchsia-900/50 dark:bg-fuchsia-950/40 dark:text-fuchsia-300"
                >
                  <TrendingUp className="h-4 w-4" />
                  <span>Trend-Ideen entdecken</span>
                </button>
              </div>
            </div>
          ) : filteredRecipes.length === 0 ? (
            <p className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Keine Rezepte für diesen Filter gefunden.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRecipes.map((recipe) => {
                const catMeta = RECIPE_CATEGORY_META[recipe.category];
                const recipeImg = recipe.signedImageUrl ?? getTrendImageUrl(recipe.source_trend_id);
                return (
                  <article
                    key={recipe.id}
                    className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                  >
                    {/* Bild / Klick öffnet Detailansicht */}
                    <button
                      type="button"
                      onClick={() => setViewingRecipe(recipe)}
                      className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-amber-500/15 via-teal-500/15 to-emerald-500/15 text-left"
                    >
                      {recipeImg ? (
                        <img
                          src={recipeImg}
                          alt={recipe.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300 dark:text-slate-700">
                          <Utensils className="h-10 w-10" />
                        </div>
                      )}
                      <div className="absolute left-3 top-2.5 flex flex-wrap gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                        {recipe.is_guilty_pleasure && (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            ★ Genuss
                          </span>
                        )}
                      </div>
                      {recipe.prep_minutes && (
                        <span className="absolute bottom-2 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Clock className="h-2.5 w-2.5" />
                          {recipe.prep_minutes} Min.
                        </span>
                      )}
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => setViewingRecipe(recipe)}
                          className="text-left text-sm font-bold leading-snug hover:text-teal-600 sm:text-base"
                        >
                          {recipe.title}
                        </button>
                        {recipe.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                            {recipe.description}
                          </p>
                        )}

                        {/* Nährwerte pro Portion */}
                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                            {recipe.calories_kcal} kcal
                          </span>
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                            {recipe.protein_g} g P
                          </span>
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                            {recipe.carbs_g} g KH
                          </span>
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                            {recipe.fat_g} g F
                          </span>
                        </div>

                        {recipe.taste_notes && (
                          <p className="mt-2 truncate text-[11px] italic text-slate-500 dark:text-slate-400">
                            „{recipe.taste_notes}“
                          </p>
                        )}
                      </div>

                      {/* Direkter Bewertungs-Button & In-Plan-Übernahme */}
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <div className="flex items-center gap-1">
                          {(['favorite', 'good', 'skip'] as RecipeRating[]).map((r) => {
                            const meta = RECIPE_RATING_META[r];
                            const active = recipe.rating === r;
                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() =>
                                  void onRateRecipe(recipe, active ? null : r, recipe.taste_notes)
                                }
                                className={`rounded-xl border px-2 py-1 text-xs transition ${
                                  active
                                    ? meta.activeClass
                                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
                                }`}
                                title={meta.label}
                              >
                                {meta.emoji}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPlanModalState({
                              dateKey: selectedDateKey,
                              slot: catMeta.defaultSlot,
                              recipe,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-teal-50 px-2.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-300"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          <span>Planen</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* UNTERANSICHT 3: SOCIAL-MEDIA-FOOD-TRENDS ("AKTUELL IM TREND")         */}
      {/* ===================================================================== */}
      {showTrends && subTab === 'trends' && (
        <div className="space-y-4">
          <section className="rounded-3xl border border-fuchsia-200/80 bg-gradient-to-r from-fuchsia-50/70 via-white to-amber-50/50 p-5 shadow-xs dark:border-fuchsia-900/50 dark:from-fuchsia-950/25 dark:via-slate-900 dark:to-amber-950/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-100 px-2.5 py-0.5 text-[11px] font-bold text-fuchsia-800 dark:bg-fuchsia-950/70 dark:text-fuchsia-300">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Aktuelle Social-Media-Food-Trends · Diättauglich</span>
                </div>
                <h3 className="mt-1.5 text-base font-bold sm:text-lg">
                  Neue Ideen passend zu deinem Geschmack & Kalorienziel
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Übernehmen zum Ausprobieren direkt ins Kochbuch – und danach per 1 Klick bewerten
                  („War was 👍“ oder „War nichts 👎“).
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={hideDislikedTrends}
                  onChange={(e) => setHideDislikedTrends(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-fuchsia-600"
                />
                <span>„War nichts“ ausblenden</span>
              </label>
            </div>

            {/* Klarer Kommentar zur automatischen wöchentlichen Erneuerung */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-fuchsia-200/70 bg-white/80 px-3.5 py-2 text-xs text-slate-600 dark:border-fuchsia-900/40 dark:bg-slate-900/70 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-fuchsia-600 dark:text-fuchsia-400" />
                <span>
                  <strong>Automatische Erneuerung:</strong> {trendsUpdateInfo.scheduleLabel}
                </span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {trendsUpdateInfo.updatedLabel ? (
                  <>
                    Stand: <strong>{trendsUpdateInfo.updatedLabel}</strong>
                    {trendsUpdateInfo.weekLabel ? ` (${trendsUpdateInfo.weekLabel})` : ''} ·{' '}
                  </>
                ) : null}
                Nächstes Update: <strong>{trendsUpdateInfo.nextLabel}</strong> (~19:00 Uhr)
              </span>
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            {rankedTrends.map(({ trend, matchReasons, dislikedConflicts, feedback, alreadyInCookbook }) => {
              const catMeta = RECIPE_CATEGORY_META[trend.category];
              const isExpanded = expandedTrendId === trend.id;
              return (
                <article
                  key={trend.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    {/* Großes, appetitliches Trend-Foto */}
                    <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <img
                        src={resolvePublicAssetUrl(trend.imageUrl)}
                        alt={trend.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent" />

                      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                        {trend.isWeeklyFresh && (
                          <span className="rounded-full bg-fuchsia-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                            NEU{trendsUpdateInfo.weekLabel ? ` · ${trendsUpdateInfo.weekLabel.split(' ')[0]} ${trendsUpdateInfo.weekLabel.split(' ')[1] ?? ''}` : ''}
                          </span>
                        )}
                        <span className="rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                          {trend.platform}-Trend
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-2xs ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                      </div>

                      <div className="absolute right-3 top-3 flex items-center gap-1.5">
                        {feedback?.status === 'liked' && (
                          <span className="rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                            👍 War was!
                          </span>
                        )}
                        {feedback?.status === 'disliked' && (
                          <span className="rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-200 shadow-2xs">
                            👎 War nichts
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-bold text-white">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/60 px-2.5 py-0.5 backdrop-blur-xs">
                          <Clock className="h-3 w-3" />
                          {trend.prepMinutes} Min. · {trend.servings}{' '}
                          {trend.servings === 1 ? 'Portion' : 'Portionen'}
                        </span>
                        <span className="rounded-full bg-emerald-600/90 px-2.5 py-0.5 backdrop-blur-xs">
                          {trend.caloriesKcal} kcal · {trend.proteinG} g P
                        </span>
                      </div>
                    </div>

                    <div className="p-5 pb-3">
                      <h4 className="text-base font-bold leading-snug">{trend.title}</h4>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {trend.subtitle}
                      </p>
                      <p className="mt-1.5 text-[11px] italic text-slate-500 dark:text-slate-400">
                        Warum im Trend: {trend.trendReason}
                      </p>

                      {/* Match-Badges & No-Go-Warnung */}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {matchReasons.map((reason) => (
                          <span
                            key={reason}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <Heart className="h-2.5 w-2.5" />
                            {reason}
                          </span>
                        ))}
                        {dislikedConflicts.length > 0 && (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            ⚠ Enthält No-Go: {dislikedConflicts.join(', ')}
                          </span>
                        )}
                      </div>

                      {/* Nährwerte */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                            {trend.caloriesKcal} kcal
                          </span>
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                            {trend.proteinG} g Protein
                          </span>
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                            {trend.carbsG} g KH
                          </span>
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                            {trend.fatG} g Fett
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {trend.sourceUrl && (
                            <a
                              href={trend.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-fuchsia-700 hover:underline dark:text-fuchsia-400"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Trend-Video</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setExpandedTrendId(isExpanded ? null : trend.id)}
                            className="text-[11px] font-bold text-teal-700 hover:underline dark:text-teal-400"
                          >
                            {isExpanded ? 'Details ausblenden' : 'Zutaten & Rezept ansehen'}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 space-y-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                          <div>
                            <p className="font-bold text-slate-700 dark:text-slate-200">
                              Zutaten ({trend.servings}{' '}
                              {trend.servings === 1 ? 'Portion' : 'Portionen'}):
                            </p>
                            <ul className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {trend.ingredients.map((ing, idx) => (
                                <li key={`${trend.id}-ing-${idx}`}>
                                  • {ing.amount != null ? `${ing.amount} ${ing.unit} ` : ''}
                                  {ing.name}{' '}
                                  <span className="text-slate-400">({ing.store})</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-bold text-slate-700 dark:text-slate-200">
                              Zubereitung:
                            </p>
                            <p className="mt-0.5 whitespace-pre-line text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                              {trend.instructions}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Aktionen: Ausprobieren / War was / War nichts */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
                    {alreadyInCookbook ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-teal-400">
                        <Check className="h-4 w-4" />
                        <span>Im Kochbuch gespeichert</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={savingTrendId === trend.id}
                        onClick={() => void handleAdoptTrend(trend)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 disabled:opacity-60"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>
                          {savingTrendId === trend.id
                            ? 'Übernehme...'
                            : 'Ausprobieren → Kochbuch'}
                        </span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void onSetTrendFeedback(trend.id, 'liked', null)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                          feedback?.status === 'liked'
                            ? 'border-emerald-500 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span>War was</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onSetTrendFeedback(trend.id, 'disliked', null)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                          feedback?.status === 'disliked'
                            ? 'border-slate-600 bg-slate-700 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        <span>War nichts</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* UNTERANSICHT 4: EINKAUF ("WAS & WO") + SUPERMARKT-SPAR-OPTIMIERER     */}
      {/* ===================================================================== */}
      {showShopping && subTab === 'shopping' && (
        <ShoppingListPanel
          items={shoppingListItems}
          preferredStores={preferredStores}
          maxStoresPreference={preferences?.max_stores_preference ?? 2}
          weeklyDeals={storeWeeklyDeals}
          weekLabel={weekLabel}
          onGenerateFromWeek={handleGenerateShoppingFromScope}
          onAddItem={async (item) => {
            await onAddShoppingItems([item]);
          }}
          onToggleItemChecked={onToggleShoppingChecked}
          onDeleteItem={onDeleteShoppingItem}
          onClearChecked={onClearCheckedShopping}
          onApplyStoreSplit={onApplyStoreSplit}
          onAddWeeklyDeal={onAddWeeklyDeal}
          onImportWeeklyDeals={onImportWeeklyDeals}
          onDeleteWeeklyDeal={onDeleteWeeklyDeal}
          onClearAllWeeklyDeals={onClearAllWeeklyDeals}
          showPriceOptimizer={showPriceOptimizer}
        />
      )}

      {/* Modals */}
      {showPreferencesModal && (
        <NutritionPreferencesModal
          userId={userId}
          existing={preferences}
          onSave={onSavePreferences}
          onClose={() => setShowPreferencesModal(false)}
        />
      )}

      {showRecipeEditor && (
        <RecipeEditorModal
          existing={editingRecipe}
          availableStores={preferredStores}
          startWithVoice={startRecipeWithVoice}
          onSave={async (data, file, removeImg, existingRec) => {
            await onSaveRecipe(data, file, removeImg, existingRec);
          }}
          onClose={() => {
            setShowRecipeEditor(false);
            setStartRecipeWithVoice(false);
            setEditingRecipe(null);
          }}
        />
      )}

      {viewingRecipe && (
        <RecipeDetailModal
          recipe={recipes.find((r) => r.id === viewingRecipe.id) ?? viewingRecipe}
          onRate={onRateRecipe}
          onPlanMeal={(rec) =>
            setPlanModalState({
              dateKey: selectedDateKey,
              slot: RECIPE_CATEGORY_META[rec.category].defaultSlot,
              recipe: rec,
            })
          }
          onEdit={(rec) => {
            setEditingRecipe(rec);
            setShowRecipeEditor(true);
          }}
          onDelete={onDeleteRecipe}
          onClose={() => setViewingRecipe(null)}
        />
      )}

      {planModalState && (
        <MealPlanSlotModal
          initialDateKey={planModalState.dateKey}
          initialSlot={planModalState.slot}
          initialRecipe={planModalState.recipe}
          recipes={recipes}
          guiltyPleasures={preferences?.guilty_pleasures ?? []}
          dayCurrentTotals={selectedDayInfo.totals}
          dayDynamicTarget={selectedDayInfo.dynamicTarget}
          onSave={handleSaveMealFromModal}
          onClose={() => setPlanModalState(null)}
        />
      )}

      {quickFoodLogMode && (
        <QuickFoodLogModal
          dateKey={selectedDateKey}
          initialMode={quickFoodLogMode}
          onSave={onAddFoodLogEntry}
          onClose={() => setQuickFoodLogMode(null)}
        />
      )}
    </div>
  );
}
