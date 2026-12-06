import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingDown } from 'lucide-react';
import type { WeightTrendPoint } from '../types/health';

interface WeightChartCardProps {
  series: WeightTrendPoint[];
  targetWeightKg: number;
}

type RangeFilter = '30d' | '90d' | 'all';

export function WeightChartCard({ series, targetWeightKg }: WeightChartCardProps) {
  const [range, setRange] = useState<RangeFilter>('30d');

  const filtered = useMemo(() => {
    if (range === 'all' || series.length === 0) return series;
    const days = range === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const subset = series.filter((p) => new Date(`${p.dateKey}T12:00:00Z`).getTime() >= cutoff);
    return subset.length >= 2 ? subset : series;
  }, [series, range]);

  const yDomain = useMemo(() => {
    if (filtered.length === 0) return [60, 100];
    const allWeights = filtered.flatMap((p) => [p.weightKg, p.trend7dKg]);
    const minVal = Math.min(...allWeights, targetWeightKg);
    const maxVal = Math.max(...allWeights);
    return [Math.floor(minVal - 1.5), Math.ceil(maxVal + 1.5)];
  }, [filtered, targetWeightKg]);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-400">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Gewichtsverlauf & 7-Tage-Trend</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Die glatte 7-Tage-Linie filtert tägliche Wasserschwankungen heraus
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-medium dark:bg-slate-800">
          {[
            { id: '30d' as const, label: '30 Tage' },
            { id: '90d' as const, label: '90 Tage' },
            { id: 'all' as const, label: 'Alle' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`rounded-lg px-2.5 py-1 transition ${
                range === opt.id
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-slate-800">
          Noch keine Waagendaten vorhanden – trage dein Gewicht ein oder importiere deine RENPHO-CSV.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={filtered} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={yDomain}
                tick={{ fontSize: 12, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                unit=" kg"
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
                formatter={(value: number, name: string) => [`${value.toFixed(1)} kg`, name]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <ReferenceLine
                y={targetWeightKg}
                stroke="#10b981"
                strokeDasharray="5 5"
                label={{
                  value: `Ziel: ${targetWeightKg} kg`,
                  position: 'insideTopRight',
                  fill: '#10b981',
                  fontSize: 11,
                }}
              />
              <Line
                type="monotone"
                dataKey="weightKg"
                name="Tagesgewicht"
                stroke="#94a3b8"
                strokeWidth={1.75}
                dot={{ r: 3, fill: '#64748b' }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="trend7dKg"
                name="7-Tage-Trend"
                stroke="#0d9488"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 5, fill: '#0d9488' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
