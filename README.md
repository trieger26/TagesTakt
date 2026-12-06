# TagesTakt – Gesundheitsorganisation

Persönliche Web-App (PWA) für Windows-PC & Android-Smartphone zum **Gesundwerden, nachhaltigen Abnehmen und Strukturieren des Tagesablaufs auf wissenschaftlicher Basis** – 100 % kostenlos (0 €) und individuell anpassbar.

## Funktionsumfang
- **Übersicht & Waage:** Grundumsatz (*Mifflin-St Jeor* / *Katch-McArdle*), Ruhetag-PAL, Makros, 7-Tage-Trendlinie, RENPHO-Health-CSV-Import, 2-Sekunden-Check-in (Wasser/Schlaf/Stimmung) & 1-Klick-JSON/CSV-Backup.
- **Tagesplan & Routinen:** Tages- & Wochenansicht mit 4 Farbkategorien, Sport-MET-Kalorienanrechnung (dynamisches Tagesziel), täglichen Routinen-Streaks, deutscher Spracheingabe & optionalem Google-Kalender-2-Wege-Sync.
- **Training:** Gym/Home- & Ausrüstungsfilter, 55+ Übungen mit Technik-Cues & Videos, Live-Workout-Modus (Pausen-Timer, Tagesvergleich, deutscher Sprach-Zähler), Trainings-Playlists & Kraftverlauf/PRs.
- **Ernährung & Einkauf:** *„Wirklich gegessen“* (Live-Kalorien-Countdown, Spracheingabe, Foto-KI), Wochenplan, Kochbuch, Food-Trend-Ideen & Einkaufsliste („Was & Wo“ + Multi-Supermarkt-Spar-Optimierer).
- **Motivation & Personalisierung:** 5 Motivations-Welten (inkl. *Klar & Ruhig*), Achievements, privater Fortschrittsfoto-Tresor, Vorbilder-Board sowie **individuelle Bereichs- & Inhaltsauswahl per Haken** (Button **„Ansicht“** in der Kopfzeile mit 4 Schnell-Vorlagen).
- **1-Klick-Demo-Modus:** Direkt ohne Konto mit fiktiven Beispieldaten im Browser ausprobieren (auch direkt per `?demo=1` in der URL).

## Live-Bereitstellung über GitHub Pages (0 €)
Dieses Repository enthält bereits den fertigen Workflow `.github/workflows/deploy-pages.yml`:

1. **Öffentliches Repository auf GitHub erstellen** (z. B. `TagesTakt`) und dieses Projekt auf `main` pushen.
2. In GitHub unter **Settings → Pages → Build and deployment → Source** auf **GitHub Actions** stellen.
3. **Für echte Nutzer-Konten (optional – sonst läuft direkt der Demo-Modus):**
   - Unter **Settings → Secrets and variables → Actions → New repository secret** eintragen:
     - `VITE_SUPABASE_URL` *(Project URL aus Supabase → Project Settings → API)*
     - `VITE_SUPABASE_ANON_KEY` *(öffentlicher `anon` Key – alle Nutzerdaten sind per Row-Level Security `auth.uid() = user_id` strikt voneinander isoliert)*
     - optional `VITE_GOOGLE_CLIENT_ID` *(für Google-Kalender-Sync)*
   - In Supabase unter **Authentication → URL Configuration → Redirect URLs** zusätzlich deine Live-URL erlauben:
     `https://<DEIN-GITHUB-NAME>.github.io/<REPO-NAME>/**`
4. Nach dem nächsten Push (oder Klick auf **Actions → Run workflow**) ist die App live unter:
   - Normal (Login + Demo-Button): `https://<DEIN-GITHUB-NAME>.github.io/<REPO-NAME>/`
   - Direkt in die Demo starten: `https://<DEIN-GITHUB-NAME>.github.io/<REPO-NAME>/?demo=1`

> **Datenschutz-Hinweis:** Deine lokale `.env` (inkl. privater API-Keys wie `GEMINI_API_KEY` oder `APIFY_API_TOKEN`) steht in `.gitignore` und wird **niemals** auf GitHub hochgeladen. Jeder Freund, der sich ein eigenes Konto anlegt, sieht ausschließlich seine eigenen Daten.

## Lokale Entwicklung (PC)
1. **Supabase-Projekt anlegen** auf [supabase.com](https://supabase.com) und die SQL-Migrationen `001` bis `009` aus `supabase/migrations/` im **SQL Editor** ausführen *(oder App einfach ohne `.env` im Demo-Modus starten)*.
2. Optional `.env.example` als `.env` kopieren und Zugangsdaten eintragen.
3. Abhängigkeiten installieren & starten:
   ```powershell
   npm.cmd install
   npm.cmd run dev
   ```

## Tests & Build
```powershell
npm.cmd test -- --run
npm.cmd run build
```

## Dokumentation
- [Konzept & Spezifikation](docs/SPEC.md)
- [Roadmap & Aufgaben](TODO.md)
- [Projektregeln](AGENTS.md)
