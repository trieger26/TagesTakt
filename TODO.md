# TODO & Roadmap – TagesTakt (Gesundheitsorganisation)

## Phase 0: Konzept & Technik festlegen
- [x] Projektordner und Grundstruktur (`AGENTS.md`, `docs/SPEC.md`, `TODO.md`) anlegen
- [x] Offene Fragen aus `docs/SPEC.md` im Konzept-Interview (`/grill-me`) klären
- [x] Tech-Stack festlegen und in `AGENTS.md` & `docs/SPEC.md` dokumentieren

## Phase 1: Gesundheits-Startpunkt, Wissenschaft & RENPHO-Waage
- [x] Projekt-Setup (React + TypeScript + Vite + Tailwind CSS + PWA + Vitest)
- [x] Supabase-Client, `.env.example` und SQL-Migrationsdatei (`health_profiles`, `body_measurements` mit RLS) erstellen
- [x] Privater Login & Registrierung (E-Mail + Passwort via Supabase Auth)
- [x] Onboarding-Assistent für wissenschaftliche Eckdaten & Ziele
- [x] Wissenschaftliche Rechen-Engine + Unit-Tests (Mifflin-St Jeor, optional Katch-McArdle, Ruhetag-PAL, Defizit, Makros, 7-Tage-Trend)
- [x] RENPHO-Health-CSV-Parser (DE/EN, alle Spalten, Duplikaterkennung) + Unit-Tests + In-App-Exportanleitung
- [x] Schnelleingabe Gewicht (inkl. erstem Mikrofon-/Spracheingabe-Button)
- [x] Gesundheits-Dashboard (Kalorien/Makros, Fortschritt zum Zielgewicht, Gewichtskurve mit 7-Tage-Trend, RENPHO-Körperanalyse)
- [x] Hell/Dunkel-Umschalter (Standard: hell & ruhig) + mobilfreundliche PWA-Ansicht für Android
- [x] Persönliches Supabase-Projekt anlegen, SQL-Schema ausführen & `.env` befüllen (3-Minuten-Setup durch dich)

## Phase 1.5: Motivations-Abteilung (Achievements, Fotos & Vorbilder)
- [x] Supabase-Migration `002_phase1_5_motivation_schema.sql` (`progress_photos`, `motivation_links`, privater Bucket `progress-photos`) anlegen & ausführen
- [x] Dungeon-Coach & Achievement-Engine (*Dungeon Crawler Carl*-Stil) inkl. Unit-Tests
- [x] Privater Fortschrittsfoto-Upload (mit clientseitiger Bildkomprimierung) & Vorher/Nachher-Vergleich
- [x] Influencer- & Vorbilder-Board (YouTube/Instagram/TikTok) inkl. Dashboard-Spotlight
- [x] Tab-Navigation (**Übersicht** | **Motivation & Fortschritt**) + Pop-up bei neuen Achievements

## Phase 1.6: Feinschliff Grundlagenphase
- [x] Supabase-Migration `003_phase1_6_basics_refinement.sql` (`personal_why` + `daily_checkins`) ausführen
- [x] Persönliches „Warum“ im Profil, Motivations-Tab & Dungeon-Coach einbinden
- [x] Ultraleichtes 2-Sekunden-Check-in (Wasser ~35 ml/kg + Schlaf + Energie) & neue Achievements
- [x] Automatische 2-kg-Zwischenetappen & 1-Zeilen-Wochenfazit (Trend vs. Plan) in der Fortschrittskarte
- [x] 1-Klick-Datenbackup (JSON & CSV Export)

## Phase 1.7: Motivations-Welten (Themes & Streaks)
- [x] Supabase-Migration `004_phase1_7_motivation_themes.sql` (`motivation_theme`) ausführen
- [x] Zentrales Theme-System (`src/lib/themes.ts`) für 5 Welten (Dungeon-AI, Solo Leveling, Demon Slayer, The Division, Klar & Ruhig)
- [x] Theme-angepasste Coach-Sprüche, Ränge, Achievement-Texte & Aktivitäts-Streak inkl. Unit-Tests
- [x] 1-Klick-Theme-Umschalter im Header & Auswahl im Onboarding

## Phase 2: Tagesablauf, Routinen, Sport & Google-Kalender-Sync
- [x] Supabase-Schema `005_phase2_schedule_routines.sql` für Tagestermine (`calendar_events`), Sporteinheiten & Routinen (`routines`, `routine_completions`) anlegen *(im Supabase SQL Editor ausführen)*
- [x] Tagesansicht („Heute“) & Wochennavigation mit 4 Farbkategorien (Sport, Arbeit, Ernährung/Einkauf, Sonstiges) und Wiederholungen (einmalig/täglich/wöchentlich/monatlich)
- [x] Sporteinheiten mit Netto-MET-Kalorienberechnung + manuellem Override → **dynamisches Tages-Kalorienziel** (Ruhetag-Ziel + Sportverbrauch inkl. Makro-Anpassung)
- [x] Morgen- & Tagesroutinen (z. B. Dehnen, Liegestütze) als Checkliste in TagesTakt inkl. eigenen Streaks & Einbindung in alle 5 Motivations-Welten
- [x] Deutsche Spracheingabe für Termine & Routinen inkl. 1-Klick-Bestätigungsvorschau & Konflikt-Check
- [x] Zwei-Wege-Sync mit dem privaten Google-Hauptkalender (`primary`) inkl. Farb-Mapping, automatischer Termin-Konfliktprüfung & In-App-Einrichtungshilfe (`VITE_GOOGLE_CLIENT_ID`)

