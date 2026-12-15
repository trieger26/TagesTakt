import { useState, type FormEvent } from 'react';
import {
  CalendarCheck2,
  Eye,
  EyeOff,
  HeartPulse,
  Info,
  Lock,
  Mail,
  Moon,
  Play,
  Smartphone,
  Sun,
} from 'lucide-react';
import { isSupabaseGoogleProviderEnabled, supabase } from '../lib/supabase';
import type { ThemeMode } from '../hooks/useTheme';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useFontScale } from '../hooks/useFontScale';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartDemo?: () => void;
}

const SAVED_EMAIL_KEY = 'tagestakt_saved_email';

const supabaseCallbackUrl = (() => {
  const raw = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  return raw ? `${raw}/auth/v1/callback` : 'https://DEIN-PROJEKT.supabase.co/auth/v1/callback';
})();

export function AuthScreen({ theme, onToggleTheme, onStartDemo }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(() => {
    try {
      return window.localStorage.getItem(SAVED_EMAIL_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showGoogleSetupHint, setShowGoogleSetupHint] = useState(false);
  const [showInstallHint, setShowInstallHint] = useState(false);
  const pwaInstall = usePwaInstall();
  useFontScale();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleGoogleLogin() {
    if (!supabase) return;
    setError(null);
    setInfo(null);
    setGoogleLoading(true);
    try {
      const enabled = await isSupabaseGoogleProviderEnabled();
      if (!enabled) {
        setShowGoogleSetupHint(true);
        setError(
          'Google-Login ist in deinem Supabase-Projekt noch ausgeschaltet. Aktiviere ihn kurz in Supabase (siehe 2-Minuten-Anleitung unten) oder melde dich solange per E-Mail & Passwort an.',
        );
        setGoogleLoading(false);
        return;
      }

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
          scopes: 'https://www.googleapis.com/auth/calendar.events',
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google-Anmeldung fehlgeschlagen.';
      if (
        message.toLowerCase().includes('provider is not enabled') ||
        message.toLowerCase().includes('unsupported provider')
      ) {
        setShowGoogleSetupHint(true);
        setError(
          'Google-Anmeldung ist in deinem Supabase-Projekt noch nicht eingeschaltet (siehe Kurzanleitung unten).',
        );
      } else {
        setError(message);
      }
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setError(null);
    setInfo(null);
    setLoading(true);

    const cleanedEmail = email.trim();
    try {
      if (rememberEmail) {
        window.localStorage.setItem(SAVED_EMAIL_KEY, cleanedEmail);
      } else {
        window.localStorage.removeItem(SAVED_EMAIL_KEY);
      }
    } catch {
      // ignore storage issues
    }

    try {
      if (mode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanedEmail,
          password,
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          setInfo('Konto erstellt – du wirst weitergeleitet...');
        } else {
          setInfo(
            'Konto angelegt! Bitte prüfe kurz dein E-Mail-Postfach und bestätige den Link, danach kannst du dich direkt anmelden.',
          );
          setMode('login');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanedEmail,
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Anmeldung fehlgeschlagen.';
      if (message.includes('Invalid login credentials')) {
        setError('E-Mail oder Passwort stimmt nicht.');
      } else if (message.includes('Email not confirmed')) {
        setError('Bitte bestätige zuerst den Link in deiner Registrierungs-E-Mail.');
      } else if (message.includes('Password should be at least')) {
        setError('Das Passwort sollte mindestens 6 Zeichen lang sein.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <button
        type="button"
        onClick={onToggleTheme}
        className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="Design umschalten"
      >
        {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
            <HeartPulse className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">TagesTakt</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Deine persönliche Gesundheitsorganisation
          </p>
        </div>

        {/* 1-Klick-Demo-Modus für Freunde & Gäste (ohne Registrierung) */}
        {onStartDemo && (
          <div className="mb-5 rounded-2xl border border-teal-200 bg-teal-50/75 p-3.5 dark:border-teal-900/60 dark:bg-teal-950/35">
            <button
              type="button"
              onClick={onStartDemo}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
            >
              <Play className="h-4 w-4" />
              <span>Ohne Konto ausprobieren (Demo)</span>
            </button>
            <p className="mt-2 text-center text-[11px] leading-snug text-teal-900/80 dark:text-teal-200/80">
              Sofort alle Bereiche mit Beispieldaten testen – oder unten kostenlos ein eigenes,
              privates Konto anlegen.
            </p>
          </div>
        )}

        {/* Direkt-Anmeldung mit Google (Gmail) inkl. Google-Hauptkalender */}
        <div className="mb-5 space-y-2">
          <button
            type="button"
            disabled={googleLoading || loading}
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>
              {googleLoading ? 'Verbinde mit Google...' : 'Mit Google (Gmail) & Kalender anmelden'}
            </span>
          </button>

          <div className="flex items-center justify-between px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Verbindet deinen Hauptkalender direkt mit
            </span>
            <button
              type="button"
              onClick={() => setShowGoogleSetupHint((prev) => !prev)}
              className="inline-flex items-center gap-0.5 font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              <Info className="h-3 w-3" />
              Setup-Info
            </button>
          </div>

          {showGoogleSetupHint && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-3 text-[11px] leading-relaxed text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/35 dark:text-sky-100">
              <p className="font-bold">Einmalig aktivieren (2 Min.):</p>
              <ol className="mt-1 list-decimal space-y-1 pl-4">
                <li>
                  In der Google Cloud Console die <strong>Google Calendar API</strong> aktivieren &
                  OAuth-Client (Webanwendung) mit dieser Redirect-URI anlegen:
                  <code className="mt-1 block break-all rounded bg-slate-900 px-2 py-1 font-mono text-[10px] text-sky-300">
                    {supabaseCallbackUrl}
                  </code>
                </li>
                <li>
                  In deinem Supabase-Projekt unter{' '}
                  <strong>Authentication → Providers → Google</strong> aktivieren und Client-ID +
                  Client-Secret eintragen.
                </li>
                <li>
                  Gleiche Gmail-Adresse wie dein bestehendes Konto? Supabase verknüpft beide
                  automatisch – alle deine bisherigen Daten bleiben erhalten!
                </li>
              </ol>
            </div>
          )}
        </div>

        <div className="relative mb-5 flex items-center justify-center">
          <div className="h-px w-full bg-slate-200 dark:bg-slate-800" />
          <span className="absolute bg-white px-3 text-[11px] font-medium text-slate-400 dark:bg-slate-900">
            oder mit E-Mail & Passwort
          </span>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 text-sm font-medium dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-xl py-2 transition ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Anmelden
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-xl py-2 transition ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Konto erstellen
          </button>
        </div>

        <form onSubmit={handleSubmit} method="post" autoComplete="on" className="space-y-4">
          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              E-Mail-Adresse
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-email"
                name="username"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@beispiel.de"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Passwort
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mindestens 6 Zeichen"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
              className="rounded accent-teal-600"
            />
            <span>E-Mail merken & auf diesem Gerät angemeldet bleiben</span>
          </label>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
          >
            {loading
              ? 'Bitte kurz warten...'
              : mode === 'login'
                ? 'Anmelden'
                : 'Privates Konto anlegen'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Nach dem Anmelden bleibst du auf diesem Gerät automatisch eingeloggt. Dein Browser kann
          E-Mail & Passwort außerdem sicher im Passwortmanager speichern.
        </p>

        {!pwaInstall.isInstalled && (
          <div className="mt-4 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
            <button
              type="button"
              onClick={async () => {
                const result = await pwaInstall.triggerInstall();
                if (result === 'manual') {
                  setShowInstallHint((prev) => !prev);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Smartphone className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>Als App auf den Startbildschirm legen</span>
            </button>
            {showInstallHint && (
              <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {pwaInstall.isIos
                  ? 'In Safari unten auf Teilen (□↑) tippen → „Zum Home-Bildschirm“.'
                  : 'In Chrome oben rechts auf ⋮ tippen → „App installieren“ oder „Zum Startbildschirm hinzufügen“.'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
