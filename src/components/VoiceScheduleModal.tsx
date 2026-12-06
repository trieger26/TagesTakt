import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Mic,
  MicOff,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { parseVoiceSchedule } from '../lib/scheduleVoiceParser';
import {
  EVENT_CATEGORY_LIST,
  EVENT_CATEGORY_META,
  RECURRENCE_LABELS,
  ROUTINE_BLOCK_META,
  calculateNetSportCalories,
  computeEndTime,
  findSeriesConflicts,
  formatGermanDateLong,
  formatGermanDateShort,
  getDayScheduleOccurrences,
  suggestAlternativeTimeSlots,
} from '../lib/schedule';
import { formatSupabaseError } from '../lib/scheduleApi';
import type {
  CalendarEvent,
  EventCategory,
  ExternalGoogleEvent,
  NewCalendarEvent,
  NewRoutine,
  ParsedVoiceSchedule,
  RoutineTimeBlock,
} from '../types/schedule';
import type { EventEditorInitialValues } from './EventEditorModal';

interface VoiceScheduleModalProps {
  currentWeightKg: number;
  allEvents: CalendarEvent[];
  externalGoogleEvents: ExternalGoogleEvent[];
  isGoogleConnected: boolean;
  onConfirmEvent: (event: NewCalendarEvent) => Promise<void>;
  onConfirmRoutine: (routine: NewRoutine) => Promise<void>;
  onOpenDetailedEventEditor: (initial: EventEditorInitialValues) => void;
  onClose: () => void;
}

const EXAMPLE_PHRASES = [
  'Morgen 18 Uhr 45 Minuten Joggen',
  'Jeden Dienstag und Donnerstag 19 Uhr Krafttraining 60 Minuten',
  'Freitag 10 bis 11 Uhr 30 Zahnarzt',
  'Samstag 9 Uhr Wocheneinkauf bei Rewe',
  'Routine jeden Morgen 10 Minuten Dehnen',
];

