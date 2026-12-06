import { useMemo, useState, type FormEvent } from 'react';
import { BookOpen, CalendarPlus, Search, ShoppingBasket, Sparkles, Utensils, X } from 'lucide-react';
import {
  MEAL_SLOT_META,
  MEAL_SLOT_ORDER,
  RECIPE_CATEGORY_META,
  RECIPE_RATING_META,
} from '../lib/nutritionPlanner';
import { getTrendImageUrl } from '../lib/foodTrends';
import { formatPhase3Error } from '../lib/nutritionApi';
import { formatGermanDateLong } from '../lib/schedule';
import type {
  DayMealNutritionTotals,
  MealSlot,
  NewMealPlanEntry,
  Recipe,
} from '../types/nutritionPlanner';
import type { DynamicDayNutrition } from '../lib/nutrition';

interface MealPlanSlotModalProps {
  initialDateKey: string;
  initialSlot: MealSlot;
  initialRecipe?: Recipe | null;
  recipes: Recipe[];
  guiltyPleasures: string[];
  dayCurrentTotals: DayMealNutritionTotals;
  dayDynamicTarget: DynamicDayNutrition;
  onSave: (entry: NewMealPlanEntry, options?: { addToShoppingList?: boolean }) => Promise<void>;
  onClose: () => void;
}

