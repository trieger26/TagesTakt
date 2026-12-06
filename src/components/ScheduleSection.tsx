import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudOff,
  Dumbbell,
  ExternalLink,
  Flame,
  HelpCircle,
  Loader2,
  Mic,
  Pencil,
  Plus,
  RefreshCw,
  Repeat,
  Unlink,
} from 'lucide-react';
import {
  EVENT_CATEGORY_LIST,
  EVENT_CATEGORY_META,
  RECURRENCE_LABELS,
  ROUTINE_BLOCK_META,
  WEEKDAY_OPTIONS,
  addDaysToDateKey,
  calculateRoutineStreak,
  doesRoutineMatchDate,
  findTimeConflicts,
  formatGermanDateLong,
  formatGermanDateShort,
  getDayConflictPairs,
  getDayScheduleOccurrences,
  getIsoWeekday,
  getWeekDateKeys,
  summarizeDailySportCalories,
} from '../lib/schedule';
import { calculateDynamicDayNutrition } from '../lib/nutrition';
import { getThemeConfig } from '../lib/themes';
import type { HealthProfile, NutritionSummary } from '../types/health';
import type { FeatureVisibilitySettings } from '../types/featureSettings';
import type { MotivationThemeId } from '../types/motivation';
import type {
  CalendarEvent,
  EventCategory,
  ExternalGoogleEvent,
  NewCalendarEvent,
  NewRoutine,
  Routine,
  RoutineCompletion,
  RoutineTimeBlock,
} from '../types/schedule';
import { EventEditorModal, type EventEditorInitialValues } from './EventEditorModal';
import { RoutineEditorModal } from './RoutineEditorModal';
import { VoiceScheduleModal } from './VoiceScheduleModal';
import { GoogleCalendarSetupModal } from './GoogleCalendarSetupModal';

interface ScheduleSectionProps {
  profile: HealthProfile;
  summary: NutritionSummary;
  themeId: MotivationThemeId;
  todayDateKey: string;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  events: CalendarEvent[];
  routines: Routine[];
  routineCompletions: RoutineCompletion[];
  schemaMissing: boolean;
  google: {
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
  onSaveEvent: (eventData: NewCalendarEvent, existingId?: string) => Promise<void>;
  onDeleteEvent: (event: CalendarEvent) => Promise<void>;
  onSkipEventDate: (event: CalendarEvent, dateKey: string) => Promise<void>;
  onToggleEventComplete: (event: CalendarEvent, dateKey: string) => Promise<void>;
  onSaveRoutine: (routineData: NewRoutine, existingId?: string) => Promise<void>;
  onDeleteRoutine: (routine: Routine) => Promise<void>;
  onToggleRoutineComplete: (routineId: string, dateKey: string, completed: boolean) => Promise<void>;
  openVoiceOnMount?: boolean;
  onConsumeOpenVoice?: () => void;
  featureSettings?: FeatureVisibilitySettings;
}

const BLOCK_ORDER: RoutineTimeBlock[] = ['morning', 'midday', 'evening', 'flexible'];

export function ScheduleSection({
  profile,
  summary,
  themeId,
  todayDateKey,
  selectedDateKey,
  onSelectDateKey,
  events,
  routines,
  routineCompletions,
  schemaMissing,
  google,
  onSaveEvent,
  onDeleteEvent,
  onSkipEventDate,
  onToggleEventComplete,
  onSaveRoutine,
  onDeleteRoutine,
  onToggleRoutineComplete,
  openVoiceOnMount = false,
  onConsumeOpenVoice,
  featureSettings,
}: ScheduleSectionProps) {
  const showRoutines = featureSettings?.schedule_routines ?? true;
  const showGoogleSync = featureSettings?.schedule_google_sync ?? true;
  const showSportCalories = featureSettings?.schedule_sport_calories ?? true;
  const themeCfg = getThemeConfig(themeId);
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');
  const [showAllRoutines, setShowAllRoutines] = useState(false);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [eventInitialValues, setEventInitialValues] = useState<EventEditorInitialValues | null>(
    null,
  );

  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);

  const [showVoiceModal, setShowVoiceModal] = useState(openVoiceOnMount);
  const [showGoogleGuide, setShowGoogleGuide] = useState(false);

