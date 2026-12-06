import { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Mic,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  FOOD_LOG_OCCASION_META,
  FOOD_LOG_SOURCE_META,
  summarizeFoodLogDay,
} from '../lib/foodLog';
import { MEAL_SLOT_META } from '../lib/nutritionPlanner';
import type { DynamicDayNutrition } from '../lib/nutrition';
import { addDaysToDateKey, formatGermanDateLong } from '../lib/schedule';
import { getThemeConfig } from '../lib/themes';
import type { MotivationThemeId } from '../types/motivation';
import type {
  FoodLogEntry,
  MealPlanEntry,
  NewFoodLogEntry,
} from '../types/nutritionPlanner';
import type { QuickFoodLogMode } from './QuickFoodLogModal';

interface FoodLogPanelProps {
  themeId: MotivationThemeId;
  todayDateKey: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  dynamicTarget: DynamicDayNutrition;
  sportKcal: number;
  plannedEntries: MealPlanEntry[];
  foodLogEntries: FoodLogEntry[];
  onOpenQuickLog: (mode: QuickFoodLogMode) => void;
  onLogPlannedMeal: (planEntry: MealPlanEntry, servingsEaten: number) => Promise<void>;
  onDeleteFoodLogEntry: (entry: FoodLogEntry) => Promise<void>;
}

