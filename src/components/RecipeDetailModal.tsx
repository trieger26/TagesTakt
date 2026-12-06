import { useState } from 'react';
import {
  CalendarPlus,
  Clock,
  Mic,
  MicOff,
  Pencil,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  RECIPE_CATEGORY_META,
  RECIPE_RATING_META,
  getStoreBadgeClass,
} from '../lib/nutritionPlanner';
import { getTrendImageUrl } from '../lib/foodTrends';
import { parseVoiceTasteFeedback } from '../lib/nutritionVoiceParser';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { Recipe, RecipeRating } from '../types/nutritionPlanner';

interface RecipeDetailModalProps {
  recipe: Recipe;
  onRate: (recipe: Recipe, rating: RecipeRating | null, tasteNotes: string | null) => Promise<void>;
  onPlanMeal: (recipe: Recipe) => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => Promise<void>;
  onClose: () => void;
}

export function RecipeDetailModal({
  recipe,
  onRate,
  onPlanMeal,
  onEdit,
  onDelete,
  onClose,
}: RecipeDetailModalProps) {
  const [scaleServings, setScaleServings] = useState(recipe.servings);
  const [rating, setRating] = useState<RecipeRating | null>(recipe.rating);
  const [tasteNotes, setTasteNotes] = useState(recipe.taste_notes ?? '');
  const [savingRating, setSavingRating] = useState(false);
  const [savedHint, setSavedHint] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const catMeta = RECIPE_CATEGORY_META[recipe.category];
  const recipeImg = recipe.signedImageUrl ?? getTrendImageUrl(recipe.source_trend_id);
  const scaleFactor = scaleServings / Math.max(0.5, recipe.servings || 1);

  const voice = useVoiceInput((transcript) => {
    const parsed = parseVoiceTasteFeedback(transcript);
    const nextRating = parsed.rating ?? rating;
    const nextNote = parsed.note
      ? tasteNotes.trim()
        ? `${tasteNotes.trim()} · ${parsed.note}`
        : parsed.note
      : tasteNotes;

    setRating(nextRating);
    setTasteNotes(nextNote);
    setSavedHint(
      `Sprache erkannt: „${parsed.transcript}“${
        parsed.rating ? ` → ${RECIPE_RATING_META[parsed.rating].label}` : ''
      } – klicke auf „Feedback speichern“ oder direkt auf eine Bewertung.`,
    );
  });

  async function persistRating(nextRating: RecipeRating | null, nextNotes: string) {
    setSavingRating(true);
    setSavedHint(null);
    try {
      await onRate(recipe, nextRating, nextNotes.trim() || null);
      setRating(nextRating);
      setSavedHint('Geschmacks-Feedback gespeichert!');
    } finally {
      setSavingRating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(recipe);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Kopfbild oder Farb-Banner */}
        <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-amber-500/20 via-teal-500/20 to-emerald-500/20">
          {recipeImg ? (
            <img
              src={recipeImg}
              alt={recipe.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400 dark:text-slate-600">
              <Utensils className="h-14 w-14" />
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-full bg-slate-950/65 p-2 text-white backdrop-blur-xs hover:bg-slate-950/85"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-4 flex flex-wrap gap-1.5">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${catMeta.badgeClass}`}>
              {catMeta.label}
            </span>
            {recipe.prep_minutes && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-xs font-semibold text-white">
                <Clock className="h-3 w-3" />
                {recipe.prep_minutes} Min.
              </span>
            )}
            {recipe.is_guilty_pleasure && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">
                <Sparkles className="h-3 w-3" />
                Guilty Pleasure
              </span>
            )}
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{recipe.title}</h2>
            {recipe.description && (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {recipe.description}
              </p>
            )}
          </div>

          {/* Nährwerte pro Portion (+ Gesamter Topf bei mehreren Portionen) */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-[11px] font-medium text-slate-500">Kalorien</p>
                <p className="text-base font-extrabold">{recipe.calories_kcal}</p>
                <p className="text-[10px] text-slate-400">kcal / Port.</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Protein
                </p>
                <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                  {recipe.protein_g} g
                </p>
                <p className="text-[10px] text-slate-400">pro Portion</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-sky-600 dark:text-sky-400">KH</p>
                <p className="text-base font-extrabold text-sky-700 dark:text-sky-300">
                  {recipe.carbs_g} g
                </p>
                <p className="text-[10px] text-slate-400">pro Portion</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">Fett</p>
                <p className="text-base font-extrabold text-amber-700 dark:text-amber-300">
                  {recipe.fat_g} g
                </p>
                <p className="text-[10px] text-slate-400">pro Portion</p>
              </div>
            </div>
            {recipe.servings > 1 && (
              <p className="border-t border-slate-200/80 pt-2 text-center text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Gesamter Topf ({recipe.servings} Portionen):{' '}
                <strong>{Math.round(recipe.calories_kcal * recipe.servings)} kcal</strong> ·{' '}
                {Number((recipe.protein_g * recipe.servings).toFixed(1))} g Protein ·{' '}
                {Number((recipe.carbs_g * recipe.servings).toFixed(1))} g KH ·{' '}
                {Number((recipe.fat_g * recipe.servings).toFixed(1))} g Fett
              </p>
            )}
          </div>

          {/* Zutaten mit Portions-Skalierer */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Zutaten & Standard-Laden</h3>
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                <span className="text-slate-500">Portionen:</span>
                <button
                  type="button"
                  onClick={() => setScaleServings((s) => Math.max(0.5, Number((s - 0.5).toFixed(1))))}
                  className="h-6 w-6 rounded-lg bg-white font-bold shadow-2xs dark:bg-slate-900"
                >
                  −
                </button>
                <span className="min-w-[24px] text-center font-bold">{scaleServings}</span>
                <button
                  type="button"
                  onClick={() => setScaleServings((s) => Math.min(12, Number((s + 0.5).toFixed(1))))}
                  className="h-6 w-6 rounded-lg bg-white font-bold shadow-2xs dark:bg-slate-900"
                >
                  +
                </button>
              </div>
            </div>

            {recipe.ingredients.length === 0 ? (
              <p className="text-xs text-slate-500">Noch keine Zutaten hinterlegt.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {recipe.ingredients.map((ing) => {
                  const scaled =
                    ing.amount != null ? Number((ing.amount * scaleFactor).toFixed(1)) : null;
                  return (
                    <li
                      key={ing.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs sm:text-sm"
                    >
                      <span className="font-medium">
                        {scaled != null ? (
                          <span className="mr-1.5 font-bold text-teal-700 dark:text-teal-300">
                            {scaled} {ing.unit}
                          </span>
                        ) : null}
                        {ing.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getStoreBadgeClass(ing.store)}`}
                      >
                        {ing.store}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Zubereitung */}
          {recipe.instructions && (
            <div>
              <h3 className="mb-1.5 text-sm font-bold">Zubereitung</h3>
              <p className="whitespace-pre-line rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs leading-relaxed text-slate-700 sm:text-sm dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                {recipe.instructions}
              </p>
            </div>
          )}

          {/* Geschmacks-Feedback direkt am Gericht (inkl. Spracheingabe) */}
          <div className="rounded-2xl border border-rose-200/70 bg-rose-50/35 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Wie hat es geschmeckt?</h3>
              {voice.isSupported && (
                <button
                  type="button"
                  onClick={voice.isListening ? voice.stop : voice.start}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    voice.isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-white text-slate-700 shadow-2xs hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {voice.isListening ? (
                    <MicOff className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                  <span>{voice.isListening ? 'Stopp' : 'Per Sprache bewerten'}</span>
                </button>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {(['favorite', 'good', 'skip'] as RecipeRating[]).map((r) => {
                const meta = RECIPE_RATING_META[r];
                const active = rating === r;
                return (
                  <button
                    key={r}
                    type="button"
                    disabled={savingRating}
                    onClick={() => void persistRating(active ? null : r, tasteNotes)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      active
                        ? meta.activeClass
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {meta.emoji} {meta.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={tasteNotes}
                onChange={(e) => setTasteNotes(e.target.value)}
                placeholder="Notiz zum Geschmack (z. B. Nächstes Mal weniger Salz)..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                disabled={savingRating}
                onClick={() => void persistRating(rating, tasteNotes)}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-700"
              >
                Speichern
              </button>
            </div>
            {(savedHint || voice.error) && (
              <p className="mt-1.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
                {voice.error ?? savedHint}
              </p>
            )}
          </div>

          {/* Aktionsleiste */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(recipe);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Bearbeiten</span>
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/50 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deleting ? 'Lösche...' : 'Löschen'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onPlanMeal(recipe);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 sm:text-sm"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>In Wochenplan einplanen</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
