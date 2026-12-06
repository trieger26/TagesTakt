import { useState, type FormEvent } from 'react';
import { Mic, MicOff, Scale, X } from 'lucide-react';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { parseVoiceMeasurement } from '../lib/voiceParser';
import { calculateBmi } from '../lib/nutrition';
import type { MeasurementSource, NewBodyMeasurement } from '../types/health';

interface QuickWeightModalProps {
  heightCm: number;
  lastWeightKg: number;
  onSave: (measurement: NewBodyMeasurement) => Promise<void>;
  onClose: () => void;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function QuickWeightModal({
  heightCm,
  lastWeightKg,
  onSave,
  onClose,
}: QuickWeightModalProps) {
  const [weightInput, setWeightInput] = useState(lastWeightKg.toFixed(1));
  const [bodyFatInput, setBodyFatInput] = useState('');
  const [measuredAtInput, setMeasuredAtInput] = useState(() => toLocalDateTimeInput(new Date()));
  const [notes, setNotes] = useState('');
  const [source, setSource] = useState<MeasurementSource>('manual');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const voice = useVoiceInput((transcript) => {
    const parsed = parseVoiceMeasurement(transcript);
    if (parsed.weightKg != null) {
      setWeightInput(String(parsed.weightKg));
      setSource('voice');
    }
    if (parsed.bodyFatPct != null) {
      setBodyFatInput(String(parsed.bodyFatPct));
      setSource('voice');
    }

    if (parsed.weightKg != null || parsed.bodyFatPct != null) {
      const parts: string[] = [];
      if (parsed.weightKg != null) parts.push(`Gewicht: ${parsed.weightKg} kg`);
      if (parsed.bodyFatPct != null) parts.push(`Körperfett: ${parsed.bodyFatPct} %`);
      setVoiceFeedback(`Erkannt („${parsed.transcript}“): ${parts.join(', ')}`);
    } else {
      setVoiceFeedback(
        `Verstanden: „${parsed.transcript}“ – leider keine Zahl erkannt. Sag z. B. „84 Komma 2 Kilo“.`,
      );
    }
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const weight = Number.parseFloat(weightInput.replace(',', '.'));
    if (Number.isNaN(weight) || weight < 30 || weight > 350) {
      setError('Bitte gib ein realistisches Gewicht zwischen 30 und 350 kg an.');
      return;
    }

    const bodyFat = bodyFatInput.trim()
      ? Number.parseFloat(bodyFatInput.replace(',', '.'))
      : null;
    if (bodyFat != null && (Number.isNaN(bodyFat) || bodyFat < 3 || bodyFat > 70)) {
      setError('Körperfettanteil muss zwischen 3 % und 70 % liegen.');
      return;
    }

    const parsedDate = new Date(measuredAtInput);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Bitte wähle ein gültiges Datum.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        measured_at: parsedDate.toISOString(),
        source,
        weight_kg: Number(weight.toFixed(2)),
        bmi: calculateBmi(weight, heightCm),
        body_fat_pct: bodyFat != null ? Number(bodyFat.toFixed(1)) : null,
        fat_free_mass_kg:
          bodyFat != null ? Number((weight * (1 - bodyFat / 100)).toFixed(2)) : null,
        subcutaneous_fat_pct: null,
        visceral_fat: null,
        body_water_pct: null,
        skeletal_muscle_pct: null,
        muscle_mass_kg: null,
        bone_mass_kg: null,
        protein_pct: null,
        bmr_kcal: null,
        metabolic_age: null,
        notes: notes.trim() || null,
        raw_data: null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Messung konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-400">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Gewicht eintragen</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tippen oder bequem per Sprache einsprechen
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

        {/* Spracheingabe-Box */}
        <div className="mb-5 rounded-2xl border border-teal-200 bg-teal-50/60 p-3.5 dark:border-teal-900/50 dark:bg-teal-950/30">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-semibold text-teal-900 dark:text-teal-100">
                Spracheingabe (Deutsch)
              </p>
              <p className="mt-0.5 text-teal-800/80 dark:text-teal-300/80">
                z. B. „84 Komma 3 Kilo und 22 Prozent Körperfett“
              </p>
            </div>
            <button
              type="button"
              disabled={!voice.isSupported}
              onClick={voice.isListening ? voice.stop : voice.start}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                voice.isListening
                  ? 'animate-pulse bg-rose-600 text-white'
                  : 'bg-teal-600 text-white hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700'
              }`}
            >
              {voice.isListening ? (
                <>
                  <MicOff className="h-4 w-4" />
                  Stopp
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Einsprechen
                </>
              )}
            </button>
          </div>

          {!voice.isSupported && (
            <p className="mt-2 text-xs text-slate-500">
              Hinweis: Spracheingabe funktioniert am besten in Chrome/Edge am Windows-PC oder Android.
            </p>
          )}
          {voiceFeedback && (
            <p className="mt-2 rounded-lg bg-white/80 px-2.5 py-1.5 text-xs text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              {voiceFeedback}
            </p>
          )}
          {voice.error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{voice.error}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Gewicht (kg) *
              </label>
              <input
                type="number"
                step="0.05"
                min={30}
                max={350}
                required
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  setSource('manual');
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base font-semibold outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Körperfett (%) <span className="font-normal text-slate-400">optional</span>
              </label>
              <input
                type="number"
                step="0.1"
                min={3}
                max={70}
                value={bodyFatInput}
                onChange={(e) => setBodyFatInput(e.target.value)}
                placeholder="z. B. 22,4"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Datum & Uhrzeit
            </label>
            <input
              type="datetime-local"
              value={measuredAtInput}
              onChange={(e) => setMeasuredAtInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Notiz <span className="font-normal text-slate-400">optional</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="z. B. Morgens nüchtern"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? 'Speichere...' : 'Messung speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
