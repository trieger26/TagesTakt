import { useState, type FormEvent } from 'react';
import { Check, Heart, Plus, Sparkles, Store, ThumbsDown, X } from 'lucide-react';
import {
  DEFAULT_STORES,
  DIET_STYLE_META,
  QUICK_DISLIKED_SUGGESTIONS,
  QUICK_GUILTY_PLEASURES,
  QUICK_LIKED_SUGGESTIONS,
} from '../lib/nutritionPlanner';
import { formatPhase3Error } from '../lib/nutritionApi';
import type { DietStyle, NutritionPreferences } from '../types/nutritionPlanner';

interface NutritionPreferencesModalProps {
  userId: string;
  existing: NutritionPreferences | null;
  onSave: (prefs: NutritionPreferences) => Promise<void>;
  onClose: () => void;
}

const DIET_ORDER: DietStyle[] = [
  'high_protein',
  'balanced',
  'low_carb',
  'mediterranean',
  'flexitarian',
  'vegetarian',
  'vegan',
];

export function NutritionPreferencesModal({
  userId,
  existing,
  onSave,
  onClose,
}: NutritionPreferencesModalProps) {
  const [dietStyle, setDietStyle] = useState<DietStyle>(existing?.diet_style ?? 'high_protein');
  const [likedFoods, setLikedFoods] = useState<string[]>(existing?.liked_foods ?? []);
  const [dislikedFoods, setDislikedFoods] = useState<string[]>(existing?.disliked_foods ?? []);
  const [guiltyPleasures, setGuiltyPleasures] = useState<string[]>(
    existing?.guilty_pleasures ?? [],
  );
  const [guiltyNote, setGuiltyNote] = useState(
    existing?.guilty_pleasure_note ?? 'Am Wochenende oder bei besonderen Anlässen bewusst genießen',
  );
  const [preferredStores, setPreferredStores] = useState<string[]>(
    existing?.preferred_stores?.length ? existing.preferred_stores : ['Penny', 'Aldi', 'Rewe', 'Lidl'],
  );
  const [maxStores, setMaxStores] = useState<number>(existing?.max_stores_preference ?? 2);

  const [likedInput, setLikedInput] = useState('');
  const [dislikedInput, setDislikedInput] = useState('');
  const [guiltyInput, setGuiltyInput] = useState('');
  const [storeInput, setStoreInput] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleTag(list: string[], setter: (next: string[]) => void, value: string) {
    const clean = value.trim();
    if (!clean) return;
    const exists = list.some((item) => item.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setter(list.filter((item) => item.toLowerCase() !== clean.toLowerCase()));
    } else {
      setter([...list, clean]);
    }
  }

  function addCustomTag(
    raw: string,
    list: string[],
    setter: (next: string[]) => void,
    clearInput: () => void,
  ) {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const next = [...list];
    for (const part of parts) {
      if (!next.some((item) => item.toLowerCase() === part.toLowerCase())) {
        next.push(part);
      }
    }
    setter(next);
    clearInput();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const stores =
        preferredStores.length > 0 ? preferredStores : ['Penny', 'Aldi', 'Rewe', 'Lidl'];
      await onSave({
        user_id: userId,
        diet_style: dietStyle,
        liked_foods: likedFoods,
        disliked_foods: dislikedFoods,
        guilty_pleasures: guiltyPleasures,
        guilty_pleasure_note: guiltyNote.trim() || null,
        preferred_stores: stores,
        max_stores_preference: Math.max(1, Math.min(stores.length, maxStores)),
        onboarding_completed: true,
      });
      onClose();
    } catch (err) {
      setError(formatPhase3Error(err, 'Ernährungsprofil konnte nicht gespeichert werden.'));
    } finally {
      setSaving(false);
    }
  }

  const selectableStores = Array.from(
    new Set([...preferredStores, ...DEFAULT_STORES.filter((s) => s !== 'Sonstiges')]),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Dein persönliches Ernährungsprofil</span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight">
              Wie möchtest du dich ernähren?
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              TagesTakt passt Trend-Ideen, Rezeptvorschläge und deine Supermarkt-Optimierung direkt
              an deinen Geschmack an. Alles ist jederzeit änderbar.
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Ernährungsstil */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Ernährungsstil
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {DIET_ORDER.map((style) => {
                const meta = DIET_STYLE_META[style];
                const active = dietStyle === style;
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setDietStyle(style)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-teal-500 bg-teal-50/80 ring-1 ring-teal-500 dark:border-teal-400 dark:bg-teal-950/40'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{meta.shortLabel}</span>
                      {active && <Check className="h-4 w-4 text-teal-600 dark:text-teal-400" />}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Was esse ich gern? */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
              <Heart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>2. Was esse ich besonders gern?</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {Array.from(new Set([...QUICK_LIKED_SUGGESTIONS, ...likedFoods])).map((item) => {
                const selected = likedFoods.some((f) => f.toLowerCase() === item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleTag(likedFoods, setLikedFoods, item)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      selected
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {item}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={likedInput}
                onChange={(e) => setLikedInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTag(likedInput, likedFoods, setLikedFoods, () => setLikedInput(''));
                  }
                }}
                placeholder="Eigenes Lieblingsessen ergänzen (z. B. Thunfisch, Mango)..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag(likedInput, likedFoods, setLikedFoods, () => setLikedInput(''))
                }
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Hinzufügen</span>
              </button>
            </div>
          </div>

          {/* 3. Was esse ich gar nicht gern? (No-Gos) */}
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-900 dark:text-rose-200">
              <ThumbsDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <span>3. Was esse ich gar nicht gern? (No-Gos / Unverträglichkeiten)</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Trend-Vorschläge mit diesen Zutaten werden automatisch aussortiert bzw. gewarnt.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {Array.from(new Set([...QUICK_DISLIKED_SUGGESTIONS, ...dislikedFoods])).map((item) => {
                const selected = dislikedFoods.some((f) => f.toLowerCase() === item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleTag(dislikedFoods, setDislikedFoods, item)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      selected
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {selected ? '✕ ' : '+ '}
                    {item}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={dislikedInput}
                onChange={(e) => setDislikedInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTag(dislikedInput, dislikedFoods, setDislikedFoods, () =>
                      setDislikedInput(''),
                    );
                  }
                }}
                placeholder="No-Go ergänzen (z. B. Laktose, Sellerie, Nüsse)..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag(dislikedInput, dislikedFoods, setDislikedFoods, () =>
                    setDislikedInput(''),
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Hinzufügen</span>
              </button>
            </div>
          </div>

          {/* 4. Mein Guilty Pleasure */}
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
              <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>4. Mein Guilty Pleasure (bewusster Genuss zu Anlässen)</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Abnehmen klappt langfristig ohne Verbote: Wir schlagen dir dafür auch fitte
              Alternativen vor – und du kannst es bewusst zu Anlässen im Planer einplanen.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {Array.from(new Set([...QUICK_GUILTY_PLEASURES, ...guiltyPleasures])).map((item) => {
                const selected = guiltyPleasures.some(
                  (f) => f.toLowerCase() === item.toLowerCase(),
                );
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleTag(guiltyPleasures, setGuiltyPleasures, item)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      selected
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {selected ? '★ ' : '+ '}
                    {item}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={guiltyInput}
                onChange={(e) => setGuiltyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTag(guiltyInput, guiltyPleasures, setGuiltyPleasures, () =>
                      setGuiltyInput(''),
                    );
                  }
                }}
                placeholder="Eigenes Guilty Pleasure ergänzen (z. B. Lasagne, Donuts)..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag(guiltyInput, guiltyPleasures, setGuiltyPleasures, () =>
                    setGuiltyInput(''),
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Hinzufügen</span>
              </button>
            </div>
            <input
              type="text"
              value={guiltyNote}
              onChange={(e) => setGuiltyNote(e.target.value)}
              placeholder="Persönliche Genuss-Regel (optional)"
              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {/* 5. Naheliegende Supermärkte */}
          <div className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-4 dark:border-sky-900/50 dark:bg-sky-950/20">
            <div className="flex items-center gap-2 text-sm font-bold text-sky-900 dark:text-sky-200">
              <Store className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span>5. Deine Supermärkte in der Nähe</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Für deine Einkaufsliste & den Spar-Optimierer („1 vs. 2 vs. 3 vs. 4 Supermärkte“).
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {selectableStores.map((store) => {
                const selected = preferredStores.some(
                  (s) => s.toLowerCase() === store.toLowerCase(),
                );
                return (
                  <button
                    key={store}
                    type="button"
                    onClick={() => toggleTag(preferredStores, setPreferredStores, store)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {store}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={storeInput}
                onChange={(e) => setStoreInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTag(storeInput, preferredStores, setPreferredStores, () =>
                      setStoreInput(''),
                    );
                  }
                }}
                placeholder="Weiteren Laden ergänzen (z. B. Netto, Rossmann)..."
                className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag(storeInput, preferredStores, setPreferredStores, () =>
                    setStoreInput(''),
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Laden</span>
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Wie viele Märkte möchtest du normalerweise maximal anfahren?
              </span>
              <div className="inline-flex gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMaxStores(n)}
                    className={`h-8 w-8 rounded-xl text-xs font-bold transition ${
                      maxStores === n
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? 'Speichere...' : 'Ernährungsprofil speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
