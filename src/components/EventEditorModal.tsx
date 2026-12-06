import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Dumbbell,
  Flame,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import {
  EVENT_CATEGORY_LIST,
  EVENT_CATEGORY_META,
  RECURRENCE_LABELS,
  SPORT_ACTIVITY_PRESETS,
  WEEKDAY_OPTIONS,
  calculateNetSportCalories,
  computeDurationMinutes,
  computeEndTime,
  findSeriesConflicts,
  formatGermanDateShort,
  getDayScheduleOccurrences,
  getIsoWeekday,
  suggestAlternativeTimeSlots,
} from '../lib/schedule';
import { formatSupabaseError } from '../lib/scheduleApi';
import type {
  CalendarEvent,
  EventCategory,
  ExternalGoogleEvent,
  IsoWeekday,
  NewCalendarEvent,
  RecurrenceType,
} from '../types/schedule';

export interface EventEditorInitialValues {
  title?: string;
  category?: EventCategory;
  event_date?: string;
  start_time?: string | null;
  end_time?: string | null;
  duration_minutes?: number;
  recurrence_type?: RecurrenceType;
  recurrence_weekdays?: IsoWeekday[];
  sport_activity_id?: string | null;
  met_value?: number | null;
  calories_override?: number | null;
  notes?: string | null;
  sync_to_google?: boolean;
}

interface EventEditorModalProps {
  existingEvent?: CalendarEvent | null;
  initialValues?: EventEditorInitialValues | null;
  defaultDateKey: string;
  currentWeightKg: number;
  allEvents: CalendarEvent[];
  externalGoogleEvents: ExternalGoogleEvent[];
  isGoogleConnected: boolean;
  onSave: (eventData: NewCalendarEvent, existingId?: string) => Promise<void>;
  onDelete?: (event: CalendarEvent) => Promise<void>;
  onSkipSingleDate?: (event: CalendarEvent, dateKey: string) => Promise<void>;
  onClose: () => void;
}

const DURATION_CHIPS = [30, 45, 60, 90, 120];

