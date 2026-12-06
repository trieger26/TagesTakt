import { useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { parseRenphoCsv } from '../lib/renphoParser';
import type { NewBodyMeasurement, RenphoParseResult } from '../types/health';

interface RenphoImportModalProps {
  onImport: (measurements: NewBodyMeasurement[]) => Promise<{ importedCount: number }>;
  onClose: () => void;
}

export function RenphoImportModal({ onImport, onClose }: RenphoImportModalProps) {
  const [showGuide, setShowGuide] = useState(true);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<RenphoParseResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [importDone, setImportDone] = useState<{ importedCount: number; totalParsed: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setImportDone(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const result = parseRenphoCsv(text);
      setParseResult(result);
      if (result.measurements.length > 0) {
        setShowGuide(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Datei konnte nicht gelesen werden.');
    }
  }

  async function handleConfirmImport() {
    if (!parseResult || parseResult.measurements.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const { importedCount } = await onImport(parseResult.measurements);
      setImportDone({
        importedCount,
        totalParsed: parseResult.measurements.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import nach Supabase fehlgeschlagen.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">RENPHO Health CSV-Import</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Übernimmt dein komplettes Waagenprofil inkl. Duplikatschutz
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

        {/* Anleitung für Android RENPHO Health */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40">
          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold"
          >
            <span>So exportierst du deine Daten aus RENPHO Health (Android)</span>
            {showGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showGuide && (
            <ol className="space-y-1.5 border-t border-slate-200 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <li>
                <strong>1.</strong> Öffne die <strong>RENPHO Health</strong>-App auf deinem Android-Handy.
              </li>
              <li>
                <strong>2.</strong> Tippe auf deine Waage und anschließend auf{' '}
                <strong>Verlauf / Trends</strong> (bzw. das Export-/Teilen-Symbol oben rechts).
              </li>
              <li>
                <strong>3.</strong> Wähle <strong>Daten exportieren (CSV)</strong> und speichere die
                Datei (oder sende sie dir kurz auf den PC).
              </li>
              <li>
                <strong>4.</strong> Wähle die CSV-Datei unten aus – bereits früher importierte
                Messungen werden automatisch erkannt und nicht doppelt gespeichert.
              </li>
            </ol>
          )}
        </div>

        {/* Datei-Upload */}
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition hover:border-teal-500 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-800/30 dark:hover:border-teal-500">
          <Upload className="mb-2 h-7 w-7 text-teal-600 dark:text-teal-400" />
          <span className="text-sm font-semibold">
            {fileName ? `Ausgewählt: ${fileName}` : 'RENPHO CSV-Datei auswählen'}
          </span>
          <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Unterstützt deutsche & englische RENPHO-Exporte (.csv)
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {/* Analyse-Vorschau */}
        {parseResult && (
          <div className="mt-5 space-y-3">
            {parseResult.measurements.length > 0 ? (
              <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900/60 dark:bg-teal-950/30">
                <p className="text-sm font-semibold text-teal-900 dark:text-teal-100">
                  {parseResult.measurements.length} Messung(en) erfolgreich erkannt
                </p>
                <p className="mt-1 text-xs text-teal-800/80 dark:text-teal-300/80">
                  Erkannte RENPHO-Spalten: {parseResult.detectedColumns.join(', ')}
                </p>
                <div className="mt-3 rounded-xl bg-white/80 p-3 text-xs dark:bg-slate-900/70">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Neueste Messung in der Datei:
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {new Date(parseResult.measurements[0].measured_at).toLocaleString('de-DE')} ·{' '}
                    <strong>{parseResult.measurements[0].weight_kg} kg</strong>
                    {parseResult.measurements[0].body_fat_pct != null &&
                      ` · ${parseResult.measurements[0].body_fat_pct} % KFA`}
                    {parseResult.measurements[0].muscle_mass_kg != null &&
                      ` · ${parseResult.measurements[0].muscle_mass_kg} kg Muskelmasse`}
                  </p>
                </div>
              </div>
            ) : null}

            {parseResult.warnings.length > 0 && (
              <div className="flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  {parseResult.warnings.map((w, idx) => (
                    <p key={idx}>{w}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {importDone && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Import abgeschlossen!</p>
              <p className="text-xs">
                {importDone.importedCount} neue Messung(en) gespeichert (
                {importDone.totalParsed - importDone.importedCount} bereits vorhanden und übersprungen).
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {importDone ? 'Fertig' : 'Abbrechen'}
          </button>

          {!importDone && (
            <button
              type="button"
              disabled={!parseResult || parseResult.measurements.length === 0 || importing}
              onClick={handleConfirmImport}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {importing
                ? 'Importiere...'
                : `${parseResult?.measurements.length ?? 0} Messung(en) importieren`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