export function VoiceScheduleModal({
  currentWeightKg,
  allEvents,
  externalGoogleEvents,
  isGoogleConnected,
  onConfirmEvent,
  onConfirmRoutine,
  onOpenDetailedEventEditor,
  onClose,
}: VoiceScheduleModalProps) {
  const [inputText, setInputText] = useState('');
  const [preview, setPreview] = useState<ParsedVoiceSchedule | null>(null);
  const [syncToGoogle, setSyncToGoogle] = useState(true);
  const [spokenWarningsEnabled, setSpokenWarningsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSpokenConflictKeyRef = useRef<string | null>(null);

  function speakConflictWarning(text: string) {
    if (!spokenWarningsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'de-DE';
      utterance.rate = 1.03;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Sprachausgabe ist optional
    }
  }

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function applyTranscript(text: string) {
    setInputText(text);
    setError(null);
    if (text.trim()) {
      setPreview(parseVoiceSchedule(text, new Date()));
    } else {
      setPreview(null);
    }
  }

  const voice = useVoiceInput((transcript) => {
    lastSpokenConflictKeyRef.current = null;
    applyTranscript(transcript);
  });

  const conflicts = useMemo(() => {
    if (!preview || preview.kind !== 'event' || !preview.startTime) return [];
    return findSeriesConflicts({
      startDateKey: preview.dateKey,
      startTime: preview.startTime,
      endTime: preview.endTime,
      durationMinutes: preview.durationMinutes,
      recurrenceType: preview.recurrenceType,
      recurrenceWeekdays: preview.recurrenceWeekdays,
      allEvents,
      externalGoogleEvents,
      currentWeightKg,
    });
  }, [preview, allEvents, externalGoogleEvents, currentWeightKg]);

  const alternativeSlots = useMemo(() => {
    if (!preview || preview.kind !== 'event' || !preview.startTime || conflicts.length === 0) {
      return [];
    }
    const dayOccs = getDayScheduleOccurrences(
      preview.dateKey,
      allEvents,
      externalGoogleEvents,
      currentWeightKg,
    );
    return suggestAlternativeTimeSlots({
      dateKey: preview.dateKey,
      desiredStartTime: preview.startTime,
      durationMinutes: preview.durationMinutes,
      occurrences: dayOccs,
    });
  }, [preview, conflicts.length, allEvents, externalGoogleEvents, currentWeightKg]);

  // Bei erkanntem Konflikt automatisch eine freundliche deutsche Sprach-Warnung ausgeben
  useEffect(() => {
    if (!preview || preview.kind !== 'event' || conflicts.length === 0) return;
    const first = conflicts[0];
    const key = `${preview.transcript}|${preview.dateKey}|${preview.startTime}|${first.occurrenceKey}`;
    if (lastSpokenConflictKeyRef.current === key) return;
    lastSpokenConflictKeyRef.current = key;
    speakConflictWarning(
      `Achtung, da hast du schon einen Termin: ${first.title} von ${first.startTime} bis ${first.endTime} Uhr.`,
    );
  }, [preview, conflicts, spokenWarningsEnabled]);

  const previewSportKcal = useMemo(() => {
    if (!preview || preview.kind !== 'event' || preview.category !== 'sport') return 0;
    return calculateNetSportCalories(
      preview.metValue ?? 5.0,
      preview.durationMinutes,
      currentWeightKg,
      null,
    );
  }, [preview, currentWeightKg]);

  async function handleOneClickConfirm() {
    if (!preview) return;
    setSaving(true);
    setError(null);
    try {
      if (preview.kind === 'routine') {
        await onConfirmRoutine({
          title: preview.title,
          time_block: preview.timeBlock,
          preferred_time: preview.startTime,
          duration_minutes: preview.durationMinutes,
          recurrence_type: preview.recurrenceType,
          recurrence_weekdays: preview.recurrenceWeekdays,
          start_date: preview.dateKey,
          notes: preview.notes,
          is_active: true,
          sort_order: 0,
        });
      } else {
        await onConfirmEvent({
          title: preview.title,
          category: preview.category,
          event_date: preview.dateKey,
          start_time: preview.startTime,
          end_time:
            preview.startTime
              ? preview.endTime ?? computeEndTime(preview.startTime, preview.durationMinutes)
              : null,
          duration_minutes: preview.durationMinutes,
          recurrence_type: preview.recurrenceType,
          recurrence_weekdays: preview.recurrenceWeekdays,
          recurrence_end_date: null,
          excluded_dates: [],
          completed_dates: [],
          sport_activity_id: preview.category === 'sport' ? preview.sportActivityId ?? 'custom' : null,
          met_value: preview.category === 'sport' ? preview.metValue ?? 5.0 : null,
          calories_override: null,
          notes: preview.notes,
          sync_to_google: syncToGoogle,
          google_event_id: null,
          google_calendar_id: 'primary',
          last_synced_at: null,
        });
      }
      onClose();
    } catch (err) {
      setError(formatSupabaseError(err, 'Eintrag konnte nicht gespeichert werden.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Spracheingabe: Termin & Routine</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Einfach auf Deutsch einsprechen → 1-Klick-Vorschau inkl. Konflikt-Check
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSpokenWarningsEnabled((prev) => !prev)}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title={
                spokenWarningsEnabled
                  ? 'Sprach-Warnung bei Termin-Kollision aktiv (klicken zum Stummschalten)'
                  : 'Sprach-Warnung stummgeschaltet (klicken zum Aktivieren)'
              }
            >
              {spokenWarningsEnabled ? (
                <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              aria-label="Schließen"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mikrofon-Bereich */}
        <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900/50 dark:bg-teal-950/25">
          <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
            <button
              type="button"
              disabled={!voice.isSupported}
              onClick={voice.isListening ? voice.stop : voice.start}
              className={`inline-flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-xs transition ${
                voice.isListening
                  ? 'animate-pulse bg-rose-600 text-white'
                  : 'bg-teal-600 text-white hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700'
              }`}
            >
              {voice.isListening ? (
                <>
                  <MicOff className="h-5 w-5" />
                  <span>Zuhören stoppen...</span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  <span>Jetzt sprechen</span>
                </>
              )}
            </button>

            <div className="text-xs text-teal-950/80 dark:text-teal-100/80">
              <p className="font-semibold">
                {voice.isListening
                  ? 'Ich höre zu – sprich einfach natürlich drauf los!'
                  : 'Erkennt Datum, Uhrzeit, Dauer, Sport-MET, Wiederholung & Routinen'}
              </p>
              {!voice.isSupported && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                  Dein Browser unterstützt Web Speech nicht – du kannst den Satz einfach unten eintippen!
                </p>
              )}
            </div>
          </div>

          {voice.error && (
            <p className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              {voice.error}
            </p>
          )}

          {/* Direktes Eingabe- / Korrekturfeld */}
          <div className="mt-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => applyTranscript(e.target.value)}
              placeholder="Erkannter Text oder direkt eintippen, z. B. „Morgen 18 Uhr 45 Min Joggen“"
              className="w-full rounded-xl border border-teal-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-teal-900/60 dark:bg-slate-900"
            />
          </div>

          {/* Beispiele zum 1-Klick-Testen */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {EXAMPLE_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => applyTranscript(phrase)}
                className="rounded-lg border border-teal-200/80 bg-white/80 px-2 py-1 text-[11px] text-teal-900 hover:bg-white dark:border-teal-900/50 dark:bg-slate-900/80 dark:text-teal-200"
              >
                „{phrase}“
              </button>
            ))}
          </div>
        </div>

        {/* 1-Klick-Bestätigungsvorschau */}
        {preview && (
          <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Bestätigungsvorschau (1 Klick zum Speichern)
              </span>

              {/* Umschalter Termin vs. Routine */}
              <div className="inline-flex rounded-xl bg-slate-200/80 p-0.5 text-[11px] font-semibold dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setPreview({ ...preview, kind: 'event' })}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    preview.kind === 'event'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Termin
                </button>
                <button
                  type="button"
                  onClick={() => setPreview({ ...preview, kind: 'routine' })}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    preview.kind === 'routine'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Routine
                </button>
              </div>
            </div>

            {/* Titel direkt anpassbar */}
            <div>
              <input
                type="text"
                value={preview.title}
                onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            {preview.kind === 'event' ? (
              <>
                {/* 4 Farbkategorien */}
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {EVENT_CATEGORY_LIST.map((cat) => {
                    const active = preview.category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setPreview({
                            ...preview,
                            category: cat.id as EventCategory,
                            metValue: cat.id === 'sport' ? preview.metValue ?? 5.0 : null,
                          })
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? cat.activeButtonClass
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${active ? 'bg-white' : cat.dotClass}`}
                        />
                        {cat.shortLabel}
                      </button>
                    );
                  })}
                </div>

                {/* Erkannte Details */}
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-slate-900">
                    <span className="text-[11px] text-slate-400">Datum & Rhythmus</span>
                    <p className="font-semibold">
                      {formatGermanDateLong(preview.dateKey)} · {RECURRENCE_LABELS[preview.recurrenceType]}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 dark:bg-slate-900">
                    <span className="text-[11px] text-slate-400">Zeitraum</span>
                    <p className="font-semibold">
                      {preview.startTime
                        ? `${preview.startTime}–${preview.endTime ?? computeEndTime(preview.startTime, preview.durationMinutes)} Uhr (${preview.durationMinutes} Min.)`
                        : `Ganztägig / flexibel (${preview.durationMinutes} Min.)`}
                    </p>
                  </div>
                </div>

                {preview.category === 'sport' && previewSportKcal > 0 && (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <span className="font-semibold">Dynamischer Sport-Kalorienbonus:</span>
                    <span className="inline-flex items-center gap-1 font-extrabold">
                      <Flame className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />+
                      {previewSportKcal} kcal (MET {preview.metValue ?? 5.0})
                    </span>
                  </div>
                )}

                {/* Konflikt-Check Ergebnis – prominent inkl. 1-Klick-Ausweichzeiten */}
                {preview.startTime &&
                  (conflicts.length > 0 ? (
                    <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3.5 text-xs text-amber-950 shadow-2xs dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-100">
                      <div className="flex items-start gap-2 font-extrabold text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div>
                          <p className="text-sm">Da hast du schon einen Termin!</p>
                          <ul className="mt-1 space-y-1 font-normal">
                            {conflicts.slice(0, 3).map((c) => (
                              <li key={`${c.dateKey}:${c.occurrenceKey}`}>
                                Am <strong>{formatGermanDateShort(c.dateKey)}</strong> um{' '}
                                <strong>
                                  {c.startTime}–{c.endTime} Uhr
                                </strong>
                                : „<strong>{c.title}</strong>“ (
                                {c.source === 'google' ? 'Google Kalender' : 'TagesTakt'})
                              </li>
                            ))}
                          </ul>
                          {conflicts.length > 3 && (
                            <p className="mt-1 text-[11px] font-normal opacity-80">
                              + {conflicts.length - 3} weitere Überschneidung(en) in der Serie.
                            </p>
                          )}
                        </div>
                      </div>

                      {alternativeSlots.length > 0 && (
                        <div className="mt-3 border-t border-amber-200/80 pt-2.5 dark:border-amber-800/60">
                          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                            <Clock className="h-3.5 w-3.5" />
                            Freie Ausweichzeit mit 1 Klick übernehmen:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {alternativeSlots.map((slot) => (
                              <button
                                key={`${slot.startTime}-${slot.endTime}`}
                                type="button"
                                onClick={() =>
                                  setPreview({
                                    ...preview,
                                    startTime: slot.startTime,
                                    endTime: slot.endTime,
                                  })
                                }
                                className="rounded-xl bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-amber-700"
                              >
                                {slot.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Konflikt-Check bestanden: Dieser Zeitraum ist noch frei!</span>
                    </div>
                  ))}

                {/* Google Sync Toggle */}
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs dark:bg-slate-900">
                  <span className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-sky-600" />
                    <span>
                      Auch in Google Kalender (
                      <strong>{EVENT_CATEGORY_META[preview.category].googleColorName}</strong>)
                      {!isGoogleConnected && ' · nach Verbindung'}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={syncToGoogle}
                    onChange={(e) => setSyncToGoogle(e.target.checked)}
                    className="h-4 w-4 accent-sky-600"
                  />
                </label>
              </>
            ) : (
              /* Routine-Vorschau */
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {(['morning', 'midday', 'evening', 'flexible'] as RoutineTimeBlock[]).map(
                    (block) => (
                      <button
                        key={block}
                        type="button"
                        onClick={() => setPreview({ ...preview, timeBlock: block })}
                        className={`rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                          preview.timeBlock === block
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {ROUTINE_BLOCK_META[block].label}
                      </button>
                    ),
                  )}
                </div>
                <div className="rounded-xl bg-white px-3 py-2 text-xs dark:bg-slate-900">
                  <p className="font-semibold">
                    {RECURRENCE_LABELS[preview.recurrenceType]} · {ROUTINE_BLOCK_META[preview.timeBlock].label}
                    {preview.durationMinutes ? ` · ca. ${preview.durationMinutes} Min.` : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Wird nur in deiner TagesTakt-Checkliste mit eigenem Streak angelegt (kein Eintrag
                    in Google Kalender).
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {preview.kind === 'event' ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDetailedEventEditor({
                      title: preview.title,
                      category: preview.category,
                      event_date: preview.dateKey,
                      start_time: preview.startTime,
                      end_time: preview.endTime,
                      duration_minutes: preview.durationMinutes,
                      recurrence_type: preview.recurrenceType,
                      recurrence_weekdays: preview.recurrenceWeekdays,
                      sport_activity_id: preview.sportActivityId,
                      met_value: preview.metValue,
                      sync_to_google: syncToGoogle,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Details anpassen
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleOneClickConfirm}
                className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs disabled:opacity-60 ${
                  conflicts.length > 0 && preview.kind === 'event'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-teal-600 hover:bg-teal-700'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>
                  {saving
                    ? 'Speichere...'
                    : preview.kind === 'routine'
                      ? 'Routine übernehmen'
                      : conflicts.length > 0
                        ? 'Trotz Kollision speichern'
                        : 'Termin übernehmen & speichern'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
