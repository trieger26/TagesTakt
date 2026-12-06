import { Database, KeyRound, Play, ShieldCheck, Terminal } from 'lucide-react';

interface SupabaseSetupGuideProps {
  onStartDemo?: () => void;
}

export function SupabaseSetupGuide({ onStartDemo }: SupabaseSetupGuideProps) {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              TagesTakt – Gesundheitsorganisation
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Letzter Einrichtungsschritt: Dein privates Supabase-Projekt verbinden
            </p>
          </div>
        </div>

        {onStartDemo && (
          <div className="mb-6 rounded-2xl border border-teal-200 bg-teal-50/80 p-4 dark:border-teal-900/60 dark:bg-teal-950/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-teal-950 dark:text-teal-100">
                  Nur mal reinschauen?
                </p>
                <p className="mt-0.5 text-xs text-teal-900/80 dark:text-teal-200/80">
                  Starte TagesTakt direkt mit realistischen Beispieldaten im Browser – ganz ohne
                  Konto oder Einrichtung.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
              >
                <Play className="h-4 w-4" />
                <span>Demo-Modus starten</span>
              </button>
            </div>
          </div>
        )}

        <p className="mb-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Deine App ist fertig vorbereitet, aber die Zugangsdaten zu deinem persönlichen
          Supabase-Cloud-Speicher fehlen noch in der lokalen <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">.env</code>-Datei.
          In 3 Minuten ist alles verbunden:
        </p>

        <ol className="space-y-4 text-sm">
          <li className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
              1
            </span>
            <div>
              <p className="font-semibold">Kostenloses Supabase-Projekt erstellen</p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Öffne <strong>supabase.com</strong>, melde dich kostenlos an und klicke auf{' '}
                <strong>New project</strong> (Region z. B. <em>Central EU – Frankfurt</em>).
              </p>
            </div>
          </li>

          <li className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
              2
            </span>
            <div>
              <p className="font-semibold">Datenbank-Tabellen mit 1 Klick anlegen</p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Gehe in Supabase links auf <strong>SQL Editor → New query</strong>, kopiere den
                Inhalt aus{' '}
                <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-700">
                  supabase/migrations/001_phase1_health_schema.sql
                </code>{' '}
                hinein und klicke auf <strong>Run</strong>.
              </p>
            </div>
          </li>

          <li className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
              3
            </span>
            <div>
              <p className="font-semibold flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-teal-600" />
                URL & Anon-Key in <code className="font-mono text-xs">.env</code> eintragen
              </p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Kopiere <code className="font-mono text-xs">.env.example</code> zu{' '}
                <code className="font-mono text-xs">.env</code> und trage dort{' '}
                <strong>Project URL</strong> und <strong>anon / public key</strong> aus{' '}
                <em>Project Settings → API</em> ein. Danach den Entwicklungsserver kurz neu starten.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-6 flex items-center gap-2 rounded-xl bg-teal-50 px-4 py-3 text-xs text-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            Datenschutz: Alle Tabellen nutzen Row-Level Security – nur dein eigenes Konto hat
            Zugriff auf deine Gesundheits- und Waagendaten.
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Terminal className="h-4 w-4" />
          <span>Nach dem Anlegen der .env einfach Seite neu laden oder npm run dev neu starten.</span>
        </div>
      </div>
    </div>
  );
}