export function EventEditorModal({
  existingEvent,
  initialValues,
  defaultDateKey,
  currentWeightKg,
  allEvents,
  externalGoogleEvents,
  isGoogleConnected,
  onSave,
  onDelete,
  onSkipSingleDate,
  onClose,
}: EventEditorModalProps) {
  const initialDate = existingEvent?.event_date ?? initialValues?.event_date ?? defaultDateKey;
  const initialStart =
    existingEvent !== undefined && existingEvent !== null
      ? existingEvent.start_time
      : initialValues?.start_time !== undefined
        ? initialValues.start_time
        : '18:00';
  const initialDuration =
    existingEvent?.duration_minutes ?? initialValues?.duration_minutes ?? 60;
  const initialEnd =
    existingEvent?.end_time ??
    initialValues?.end_time ??
    (initialStart ? computeEndTime(initialStart, initialDuration) : null);

  const [title, setTitle] = useState(existingEvent?.title ?? initialValues?.title ?? '');
  const [category, setCategory] = useState<EventCategory>(
    existingEvent?.category ?? initialValues?.category ?? 'sport',
  );
  const [eventDate, setEventDate] = useState(initialDate);
  const [isAllDay, setIsAllDay] = useState(initialStart === null);
  const [startTime, setStartTime] = useState(initialStart ?? '18:00');
  const [endTime, setEndTime] = useState(initialEnd ?? '19:00');
  const [durationMinutes, setDurationMinutes] = useState(initialDuration);

  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>(
    existingEvent?.recurrence_type ?? initialValues?.recurrence_type ?? 'once',
  );
  const [recurrenceWeekdays, setRecurrenceWeekdays] = useState<IsoWeekday[]>(
    existingEvent?.recurrence_weekdays?.length
      ? existingEvent.recurrence_weekdays
      : initialValues?.recurrence_weekdays?.length
        ? initialValues.recurrence_weekdays
        : [getIsoWeekday(initialDate)],
  );
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(
    existingEvent?.recurrence_end_date ?? '',
  );

  const [sportActivityId, setSportActivityId] = useState<string>(
    existingEvent?.sport_activity_id ?? initialValues?.sport_activity_id ?? 'jogging',
  );
  const [metValueInput, setMetValueInput] = useState<string>(
    String(
      existingEvent?.met_value ??
        initialValues?.met_value ??
        SPORT_ACTIVITY_PRESETS.find((p) => p.id === (existingEvent?.sport_activity_id ?? initialValues?.sport_activity_id ?? 'jogging'))?.met ??
        8.0,
    ),
  );
  const [caloriesOverrideInput, setCaloriesOverrideInput] = useState<string>(
    existingEvent?.calories_override != null
      ? String(existingEvent.calories_override)
      : initialValues?.calories_override != null
        ? String(initialValues.calories_override)
        : '',
  );
  const [notes, setNotes] = useState(existingEvent?.notes ?? initialValues?.notes ?? '');
  const [syncToGoogle, setSyncToGoogle] = useState<boolean>(
    existingEvent?.sync_to_google ?? initialValues?.sync_to_google ?? true,
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedMet = Number.parseFloat(metValueInput.replace(',', '.'));
  const parsedOverride = caloriesOverrideInput.trim()
    ? Number.parseInt(caloriesOverrideInput, 10)
    : null;

  const estimatedSportKcal = useMemo(() => {
    if (category !== 'sport') return 0;
    return calculateNetSportCalories(
      Number.isFinite(parsedMet) ? parsedMet : 5.0,
      durationMinutes,
      currentWeightKg,
      parsedOverride != null && Number.isFinite(parsedOverride) ? parsedOverride : null,
    );
  }, [category, parsedMet, durationMinutes, currentWeightKg, parsedOverride]);

  const dayOccurrences = useMemo(
    () => getDayScheduleOccurrences(eventDate, allEvents, externalGoogleEvents, currentWeightKg),
    [eventDate, allEvents, externalGoogleEvents, currentWeightKg],
  );

  const conflicts = useMemo(() => {
    if (isAllDay) return [];
    return findSeriesConflicts({
      startDateKey: eventDate,
      startTime,
      endTime,
      durationMinutes,
      recurrenceType,
      recurrenceWeekdays,
      recurrenceEndDate: recurrenceEndDate.trim() || null,
      allEvents,
      externalGoogleEvents,
      currentWeightKg,
      ignoreEventId: existingEvent?.id ?? null,
    });
  }, [
    isAllDay,
    eventDate,
    startTime,
    endTime,
    durationMinutes,
    recurrenceType,
    recurrenceWeekdays,
    recurrenceEndDate,
    allEvents,
    externalGoogleEvents,
    currentWeightKg,
    existingEvent?.id,
  ]);

  const alternativeSlots = useMemo(() => {
    if (isAllDay || conflicts.length === 0) return [];
    return suggestAlternativeTimeSlots({
      dateKey: eventDate,
      desiredStartTime: startTime,
      durationMinutes,
      occurrences: dayOccurrences,
      ignoreEventId: existingEvent?.id ?? null,
    });
  }, [isAllDay, conflicts.length, eventDate, startTime, durationMinutes, dayOccurrences, existingEvent?.id]);

  function handleStartTimeChange(nextStart: string) {
    setStartTime(nextStart);
    const nextEnd = computeEndTime(nextStart, durationMinutes);
    if (nextEnd) setEndTime(nextEnd);
  }

  function handleEndTimeChange(nextEnd: string) {
    setEndTime(nextEnd);
    const computed = computeDurationMinutes(startTime, nextEnd, durationMinutes);
    setDurationMinutes(computed);
  }

  function handleDurationSelect(mins: number) {
    setDurationMinutes(mins);
    const nextEnd = computeEndTime(startTime, mins);
    if (nextEnd) setEndTime(nextEnd);
  }

  function handleSelectSportPreset(presetId: string) {
    setSportActivityId(presetId);
    const preset = SPORT_ACTIVITY_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setMetValueInput(String(preset.met));
      if (!existingEvent) {
        handleDurationSelect(preset.defaultDurationMin);
        if (!title.trim()) {
          setTitle(preset.label.split('(')[0].trim());
        }
      }
    }
  }

  function toggleWeekday(day: IsoWeekday) {
    setRecurrenceWeekdays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Bitte gib einen Titel für den Termin ein.');
      return;
    }

    const effectiveDuration = isAllDay
      ? Math.max(5, durationMinutes)
      : computeDurationMinutes(startTime, endTime, durationMinutes);

    setSaving(true);
    setError(null);
    try {
      const payload: NewCalendarEvent = {
        title: cleanTitle,
        category,
        event_date: eventDate,
        start_time: isAllDay ? null : startTime,
        end_time: isAllDay ? null : endTime,
        duration_minutes: effectiveDuration,
        recurrence_type: recurrenceType,
        recurrence_weekdays: recurrenceType === 'weekly' ? recurrenceWeekdays : [],
        recurrence_end_date:
          recurrenceType !== 'once' && recurrenceEndDate.trim() ? recurrenceEndDate.trim() : null,
        excluded_dates: existingEvent?.excluded_dates ?? [],
        completed_dates: existingEvent?.completed_dates ?? [],
        sport_activity_id: category === 'sport' ? sportActivityId : null,
        met_value:
          category === 'sport' && Number.isFinite(parsedMet)
            ? Number(Math.max(1.0, Math.min(25.0, parsedMet)).toFixed(1))
            : null,
        calories_override:
          category === 'sport' && parsedOverride != null && Number.isFinite(parsedOverride)
            ? Math.max(0, Math.min(5000, parsedOverride))
            : null,
        notes: notes.trim() || null,
        sync_to_google: syncToGoogle,
        google_event_id: existingEvent?.google_event_id ?? null,
        google_calendar_id: existingEvent?.google_calendar_id ?? 'primary',
        last_synced_at: existingEvent?.last_synced_at ?? null,
      };
      await onSave(payload, existingEvent?.id);
      onClose();
    } catch (err) {
      setError(formatSupabaseError(err, 'Termin konnte nicht gespeichert werden.'));
    } finally {
      setSaving(false);
    }
  }

  const activeCategoryMeta = EVENT_CATEGORY_META[category];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {existingEvent ? 'Termin bearbeiten' : 'Neuer Termin / Sporteinheit'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                4 Farbkategorien, Wiederholungen & automatische Konfliktprüfung
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 4 Farbkategorien */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Farbkategorie
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {EVENT_CATEGORY_LIST.map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      active
                        ? item.activeButtonClass
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${active ? 'bg-white' : item.dotClass}`}
                    />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Titel */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Titel *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === 'sport'
                  ? 'z. B. Joggen im Park oder Krafttraining'
                  : category === 'work'
                    ? 'z. B. Team-Meeting'
                    : category === 'nutrition'
                      ? 'z. B. Wocheneinkauf bei Rewe'
                      : 'z. B. Zahnarzttermin'
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {/* Datum & Uhrzeit */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Datum
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
                <span>Ganztägig / ohne feste Uhrzeit</span>
                <input
                  type="checkbox"
                  checked={isAllDay}
                  onChange={(e) => setIsAllDay(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
            </div>
          </div>

          {!isAllDay && (
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Beginn
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Ende ({durationMinutes} Min.)
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => handleEndTimeChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Schnell-Dauer:</span>
                {DURATION_CHIPS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleDurationSelect(mins)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      durationMinutes === mins
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {mins} Min.
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Konflikt-Warnung inkl. 1-Klick-Ausweichzeiten */}
          {conflicts.length > 0 && (
            <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-100">
              <div className="flex items-center gap-2 font-extrabold text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Da hast du schon einen Termin! ({conflicts.length}{' '}
                  {conflicts.length === 1 ? 'Kollision' : 'Kollisionen'})
                </span>
              </div>
              <ul className="mt-1.5 space-y-1">
                {conflicts.slice(0, 4).map((c) => (
                  <li key={`${c.dateKey}:${c.occurrenceKey}`} className="flex items-center justify-between gap-2">
                    <span>
                      <strong>{formatGermanDateShort(c.dateKey)}</strong> ·{' '}
                      <strong>{c.title}</strong> ({c.startTime}–{c.endTime} Uhr)
                    </span>
                    <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-semibold dark:bg-amber-900/70">
                      {c.source === 'google' ? 'Google Kalender' : 'TagesTakt'}
                    </span>
                  </li>
                ))}
              </ul>
              {alternativeSlots.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-amber-200/80 pt-2 dark:border-amber-800/60">
                  <span className="text-[11px] font-semibold">Ausweichen:</span>
                  {alternativeSlots.map((slot) => (
                    <button
                      key={`${slot.startTime}-${slot.endTime}`}
                      type="button"
                      onClick={() => {
                        setStartTime(slot.startTime);
                        setEndTime(slot.endTime);
                      }}
                      className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-1.5 text-[11px] opacity-85">
                Du kannst oben ausweichen oder den Termin trotzdem bewusst speichern.
              </p>
            </div>
          )}

          {/* Sport & MET-Kalorienbonus */}
          {category === 'sport' && (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <Dumbbell className="h-4 w-4" />
                  Sport-Kalorien (erhöhen dein Tagesziel)
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                  <Flame className="h-3.5 w-3.5" />+{estimatedSportKcal} kcal
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                    Sportart (MET-Katalog)
                  </label>
                  <select
                    value={sportActivityId}
                    onChange={(e) => handleSelectSportPreset(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-emerald-500 dark:border-emerald-900/60 dark:bg-slate-900"
                  >
                    {SPORT_ACTIVITY_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label} (MET {preset.met})
                      </option>
                    ))}
                  </select>
                </div>

                {isAllDay && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                      Trainingsdauer (Min.)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={600}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Math.max(5, Number(e.target.value) || 30))}
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500 dark:border-emerald-900/60 dark:bg-slate-900"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                    MET-Wert (Netto = MET − 1)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1.2}
                    max={20}
                    value={metValueInput}
                    onChange={(e) => setMetValueInput(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500 dark:border-emerald-900/60 dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                    Manueller kcal-Wert (z. B. Uhr, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    value={caloriesOverrideInput}
                    onChange={(e) => setCaloriesOverrideInput(e.target.value)}
                    placeholder="leer = automatisch"
                    className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-emerald-900/60 dark:bg-slate-900"
                  />
                </div>
              </div>

              <p className="text-[11px] text-emerald-900/80 dark:text-emerald-300/80">
                Basis: Netto-MET ({Math.max(0.5, (Number.isFinite(parsedMet) ? parsedMet : 5) - 1).toFixed(1)})
                × {currentWeightKg} kg × {durationMinutes} Min. (kein doppeltes Zählen des Grundumsatzes).
              </p>
            </div>
          )}

          {/* Wiederholungen */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Repeat className="h-3.5 w-3.5" />
              <span>Wiederholung</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['once', 'daily', 'weekly', 'monthly'] as RecurrenceType[]).map((rec) => (
                <button
                  key={rec}
                  type="button"
                  onClick={() => setRecurrenceType(rec)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    recurrenceType === rec
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {RECURRENCE_LABELS[rec]}
                </button>
              ))}
            </div>

            {recurrenceType === 'weekly' && (
              <div className="pt-1">
                <p className="mb-1.5 text-[11px] text-slate-500 dark:text-slate-400">Wochentage:</p>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAY_OPTIONS.map((wd) => {
                    const active = recurrenceWeekdays.includes(wd.value);
                    return (
                      <button
                        key={wd.value}
                        type="button"
                        onClick={() => toggleWeekday(wd.value)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${
                          active
                            ? 'bg-teal-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {wd.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {recurrenceType !== 'once' && (
              <div className="pt-1">
                <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                  Wiederholen bis (optional)
                </label>
                <input
                  type="date"
                  value={recurrenceEndDate}
                  onChange={(e) => setRecurrenceEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            )}
          </div>

          {/* Google-Kalender Sync Schalter */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-start gap-2.5 text-xs">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Farbcodiert in Google-Hauptkalender (primary) eintragen
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Farbe in Google: <strong>{activeCategoryMeta.googleColorName}</strong>
                  {!isGoogleConnected && ' · wird übertragen, sobald Google verbunden ist'}
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={syncToGoogle}
              onChange={(e) => setSyncToGoogle(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-sky-600"
            />
          </label>

          {/* Notiz */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Notiz <span className="font-normal text-slate-400">optional</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="z. B. Sportsachen mitnehmen, Ort, Link..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Aktionen */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap gap-2">
              {existingEvent && existingEvent.recurrence_type !== 'once' && onSkipSingleDate && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onSkipSingleDate(existingEvent, defaultDateKey);
                      onClose();
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  Nur diesen Tag auslassen
                </button>
              )}
              {existingEvent && onDelete && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onDelete(existingEvent);
                      onClose();
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {existingEvent.recurrence_type !== 'once' ? 'Serie löschen' : 'Löschen'}
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {saving ? 'Speichere...' : existingEvent ? 'Änderungen speichern' : 'Termin speichern'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
