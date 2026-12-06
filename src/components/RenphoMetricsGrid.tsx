import { Activity } from 'lucide-react';
import type { BodyMeasurement } from '../types/health';

interface RenphoMetricsGridProps {
  latest: BodyMeasurement | null;
}

interface MetricCardItem {
  label: string;
  value: string;
  accent: string;
}

export function RenphoMetricsGrid({ latest }: RenphoMetricsGridProps) {
  if (!latest) return null;

  const items: MetricCardItem[] = [];
  if (latest.body_fat_pct != null) {
    items.push({ label: 'Körperfett', value: `${latest.body_fat_pct.toFixed(1)} %`, accent: 'text-amber-600 dark:text-amber-400' });
  }
  if (latest.muscle_mass_kg != null) {
    items.push({ label: 'Muskelmasse', value: `${latest.muscle_mass_kg.toFixed(1)} kg`, accent: 'text-teal-600 dark:text-teal-400' });
  }
  if (latest.fat_free_mass_kg != null) {
    items.push({ label: 'Fettfreie Masse', value: `${latest.fat_free_mass_kg.toFixed(1)} kg`, accent: 'text-emerald-600 dark:text-emerald-400' });
  }
  if (latest.skeletal_muscle_pct != null) {
    items.push({ label: 'Skelettmuskel', value: `${latest.skeletal_muscle_pct.toFixed(1)} %`, accent: 'text-teal-600 dark:text-teal-400' });
  }
  if (latest.body_water_pct != null) {
    items.push({ label: 'Körperwasser', value: `${latest.body_water_pct.toFixed(1)} %`, accent: 'text-sky-600 dark:text-sky-400' });
  }
  if (latest.visceral_fat != null) {
    items.push({ label: 'Viszeralfett', value: `${latest.visceral_fat}`, accent: 'text-orange-600 dark:text-orange-400' });
  }
  if (latest.subcutaneous_fat_pct != null) {
    items.push({ label: 'Subkutanes Fett', value: `${latest.subcutaneous_fat_pct.toFixed(1)} %`, accent: 'text-amber-600 dark:text-amber-400' });
  }
  if (latest.bone_mass_kg != null) {
    items.push({ label: 'Knochenmasse', value: `${latest.bone_mass_kg.toFixed(1)} kg`, accent: 'text-slate-700 dark:text-slate-300' });
  }
  if (latest.protein_pct != null) {
    items.push({ label: 'Proteinanteil', value: `${latest.protein_pct.toFixed(1)} %`, accent: 'text-indigo-600 dark:text-indigo-400' });
  }
  if (latest.bmr_kcal != null) {
    items.push({ label: 'Waagen-BMR', value: `${latest.bmr_kcal} kcal`, accent: 'text-rose-600 dark:text-rose-400' });
  }
  if (latest.metabolic_age != null) {
    items.push({ label: 'Metabolisches Alter', value: `${latest.metabolic_age} Jahre`, accent: 'text-purple-600 dark:text-purple-400' });
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">RENPHO Körperanalyse (letzte Messung)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Stand: {new Date(latest.measured_at).toLocaleString('de-DE')}
            </p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 px-4 py-4 text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          Sobald du deine erste <strong>RENPHO-Health-CSV</strong> importierst, erscheinen hier alle
          Körperanalysewerte (Körperfett, Muskelmasse, Körperwasser, Viszeralfett, Knochenmasse,
          metabolisches Alter u. v. m.).
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
              <p className={`mt-1 text-lg font-bold ${item.accent}`}>{item.value}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
