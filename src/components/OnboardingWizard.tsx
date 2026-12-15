import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Scale,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import {
  ACTIVITY_LEVEL_META,
  DEFICIT_PRESETS,
  calculateNutritionSummary,
} from '../lib/nutrition';
import { normalizeFeatureSettings } from '../lib/featureSettings';
import type {
  ActivityLevel,
  BiologicalSex,
  BmrFormula,
  HealthProfile,
} from '../types/health';
import type { FeatureVisibilitySettings } from '../types/featureSettings';
import type { MotivationThemeId } from '../types/motivation';
import { ThemePicker } from './ThemePicker';
import { FeatureSettingsPanel } from './FeatureSettingsPanel';

export type ProfileWizardStep = 1 | 2 | 3 | 4;

interface OnboardingWizardProps {
  userId: string;
  existingProfile?: HealthProfile | null;
  latestWeightKg?: number | null;
  initialStep?: ProfileWizardStep;
  onComplete: (profile: HealthProfile, initialBodyFatPct: number | null) => Promise<void>;
  onCancel?: () => void;
}

export function OnboardingWizard({
  userId,
  existingProfile,
  latestWeightKg,
  initialStep,
  onComplete,
  onCancel,
}: OnboardingWizardProps) {
  const isEditing = Boolean(existingProfile?.onboarding_completed);
  const [step, setStep] = useState<ProfileWizardStep>(initialStep ?? 1);

  const [displayName, setDisplayName] = useState(existingProfile?.display_name ?? '');
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(
    existingProfile?.biological_sex ?? 'male',
  );
  const [birthDate, setBirthDate] = useState(existingProfile?.birth_date ?? '1992-01-01');
  const [heightCm, setHeightCm] = useState(String(existingProfile?.height_cm ?? 178));
  const [startWeightKg, setStartWeightKg] = useState(
    String(latestWeightKg ?? existingProfile?.start_weight_kg ?? 88),
  );
  const [initialBodyFatPct, setInitialBodyFatPct] = useState('');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    existingProfile?.activity_level ?? 'sedentary',
  );
  const [targetWeightKg, setTargetWeightKg] = useState(
    String(existingProfile?.target_weight_kg ?? 78),
  );
  const [dailyDeficitKcal, setDailyDeficitKcal] = useState(
    existingProfile?.daily_deficit_kcal ?? 500,
  );
  const [bmrFormula, setBmrFormula] = useState<BmrFormula>(
    existingProfile?.bmr_formula ?? 'mifflin_st_jeor',
  );
  const [proteinGPerKg, setProteinGPerKg] = useState(existingProfile?.protein_g_per_kg ?? 1.8);
  const [fatGPerKg, setFatGPerKg] = useState(existingProfile?.fat_g_per_kg ?? 0.85);
  const [personalWhy, setPersonalWhy] = useState(existingProfile?.personal_why ?? '');
  const [motivationTheme, setMotivationTheme] = useState<MotivationThemeId>(
    existingProfile?.motivation_theme ?? 'calm_science',
  );
  const [featureSettings, setFeatureSettings] = useState<FeatureVisibilitySettings>(() =>
    normalizeFeatureSettings(existingProfile?.feature_settings),
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedHeight = Number.parseFloat(heightCm.replace(',', '.')) || 175;
  const parsedStartWeight = Number.parseFloat(startWeightKg.replace(',', '.')) || 80;
  const parsedTargetWeight = Number.parseFloat(targetWeightKg.replace(',', '.')) || 75;
  const parsedBodyFat = initialBodyFatPct.trim()
    ? Number.parseFloat(initialBodyFatPct.replace(',', '.'))
    : null;

  const draftProfile: HealthProfile = useMemo(
    () => ({
      user_id: userId,
      display_name: displayName.trim() || 'Du',
      biological_sex: biologicalSex,
      birth_date: birthDate,
      height_cm: parsedHeight,
      start_weight_kg: existingProfile?.onboarding_completed
        ? existingProfile.start_weight_kg
        : parsedStartWeight,
      target_weight_kg: parsedTargetWeight,
      activity_level: activityLevel,
      bmr_formula: bmrFormula,
      daily_deficit_kcal: dailyDeficitKcal,
      protein_g_per_kg: proteinGPerKg,
      fat_g_per_kg: fatGPerKg,
      personal_why: personalWhy.trim() || null,
      motivation_theme: motivationTheme,
      feature_settings: featureSettings,
      onboarding_completed: true,
    }),
    [
      userId,
      displayName,
      biologicalSex,
      birthDate,
      parsedHeight,
      existingProfile,
      parsedStartWeight,
      parsedTargetWeight,
      activityLevel,
      bmrFormula,
      dailyDeficitKcal,
      proteinGPerKg,
      fatGPerKg,
      personalWhy,
      motivationTheme,
      featureSettings,
    ],
  );

  const previewSummary = useMemo(() => {
    const previewMeasurement =
      parsedBodyFat != null && !Number.isNaN(parsedBodyFat)
        ? {
            id: 'preview',
            user_id: userId,
            measured_at: new Date().toISOString(),
            source: 'manual' as const,
            weight_kg: parsedStartWeight,
            bmi: null,
            body_fat_pct: parsedBodyFat,
            fat_free_mass_kg: null,
            subcutaneous_fat_pct: null,
            visceral_fat: null,
            body_water_pct: null,
            skeletal_muscle_pct: null,
            muscle_mass_kg: null,
            bone_mass_kg: null,
            protein_pct: null,
            bmr_kcal: null,
            metabolic_age: null,
            notes: null,
            raw_data: null,
          }
        : {
            id: 'preview',
            user_id: userId,
            measured_at: new Date().toISOString(),
            source: 'manual' as const,
            weight_kg: parsedStartWeight,
            bmi: null,
            body_fat_pct: null,
            fat_free_mass_kg: null,
            subcutaneous_fat_pct: null,
            visceral_fat: null,
            body_water_pct: null,
            skeletal_muscle_pct: null,
            muscle_mass_kg: null,
            bone_mass_kg: null,
            protein_pct: null,
            bmr_kcal: null,
            metabolic_age: null,
            notes: null,
            raw_data: null,
          };
    return calculateNutritionSummary(draftProfile, previewMeasurement);
  }, [draftProfile, parsedBodyFat, parsedStartWeight, userId]);

  function validateStep(currentStep: ProfileWizardStep): string | null {
    if (currentStep === 1) {
      if (!birthDate) return 'Bitte gib dein Geburtsdatum an.';
      if (parsedHeight < 100 || parsedHeight > 250) {
        return 'Bitte gib eine realistische Körpergröße zwischen 100 und 250 cm an.';
      }
    }
    if (currentStep === 2) {
      if (parsedStartWeight < 30 || parsedStartWeight > 350) {
        return 'Bitte gib ein realistisches Gewicht zwischen 30 und 350 kg an.';
      }
      if (parsedBodyFat != null && (Number.isNaN(parsedBodyFat) || parsedBodyFat < 3 || parsedBodyFat > 70)) {
        return 'Bitte gib einen gültigen Körperfettanteil zwischen 3 % und 70 % an (oder lass das Feld leer).';
      }
    }
    if (currentStep === 3) {
      if (parsedTargetWeight < 30 || parsedTargetWeight > 350) {
        return 'Bitte gib ein realistisches Zielgewicht an.';
      }
    }
    return null;
  }

  function validateAllSteps(): string | null {
    return validateStep(1) ?? validateStep(2) ?? validateStep(3);
  }

  function goNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((prev) => (prev < 4 ? ((prev + 1) as ProfileWizardStep) : 4));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const err = validateAllSteps();
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onComplete(
        draftProfile,
        parsedBodyFat != null && !Number.isNaN(parsedBodyFat) ? parsedBodyFat : null,
      );
    } catch (submitErr) {
      setError(
        submitErr instanceof Error
          ? submitErr.message
          : 'Profil konnte nicht gespeichert werden.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {isEditing
                ? 'Profil, Ziele & aktive Bereiche'
                : 'Schritt ' + step + ' von 4 · Bestandsaufnahme'}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              {isEditing
                ? 'Profil & App-Umfang anpassen'
                : 'Dein persönlicher Gesundheits-Startpunkt'}
            </h1>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              Abbrechen
            </button>
          )}
        </div>

        {/* Fortschrittsbalken / Profil-Reiter */}
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { num: 1 as const, label: 'Über dich', icon: User },
            { num: 2 as const, label: 'Stand & Alltag', icon: Scale },
            { num: 3 as const, label: 'Ziel & Bedarf', icon: Flame },
            { num: 4 as const, label: 'Bereiche & Ansicht', icon: SlidersHorizontal },
          ].map(({ num, label, icon: Icon }) => {
            const active = step === num;
            const done = !isEditing && step > num;
            const clickable = isEditing || num < step;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  if (clickable) {
                    setError(null);
                    setStep(num);
                  }
                }}
                className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  active
                    ? 'border-teal-500 bg-teal-50 text-teal-900 shadow-2xs dark:border-teal-500/70 dark:bg-teal-950/50 dark:text-teal-100'
                    : done
                      ? 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-slate-900 dark:text-emerald-400'
                      : isEditing
                        ? 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700'
                        : 'border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">1. Grunddaten für deinen Grundumsatz</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Alter, Größe und biologisches Geschlecht bilden die Basis der wissenschaftlich
                  validierten Mifflin-St-Jeor-Formel.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Wie soll ich dich nennen?</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="z. B. Timo"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Biologisches Geschlecht <span className="text-xs font-normal text-slate-400">(für die BMR-Formel)</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'male' as const, label: 'Männlich' },
                    { value: 'female' as const, label: 'Weiblich' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setBiologicalSex(opt.value)}
                      className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                        biologicalSex === opt.value
                          ? 'border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Geburtsdatum</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Körpergröße (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={100}
                    max={250}
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">2. Aktueller Stand & Alltagsaktivität</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Wähle hier bewusst deine Aktivität <strong>ohne Sport</strong> – geplante
                  Sporteinheiten werden in unserem dynamischen System später separat dazugerechnet,
                  damit nichts doppelt zählt.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Aktuelles Gewicht (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={350}
                    required
                    value={startWeightKg}
                    onChange={(e) => setStartWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Körperfettanteil % <span className="text-xs font-normal text-slate-400">(optional, z. B. RENPHO)</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={3}
                    max={70}
                    value={initialBodyFatPct}
                    onChange={(e) => setInitialBodyFatPct(e.target.value)}
                    placeholder="Später per CSV-Import möglich"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Alltagsaktivität (Ruhetag ohne Sport)
                </label>
                <div className="space-y-2.5">
                  {(Object.keys(ACTIVITY_LEVEL_META) as ActivityLevel[]).map((level) => {
                    const meta = ACTIVITY_LEVEL_META[level];
                    const selected = activityLevel === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setActivityLevel(level)}
                        className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40'
                            : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <Activity
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            selected ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'
                          }`}
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold">{meta.label}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              PAL {meta.pal.toFixed(2)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {meta.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">3. Dein Ziel & wissenschaftlicher Bedarf</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Wähle ein nachhaltiges Tempo. Alle Werte passen sich später automatisch an deine
                  neuen Waagen-Messungen an.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Zielgewicht (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={350}
                    required
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Grundumsatz-Formel
                  </label>
                  <select
                    value={bmrFormula}
                    onChange={(e) => setBmrFormula(e.target.value as BmrFormula)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="mifflin_st_jeor">Mifflin-St Jeor (Empfohlen)</option>
                    <option value="katch_mcardle">Katch-McArdle (nutzt RENPHO-KFA)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Tägliches Kaloriendefizit (Ruhetag-Basis)
                </label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {DEFICIT_PRESETS.map((preset) => {
                    const selected = dailyDeficitKcal === preset.deficitKcal;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setDailyDeficitKcal(preset.deficitKcal)}
                        className={`rounded-2xl border p-3 text-left transition ${
                          selected
                            ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-semibold">
                          <span>{preset.label}</span>
                          <span className="text-teal-700 dark:text-teal-400">
                            {preset.deficitKcal === 0 ? '±0' : `−${preset.deficitKcal}`} kcal
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {preset.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                    <span>Protein-Ziel (Muskelerhalt)</span>
                    <span className="font-mono">{proteinGPerKg.toFixed(1)} g/kg Zielgewicht</span>
                  </label>
                  <input
                    type="range"
                    min={1.2}
                    max={2.2}
                    step={0.1}
                    value={proteinGPerKg}
                    onChange={(e) => setProteinGPerKg(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                    <span>Fett-Ziel (Hormonhaushalt)</span>
                    <span className="font-mono">{fatGPerKg.toFixed(2)} g/kg Zielgewicht</span>
                  </label>
                  <input
                    type="range"
                    min={0.7}
                    max={1.1}
                    step={0.05}
                    value={fatGPerKg}
                    onChange={(e) => setFatGPerKg(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Dein persönliches „Warum“{' '}
                  <span className="text-xs font-normal text-slate-400">
                    (optional · für deinen Motivations-Coach)
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={personalWhy}
                  onChange={(e) => setPersonalWhy(e.target.value)}
                  placeholder="z. B. Wieder leichter fühlen, fitter im Alltag sein und langfristig gesund bleiben"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Wähle deine Motivations-Welt{' '}
                  <span className="text-xs font-normal text-slate-400">
                    (Design, Ränge & Sprüche – später jederzeit mit 1 Klick wechselbar)
                  </span>
                </label>
                <ThemePicker value={motivationTheme} onChange={setMotivationTheme} variant="cards" />
              </div>

              {/* Live-Vorschau */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/60 dark:bg-teal-950/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  Live-Vorschau deiner Berechnung
                </p>
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-white p-2.5 dark:bg-slate-900">
                    <p className="text-[11px] text-slate-500">Grundumsatz</p>
                    <p className="text-base font-bold">{previewSummary.bmrKcal} kcal</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 dark:bg-slate-900">
                    <p className="text-[11px] text-slate-500">Ruhetag-Bedarf</p>
                    <p className="text-base font-bold">{previewSummary.restDayTdeeKcal} kcal</p>
                  </div>
                  <div className="rounded-xl bg-teal-600 p-2.5 text-white">
                    <p className="text-[11px] text-teal-100">Ruhetag-Ziel</p>
                    <p className="text-base font-bold">{previewSummary.restDayTargetKcal} kcal</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <span>Protein: <strong>{previewSummary.macros.proteinGrams} g</strong></span>
                  <span>Fett: <strong>{previewSummary.macros.fatGrams} g</strong></span>
                  <span>Kohlenhydrate: <strong>{previewSummary.macros.carbsGrams} g</strong></span>
                </div>
                {previewSummary.safetyFloorApplied && (
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                    Hinweis: Aus gesundheitlichen Gründen wurde die Untergrenze von{' '}
                    {previewSummary.safetyFloorKcal} kcal/Tag angewendet.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <FeatureSettingsPanel value={featureSettings} onChange={setFeatureSettings} />
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((prev) => (prev > 1 ? ((prev - 1) as ProfileWizardStep) : 1));
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Zurück
              </button>
            ) : (
              <div />
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {step < 4 && (
                <button
                  type="button"
                  onClick={goNext}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                    isEditing
                      ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      : 'bg-teal-600 text-white shadow-xs hover:bg-teal-700'
                  }`}
                >
                  Weiter
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {(step === 4 || isEditing) && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? 'Speichere...' : isEditing ? 'Änderungen speichern' : 'Startpunkt speichern'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