export function MealPlanSlotModal({
  initialDateKey,
  initialSlot,
  initialRecipe = null,
  recipes,
  guiltyPleasures,
  dayCurrentTotals,
  dayDynamicTarget,
  onSave,
  onClose,
}: MealPlanSlotModalProps) {
  const [mode, setMode] = useState<'recipe' | 'custom'>(
    initialRecipe || recipes.length > 0 ? 'recipe' : 'custom',
  );
  const [planDate, setPlanDate] = useState(initialDateKey);
  const [mealSlot, setMealSlot] = useState<MealSlot>(
    initialRecipe ? RECIPE_CATEGORY_META[initialRecipe.category].defaultSlot : initialSlot,
  );
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    initialRecipe?.id ?? recipes[0]?.id ?? '',
  );
  const [search, setSearch] = useState('');
  const [servings, setServings] = useState('1');
  const [addToShoppingList, setAddToShoppingList] = useState(true);

  // Freier Eintrag / Guilty Pleasure
  const [customTitle, setCustomTitle] = useState('');
  const [customKcal, setCustomKcal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [isGuiltyPleasure, setIsGuiltyPleasure] = useState(false);
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? recipes.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            (r.description ?? '').toLowerCase().includes(q),
        )
      : recipes;

    return [...list].sort((a, b) => {
      const rank = (r: Recipe) =>
        r.rating === 'favorite' ? 0 : r.rating === 'good' ? 1 : r.rating === 'skip' ? 3 : 2;
      return rank(a) - rank(b) || a.title.localeCompare(b.title, 'de');
    });
  }, [recipes, search]);

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? null,
    [recipes, selectedRecipeId],
  );

  const parsedServings = Math.max(0.1, Number.parseFloat(servings.replace(',', '.')) || 1);
  const parseNum = (v: string) => {
    const n = Number.parseFloat(v.replace(',', '.'));
    return Number.isNaN(n) || n < 0 ? 0 : n;
  };

  const addedKcal =
    mode === 'recipe' && selectedRecipe
      ? Math.round(selectedRecipe.calories_kcal * parsedServings)
      : Math.round(parseNum(customKcal) * parsedServings);

  const addedProtein =
    mode === 'recipe' && selectedRecipe
      ? Number((selectedRecipe.protein_g * parsedServings).toFixed(1))
      : Number((parseNum(customProtein) * parsedServings).toFixed(1));

  const projectedKcal =
    planDate === initialDateKey ? dayCurrentTotals.caloriesKcal + addedKcal : addedKcal;
  const projectedProtein =
    planDate === initialDateKey
      ? Number((dayCurrentTotals.proteinG + addedProtein).toFixed(1))
      : addedProtein;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (mode === 'recipe') {
      if (!selectedRecipe) {
        setError('Bitte wähle ein Rezept aus deinem Kochbuch aus oder wechsle zu „Freier Eintrag“.');
        return;
      }
      setSaving(true);
      try {
        await onSave(
          {
            plan_date: planDate,
            meal_slot: mealSlot,
            recipe_id: selectedRecipe.id,
            title: selectedRecipe.title,
            servings: Number(parsedServings.toFixed(2)),
            calories_kcal: selectedRecipe.calories_kcal,
            protein_g: selectedRecipe.protein_g,
            carbs_g: selectedRecipe.carbs_g,
            fat_g: selectedRecipe.fat_g,
            is_consumed: false,
            is_guilty_pleasure: selectedRecipe.is_guilty_pleasure || isGuiltyPleasure,
            notes: notes.trim() || null,
          },
          {
            addToShoppingList: addToShoppingList && selectedRecipe.ingredients.length > 0,
          },
        );
        onClose();
      } catch (err) {
        setError(formatPhase3Error(err, 'Mahlzeit konnte nicht geplant werden.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!customTitle.trim()) {
      setError('Bitte gib einen Namen für die Mahlzeit ein.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        plan_date: planDate,
        meal_slot: mealSlot,
        recipe_id: null,
        title: customTitle.trim(),
        servings: Number(parsedServings.toFixed(2)),
        calories_kcal: Math.round(parseNum(customKcal)),
        protein_g: Number(parseNum(customProtein).toFixed(1)),
        carbs_g: Number(parseNum(customCarbs).toFixed(1)),
        fat_g: Number(parseNum(customFat).toFixed(1)),
        is_consumed: false,
        is_guilty_pleasure: isGuiltyPleasure,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(formatPhase3Error(err, 'Mahlzeit konnte nicht gespeichert werden.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Mahlzeit einplanen</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatGermanDateLong(planDate)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Datum & Slot */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Datum
              </label>
              <input
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mahlzeit
              </label>
              <select
                value={mealSlot}
                onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {MEAL_SLOT_ORDER.map((slot) => (
                  <option key={slot} value={slot}>
                    {MEAL_SLOT_META[slot].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Modus-Umschalter */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('recipe')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                mode === 'recipe'
                  ? 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-300'
                  : 'text-slate-500'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Aus Kochbuch ({recipes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                mode === 'custom'
                  ? 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-300'
                  : 'text-slate-500'
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              <span>Frei / Guilty Pleasure</span>
            </button>
          </div>

          {mode === 'recipe' ? (
            <div className="space-y-2.5">
              {recipes.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700">
                  Dein Kochbuch ist noch leer – nutze „Frei / Guilty Pleasure“ oder speichere zuerst
                  ein Rezept bzw. übernimm eine Trend-Idee!
                </p>
              ) : (
                <>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Rezept suchen..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                    {filteredRecipes.map((r) => {
                      const active = r.id === selectedRecipeId;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedRecipeId(r.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition ${
                            active
                              ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500 dark:border-teal-400 dark:bg-teal-950/40'
                              : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold sm:text-sm">
                              {r.rating ? `${RECIPE_RATING_META[r.rating].emoji} ` : ''}
                              {r.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {RECIPE_CATEGORY_META[r.category].label} ·{' '}
                              <strong>{r.calories_kcal} kcal</strong> · {r.protein_g} g P ·{' '}
                              {r.carbs_g} g KH · {r.fat_g} g F
                            </p>
                          </div>
                          {(r.signedImageUrl ?? getTrendImageUrl(r.source_trend_id)) && (
                            <img
                              src={r.signedImageUrl ?? getTrendImageUrl(r.source_trend_id)}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-xl object-cover"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {guiltyPleasures.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Schnellwahl aus deinen Guilty Pleasures (für besondere Anlässe):
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {guiltyPleasures.map((gp) => (
                      <button
                        key={gp}
                        type="button"
                        onClick={() => {
                          setCustomTitle(gp);
                          setIsGuiltyPleasure(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200"
                      >
                        <Sparkles className="h-3 w-3" />
                        {gp}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Mahlzeit / Gericht *
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="z. B. Restaurant-Pizza (Geburtstag) oder Proteinshake"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">kcal</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customKcal}
                    onChange={(e) => setCustomKcal(e.target.value)}
                    placeholder="550"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-emerald-600">Protein (g)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    placeholder="25"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-sky-600">KH (g)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                    placeholder="60"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-amber-600">Fett (g)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                    placeholder="20"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isGuiltyPleasure}
                  onChange={(e) => setIsGuiltyPleasure(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-amber-600"
                />
                <span>Als bewussten Guilty-Pleasure-Anlass markieren</span>
              </label>
            </div>
          )}

          {/* Portionen & Notiz */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[175px_1fr]">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Portionen
              </label>
              <input
                type="number"
                step="any"
                min="0.1"
                max="20"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="mt-1.5 flex gap-1">
                {['0.5', '1', '1.5', '2'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setServings(preset)}
                    className={`flex-1 rounded-lg py-1 text-[11px] font-bold transition ${
                      servings === preset
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {preset.replace('.', ',')}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Notiz (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="z. B. Vorkochen für Arbeit"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Option: Zutaten direkt auf den Einkaufszettel übernehmen */}
          {mode === 'recipe' && selectedRecipe && selectedRecipe.ingredients.length > 0 && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/60 px-3.5 py-2.5 text-xs font-medium text-sky-950 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100">
              <input
                type="checkbox"
                checked={addToShoppingList}
                onChange={(e) => setAddToShoppingList(e.target.checked)}
                className="h-4 w-4 rounded border-sky-300 text-sky-600 focus:ring-sky-500"
              />
              <ShoppingBasket className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <span>
                <strong>{selectedRecipe.ingredients.length} Zutaten</strong> direkt für den Einkauf
                auf den Einkaufszettel übernehmen
              </span>
            </label>
          )}

          {/* Live-Vorschau gegen dynamisches Tagesziel */}
          {planDate === initialDateKey && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Neuer Tagesstand nach Einplanen:
                </span>
                <span
                  className={`font-bold ${
                    projectedKcal > dayDynamicTarget.dynamicTargetKcal + 80
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {projectedKcal} / {dayDynamicTarget.dynamicTargetKcal} kcal
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                +{addedKcal} kcal · Protein danach: <strong>{projectedProtein} g</strong> /{' '}
                {dayDynamicTarget.macros.proteinGrams} g Ziel
              </p>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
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
              {saving ? 'Plane ein...' : 'In Wochenplan speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