  useEffect(() => {
    if (openVoiceOnMount) {
      setShowVoiceModal(true);
      onConsumeOpenVoice?.();
    }
  }, [openVoiceOnMount, onConsumeOpenVoice]);

  const weekKeys = useMemo(() => getWeekDateKeys(selectedDateKey), [selectedDateKey]);

  const weekDaySummaries = useMemo(() => {
    return weekKeys.map((dk) => {
      const occs = getDayScheduleOccurrences(
        dk,
        events,
        google.externalEvents,
        summary.currentWeightKg,
      );
      const sport = summarizeDailySportCalories(occs);
      const categories = Array.from(new Set(occs.map((o) => o.category)));
      const dueRoutines = routines.filter((r) => doesRoutineMatchDate(r, dk));
      const doneRoutines = dueRoutines.filter((r) =>
        routineCompletions.some((c) => c.routine_id === r.id && c.completed_date === dk),
      );
      const conflictCount = getDayConflictPairs(occs).length;
      return {
        dateKey: dk,
        weekdayShort: WEEKDAY_OPTIONS[getIsoWeekday(dk) - 1]?.short ?? '',
        dayNumber: dk.slice(8, 10),
        categories,
        eventCount: occs.length,
        conflictCount,
        sportKcal: sport.totalKcal,
        routinesDone: doneRoutines.length,
        routinesTotal: dueRoutines.length,
      };
    });
  }, [weekKeys, events, google.externalEvents, summary.currentWeightKg, routines, routineCompletions]);

  const selectedOccurrences = useMemo(
    () =>
      getDayScheduleOccurrences(
        selectedDateKey,
        events,
        google.externalEvents,
        summary.currentWeightKg,
      ),
    [selectedDateKey, events, google.externalEvents, summary.currentWeightKg],
  );

  const filteredOccurrences = useMemo(
    () =>
      categoryFilter === 'all'
        ? selectedOccurrences
        : selectedOccurrences.filter((o) => o.category === categoryFilter),
    [selectedOccurrences, categoryFilter],
  );

  const dayConflictPairs = useMemo(
    () => getDayConflictPairs(selectedOccurrences),
    [selectedOccurrences],
  );

  // Entspanntes Nachtragen von gestern (falls abends fertig geworden & erst heute abgehakt)
  const yesterdayDateKey = useMemo(() => addDaysToDateKey(todayDateKey, -1), [todayDateKey]);

  const yesterdayOpenWorkouts = useMemo(() => {
    const occs = getDayScheduleOccurrences(
      yesterdayDateKey,
      events,
      [],
      summary.currentWeightKg,
    );
    return occs.filter((o) => o.source === 'tagestakt' && o.rawEvent && !o.isCompleted);
  }, [yesterdayDateKey, events, summary.currentWeightKg]);

  const yesterdayOpenRoutines = useMemo(() => {
    const doneYesterday = new Set(
      routineCompletions
        .filter((c) => c.completed_date === yesterdayDateKey)
        .map((c) => c.routine_id),
    );
    return routines.filter(
      (r) => doesRoutineMatchDate(r, yesterdayDateKey) && !doneYesterday.has(r.id),
    );
  }, [routines, routineCompletions, yesterdayDateKey]);

  const sportSummary = useMemo(
    () => summarizeDailySportCalories(selectedOccurrences),
    [selectedOccurrences],
  );

  const dynamicNutrition = useMemo(
    () => calculateDynamicDayNutrition(summary, profile, sportSummary.totalKcal),
    [summary, profile, sportSummary.totalKcal],
  );

  const unsyncedLocalCount = useMemo(
    () => events.filter((ev) => ev.sync_to_google && !ev.google_event_id).length,
    [events],
  );

  // Routinen für den gewählten Tag + Streaks
  const completionSetForDay = useMemo(() => {
    const set = new Set<string>();
    for (const c of routineCompletions) {
      if (c.completed_date === selectedDateKey) {
        set.add(c.routine_id);
      }
    }
    return set;
  }, [routineCompletions, selectedDateKey]);

