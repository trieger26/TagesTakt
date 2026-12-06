import { Calendar, CheckCircle2, ExternalLink, X } from 'lucide-react';
import { EVENT_CATEGORY_LIST } from '../lib/schedule';
import { isGoogleCalendarConfigured } from '../lib/googleCalendar';

interface GoogleCalendarSetupModalProps {
  onClose: () => void;
}

export function GoogleCalendarSetupModal({ onClose }: GoogleCalendarSetupModalProps) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const supabaseCallback = (() => {
    const raw = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
    return raw ? `${raw}/auth/v1/callback` : 'https://DEIN-PROJEKT.supabase.co/auth/v1/callback';
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Google-Kalender Zwei-Wege-Sync einrichten</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Einmalige kostenlose Einrichtung (ca. 3 Minuten) für deinen privaten Hauptkalender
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

        {isGoogleCalendarConfigured && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              <code>VITE_GOOGLE_CLIENT_ID</code> ist bereits hinterlegt – du kannst direkt per
              Browser-Popup verbinden!
            </span>
          </div>
        )}

        <ol className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <li className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              1. Google Cloud Projekt & Calendar API aktivieren
            </p>
            <p className="mt-1">
              Öffne die{' '}
              <a
                href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-sky-600 underline hover:text-sky-700 dark:text-sky-400"
              >
                Google Cloud Console <ExternalLink className="h-3 w-3" />
              </a>
              , erstelle ein privates Projekt (z. B. <em>TagesTakt</em>) und aktiviere die{' '}
              <strong>Google Calendar API</strong>.
            </p>
          </li>

          <li className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              2. OAuth-Zustimmungsbildschirm (Testmodus, nur für dich)
            </p>
            <p className="mt-1">
              Unter <strong>APIs & Dienste → OAuth-Zustimmungsbildschirm</strong> wähle{' '}
              <em>Extern</em>, trag den App-Namen <em>TagesTakt</em> ein und füge unter{' '}
              <strong>Testnutzer</strong> deine eigene Google-/Gmail-Adresse hinzu (so ist keine
              Google-Verifizierung nötig).
            </p>
          </li>

          <li className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              3. OAuth 2.0 Web-Client-ID erstellen
            </p>
            <p className="mt-1">
              Unter <strong>Anmeldedaten → + Anmeldedaten erstellen → OAuth-Client-ID</strong> den
              Typ <strong>Webanwendung</strong> wählen und eintragen:
            </p>
            <p className="mt-1.5 text-[11px] font-semibold">
              Autorisierte Weiterleitungs-URI (für den direkten Google-Login in TagesTakt):
            </p>
            <code className="mt-1 block break-all rounded-lg bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-sky-300">
              {supabaseCallback}
            </code>
            <p className="mt-2 text-[11px] font-semibold">
              Autorisierte JavaScript-Quelle (optional für direktes Browser-Popup):
            </p>
            <code className="mt-1 block rounded-lg bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-sky-300">
              {origin}
            </code>
          </li>

          <li className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              4. In Supabase aktivieren (empfohlen) – fertig!
            </p>
            <p className="mt-1">
              In deinem Supabase-Projekt unter{' '}
              <strong>Authentication → Providers → Google</strong> aktivieren und dort{' '}
              <strong>Client-ID</strong> + <strong>Client-Secret</strong> eintragen. Danach
              funktioniert sowohl der <strong>Google-Login auf der Anmeldemaske</strong> als auch
              der automatische <strong>Kalender-Sync</strong>!
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <em>Optional:</em> Wenn du zusätzlich <code>VITE_GOOGLE_CLIENT_ID=...</code> in deine{' '}
              <code>.env</code> einträgst, erneuert TagesTakt die Kalender-Verbindung per kleinem
              Popup ganz ohne Seiten-Neuladen.
            </p>
          </li>
        </ol>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Farbcodierung in deinem Google-Hauptkalender (primary)
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {EVENT_CATEGORY_LIST.map((cat) => (
              <div key={cat.id} className="flex items-center gap-2 text-xs">
                <span className={`h-2.5 w-2.5 rounded-full ${cat.dotClass}`} />
                <span className="font-medium">{cat.shortLabel}:</span>
                <span className="text-slate-500 dark:text-slate-400">{cat.googleColorName}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Deine <strong>Morgen- & Tagesroutinen</strong> bleiben bewusst nur in TagesTakt, damit
            dein Handy-Kalender übersichtlich bleibt.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Verstanden
          </button>
        </div>
      </div>
    </div>
  );
}
