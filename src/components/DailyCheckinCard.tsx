import { Droplets, Minus, MoonStar, Plus, Smile } from 'lucide-react';
import { getThemeConfig } from '../lib/themes';
import type { DailyCheckin, MoodLevel, SleepQuality } from '../types/health';
import type { MotivationThemeId } from '../types/motivation';

interface DailyCheckinCardProps {
  themeId: MotivationThemeId;
  checkin: DailyCheckin;
  waterTargetMl: number;
  variant?: 'default' | 'compact-row';
  onUpdate: (patch: Partial<Pick<DailyCheckin, 'water_ml' | 'sleep_quality' | 'mood_level'>>) => void;
}

const SLEEP_OPTIONS: Array<{ value: SleepQuality; label: string }> = [
  { value: 'short', label: 'Kurz' },
  { value: 'ok', label: 'Okay' },
  { value: 'good', label: 'Erholsam' },
];

const MOOD_OPTIONS: Array<{ value: MoodLevel; label: string }> = [
  { value: 'low', label: 'Zäh' },
  { value: 'ok', label: 'Solide' },
  { value: 'high', label: 'Top' },
];

export function DailyCheckinCard({
  themeId,
  checkin,
  waterTargetMl,
  variant = 'default',
  onUpdate,
}: DailyCheckinCardProps) {
  const cfg = getThemeConfig(themeId);
  const waterPct = Math.min(100, Math.round((checkin.water_ml / Math.max(1, waterTargetMl)) * 100));
  const waterGoalReached = checkin.water_ml >= waterTargetMl;

  function adjustWater(deltaMl: number) {
    const next = Math.max(0, Math.min(15000, checkin.water_ml + deltaMl));
    onUpdate({ water_ml: next });
  }

  if (variant === 'compact-row') {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          {/* Schlaf */}
          <div className="flex flex-1 items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <MoonStar className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              Schlaf
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
              {SLEEP_OPTIONS.map((opt) => {
                const active = checkin.sleep_quality === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ sleep_quality: active ? null : opt.value })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden h-5 w-px bg-slate-200 sm:block dark:bg-slate-800" />

          {/* Energie / Stimmung */}
          <div className="flex flex-1 items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Smile className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
              Energie
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
              {MOOD_OPTIONS.map((opt) => {
                const active = checkin.mood_level === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ mood_level: active ? null : opt.value })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">{cfg.checkinTitle}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{cfg.checkinSubtitle}</p>
        </div>
        {waterGoalReached && (
          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
            Wasserziel erreicht!
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Wasser */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-400">
              <Droplets className="h-4 w-4" />
              Wasser
            </span>
            <span className="font-bold">
              {(checkin.water_ml / 1000).toFixed(2)} / {(waterTargetMl / 1000).toFixed(2)} L
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${waterPct}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjustWater(-250)}
              disabled={checkin.water_ml <= 0}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              title="250 ml abziehen"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => adjustWater(250)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-sky-600 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
            >
              <Plus className="h-3.5 w-3.5" />
              250 ml
            </button>
            <button
              type="button"
              onClick={() => adjustWater(500)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-300"
            >
              <Plus className="h-3.5 w-3.5" />
              500 ml
            </button>
          </div>
        </div>

        {/* Schlaf */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-400">
              <MoonStar className="h-4 w-4" />
              Schlaf letzte Nacht
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {SLEEP_OPTIONS.map((opt) => {
              const active = checkin.sleep_quality === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onUpdate({ sleep_quality: active ? null : opt.value })
                  }
                  className={`rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Energie / Stimmung */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
              <Smile className="h-4 w-4" />
              Energie & Stimmung
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {MOOD_OPTIONS.map((opt) => {
              const active = checkin.mood_level === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onUpdate({ mood_level: active ? null : opt.value })
                  }
                  className={`rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