  const routineStreakMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateRoutineStreak>>();
    for (const r of routines) {
      map.set(r.id, calculateRoutineStreak(r, routineCompletions, todayDateKey));
    }
    return map;
  }, [routines, routineCompletions, todayDateKey]);

  const dueRoutinesToday = useMemo(
    () => routines.filter((r) => doesRoutineMatchDate(r, selectedDateKey)),
    [routines, selectedDateKey],
  );

  const visibleRoutines = showAllRoutines ? routines : dueRoutinesToday;
  const doneDueCount = dueRoutinesToday.filter((r) => completionSetForDay.has(r.id)).length;
  const routinesPct =
    dueRoutinesToday.length > 0 ? Math.round((doneDueCount / dueRoutinesToday.length) * 100) : 0;

  const groupedRoutines = useMemo(() => {
    return BLOCK_ORDER.map((block) => ({
      block,
      label: ROUTINE_BLOCK_META[block].label,
      items: visibleRoutines.filter((r) => r.time_block === block),
    })).filter((g) => g.items.length > 0);
  }, [visibleRoutines]);

  const isSelectedToday = selectedDateKey === todayDateKey;

  return (
    <div className="space-y-6">
      {schemaMissing && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Phase-2-Datenbankschema noch nicht in Supabase ausgeführt</p>
            <p className="mt-1">
              Führe bitte einmalig{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900/60">
                supabase/migrations/005_phase2_schedule_routines.sql
              </code>{' '}
              im Supabase SQL Editor aus, damit Termine und Routinen dauerhaft gespeichert werden.
            </p>
          </div>
        </div>
      )}

      {/* Kopfzeile mit Datum, Aktionen & Google-Sync */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                {isSelectedToday ? 'Heute · ' : ''}
                {formatGermanDateLong(selectedDateKey)}
              </h2>
              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={() => onSelectDateKey(todayDateKey)}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  Zu Heute springen
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Woche {formatGermanDateShort(weekKeys[0])} – {formatGermanDateShort(weekKeys[6])} · 4
              Farbkategorien, Sport-MET & Routinen-Checkliste
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowVoiceModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-xs transition sm:text-sm ${themeCfg.primaryButtonBg}`}
            >
              <Mic className="h-4 w-4" />
              <span>Einsprechen</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setEventInitialValues(null);
                setShowEventModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:text-sm dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>+ Termin / Sport</span>
            </button>

            {showRoutines && (
              <button
                type="button"
                onClick={() => {
                  setEditingRoutine(null);
                  setShowRoutineModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-4 w-4" />
                <span>+ Routine</span>
              </button>
            )}
          </div>
        </div>

        {/* Wochen-Navigation & 7-Tage-Leiste */}
        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDateKey(addDaysToDateKey(selectedDateKey, -7))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            title="Vorherige Woche"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="grid flex-1 grid-cols-7 gap-1.5">
            {weekDaySummaries.map((day) => {
              const selected = day.dateKey === selectedDateKey;
              const isToday = day.dateKey === todayDateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => onSelectDateKey(day.dateKey)}
                  className={`flex flex-col items-center rounded-2xl border px-1.5 py-2 text-center transition ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : isToday
                        ? 'border-teal-400 bg-teal-50/70 text-teal-950 hover:bg-teal-50 dark:border-teal-700 dark:bg-teal-950/30 dark:text-teal-100'
                        : 'border-slate-200/80 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase opacity-75">
                    {day.weekdayShort}
                  </span>
                  <span className="mt-0.5 flex items-center gap-0.5 text-sm font-extrabold sm:text-base">
                    {day.dayNumber}
                    {day.conflictCount > 0 && (
                      <AlertTriangle
                        className={`h-3 w-3 ${
                          selected
                            ? 'text-amber-300 dark:text-amber-600'
                            : 'text-amber-500 dark:text-amber-400'
                        }`}
                        aria-label="Termin-Kollision an diesem Tag"
                      />
                    )}
                  </span>

                  {/* Farbpunkte der Kategorien */}
                  <div className="mt-1 flex h-2 items-center justify-center gap-1">
                    {day.categories.slice(0, 4).map((cat) => (
                      <span
                        key={cat}
                        className={`h-1.5 w-1.5 rounded-full ${EVENT_CATEGORY_META[cat].dotClass}`}
                      />
                    ))}
                  </div>

                  {day.sportKcal > 0 && (
                    <span
                      className={`mt-1 hidden text-[10px] font-bold sm:inline ${
                        selected
                          ? 'text-emerald-300 dark:text-emerald-700'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      +{day.sportKcal}
                    </span>
                  )}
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

        {/* Google-Kalender Zwei-Wege-Sync Statusleiste */}
        {showGoogleSync && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/80 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center gap-2.5">
            {google.isConnected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <CalendarCheck2 className="h-3.5 w-3.5" />
                Google Hauptkalender (primary) verbunden
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/80 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                <CloudOff className="h-3.5 w-3.5" />
                Google Kalender nicht verbunden
              </span>
            )}

            <span className="text-slate-500 dark:text-slate-400">
              {google.isConnected
                ? `${google.externalEvents.length} Google-Termine im Fenster geladen${
                    unsyncedLocalCount > 0 ? ` · ${unsyncedLocalCount} offen zum Senden` : ''
                  }`
                : google.isConfigured
                  ? 'Verbinde dein Google-Konto für Handy-Termine, Konflikt-Check & Farbsync.'
                  : 'Lokal & Supabase aktiv – Google-Sync in 3 Minuten optional aktivierbar.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {google.isConnected ? (
              <>
                <button
                  type="button"
                  disabled={google.syncing}
                  onClick={() => void google.onSyncNow()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-60 dark:border-sky-900/60 dark:bg-slate-900 dark:text-sky-300"
                >
                  {google.syncing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>{unsyncedLocalCount > 0 ? `Syncen (${unsyncedLocalCount} senden)` : 'Synchronisieren'}</span>
                </button>
                <button
                  type="button"
                  onClick={google.onDisconnect}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  title="Google-Verbindung trennen"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  <span>Trennen</span>
                </button>
              </>
            ) : (
              <>
                {google.isConfigured && (
                  <button
                    type="button"
                    disabled={google.syncing}
                    onClick={() => void google.onConnect()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                  >
                    {google.syncing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Calendar className="h-3.5 w-3.5" />
                    )}
                    <span>Google Kalender verbinden</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowGoogleGuide(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{google.isConfigured ? 'Farb-Info' : 'Google Sync einrichten'}</span>
                </button>
              </>
            )}
          </div>
        </div>
        )}

        {showGoogleSync && google.error && (
          <p className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {google.error}
          </p>
        )}
      </section>

      {/* Dynamisches Tages-Kalorienziel für den gewählten Tag */}
      {showSportCalories && (
      <section className="grid gap-4 md:grid-cols-3">
        <div
          className={`rounded-3xl bg-gradient-to-br p-5 text-white shadow-xs md:col-span-2 ${themeCfg.heroCardGradient}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-semibold uppercase tracking-wider ${themeCfg.heroSubtleText}`}>
              Dynamisches Tages-Kalorienziel ({formatGermanDateShort(selectedDateKey)})
            </span>
            {sportSummary.totalKcal > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                <Dumbbell className="h-3.5 w-3.5" />+{sportSummary.totalKcal} kcal Sport-Bonus
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-3">
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {dynamicNutrition.dynamicTargetKcal}{' '}
              <span className={`text-base font-medium ${themeCfg.heroSubtleText}`}>kcal</span>
            </p>
            <p className={`text-xs ${themeCfg.heroSubtleText}`}>
              Ruhetag ({summary.restDayTargetKcal} kcal)
              {sportSummary.totalKcal > 0
                ? ` + Sport (${sportSummary.completedKcal} erledigt · ${sportSummary.plannedKcal} geplant)`
                : ' · noch kein Sport an diesem Tag'}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tages-Makros (dynamisch)
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-teal-50/80 p-2.5 dark:bg-teal-950/35">
              <p className="text-[11px] font-medium text-teal-700 dark:text-teal-300">Protein</p>
              <p className="mt-0.5 text-base font-extrabold">{dynamicNutrition.macros.proteinGrams} g</p>
            </div>
            <div className="rounded-2xl bg-amber-50/80 p-2.5 dark:bg-amber-950/35">
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">Fett</p>
              <p className="mt-0.5 text-base font-extrabold">{dynamicNutrition.macros.fatGrams} g</p>
            </div>
            <div className="rounded-2xl bg-sky-50/80 p-2.5 dark:bg-sky-950/35">
              <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">Carbs</p>
              <p className="mt-0.5 text-base font-extrabold">{dynamicNutrition.macros.carbsGrams} g</p>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Prominenter Kollisions-Hinweis, falls sich Termine am gewählten Tag überschneiden */}
      {dayConflictPairs.length > 0 && (
        <section className="rounded-3xl border-2 border-amber-400 bg-amber-50 p-4 text-xs text-amber-950 shadow-xs dark:border-amber-600 dark:bg-amber-950/45 dark:text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <p className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                Termin-Kollision am {formatGermanDateShort(selectedDateKey)} erkannt (
                {dayConflictPairs.length}{' '}
                {dayConflictPairs.length === 1 ? 'Überschneidung' : 'Überschneidungen'})
              </p>
              <ul className="mt-1.5 space-y-1">
                {dayConflictPairs.map((pair) => (
                  <li key={pair.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{pair.first.title}</strong> ({pair.first.startTime}–{pair.first.endTime})
                      {' überschneidet sich mit '}
                      <strong>{pair.second.title}</strong> ({pair.second.startTime}–
                      {pair.second.endTime})
                    </span>
                    {(pair.first.rawEvent || pair.second.rawEvent) && (
                      <button
                        type="button"
                        onClick={() => {
                          const editable = pair.first.rawEvent ?? pair.second.rawEvent!;
                          setEditingEvent(editable);
                          setEventInitialValues(null);
                          setShowEventModal(true);
                        }}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                      >
                        Termin verschieben
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Entspanntes Nachtragen von gestern (kein Zeitdruck beim Abhaken!) */}
      {isSelectedToday &&
        (yesterdayOpenWorkouts.length > 0 || (showRoutines && yesterdayOpenRoutines.length > 0)) && (
        <section className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-xs shadow-2xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Gestern ({formatGermanDateShort(yesterdayDateKey)}) noch etwas geschafft?{' '}
              <span className="font-normal text-slate-500 dark:text-slate-400">
                Einfach entspannt nachträglich abhaken (erhält deinen Streak):
              </span>
            </p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {yesterdayOpenWorkouts.map((occ) => (
              <button
                key={`y-ev:${occ.occurrenceKey}`}
                type="button"
                onClick={() => void onToggleEventComplete(occ.rawEvent!, yesterdayDateKey)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{occ.title}</span>
              </button>
            ))}
            {showRoutines &&
              yesterdayOpenRoutines.map((routine) => (
              <button
                key={`y-rt:${routine.id}`}
                type="button"
                onClick={() => void onToggleRoutineComplete(routine.id, yesterdayDateKey, true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{routine.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Hauptbereich: Links Tagesplan (4 Kategorien), Rechts Routinen-Checkliste */}
      <div className={`grid gap-6 ${showRoutines ? 'lg:grid-cols-3' : 'lg:grid-cols-1'}`}>
        {/* Linke 2 Spalten (oder volle Breite ohne Routinen): Tagesplan */}
        <section
          className={`rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900 ${
            showRoutines ? 'lg:col-span-2' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold">
                Tagesplan ({selectedOccurrences.length}{' '}
                {selectedOccurrences.length === 1 ? 'Termin' : 'Termine'})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kein Zeitdruck – einfach abhaken, sobald du fertig bist (auch nachträglich jederzeit möglich).
              </p>
            </div>

            {/* Kategorie-Filter */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Alle
              </button>
              {EVENT_CATEGORY_LIST.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold transition ${
                    categoryFilter === cat.id
                      ? cat.activeButtonClass
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      categoryFilter === cat.id ? 'bg-white' : cat.dotClass
                    }`}
                  />
                  <span>{cat.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          {filteredOccurrences.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center dark:border-slate-800 dark:bg-slate-800/30">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Für diesen Tag ist noch nichts geplant.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Sprich einfach einen Termin ein (z. B. „Morgen 18 Uhr 45 Minuten Joggen“) oder leg
                einen Block an.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowVoiceModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Per Sprache anlegen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setEventInitialValues(null);
                    setShowEventModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Termin hinzufügen
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {filteredOccurrences.map((occ) => {
                const catMeta = EVENT_CATEGORY_META[occ.category];
                const overlaps = occ.startTime
                  ? findTimeConflicts({
                      dateKey: occ.dateKey,
                      startTime: occ.startTime,
                      endTime: occ.endTime,
                      durationMinutes: occ.durationMinutes,
                      occurrences: selectedOccurrences,
                      ignoreEventId: occ.eventId,
                    })
                  : [];

                return (
                  <div
                    key={occ.occurrenceKey}
                    className={`rounded-2xl border border-l-4 p-4 transition ${catMeta.borderClass} ${
                      occ.isCompleted
                        ? 'bg-slate-50/70 opacity-85 dark:bg-slate-800/30'
                        : 'bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {/* Abhak-Button für TagesTakt-Termine (besonders für Sport!) */}
                        {occ.source === 'tagestakt' && occ.rawEvent && (
                          <button
                            type="button"
                            onClick={() => void onToggleEventComplete(occ.rawEvent!, occ.dateKey)}
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                              occ.isCompleted
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-300 bg-white hover:border-emerald-500 dark:border-slate-600 dark:bg-slate-900'
                            }`}
                            title={occ.isCompleted ? 'Als geplant markieren' : 'Als erledigt abhaken'}
                          >
                            {occ.isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>
                        )}

                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${catMeta.badgeClass}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${catMeta.dotClass}`} />
                              {catMeta.shortLabel}
                            </span>

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              {occ.isAllDay || !occ.startTime
                                ? 'Ganztägig / flexibel'
                                : `${occ.startTime}–${occ.endTime ?? ''} Uhr (${occ.durationMinutes} Min.)`}
                            </span>

                            {occ.recurrenceType !== 'once' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                <Repeat className="h-3 w-3" />
                                {RECURRENCE_LABELS[occ.recurrenceType]}
                              </span>
                            )}

                            {occ.source === 'google' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                                <Calendar className="h-3 w-3" />
                                Google Handy-Termin
                              </span>
                            ) : occ.googleEventId ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                                <CalendarCheck2 className="h-3 w-3" />
                                In Google
                              </span>
                            ) : null}
                          </div>

                          <p
                            className={`mt-1.5 text-sm font-bold sm:text-base ${
                              occ.isCompleted ? 'line-through opacity-70' : ''
                            }`}
                          >
                            {occ.title}
                          </p>

                          {occ.sportCaloriesKcal > 0 && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                                <Flame className="h-3.5 w-3.5" />+{occ.sportCaloriesKcal} kcal
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {occ.isCompleted ? 'Erledigt & angerechnet' : 'Geplant & eingerechnet'}
                                {occ.caloriesOverride != null
                                  ? ' (manuell)'
                                  : occ.metValue
                                    ? ` · MET ${occ.metValue}`
                                    : ''}
                              </span>
                            </div>
                          )}

                          {occ.notes && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {occ.notes}
                            </p>
                          )}

                          {overlaps.length > 0 && (
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-100/90 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Überschneidung mit: {overlaps.map((o) => o.title).join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {occ.source === 'tagestakt' && occ.rawEvent && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(occ.rawEvent!);
                              setEventInitialValues(null);
                              setShowEventModal(true);
                            }}
                            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            title="Termin bearbeiten"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {occ.source === 'google' && occ.googleHtmlLink && (
                          <a
                            href={occ.googleHtmlLink}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl p-2 text-slate-400 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/40"
                            title="In Google Kalender öffnen"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Rechte Spalte: Morgen- & Tagesroutinen (nur in TagesTakt, Theme-integriert) */}
        {showRoutines && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">{themeCfg.routinesTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {themeCfg.routinesSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingRoutine(null);
                setShowRoutineModal(true);
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Neue Routine anlegen"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Fortschrittsbalken für den gewählten Tag */}
          {dueRoutinesToday.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {doneDueCount} von {dueRoutinesToday.length} abgehakt
                </span>
                <span className="font-bold">{routinesPct} %</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${themeCfg.progressBarClass}`}
                  style={{ width: `${routinesPct}%` }}
                />
              </div>
            </div>
          )}

          {routines.length > dueRoutinesToday.length && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAllRoutines((prev) => !prev)}
                className="text-[11px] font-semibold text-slate-500 underline hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                {showAllRoutines
                  ? `Nur heute fällige (${dueRoutinesToday.length})`
                  : `Alle Routinen zeigen (${routines.length})`}
              </button>
            </div>
          )}

          {groupedRoutines.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-800 dark:bg-slate-800/30">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Noch keine Routinen angelegt
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                z. B. 10 Min. Dehnen oder 20 Liegestütze – mit eigenem Streak in deiner{' '}
                <strong>{themeCfg.name}</strong>-Welt.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingRoutine(null);
                  setShowRoutineModal(true);
                }}
                className={`mt-3 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${themeCfg.primaryButtonBg}`}
              >
                <Plus className="h-3.5 w-3.5" />
                Erste Routine starten
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {groupedRoutines.map((group) => (
                <div key={group.block}>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </p>
                  <div className="space-y-2">
                    {group.items.map((routine) => {
                      const isDone = completionSetForDay.has(routine.id);
                      const streak = routineStreakMap.get(routine.id) ?? {
                        currentStreak: 0,
                        bestStreak: 0,
                        totalCompletions: 0,
                      };
                      const isDue = doesRoutineMatchDate(routine, selectedDateKey);

                      return (
                        <div
                          key={routine.id}
                          className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3 transition ${
                            isDone
                              ? 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                              : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                void onToggleRoutineComplete(routine.id, selectedDateKey, !isDone)
                              }
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                                isDone
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-slate-300 bg-white hover:border-teal-500 dark:border-slate-600 dark:bg-slate-900'
                              }`}
                              title={isDone ? 'Haken entfernen' : 'Routine abhaken'}
                            >
                              {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </button>

                            <div>
                              <p
                                className={`text-sm font-semibold leading-snug ${
                                  isDone ? 'text-slate-500 line-through dark:text-slate-400' : ''
                                }`}
                              >
                                {routine.title}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${themeCfg.streakBadgeClass}`}
                                >
                                  <Flame className="h-3 w-3" />
                                  {streak.currentStreak}× {themeCfg.routineStreakLabel}
                                </span>
                                {streak.bestStreak > streak.currentStreak && (
                                  <span className="text-slate-400">Rekord: {streak.bestStreak}</span>
                                )}
                                {routine.preferred_time && (
                                  <span className="text-slate-500 dark:text-slate-400">
                                    · {routine.preferred_time} Uhr
                                  </span>
                                )}
                                {routine.duration_minutes && (
                                  <span className="text-slate-500 dark:text-slate-400">
                                    · {routine.duration_minutes} Min.
                                  </span>
                                )}
                                {!isDue && (
                                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                    heute frei
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoutine(routine);
                              setShowRoutineModal(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 dark:hover:bg-slate-900 dark:hover:text-slate-200"
                            title="Routine bearbeiten"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        )}
      </div>

      {/* Modals */}
      {showEventModal && (
        <EventEditorModal
          existingEvent={editingEvent}
          initialValues={eventInitialValues}
          defaultDateKey={selectedDateKey}
          currentWeightKg={summary.currentWeightKg}
          allEvents={events}
          externalGoogleEvents={google.externalEvents}
          isGoogleConnected={google.isConnected}
          onSave={onSaveEvent}
          onDelete={onDeleteEvent}
          onSkipSingleDate={onSkipEventDate}
          onClose={() => {
            setShowEventModal(false);
            setEditingEvent(null);
            setEventInitialValues(null);
          }}
        />
      )}

      {showRoutineModal && (
        <RoutineEditorModal
          existingRoutine={editingRoutine}
          defaultDateKey={selectedDateKey}
          onSave={onSaveRoutine}
          onDelete={onDeleteRoutine}
          onClose={() => {
            setShowRoutineModal(false);
            setEditingRoutine(null);
          }}
        />
      )}

      {showVoiceModal && (
        <VoiceScheduleModal
          currentWeightKg={summary.currentWeightKg}
          allEvents={events}
          externalGoogleEvents={google.externalEvents}
          isGoogleConnected={google.isConnected}
          onConfirmEvent={(ev) => onSaveEvent(ev)}
          onConfirmRoutine={(r) => onSaveRoutine(r)}
          onOpenDetailedEventEditor={(initial) => {
            setEditingEvent(null);
            setEventInitialValues(initial);
            setShowEventModal(true);
          }}
          onClose={() => setShowVoiceModal(false)}
        />
      )}

      {showGoogleGuide && (
        <GoogleCalendarSetupModal onClose={() => setShowGoogleGuide(false)} />
      )}
    </div>
  );
}