## Phase 3: Ernährung, Kochbuch, Food-Trends, Wochenplan & Einkaufsliste („Was & Wo“)
- [x] Supabase-Schema `006_phase3_nutrition_shopping.sql` (`nutrition_preferences`, `recipes`, `trend_feedback`, `meal_plan_entries`, `shopping_list_items`, `store_weekly_deals` + privater Bucket `recipe-images`) anlegen *(im Supabase SQL Editor ausführen)*
- [x] Ernährungsprofil-Setup (Ernährungsstil, „Was esse ich gern“, No-Gos, Guilty Pleasures für Anlässe & naheliegende Supermärkte wie Penny, Aldi, Rewe, Lidl)
- [x] Eigenes Kochbuch / Rezeptspeicher mit Bild-Upload (Supabase Storage), Kategorien (Frühstück, Mittag, Abend, Hauptmahlzeit, Nachtisch, Snack), Zutaten + Standard-Laden & Nährwerten (pro Portion oder Gesamt ÷ Portionen)
- [x] Geschmacks-Feedback & Bewertungen pro Gericht (Liebling / Gut / Nicht nochmal + Notiz, inkl. deutscher Spracheingabe)
- [x] Social-Media-Food-Trends („Aktuell im Trend“) passend zu Vorlieben, No-Gos & Makros inkl. 1-Klick-Übernahme ins Kochbuch und „War was / War nichts“-Feedback
- [x] Wochen- & Wochenend-Mahlzeitenplaner mit automatischem Live-Abgleich gegen das dynamische Tagesziel & Makros aus Phase 1 & 2
- [x] Einkaufsliste gruppiert nach Laden („Was & Wo“) mit 1-Klick-Übernahme aus dem Wochenplan, schnellem Supermarkt-Abhaken & Multi-Supermarkt-Spar-Optimierer („1 vs. 2 vs. 3 vs. 4 Märkte“ + Live-Prospekt-Abruf über KaufDA / DE-Supermärkte via Apify Free-Tier, Supabase Edge Function & direkter KaufDA-Artikelsuche)

## Phase 3.5: „Wirklich gegessen“ – Live-Kalorien-Countdown, Spracheingabe & Foto-KI
- [x] Supabase-Schema `007_phase3_5_food_log.sql` (`food_log_entries` mit RLS & privater Foto-Ablage im bestehenden Bucket `recipe-images`) angelegt & ausgeführt
- [x] Eigener Bereich **„Gegessen“** (getrennt vom Wochenplan) mit Live-Kalorien-Countdown (`Dynamisches Tagesziel − Wirklich gegessen = Noch offen`), Makro-Balken & verständnisvollem Hinweis bei Überschreitung
- [x] 1-Klick-Übernahme aus dem heutigen Wochenplan (*„✓ Gegessen“* mit flexibel anpassbarer Portionsgröße)
- [x] Schnelle Erfassung unerwarteter Mahlzeiten & Snacks (Einladung, Kollegen-Geburtstag, Heißhunger, spontan) per **Foto-KI (kostenlose Google Gemini API `gemini-3.5-flash-lite` über `/api/analyze-meal-photo` + Supabase Edge Function `analyze-meal-photo`)**, **deutscher Spracheingabe** & **1-Klick-Schnell-Snacks**
- [x] Einbindung in die **Übersicht** (Live-Countdown & Direktbutton *„Foto / Gegessen“*), Top-Badge & JSON-Backup + 8 Unit-Tests (`foodLog.test.ts`)

