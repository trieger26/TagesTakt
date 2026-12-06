import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  ChefHat,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  DEFAULT_STORES,
  INGREDIENT_UNITS,
  RECIPE_CATEGORY_META,
  RECIPE_CATEGORY_ORDER,
  RECIPE_RATING_META,
} from '../lib/nutritionPlanner';
import {
  estimateRecipeMacrosFromIngredients,
  parseVoiceRecipe,
  parseVoiceTasteFeedback,
} from '../lib/nutritionVoiceParser';
import { formatPhase3Error } from '../lib/nutritionApi';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type {
  NewRecipe,
  Recipe,
  RecipeCategory,
  RecipeIngredient,
  RecipeRating,
} from '../types/nutritionPlanner';

interface RecipeEditorModalProps {
  existing?: Recipe | null;
  availableStores: string[];
  startWithVoice?: boolean;
  onSave: (
    recipeData: NewRecipe,
    imageFile?: File | null,
    removeImage?: boolean,
    existingRecipe?: Recipe | null,
  ) => Promise<void>;
  onClose: () => void;
}

type MacroInputMode = 'per_serving' | 'whole_recipe';

function createEmptyIngredient(defaultStore: string): RecipeIngredient {
  return {
    id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    amount: null,
    unit: 'g',
    store: defaultStore,
  };
}

