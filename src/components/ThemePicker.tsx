import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { THEME_LIST, getThemeConfig } from '../lib/themes';
import type { MotivationThemeId } from '../types/motivation';

interface ThemePickerProps {
  value: MotivationThemeId;
  onChange: (themeId: MotivationThemeId) => void;
  variant?: 'dropdown' | 'cards';
}

export function ThemePicker({ value, onChange, variant = 'dropdown' }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const current = getThemeConfig(value);

  if (variant === 'cards') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {THEME_LIST.map((theme) => {
          const selected = theme.id === value;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChange(theme.id)}
              className={`group overflow-hidden rounded-2xl border text-left transition ${
                selected
                  ? 'border-slate-900 bg-white ring-2 ring-slate-900/15 dark:border-white dark:bg-slate-800 dark:ring-white/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="relative h-24 w-full overflow-hidden bg-slate-900">
                <img
                  src={theme.artworkUrl}
                  alt={theme.name}
                  className="h-full w-full object-cover object-right transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white drop-shadow-xs">{theme.name}</span>
                  {selected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {theme.inspiration}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {theme.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        title="Motivations-Welt / Design wechseln"
      >
        <img
          src={current.artworkUrl}
          alt=""
          className="h-6 w-6 rounded-lg object-cover object-right"
        />
        <span>{current.shortLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Motivations-Welt wählen
            </p>
            <div className="space-y-1">
              {THEME_LIST.map((theme) => {
                const selected = theme.id === value;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      onChange(theme.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition ${
                      selected
                        ? 'bg-slate-100 dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <img
                      src={theme.artworkUrl}
                      alt={theme.name}
                      className="h-10 w-14 shrink-0 rounded-lg object-cover object-right"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {theme.name}
                        </span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {theme.inspiration}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