## Phase 4: Trainingsplan, Gestaltung, Durchführung, Sprach-Zähler & Trainingsmusik
- [x] Konzept & Datenmodell für Trainingspläne, Übungen, aktive Workouts, Satz-Notation & Trainings-Playlists angelegt & live in Supabase ausgeführt (`supabase/migrations/008_phase4_training_plans.sql` inkl. `target_weight_kg`)
- [x] Trainingsplan-Gestaltung: Gym/Home-Auswahl & Ausrüstungs-Filter, eigene Pläne + 3 Starter-Pläne, 55+ Übungen mit fehlertoleranter deutscher Suche, 1-Klick-Anlage eigener Übungen, Plan-Startgewichten (`kg`), SVG-Übungsdarstellungen, Technik-Tipps, Geräte-Alternativen & durchgängigen 2-Klick-Löschoptionen
- [x] Influencer-Video-Suche & Parallel-Player (0 €): Verifizierter Vorbilder-Vorrang (`★ Dein Vorbild` mit Kanal- & Titelprüfung + ehrlichem YouTube-Fallback über `/api/youtube-search` in dev/preview & Edge Function `youtube-search`) sowie **paralleles Abspielen im laufenden Workout** (inline & angepinnt, Stumm-Modus für Trainingsmusik & Loop)
- [x] Aktive Trainings-Durchführung & Sprach-Zähler: Schlanker Gym-Workout-Modus (Wake Lock + LocalStorage-Schutz), Satz-Check, Pausen-Timer mit Signalton, Live-Gewichtsvergleich mit vorherigen Tagen sowie deutscher Sprach-Zähler (*„1, 2, 3 … Schluss“* → Pause startet automatisch) & Nach-Satz-Diktat
- [x] Trainingsmusik-Playlist (0 €): YouTube-Songsuche, eigene Playlists, integrierter YouTube-Mini-Player mit Pro-Song-Lautstärke-Balance, Auto-Leiserdrehen bei Spracheingabe & optionalem Spotify/YT-Music-Link
- [x] Fortschritts-Auswertung & Verzahnung: Trainingshistorie, PR-Erkennung (Bestgewicht & 1RM), Recharts-Übungskurve, direkte Netto-MET-Kalorienanrechnung an Phase 2 (inkl. sauberem Mitlöschen), Workout-Achievements, 5. Haupt-Tab & JSON-Backup + 65 Unit-Tests

## Phase 5: Gesamtzusammenspiel, Personalisierung, Feinschliff, Smart Voice & Forschung
- [x] Individuelle Bereichs- & Inhaltsauswahl im Profil (Haken für Haupt-Tabs, Kennzahlen & Unterfunktionen + 4 Schnell-Vorlagen *Vollumfang / Kompakt / Training & Ernährung / Minimalistisch*, Direktbutton **„Ansicht“** in der Kopfzeile, Migration `009_phase5_feature_settings.sql` inkl. LocalStorage-Fallback & Unit-Tests)
- [x] Energie- & Smartphone-Akku-Optimierung (inhaltsneutral): Code-Splitting & Vite-Vendor-Chunking, bedarfsgerechtes Supabase-Laden nach Profil-Haken, Google-Kalender-Fenster-Cache, gebündelte DB-/Storage-Writes (Check-in, Draft, Lautstärke), isolierte Live-Workout-Timer ohne Vollseiten-Rerenders, `visibilitychange`-Pausierung & Wake Lock, On-Demand-YouTube-Player & Lazy-Image-Decoding
- [x] GitHub-Pages-Deployment & 1-Klick-Demo-Modus für Freunde (`.github/workflows/deploy-pages.yml`, `BASE_URL`-sichere Asset-Pfade, voll interaktiver Demo-Modus inkl. `?demo=1`-Direktlink & isolierte eigene Konten per Supabase RLS)
- [x] UX- & Orientierungs-Aufraumpaket (schlanker Header mit Menü-Popover, Smartphone-Bottom-Nav, Startseite geteilt in *Heute* vs. *Waage & Verlauf*, kompakter Coach-Impuls, kontextbezogene Einzel-Buttons in *Ernährung*, einklappbarer Geräte-Filter im *Training*, schmale Google-/Kalorien-Leiste im *Tagesplan* & ruhiger Demo-Start mit *Kompakt ↔ Alles zeigen*)
- [x] Visuelle Überarbeitung Startseite **„Heute“** nach Variante A (*Tages-Cockpit*): rahmenlose Kopfzeile, vereinter Energie-Ring- & 3-Spalten-Makro-Block, ruhige Schnell-Aktionen, 2-Spalten-Kacheln für Gewicht & Wasser (`+250/+500 ml`), flache Tagesliste *„Heute dran“* ohne Box-in-Box & 1-Zeilen-Check-in für Schlaf/Energie (`DailyCheckinCard` `compact-row`)
- [x] Handy-PWA-Feinschliff & automatische wöchentliche Food-Trends (0 €): echte Android-/iOS-PNG-App-Icons + 1-Klick-Installationsbutton, automatisch größere Smartphone-Schriftgrößen + pro-Gerät-Regler (`Normal / Groß / Sehr groß`) im Menü sowie automatische Sonntags-Erneuerung der Social-Media-Food-Trends per GitHub Actions (`update-food-trends.yml` → `public/trends/live-trends.json`) inkl. sichtbarem Aktualisierungs-Hinweis im Tab *Aktuell im Trend*
- [ ] Weitere übergreifende Optimierungen nach Feedback (Übersicht, Tagesplan, Training, Ernährung & Motivation)
- [x] Automatischer Wochenangebots-Abruf über KaufDA / Apify Free-Tier (`/api/supermarket-deals` Proxy + deploy-fertige Supabase Edge Function `fetch-supermarket-deals`)
- [ ] Ausgebaute globale Sprachsteuerung für schnelle Eingaben in allen Bereichen
- [ ] Forschungs-Ticket: Automatische Synchronisation von RENPHO Health via Android Health Connect prüfen
- [x] Export / Backup der eigenen Daten (inkl. Phase-3-Kochbuch, Wochenplan, Einkaufsliste, Phase-3.5-Food-Log & Phase-4-Training)
