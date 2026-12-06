import {
  CalendarClock,
  Check,
  Dumbbell,
  LayoutDashboard,
  RotateCcw,
  Sparkles,
  Trophy,
  Utensils,
} from 'lucide-react';
import {
  DEFAULT_FEATURE_SETTINGS,
  FEATURE_PRESETS,
  FEATURE_SETTING_GROUPS,
  countActiveMainTabs,
  countEnabledOptions,
  detectMatchingPreset,
} from '../lib/featureSettings';
import type {
  FeatureGroupMeta,
  FeatureSettingKey,
  FeatureVisibilitySettings,
} from '../types/featureSettings';

interface FeatureSettingsPanelProps {
  value: FeatureVisibilitySettings;
  onChange: (next: FeatureVisibilitySettings) => void;
}

const GROUP_ICONS: Record<FeatureGroupMeta['id'], typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  schedule: CalendarClock,
  training: Dumbbell,
  nutrition: Utensils,
  motivation: Trophy,
};

const GROUP_ACCENT_CLASSES: Record<FeatureGroupMeta['id'], string> = {
  overview: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  schedule: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  training: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  nutrition: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  motivation: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
};

export function FeatureSettingsPanel({ value, onChange }: FeatureSettingsPanelProps) {
  const activePreset = detectMatchingPreset(value);
  const activeTabs = countActiveMainTabs(value);
  const { enabled, total } = countEnabledOptions(value);

  function toggleKey(key: FeatureSettingKey) {
    onChange({
      ...value,
      [key]: !value[key],
    });
  }

  function setGroupAll(group: FeatureGroupMeta, nextEnabled: boolean) {
    const patch: Partial<FeatureVisibilitySettings> = {};
    if (group.masterKey) {
      patch[group.masterKey] = nextEnabled;
    }
    for (const item of group.items) {
      patch[item.key] = nextEnabled;
    }
    onChange({
      ...value,
      ...patch,
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">4. Bereiche & Ansicht individuell anpassen</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Schalte ganze Bereiche oder einzelne Werte per Haken ein und aus, damit TagesTakt
            genau so schlank oder umfangreich ist, wie es zu dir passt.{' '}
            <strong>Deine Daten bleiben dabei immer erhalten.</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            {activeTabs}/5 Bereiche · {enabled}/{total} aktiv
          </span>
          {activePreset !== 'full' && (
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_FEATURE_SETTINGS })}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Alle Bereiche und Werte wieder einschalten"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Alles an</span>
            </button>
          )}
        </div>
      </div>

      {/* 1-Klick-Startprofile */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            Schnell-Vorlagen (1 Klick, danach frei anpassbar)
          </label>
          {activePreset === 'custom' && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Individuell angepasst
            </span>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {FEATURE_PRESETS.map((preset) => {
            const selected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...preset.settings })}
                className={`rounded-2xl border p-3 text-left transition ${
                  selected
                    ? 'border-teal-600 bg-teal-50/75 ring-1 ring-teal-500/30 dark:border-teal-500 dark:bg-teal-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{preset.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      selected
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {preset.badge}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Einzelne Bereiche & Detail-Häkchen */}
      <div className="space-y-3.5">
        {FEATURE_SETTING_GROUPS.map((group) => {
          const Icon = GROUP_ICONS[group.id];
          const masterEnabled = group.masterKey ? value[group.masterKey] : true;

          return (
            <div
              key={group.id}
              className={`rounded-2xl border p-4 transition ${
                masterEnabled
                  ? 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/30'
                  : 'border-slate-200/70 bg-slate-50/30 dark:border-slate-800/70 dark:bg-slate-900/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${GROUP_ACCENT_CLASSES[group.id]}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">{group.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{group.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setGroupAll(group, true)}
                    className="rounded-lg px-2 py-1 font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40"
                  >
                    Alle an
                  </button>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => setGroupAll(group, false)}
                    className="rounded-lg px-2 py-1 font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    Alle aus
                  </button>
                </div>
              </div>

              {/* Haupt-Tab-Haken */}
              {group.masterKey && (
                <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-teal-600">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={value[group.masterKey]}
                      onChange={() => toggleKey(group.masterKey!)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${
                        value[group.masterKey]
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      {value[group.masterKey] && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                    <span className="text-sm font-semibold">{group.masterLabel}</span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      value[group.masterKey]
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {value[group.masterKey] ? 'Aktiv' : 'Ausgeblendet'}
                  </span>
                </label>
              )}

              {/* Detail-Häkchen */}
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {group.items.map((item) => {
                  const parentDisabled = Boolean(item.parentKey && !value[item.parentKey]);
                  const checked = value[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition ${
                        parentDisabled
                          ? 'border-slate-200/60 bg-white/50 opacity-50 dark:border-slate-800/60 dark:bg-slate-900/40'
                          : checked
                            ? 'border-teal-200/90 bg-white hover:border-teal-400 dark:border-teal-900/60 dark:bg-slate-900 dark:hover:border-teal-700'
                            : 'border-slate-200/80 bg-white/75 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={parentDisabled}
                        onChange={() => toggleKey(item.key)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition ${
                          checked && !parentDisabled
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                        }`}
                      >
                        {checked && !parentDisabled && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold leading-snug text-slate-800 dark:text-slate-100">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