export function FoodLogPanel({
  themeId,
  todayDateKey,
  selectedDateKey,
  onSelectDateKey,
  dynamicTarget,
  sportKcal,
  plannedEntries,
  foodLogEntries,
  onOpenQuickLog,
  onLogPlannedMeal,
  onDeleteFoodLogEntry,
}: FoodLogPanelProps) {
  const themeCfg = getThemeConfig(themeId);
  const [servingOverrides, setServingOverrides] = useState<Record<string, string>>({});
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);

  const daySummary = useMemo(
    () => summarizeFoodLogDay(foodLogEntries, dynamicTarget),
    [foodLogEntries, dynamicTarget],
  );

  // Geplante Mahlzeiten für diesen Tag, die noch nicht in food_log_entries übernommen wurden
  const loggedPlanIds = useMemo(
    () =>
      new Set(
        foodLogEntries
          .map((e) => e.meal_plan_entry_id)
          .filter((id): id is string => Boolean(id)),
      ),
    [foodLogEntries],
  );

  const openPlannedEntries = useMemo(
    () => plannedEntries.filter((p) => !loggedPlanIds.has(p.id)),
    [plannedEntries, loggedPlanIds],
  );

  const kcalPct = Math.min(
    115,
    Math.round((daySummary.eatenCaloriesKcal / Math.max(1, daySummary.targetCaloriesKcal)) * 100),
  );
  const proteinPct = Math.min(
    100,
    Math.round((daySummary.eatenProteinG / Math.max(1, daySummary.targetProteinG)) * 100),
  );
  const carbsPct = Math.min(
    100,
    Math.round((daySummary.eatenCarbsG / Math.max(1, daySummary.targetCarbsG)) * 100),
  );
  const fatPct = Math.min(
    100,
    Math.round((daySummary.eatenFatG / Math.max(1, daySummary.targetFatG)) * 100),
  );

  const isOverBudget = daySummary.remainingCaloriesKcal < 0;

  async function handleConfirmPlanned(entry: MealPlanEntry) {
    const raw = servingOverrides[entry.id] ?? String(entry.servings);
    const chosenServings = Number(
      Math.min(20, Math.max(0.1, Number(raw.replace(',', '.')) || entry.servings)).toFixed(2),
    );
    setBusyPlanId(entry.id);
    try {
      await onLogPlannedMeal(entry, chosenServings);
    } finally {
      setBusyPlanId(null);
    }
  }

  async function handleDelete(entry: FoodLogEntry) {
    setDeletingId(entry.id);
    try {
      await onDeleteFoodLogEntry(entry);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Datumsauswahl + Kalorien-Countdown Hero */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Wirklich gegessen · Live-Kalorien-Countdown
            </p>
            <h3 className="mt-0.5 text-lg font-bold tracking-tight">
              {selectedDateKey === todayDateKey ? 'Heute · ' : ''}
              {formatGermanDateLong(selectedDateKey)}
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectDateKey(addDaysToDateKey(selectedDateKey, -1))}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Vorheriger Tag"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDateKey(todayDateKey)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Heute
            </button>
            <button
              type="button"
              onClick={() => onSelectDateKey(addDaysToDateKey(selectedDateKey, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Nächster Tag"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Countdown-Zahlen + Makro-Balken */}
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div
            className={`flex flex-col justify-between rounded-2xl p-5 lg:col-span-5 ${
              isOverBudget
                ? 'border border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-100'
                : `bg-gradient-to-br text-white ${themeCfg.heroCardGradient}`
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isOverBudget ? 'text-amber-700 dark:text-amber-300' : themeCfg.heroSubtleText
                }`}
              >
                {isOverBudget ? 'Tagesbudget leicht überschritten' : 'Heute noch offen'}
              </span>
              <Flame
                className={`h-5 w-5 ${
                  isOverBudget ? 'text-amber-600 dark:text-amber-400' : themeCfg.heroSubtleText
                }`}
              />
            </div>

            <div className="mt-2">
              <p className="text-4xl font-extrabold tracking-tight">
                {isOverBudget
                  ? `+${Math.abs(daySummary.remainingCaloriesKcal)}`
                  : daySummary.remainingCaloriesKcal}{' '}
                <span className="text-lg font-semibold opacity-85">kcal</span>
              </p>
              <p className="mt-1 text-xs opacity-90">
                <strong>{daySummary.targetCaloriesKcal} kcal</strong> Ziel
                {sportKcal > 0 ? ` (inkl. +${sportKcal} Sport)` : ''} −{' '}
                <strong>{daySummary.eatenCaloriesKcal} kcal</strong> wirklich gegessen
              </p>
            </div>

            {isOverBudget ? (
              <p className="mt-3 rounded-xl bg-white/75 px-3 py-2 text-[11px] leading-relaxed text-amber-950 dark:bg-slate-900/60 dark:text-amber-200">
                Kein Stress – Kuchen im Büro oder eine Einladung gehören zum echten Leben. Morgen
                einfach wieder entspannt im Takt weitermachen!
              </p>
            ) : (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{ width: `${Math.min(100, kcalPct)}%` }}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-teal-700 dark:text-teal-400">Protein</span>
                  <span className="font-bold">
                    {daySummary.eatenProteinG} / {daySummary.targetProteinG} g
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-teal-500 transition-all"
                    style={{ width: `${proteinPct}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {daySummary.remainingProteinG > 0
                    ? `noch ${daySummary.remainingProteinG} g offen`
                    : 'Proteinziel erreicht!'}
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-sky-700 dark:text-sky-400">Kohlenhydrate</span>
                  <span className="font-bold">
                    {daySummary.eatenCarbsG} / {daySummary.targetCarbsG} g
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all"
                    style={{ width: `${carbsPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-amber-700 dark:text-amber-400">Fett</span>
                  <span className="font-bold">
                    {daySummary.eatenFatG} / {daySummary.targetFatG} g
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all"
                    style={{ width: `${fatPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 3 Schnell-Erfassungs-Buttons: Foto-KI | Einsprechen | Spontan / Snack */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Unerwartet oder spontan gegessen? Sofort festhalten:
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => onOpenQuickLog('photo')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <Camera className="h-4 w-4" />
                  <span>Foto-KI schätzen</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQuickLog('voice')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300"
                >
                  <Mic className="h-4 w-4" />
                  <span>Einsprechen</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQuickLog('manual')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300"
                >
                  <Plus className="h-4 w-4" />
                  <span>Snack / Eintippen</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1-Klick-Übernahme aus heutigem Wochenplan */}
      {openPlannedEntries.length > 0 && (
        <section className="rounded-3xl border border-teal-200/80 bg-teal-50/40 p-5 shadow-xs dark:border-teal-900/50 dark:bg-teal-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-teal-950 dark:text-teal-100">
                <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Aus deinem Wochenplan übernehmen ({openPlannedEntries.length} offen)</span>
              </h4>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Hast du wie geplant gegessen (oder etwas mehr/weniger)? Mit einem Klick in dein
                echtes Tagesprotokoll übernehmen.
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {openPlannedEntries.map((plan) => {
              const rawServings = servingOverrides[plan.id] ?? String(plan.servings);
              const effServings = Math.max(
                0.1,
                Number(rawServings.replace(',', '.')) || plan.servings,
              );
              const effKcal = Math.round(plan.calories_kcal * effServings);
              const effProtein = Number((plan.protein_g * effServings).toFixed(1));

              return (
                <div
                  key={plan.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {MEAL_SLOT_META[plan.meal_slot].shortLabel}
                      </span>
                      <p className="truncate text-sm font-bold">{plan.title}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <strong>{effKcal} kcal</strong> · {effProtein} g Protein
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>Port.:</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0.1"
                        max="20"
                        value={rawServings}
                        onChange={(e) =>
                          setServingOverrides((prev) => ({ ...prev, [plan.id]: e.target.value }))
                        }
                        className="w-16 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-center text-xs font-bold outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busyPlanId === plan.id}
                      onClick={() => void handleConfirmPlanned(plan)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Gegessen</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Protokoll: Heute wirklich gegessen */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold sm:text-base">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Tatsächlich gegessen ({foodLogEntries.length})</span>
          </h4>
          {daySummary.entryCount > 0 && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {daySummary.plannedEntryCount} aus Plan · {daySummary.spontaneousEntryCount}{' '}
              spontan/extra
            </span>
          )}
        </div>

        {foodLogEntries.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-800">
            <Utensils className="h-8 w-8 text-slate-300 dark:text-slate-700" />
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Für diesen Tag wurde noch nichts als gegessen eingetragen
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Übernimm eine geplante Mahlzeit mit einem Klick oder halte spontane Snacks, Kuchen &
              Einladungen per Foto-KI oder Spracheingabe fest.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {foodLogEntries.map((entry) => {
              const mult = Math.max(0.1, Number(entry.servings) || 1);
              const totalKcal = Math.round(entry.calories_kcal * mult);
              const totalProtein = Number((entry.protein_g * mult).toFixed(1));
              const totalCarbs = Number((entry.carbs_g * mult).toFixed(1));
              const totalFat = Number((entry.fat_g * mult).toFixed(1));
              const occasionMeta = FOOD_LOG_OCCASION_META[entry.occasion];
              const sourceMeta = FOOD_LOG_SOURCE_META[entry.source];
              const timeStr = entry.logged_at
                ? new Date(entry.logged_at).toLocaleTimeString('de-DE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';

              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    {entry.signedImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPhoto({ url: entry.signedImageUrl!, title: entry.title })
                        }
                        className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-200 transition hover:opacity-90 dark:border-slate-700"
                        title="Foto vergrößern"
                      >
                        <img
                          src={entry.signedImageUrl}
                          alt={entry.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {timeStr && (
                          <span className="font-mono text-[11px] font-semibold text-slate-400">
                            {timeStr}
                          </span>
                        )}
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300">
                          {MEAL_SLOT_META[entry.meal_slot].shortLabel}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sourceMeta.badgeClass}`}
                        >
                          {sourceMeta.label}
                        </span>
                        {entry.occasion !== 'regular' && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${occasionMeta.badgeClass}`}
                          >
                            {occasionMeta.emoji} {occasionMeta.shortLabel}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                        {entry.title}
                        {Math.abs(mult - 1) > 0.01 && (
                          <span className="ml-1.5 text-xs font-semibold text-slate-500">
                            ({String(mult).replace('.', ',')}×)
                          </span>
                        )}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-white">
                          −{totalKcal} kcal
                        </strong>{' '}
                        · P {totalProtein} g · KH {totalCarbs} g · F {totalFat} g
                      </p>

                      {entry.notes && (
                        <p className="mt-1 text-[11px] italic text-slate-500 dark:text-slate-400">
                          „{entry.notes}“
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === entry.id}
                    onClick={() => void handleDelete(entry)}
                    className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    title="Eintrag löschen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Foto-Lightbox */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-2xl overflow-hidden rounded-3xl bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewPhoto.url}
              alt={previewPhoto.title}
              className="max-h-[80vh] w-full object-contain"
            />
            <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-white">
              <span>{previewPhoto.title}</span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="rounded-xl bg-white/10 p-1.5 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export type { NewFoodLogEntry };