export function RecipeEditorModal({
  existing = null,
  availableStores,
  startWithVoice = false,
  onSave,
  onClose,
}: RecipeEditorModalProps) {
  const storeOptions = Array.from(new Set([...availableStores, ...DEFAULT_STORES]));
  const defaultStore = availableStores[0] ?? 'Lidl';

  // Komplettes Rezept einsprechen (Dauer-Aufnahme)
  const [showVoiceDictation, setShowVoiceDictation] = useState(startWithVoice || !existing);
  const [dictationText, setDictationText] = useState('');
  const [dictationSummary, setDictationSummary] = useState<string[] | null>(null);
  const [macrosAutoEstimated, setMacrosAutoEstimated] = useState(false);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState<RecipeCategory>(existing?.category ?? 'main');
  const [servingsInput, setServingsInput] = useState(String(existing?.servings ?? 2));
  const [prepMinutesInput, setPrepMinutesInput] = useState(
    existing?.prep_minutes != null ? String(existing.prep_minutes) : '20',
  );
  const [isGuiltyPleasure, setIsGuiltyPleasure] = useState(existing?.is_guilty_pleasure ?? false);

  const [macroMode, setMacroMode] = useState<MacroInputMode>('per_serving');
  const [caloriesInput, setCaloriesInput] = useState(
    existing ? String(existing.calories_kcal) : '',
  );
  const [proteinInput, setProteinInput] = useState(existing ? String(existing.protein_g) : '');
  const [carbsInput, setCarbsInput] = useState(existing ? String(existing.carbs_g) : '');
  const [fatInput, setFatInput] = useState(existing ? String(existing.fat_g) : '');

  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(
    existing && existing.ingredients.length > 0
      ? existing.ingredients
      : [createEmptyIngredient(defaultStore)],
  );
  const [instructions, setInstructions] = useState(existing?.instructions ?? '');

  const [rating, setRating] = useState<RecipeRating | null>(existing?.rating ?? null);
  const [tasteNotes, setTasteNotes] = useState(existing?.taste_notes ?? '');
  const [voiceFeedbackHint, setVoiceFeedbackHint] = useState<string | null>(null);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(
    existing?.signedImageUrl ?? null,
  );
  const [removeImage, setRemoveImage] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recipeVoice = useVoiceInput(
    (finalTranscript) => {
      setDictationText(finalTranscript);
    },
    { continuous: true, interimResults: true },
  );

  // Live-Transkript beim Sprechen direkt ins Textfeld spiegeln
  useEffect(() => {
    if (recipeVoice.isListening && recipeVoice.interimTranscript) {
      setDictationText(recipeVoice.interimTranscript);
    }
  }, [recipeVoice.isListening, recipeVoice.interimTranscript]);

  // Falls über den Button "Rezept einsprechen" geöffnet -> direkt Aufnahme starten
  useEffect(() => {
    if (startWithVoice && recipeVoice.isSupported) {
      recipeVoice.start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyDictatedRecipe(sourceText: string) {
    const clean = sourceText.trim();
    if (!clean) return;
    const parsed = parseVoiceRecipe(clean, storeOptions, defaultStore);

    if (parsed.title) setTitle(parsed.title);
    setCategory(parsed.category);
    setServingsInput(String(parsed.servings));
    if (parsed.prepMinutes != null) setPrepMinutesInput(String(parsed.prepMinutes));
    if (parsed.isGuiltyPleasure) setIsGuiltyPleasure(true);

    if (
      parsed.caloriesKcal != null ||
      parsed.proteinG != null ||
      parsed.carbsG != null ||
      parsed.fatG != null
    ) {
      const mult = macroMode === 'whole_recipe' ? parsed.servings : 1;
      if (parsed.caloriesKcal != null) {
        setCaloriesInput(String(Math.round(parsed.caloriesKcal * mult)));
      }
      if (parsed.proteinG != null) {
        setProteinInput(String(Number((parsed.proteinG * mult).toFixed(1))));
      }
      if (parsed.carbsG != null) {
        setCarbsInput(String(Number((parsed.carbsG * mult).toFixed(1))));
      }
      if (parsed.fatG != null) {
        setFatInput(String(Number((parsed.fatG * mult).toFixed(1))));
      }
      setMacrosAutoEstimated(parsed.macrosEstimatedFromIngredients);
    }

    if (parsed.ingredients.length > 0) {
      setIngredients(parsed.ingredients);
    }
    if (parsed.instructions) {
      setInstructions(parsed.instructions);
    }
    if (parsed.rating) {
      setRating(parsed.rating);
    }
    if (parsed.tasteNotes) {
      setTasteNotes(parsed.tasteNotes);
    }

    setDictationSummary(
      parsed.detectedHighlights.length > 0
        ? parsed.detectedHighlights
        : ['Text ausgewertet – bitte Felder kurz prüfen'],
    );
  }

  function handleStopAndApplyVoice() {
    const latestText = recipeVoice.interimTranscript.trim() || dictationText.trim();
    recipeVoice.stop();
    if (latestText) {
      setDictationText(latestText);
      applyDictatedRecipe(latestText);
    }
  }

  const voice = useVoiceInput((transcript) => {
    const parsed = parseVoiceTasteFeedback(transcript);
    if (parsed.rating) {
      setRating(parsed.rating);
    }
    if (parsed.note) {
      setTasteNotes((prev) => (prev.trim() ? `${prev.trim()} · ${parsed.note}` : parsed.note));
    }
    setVoiceFeedbackHint(
      `Verstanden: „${parsed.transcript}“${
        parsed.rating ? ` → ${RECIPE_RATING_META[parsed.rating].label}` : ''
      }`,
    );
  });

  const parsedServings = Math.max(0.5, Number.parseFloat(servingsInput.replace(',', '.')) || 1);
  const divisor = macroMode === 'whole_recipe' ? parsedServings : 1;

  const parseMacro = (val: string) => {
    const num = Number.parseFloat(val.replace(',', '.'));
    return Number.isNaN(num) || num < 0 ? 0 : num;
  };

  const previewKcalPerServing = Math.round(parseMacro(caloriesInput) / divisor);
  const previewProteinPerServing = Number((parseMacro(proteinInput) / divisor).toFixed(1));
  const previewCarbsPerServing = Number((parseMacro(carbsInput) / divisor).toFixed(1));
  const previewFatPerServing = Number((parseMacro(fatInput) / divisor).toFixed(1));

  // Live-Schätzung aus der aktuellen Zutatenliste (sowohl gesamt als auch pro Portion)
  const liveIngredientEstimateWhole = useMemo(
    () =>
      estimateRecipeMacrosFromIngredients(
        ingredients.filter((i) => i.name.trim().length > 0),
        1,
      ),
    [ingredients],
  );

  const liveIngredientEstimatePerServing = useMemo(
    () =>
      estimateRecipeMacrosFromIngredients(
        ingredients.filter((i) => i.name.trim().length > 0),
        parsedServings,
      ),
    [ingredients, parsedServings],
  );

  function handleSwitchMacroMode(nextMode: MacroInputMode) {
    if (nextMode === macroMode) return;
    const hasAnyInput =
      caloriesInput.trim() !== '' ||
      proteinInput.trim() !== '' ||
      carbsInput.trim() !== '' ||
      fatInput.trim() !== '';

    if (hasAnyInput) {
      const factor = nextMode === 'whole_recipe' ? parsedServings : 1 / parsedServings;
      if (caloriesInput.trim() !== '') {
        setCaloriesInput(String(Math.round(parseMacro(caloriesInput) * factor)));
      }
      if (proteinInput.trim() !== '') {
        setProteinInput(String(Number((parseMacro(proteinInput) * factor).toFixed(1))));
      }
      if (carbsInput.trim() !== '') {
        setCarbsInput(String(Number((parseMacro(carbsInput) * factor).toFixed(1))));
      }
      if (fatInput.trim() !== '') {
        setFatInput(String(Number((parseMacro(fatInput) * factor).toFixed(1))));
      }
    }
    setMacroMode(nextMode);
  }

  function applyEstimateFromIngredients(targetMode: MacroInputMode = macroMode) {
    const est =
      targetMode === 'whole_recipe'
        ? liveIngredientEstimateWhole
        : liveIngredientEstimatePerServing;
    if (est.matchedCount === 0) return;
    setCaloriesInput(String(est.kcal));
    setProteinInput(String(est.proteinG));
    setCarbsInput(String(est.carbsG));
    setFatInput(String(est.fatG));
    setMacrosAutoEstimated(true);
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setRemoveImage(false);
    setImagePreviewUrl(URL.createObjectURL(file));
  }

  function updateIngredient(id: string, patch: Partial<RecipeIngredient>) {
    setIngredients((prev) => prev.map((ing) => (ing.id === id ? { ...ing, ...patch } : ing)));
  }

  function removeIngredient(id: string) {
    setIngredients((prev) => (prev.length <= 1 ? prev : prev.filter((ing) => ing.id !== id)));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Bitte gib einen Namen für das Gericht ein.');
      return;
    }

    const cleanIngredients = ingredients
      .map((ing) => ({
        ...ing,
        name: ing.name.trim(),
        unit: ing.unit.trim(),
        store: ing.store.trim() || 'Sonstiges',
      }))
      .filter((ing) => ing.name.length > 0);

    const prepMinutes = prepMinutesInput.trim()
      ? Math.max(1, Math.min(480, Math.round(Number(prepMinutesInput))))
      : null;

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim() || null,
          category,
          servings: Number(parsedServings.toFixed(1)),
          prep_minutes: Number.isNaN(prepMinutes ?? NaN) ? null : prepMinutes,
          calories_kcal: previewKcalPerServing,
          protein_g: previewProteinPerServing,
          carbs_g: previewCarbsPerServing,
          fat_g: previewFatPerServing,
          ingredients: cleanIngredients,
          instructions: instructions.trim() || null,
          image_path: removeImage ? null : (existing?.image_path ?? null),
          rating,
          taste_notes: tasteNotes.trim() || null,
          rated_at: rating ? (existing?.rated_at ?? new Date().toISOString()) : null,
          source_trend_id: existing?.source_trend_id ?? null,
          is_guilty_pleasure: isGuiltyPleasure,
        },
        imageFile,
        removeImage,
        existing,
      );
      onClose();
    } catch (err) {
      setError(formatPhase3Error(err, 'Rezept konnte nicht gespeichert werden.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {existing ? 'Rezept bearbeiten' : 'Neues Rezept ins Kochbuch'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mit Bild, Zutaten inkl. Standard-Laden, Nährwerten & Geschmacks-Feedback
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

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Komplettes Rezept einsprechen (Dauer-Diktat) */}
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-amber-50/40 p-4 dark:border-teal-900/60 dark:from-teal-950/35 dark:via-slate-900 dark:to-amber-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold sm:text-sm">
                    Komplettes Rezept einfach einsprechen
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Titel, Zutaten inkl. Laden, Zubereitung & automatisch geschätzte Nährwerte
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {recipeVoice.isSupported &&
                  (recipeVoice.isListening ? (
                    <button
                      type="button"
                      onClick={handleStopAndApplyVoice}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs animate-pulse hover:bg-rose-700"
                    >
                      <MicOff className="h-3.5 w-3.5" />
                      <span>Stopp & Rezept ausfüllen</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowVoiceDictation(true);
                        setDictationSummary(null);
                        recipeVoice.start();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Aufnahme starten</span>
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => setShowVoiceDictation((prev) => !prev)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {showVoiceDictation ? 'Ausblenden' : 'Aufklappen'}
                </button>
              </div>
            </div>

            {showVoiceDictation && (
              <div className="mt-3 space-y-2.5">
                <textarea
                  rows={3}
                  value={dictationText}
                  onChange={(e) => setDictationText(e.target.value)}
                  placeholder="Sprich einfach frei los – z. B.: „Hähnchen-Curry für 2 Portionen, Hauptmahlzeit, dauert 20 Minuten. Zutaten: 300 Gramm Hähnchenbrust bei Lidl, 150 Gramm Basmatireis bei Aldi, 200 Gramm Brokkoli bei Penny. Zubereitung: Hähnchen anbraten, dann Brokkoli und Gewürze dazugeben.“"
                  className="w-full rounded-xl border border-teal-200/80 bg-white px-3 py-2 text-xs leading-relaxed dark:border-teal-900/60 dark:bg-slate-950"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tipp: Nennst du keine Kalorien, schätzt TagesTakt kcal & Makros automatisch aus
                    deinen Zutaten.
                  </p>
                  <button
                    type="button"
                    disabled={!dictationText.trim()}
                    onClick={() => {
                      if (recipeVoice.isListening) recipeVoice.stop();
                      applyDictatedRecipe(dictationText);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-amber-600 dark:hover:bg-amber-700"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>In Rezeptfelder übernehmen</span>
                  </button>
                </div>

                {recipeVoice.error && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {recipeVoice.error}
                  </p>
                )}

                {dictationSummary && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Übernommen:</span>
                    {dictationSummary.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Grunddaten + Foto */}
          <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Name des Gerichts *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="z. B. Hähnchen-Brokkoli-Pfanne oder Skyr-Cheesecake"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Kurzbeschreibung (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="z. B. Super für Mealprep, in 15 Min. fertig"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Portionen (Rezept)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.1"
                    max="20"
                    value={servingsInput}
                    onChange={(e) => setServingsInput(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Zeit (Min.)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="480"
                    value={prepMinutesInput}
                    onChange={(e) => setPrepMinutesInput(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>

            {/* Bild-Upload */}
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Gericht-Foto
              </label>
              <div className="mt-1 flex h-40 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 relative dark:border-slate-700 dark:bg-slate-950">
                {imagePreviewUrl ? (
                  <>
                    <img
                      src={imagePreviewUrl}
                      alt="Vorschau"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreviewUrl(null);
                        setRemoveImage(true);
                      }}
                      className="absolute right-2 top-2 rounded-lg bg-slate-950/75 p-1.5 text-white hover:bg-rose-600"
                      title="Foto entfernen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1.5 p-3 text-center text-xs text-slate-500 hover:text-teal-600">
                    <Camera className="h-6 w-6" />
                    <span className="font-medium">Foto wählen</span>
                    <span className="text-[10px] text-slate-400">Automatisch komprimiert</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Kategorie + Guilty-Pleasure-Marker */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Kategorie im Kochbuch
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {RECIPE_CATEGORY_ORDER.map((cat) => {
                const meta = RECIPE_CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
            <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isGuiltyPleasure}
                onChange={(e) => setIsGuiltyPleasure(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>Als „Guilty Pleasure / Besonderer Anlass“-Gericht markieren</span>
            </label>
          </div>

          {/* Nährwerte mit Umschalter Pro Portion / Gesamtrezept + 1-Klick-Berechnung aus Zutaten */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Nährwerte
                </span>
                <button
                  type="button"
                  disabled={liveIngredientEstimateWhole.matchedCount === 0}
                  onClick={() => applyEstimateFromIngredients(macroMode)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200 disabled:opacity-45 dark:bg-amber-950/60 dark:text-amber-200"
                  title="Schätzt Kalorien & Makros automatisch aus deiner aktuellen Zutatenliste"
                >
                  <Wand2 className="h-3 w-3" />
                  <span>Aus Zutaten berechnen</span>
                </button>
              </div>
              <div className="inline-flex rounded-xl bg-white p-0.5 text-[11px] font-semibold shadow-2xs dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => handleSwitchMacroMode('per_serving')}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    macroMode === 'per_serving'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  Pro Portion
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMacroMode('whole_recipe')}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    macroMode === 'whole_recipe'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  Gesamter Topf ({parsedServings} {parsedServings === 1 ? 'Port.' : 'Port.'})
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Kalorien (kcal)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="10000"
                  value={caloriesInput}
                  onChange={(e) => setCaloriesInput(e.target.value)}
                  placeholder="480"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Protein (g)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="2000"
                  value={proteinInput}
                  onChange={(e) => setProteinInput(e.target.value)}
                  placeholder="42"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                  Kohlenhydrate (g)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="3000"
                  value={carbsInput}
                  onChange={(e) => setCarbsInput(e.target.value)}
                  placeholder="45"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  Fett (g)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="2000"
                  value={fatInput}
                  onChange={(e) => setFatInput(e.target.value)}
                  placeholder="12"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            {macroMode === 'whole_recipe' && (
              <p className="mt-2.5 text-[11px] text-teal-700 dark:text-teal-300">
                Gesamter Topf: <strong>{Math.round(parseMacro(caloriesInput))} kcal</strong> → bei{' '}
                <strong>
                  {parsedServings} {parsedServings === 1 ? 'Portion' : 'Portionen'}
                </strong>{' '}
                sind das <strong>{previewKcalPerServing} kcal pro Portion</strong> (
                {previewProteinPerServing} g Protein · {previewCarbsPerServing} g KH ·{' '}
                {previewFatPerServing} g Fett).
              </p>
            )}
            {liveIngredientEstimateWhole.matchedCount > 0 &&
              Math.abs(previewKcalPerServing - liveIngredientEstimatePerServing.kcal) > 60 && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <span>
                    Zutaten-Schätzung ({liveIngredientEstimateWhole.matchedCount} erkannt):{' '}
                    <strong>{liveIngredientEstimateWhole.kcal} kcal gesamt</strong> (
                    <strong>{liveIngredientEstimatePerServing.kcal} kcal/Portion</strong> ·{' '}
                    {liveIngredientEstimatePerServing.proteinG} g P ·{' '}
                    {liveIngredientEstimatePerServing.carbsG} g KH ·{' '}
                    {liveIngredientEstimatePerServing.fatG} g F)
                  </span>
                  <button
                    type="button"
                    onClick={() => applyEstimateFromIngredients(macroMode)}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                  >
                    Übernehmen
                  </button>
                </div>
              )}
            {macrosAutoEstimated && (
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                ✨ Nährwerte aus deinen Zutaten geschätzt – du kannst sie hier jederzeit feinjustieren.
              </p>
            )}
          </div>

          {/* Zutaten inkl. Standard-Laden */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Zutaten (für {parsedServings} {parsedServings === 1 ? 'Portion' : 'Portionen'}) &
                Standard-Laden
              </label>
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => [...prev, createEmptyIngredient(defaultStore)])
                }
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Zutat</span>
              </button>
            </div>

            <div className="space-y-2">
              {ingredients.map((ing) => (
                <div
                  key={ing.id}
                  className="grid grid-cols-[1fr_76px_88px_108px_32px] items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={ing.name}
                    onChange={(e) => updateIngredient(ing.id, { name: e.target.value })}
                    placeholder="Zutat (z. B. Skyr natur)"
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={ing.amount ?? ''}
                    onChange={(e) =>
                      updateIngredient(ing.id, {
                        amount: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Menge"
                    className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <select
                    value={ing.unit}
                    onChange={(e) => updateIngredient(ing.id, { unit: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="">–</option>
                    {INGREDIENT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <select
                    value={storeOptions.includes(ing.store) ? ing.store : 'Sonstiges'}
                    onChange={(e) => updateIngredient(ing.id, { store: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    {storeOptions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeIngredient(ing.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    title="Zutat entfernen"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Zubereitung */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Zubereitung (optional)
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="1. Hähnchen anbraten&#10;2. Gemüse dazugeben & abschmecken..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          {/* Geschmacks-Feedback & Spracheingabe */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Geschmacks-Feedback
              </span>
              {voice.isSupported && (
                <button
                  type="button"
                  onClick={voice.isListening ? voice.stop : voice.start}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    voice.isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-teal-100 text-teal-800 hover:bg-teal-200 dark:bg-teal-950/70 dark:text-teal-300'
                  }`}
                >
                  {voice.isListening ? (
                    <MicOff className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                  <span>{voice.isListening ? 'Zuhören stoppen' : 'Feedback einsprechen'}</span>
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
                    onClick={() => setRating(active ? null : r)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? meta.activeClass
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {meta.emoji} {meta.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={tasteNotes}
              onChange={(e) => setTasteNotes(e.target.value)}
              placeholder="Geschmacks-Notiz (z. B. Nächstes Mal etwas mehr Knoblauch)..."
              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            {(voiceFeedbackHint || voice.error) && (
              <p className="mt-1.5 text-[11px] text-teal-700 dark:text-teal-300">
                {voice.error ?? voiceFeedbackHint}
              </p>
            )}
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
              {saving ? 'Speichere...' : existing ? 'Änderungen speichern' : 'Ins Kochbuch speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
