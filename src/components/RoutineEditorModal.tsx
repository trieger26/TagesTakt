import { useState, type FormEvent } from 'react';
import { CheckSquare, Repeat, Sparkles, Trash2, X } from 'lucide-react';
import {
  RECURRENCE_LABELS,
  ROUTINE_BLOCK_META,
  WEEKDAY_OPTIONS,
  getIsoWeekday,
} from '../lib/schedule';
import { formatSupabaseError } from '../lib/scheduleApi';
import type {
  IsoWeekday,
  NewRoutine,
  RecurrenceType,
  Routine,
  RoutineTimeBlock,
} from '../types/schedule';

interface RoutineEditorModalProps {
  existingRoutine?: Routine | null;
  defaultDateKey: string;
  onSave: (routine: NewRoutine, existingId?: string) => Promise<void>;
  onDelete?: (routine: Routine) => Promise<void>;
  onClose: () => void;
}

const ROUTINE_PRESETS: Array<{
  title: string;
  time_block: RoutineTimeBlock;
  duration_minutes: number;
  recurrence_type: RecurrenceType;
}> = [
  { title: '10 Min. Dehnen & Mobilität', time_block: 'morning', duration_minutes: 10, recurrence_type: 'daily' },
  { title: '20 Liegestütze', time_block: 'morning', duration_minutes: 5, recurrence_type: 'daily' },
  { title: 'Großes Glas Wasser + Vitamine', time_block: 'morning', duration_minutes: 2, recurrence_type: 'daily' },
  { title: '15 Min. Mittagsspaziergang', time_block: 'midday', duration_minutes: 15, recurrence_type: 'daily' },
  { title: 'Handy weg & 5 Min. runterfahren', time_block: 'evening', duration_minutes: 5, recurrence_type: 'daily' },
];

export function RoutineEditorModal({
  existingRoutine,
  defaultDateKey,
  onSave,
  onDelete,
  onClose,
}: RoutineEditorModalProps) {
  const [title, setTitle] = useState(existingRoutine?.title ?? '');
  const [timeBlock, setTimeBlock] = useState<RoutineTimeBlock>(
    existingRoutine?.time_block ?? 'morning',
  );
  const [preferredTime, setPreferredTime] = useState(existingRoutine?.preferred_time ?? '');
  const [durationInput, setDurationInput] = useState(
    existingRoutine?.duration_minutes != null ? String(existingRoutine.duration_minutes) : '10',
  );
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>(
    existingRoutine?.recurrence_type ?? 'daily',
  );
  const [recurrenceWeekdays, setRecurrenceWeekdays] = useState<IsoWeekday[]>(
    existingRoutine?.recurrence_weekdays?.length
      ? existingRoutine.recurrence_weekdays
      : [getIsoWeekday(defaultDateKey)],
  );
  const [notes, setNotes] = useState(existingRoutine?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setError('Bitte gib deiner Routine einen Namen.');
      return;
    }

    const parsedDur = durationInput.trim() ? Number.parseInt(durationInput, 10) : null;

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          title: cleanTitle,
          time_block: timeBlock,
          preferred_time: preferredTime.trim() || null,
          duration_minutes:
            parsedDur != null && Number.isFinite(parsedDur)
              ? Math.max(1, Math.min(240, parsedDur))
              : null,
          recurrence_type: recurrenceType,
          recurrence_weekdays: recurrenceType === 'weekly' ? recurrenceWeekdays : [],
          start_date: existingRoutine?.start_date ?? defaultDateKey,
          notes: notes.trim() || null,
          is_active: existingRoutine?.is_active ?? true,
          sort_order: existingRoutine?.sort_order ?? 0,
        },
        existingRoutine?.id,
      );
      onClose();
    } catch (err) {
      setError(formatSupabaseError(err, 'Routine konnte nicht gespeichert werden.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {existingRoutine ? 'Routine bearbeiten' : 'Neue Morgen- / Tagesroutine'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bleibt nur in TagesTakt (eigener Streak, kein Google-Kalender-Spam)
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

        {!existingRoutine && (
          <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Schnell-Vorlagen (1 Klick):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ROUTINE_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    setTitle(preset.title);
                    setTimeBlock(preset.time_block);
                    setDurationInput(String(preset.duration_minutes));
                    setRecurrenceType(preset.recurrence_type);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Routine-Name *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. 10 Min. Dehnen oder 20 Liegestütze"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tagesblock
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['morning', 'midday', 'evening', 'flexible'] as RoutineTimeBlock[]).map((block) => (
                <button
                  key={block}
                  type="button"
                  onClick={() => setTimeBlock(block)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    timeBlock === block
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {ROUTINE_BLOCK_META[block].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Richtzeit <span className="font-normal text-slate-400">optional</span>
              </label>
              <input
                type="time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Dauer (Min.) <span className="font-normal text-slate-400">optional</span>
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Repeat className="h-3.5 w-3.5" />
              <span>Rhythmus</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['daily', 'weekly', 'monthly', 'once'] as RecurrenceType[]).map((rec) => (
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
                <p className="mb-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Fällig an (spielfreie Tage brechen deinen Streak nicht):
                </p>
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
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Notiz <span className="font-normal text-slate-400">optional</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="z. B. direkt nach dem Zähneputzen"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <div>
              {existingRoutine && onDelete && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onDelete(existingRoutine);
                      onClose();
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Löschen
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
                {saving ? 'Speichere...' : existingRoutine ? 'Speichern' : 'Routine anlegen'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
