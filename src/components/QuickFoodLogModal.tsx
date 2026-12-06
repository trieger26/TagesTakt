import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Keyboard,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  FOOD_LOG_OCCASION_META,
  QUICK_SNACK_PRESETS,
  parseVoiceFoodLog,
  type QuickSnackPreset,
} from '../lib/foodLog';
import { MEAL_SLOT_META, MEAL_SLOT_ORDER } from '../lib/nutritionPlanner';
import { analyzeMealPhoto } from '../lib/nutritionApi';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type {
  FoodLogOccasion,
  FoodLogSource,
  MealPhotoAnalysisResult,
  MealSlot,
  NewFoodLogEntry,
} from '../types/nutritionPlanner';

export type QuickFoodLogMode = 'photo' | 'voice' | 'manual';

interface QuickFoodLogModalProps {
  dateKey: string;
  initialMode?: QuickFoodLogMode;
  onSave: (entry: NewFoodLogEntry, imageFile?: File | null) => Promise<void>;
  onClose: () => void;
}

const CONFIDENCE_BADGE: Record<
  MealPhotoAnalysisResult['confidence'],
  { label: string; className: string }
> = {
  high: {
    label: 'Hohe Sicherheit',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  medium: {
    label: 'Gute Schätzung',
    className: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  },
  low: {
    label: 'Grobe Schätzung – bitte kurz prüfen',
    className: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  },
};

export function QuickFoodLogModal({
  dateKey,
  initialMode = 'manual',
  onSave,
  onClose,
}: QuickFoodLogModalProps) {
  const [mode, setMode] = useState<QuickFoodLogMode>(initialMode);
  const [source, setSource] = useState<FoodLogSource>(
    initialMode === 'photo' ? 'photo' : initialMode === 'voice' ? 'voice' : 'manual',
  );

  // Formularfelder
  const [title, setTitle] = useState('');
  const [mealSlot, setMealSlot] = useState<MealSlot>('snack');
  const [occasion, setOccasion] = useState<FoodLogOccasion>('spontaneous');
  const [servings, setServings] = useState('1');
  const [caloriesKcal, setCaloriesKcal] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbsG, setCarbsG] = useState('');
  const [fatG, setFatG] = useState('');
  const [notes, setNotes] = useState('');

  // Foto & Gemini Vision Zustand
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [photoHint, setPhotoHint] = useState('');
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [photoAnalysis, setPhotoAnalysis] = useState<MealPhotoAnalysisResult | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Spracheingabe Zustand
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  // Speichern
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const voice = useVoiceInput(
    (transcript) => {
      const parsed = parseVoiceFoodLog(transcript);
      setSource('voice');
      setTitle(parsed.title);
      setMealSlot(parsed.mealSlot);
      setOccasion(parsed.occasion);
      setServings('1');
      if (parsed.caloriesKcal > 0) {
        setCaloriesKcal(String(parsed.caloriesKcal));
        setProteinG(String(parsed.proteinG));
        setCarbsG(String(parsed.carbsG));
        setFatG(String(parsed.fatG));
      }
      setNotes(parsed.notes);
      setVoiceFeedback(
        parsed.matchedItems.length > 0
          ? `Erkannt: ${parsed.matchedItems.join(' + ')} (~${parsed.caloriesKcal} kcal). Du kannst alle Werte unten noch feinjustieren.`
          : `Verstanden: „${parsed.transcript}“. Bitte ergänze kurz die geschätzten Kalorien unten.`,
      );
    },
    { continuous: false, interimResults: true },
  );

  // Bei direktem Öffnen im Sprachmodus automatisch lauschen, falls unterstützt
  const autoVoiceStartedRef = useRef(false);
  useEffect(() => {
    if (initialMode === 'voice' && voice.isSupported && !autoVoiceStartedRef.current) {
      autoVoiceStartedRef.current = true;
      voice.start();
    }
  }, [initialMode, voice]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  function handleSelectPhoto(file: File | null) {
    setPhotoError(null);
    setPhotoAnalysis(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    if (!file) {
      setImageFile(null);
      setImagePreviewUrl(null);
      return;
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setSource('photo');
  }

  async function handleAnalyzePhoto() {
    if (!imageFile) {
      setPhotoError('Bitte wähle oder fotografiere zuerst dein Essen.');
      return;
    }
    setAnalyzingPhoto(true);
    setPhotoError(null);
    try {
      const { analysis } = await analyzeMealPhoto(imageFile, photoHint.trim());
      setPhotoAnalysis(analysis);
      setSource('photo');
      setTitle(analysis.title);
      setMealSlot(analysis.mealSlot);
      setServings('1');
      setCaloriesKcal(String(analysis.caloriesKcal));
      setProteinG(String(analysis.proteinG));
      setCarbsG(String(analysis.carbsG));
      setFatG(String(analysis.fatG));
      setNotes(
        [analysis.estimatedPortion ? `Portion: ${analysis.estimatedPortion}` : '', analysis.notes]
          .filter(Boolean)
          .join(' · '),
      );
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Foto konnte nicht analysiert werden. Du kannst die Werte aber direkt unten eintippen.',
      );
    } finally {
      setAnalyzingPhoto(false);
    }
  }

  function handlePickPreset(preset: QuickSnackPreset) {
    setSource('manual');
    setTitle(preset.title);
    setMealSlot(preset.mealSlot);
    setOccasion(preset.occasion);
    setServings('1');
    setCaloriesKcal(String(preset.caloriesKcal));
    setProteinG(String(preset.proteinG));
    setCarbsG(String(preset.carbsG));
    setFatG(String(preset.fatG));
    setNotes(preset.portionLabel);
  }

  const parsedServings = Math.max(0.1, Number(servings.replace(',', '.')) || 1);
  const parsedKcal = Math.max(0, Number(caloriesKcal.replace(',', '.')) || 0);
  const totalKcalPreview = Math.round(parsedKcal * parsedServings);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Bitte gib an, was du gegessen hast.');
      return;
    }

    const kcalNum = Math.round(Math.max(0, Number(caloriesKcal.replace(',', '.')) || 0));
    const proteinNum = Number(Math.max(0, Number(proteinG.replace(',', '.')) || 0).toFixed(1));
    const carbsNum = Number(Math.max(0, Number(carbsG.replace(',', '.')) || 0).toFixed(1));
    const fatNum = Number(Math.max(0, Number(fatG.replace(',', '.')) || 0).toFixed(1));
    const servingsNum = Number(
      Math.min(20, Math.max(0.1, Number(servings.replace(',', '.')) || 1)).toFixed(2),
    );

    setSaving(true);
    try {
      await onSave(
        {
          log_date: dateKey,
          meal_slot: mealSlot,
          title: cleanTitle,
          servings: servingsNum,
          calories_kcal: kcalNum,
          protein_g: proteinNum,
          carbs_g: carbsNum,
          fat_g: fatNum,
          source,
          occasion,
          meal_plan_entry_id: null,
          recipe_id: null,
          image_path: null,
          notes: notes.trim() || null,
        },
        imageFile,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eintrag konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Was hast du wirklich gegessen?</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Spontan, beim Kollegen, auf einer Feier oder zwischendurch – per Foto-KI, Sprache oder
              1-Klick-Snack.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modus-Auswahl: Foto-KI | Einsprechen | Eintippen & Snacks */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 text-xs font-bold dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('photo')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 transition ${
              mode === 'photo'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Foto-KI</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('voice')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 transition ${
              mode === 'voice'
                ? 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Einsprechen</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 transition ${
              mode === 'manual'
                ? 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Snacks / Tippen</span>
          </button>
        </div>

        {/* MODUS 1: FOTO + GEMINI VISION */}
        {mode === 'photo' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleSelectPhoto(e.target.files?.[0] ?? null)}
              className="hidden"
            />

            {!imagePreviewUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-indigo-300 bg-white/80 px-4 py-7 text-center transition hover:border-indigo-500 hover:bg-white dark:border-indigo-800 dark:bg-slate-900/70"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Camera className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-indigo-950 dark:text-indigo-100">
                    Essensfoto aufnehmen oder auswählen
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Am Smartphone öffnet sich direkt die Kamera · kostenlose Gemini-Vision-Schätzung
                  </p>
                </div>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl border border-indigo-200 bg-slate-950 dark:border-indigo-900">
                  <img
                    src={imagePreviewUrl}
                    alt="Essensfoto Vorschau"
                    className="max-h-56 w-full object-cover"
                  />
                  <div className="absolute right-2 top-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs hover:bg-slate-900"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>Anderes Foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPhoto(null)}
                      className="rounded-xl bg-rose-600/90 p-1.5 text-white hover:bg-rose-700"
                      title="Foto entfernen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={photoHint}
                    onChange={(e) => setPhotoHint(e.target.value)}
                    placeholder="Optionaler Hinweis (z. B. ‚halbes Stück‘ oder ‚mit Hafermilch‘)"
                    className="flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-indigo-900 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={analyzingPhoto}
                    onClick={() => void handleAnalyzePhoto()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {analyzingPhoto ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>KI analysiert Foto…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>KI-Kalorien schätzen</span>
                      </>
                    )}
                  </button>
                </div>

                {photoAnalysis && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        ✓ Erkannt: {photoAnalysis.title} ({photoAnalysis.estimatedPortion})
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          CONFIDENCE_BADGE[photoAnalysis.confidence].className
                        }`}
                      >
                        {CONFIDENCE_BADGE[photoAnalysis.confidence].label}
                      </span>
                    </div>
                    {photoAnalysis.notes && (
                      <p className="mt-1 text-[11px] opacity-90">{photoAnalysis.notes}</p>
                    )}
                  </div>
                )}

                {photoError && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    {photoError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODUS 2: EINSPRACHE */}
        {mode === 'voice' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900/50 dark:bg-teal-950/30">
            <div className="flex flex-col items-center gap-2 text-center">
              <button
                type="button"
                disabled={!voice.isSupported}
                onClick={() => (voice.isListening ? voice.stop() : voice.start())}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-xs transition ${
                  voice.isListening
                    ? 'animate-pulse bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50'
                }`}
              >
                {voice.isListening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    <span>Aufnahme stoppen</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>Jetzt einsprechen</span>
                  </>
                )}
              </button>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Beispiel:{' '}
                <em>
                  „Gerade ein Stück Käsekuchen und einen Cappuccino beim Kollegen zum Geburtstag
                  gegessen“
                </em>
              </p>
            </div>

            {voice.interimTranscript && (
              <p className="rounded-xl bg-white/80 px-3 py-2 text-xs italic text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                „{voice.interimTranscript}“
              </p>
            )}

            {voiceFeedback && (
              <p className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-slate-900 dark:text-teal-200">
                {voiceFeedback}
              </p>
            )}

            {voice.error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {voice.error}
              </p>
            )}
          </div>
        )}

        {/* MODUS 3: 1-KLICK SCHNELL-SNACKS */}
        {mode === 'manual' && (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1-Klick-Klassiker für zwischendurch & Einladungen
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SNACK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePickPreset(preset)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-600 dark:hover:bg-amber-950/40"
                >
                  <span>{preset.emoji}</span>
                  <span>{preset.title}</span>
                  <span className="text-[10px] font-normal text-slate-400">
                    {preset.caloriesKcal}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* GEMEINSAMES FORMULAR (ALLE WERTE ANPASSBAR) */}
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Was hast du gegessen? *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Stück Käsekuchen & Cappuccino"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Menge / Portionen
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0.1"
                max="20"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Anlass + Mahlzeiten-Slot */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Mahlzeit
              </label>
              <select
                value={mealSlot}
                onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              >
                {MEAL_SLOT_ORDER.map((slot) => (
                  <option key={slot} value={slot}>
                    {MEAL_SLOT_META[slot].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Situation / Anlass
              </label>
              <div className="grid grid-cols-2 gap-1">
                {(['spontaneous', 'invitation', 'craving', 'regular'] as FoodLogOccasion[]).map(
                  (occ) => {
                    const meta = FOOD_LOG_OCCASION_META[occ];
                    const active = occasion === occ;
                    return (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => setOccasion(occ)}
                        className={`rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {meta.emoji} {meta.shortLabel}
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          </div>

          {/* Kalorien & Makros (pro 1 Portion, step="any") */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Kalorien (kcal)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                max="8000"
                value={caloriesKcal}
                onChange={(e) => setCaloriesKcal(e.target.value)}
                placeholder="z. B. 360"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-teal-700 dark:text-teal-400">
                Protein (g)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                max="500"
                value={proteinG}
                onChange={(e) => setProteinG(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sky-700 dark:text-sky-400">
                KH (g)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                max="800"
                value={carbsG}
                onChange={(e) => setCarbsG(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-amber-700 dark:text-amber-400">
                Fett (g)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                max="400"
                value={fatG}
                onChange={(e) => setFatG(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Notiz (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="z. B. Geburtstag vom Kollegen im Büro"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Wird vom Tagesbudget abgezogen:{' '}
              <strong className="text-slate-900 dark:text-white">{totalKcalPreview} kcal</strong>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>Als gegessen eintragen</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
