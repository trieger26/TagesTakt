# TagesTakt – Gesundheitsorganisation: Konzept & Spezifikation (SPEC)

> **Status:** Phase 5 gestartet (Individuelle Bereichs- & Inhaltsauswahl per Haken & 1-Klick-Vorlagen im Profil umgesetzt; weitere Gesamtzusammenspiel-Optimierungen folgen)

## 1. Vision & Zielsetzung
**TagesTakt – Gesundheitsorganisation** ist eine persönliche Web-App (PWA) für Windows-PC und Android-Smartphone mit automatischer Cloud-Synchronisation. Sie unterstützt beim **Gesundwerden und nachhaltigen Abnehmen auf wissenschaftlicher Basis** und verbindet Körperdaten, Tagesablauf, Sport, Wochenend-Essensplanung, Rezeptinspiration und Einkauf („Was & Wo“).

---

## 2. Abgestimmte Grundentscheidungen
| Thema | Entscheidung |
| --- | --- |
| **Geräte & Sync** | Web-App (PWA) für Windows-PC (Hauptnutzung) & Android-Smartphone (als App-Icon) mit automatischem Cloud-Sync via **Supabase** |
| **Datenschutz & Login** | Privater Einzel-Account (E-Mail + Passwort via Supabase Auth + Row-Level Security), von Anfang an abgesichert |
| **Wissenschaftliches Modell** | Grundumsatz (Mifflin-St Jeor, optional Katch-McArdle bei vorhandenem KFA), Ruhetag-Umsatz (Alltags-PAL ohne Sport), wählbares gesundes Defizit, Makro-Ziele (Protein/Fett/Kohlenhydrate für Muskelerhalt), automatische Neuberechnung bei Gewichtsveränderung |
| **Sport & Kalorienziel** | **Dynamisches Tagesziel:** An Ruhetagen gilt das Ruhetag-Ziel; geplante/erledigte Sporteinheiten addieren ihren geschätzten Verbrauch (MET-Werte × Gewicht × Dauer oder manuell) automatisch aufs Tagesziel |
| **Waage (RENPHO Health)** | **Maximales RENPHO-Profil:** Alle RENPHO-Spalten speichern (Gewicht, BMI, Körperfett, fettfreie Masse, Unterhautfett, Viszeralfett, Körperwasser, Skelettmuskel, Muskelmasse, Knochenmasse, Protein, BMR, metabolisches Alter) via CSV-Import (inkl. In-App-Exportanleitung & Duplikaterkennung) + Schnelleingabe + 7-Tage-Trendlinie. *Späteres Forschungs-Ticket:* Automatischer Sync über Android Health Connect |
| **Tagesplan** | Einfache Tagesblöcke (Morgens / Mittags / Abends) mit optionalem Zeitplan & konkreten Uhrzeiten |
| **Essen, Trends & Einkauf** | Wochenend-Mahlzeitenplanung, eigener Rezeptspeicher mit Bildern, Zutaten & Nährwerten pro Portion, **Food-Trend-Vorschläge** (Social-Media-Trends passend zu Kalorien/Makros), **Geschmacks-Feedback** pro Gericht, 1-Klick-Einkaufsliste gruppiert nach Laden („Was & Wo“) |
| **Komfort** | **Spracheingabe (Voice Input)** per Mikrofon-Button für schnelles Einsprechen statt Tippen |
| **Optik** | Modern, hell & ruhig (mit umschaltbarem Dark Mode), klare Karten, dezente Farbcodes pro Bereich, große gut tippbare Bedienelemente für PC & Android |

---

## 3. Phasenplan & Funktionsumfang

### Phase 1: Gesundheits-Startpunkt, Wissenschaft & RENPHO-Waage *(aktueller Fokus)*
1. **Privater Zugang:** Login-/Registrierungsansicht mit Supabase Auth (E-Mail + Passwort).
2. **Onboarding-Assistent (wissenschaftliche Bestandsaufnahme):**
   - Erfassung: Geschlecht (biologisch für Formel), Geburtsdatum/Alter, Körpergröße (cm), aktuelles Gewicht (kg), optional Körperfettanteil (%), Alltagsaktivität ohne Sport (PAL-Stufe), Zielgewicht (kg), Abnehmtempo / Defizit-Strategie (z. B. sanft −300 kcal, moderat −500 kcal, individuell – mit gesundheitlicher Sicherheitsuntergrenze).
   - Alle Werte sind später jederzeit im Profil anpassbar.
3. **Wissenschaftliche Berechnung & Transparenz:**
   - **BMR (Grundumsatz):** Standardmäßig *Mifflin-St Jeor*; optional umschaltbar auf *Katch-McArdle*, wenn KFA aus der Waage vorliegt.
   - **Ruhetag-Gesamtumsatz:** `BMR × Alltags-PAL` (ohne Sport, um Doppelzählung zu vermeiden).
   - **Ruhetag-Kalorienziel:** `Ruhetag-Gesamtumsatz − Defizit` (mit Untergrenzen-Warnung).
   - **Makronährstoffe:** Protein (Fokus Muskelerhalt beim Abnehmen, z. B. 1,6–2,0 g/kg Referenz-/Zielgewicht), gesunde Fette (~0,8–1,0 g/kg), Rest Kohlenhydrate.
   - **Prognose & Dynamik:** Voraussichtlicher Trend / Zeitrahmen bis zum Zielgewicht; automatische Neuberechnung bei neuen Waagenwerten.
   - Verständliche Erklärung („Wie wird das berechnet?“) direkt in der Oberfläche.
4. **RENPHO-Health-Waage & Gewichtstagebuch:**
   - **Schnelleingabe** (auch per Mikrofon/Spracheingabe für schnelles Gewichtsdiktat) für einzelne Messungen.
   - **RENPHO-CSV-Import:** Unterstützt deutsche und englische RENPHO-Health-Exporte, speichert alle verfügbaren Körperanalyse-Spalten, erkennt Duplikate automatisch am Zeitstempel und bietet eine kurze Schritt-für-Schritt-Anleitung direkt im Import-Dialog.
   - **Dashboard & Verlauf:** Interaktive Gewichtskurve mit **7-Tage-Trendlinie** (gleitender Durchschnitt gegen Wasserschwankungen), Fortschritt zum Zielgewicht sowie Übersicht der letzten RENPHO-Körperanalysewerte (Körperfett, Muskelmasse, Körperwasser, Viszeralfett usw.).

### Phase 1.5: Motivations-Abteilung (Dungeon-Coach, Achievements, Fortschrittsfotos & Vorbilder)
1. **Dungeon-Coach & Achievement-System (inspiriert von *Dungeon Crawler Carl*):**
   - Automatisch berechnete Meilensteine & Achievements („NEUES ACHIEVEMENT!“ mit augenzwinkernder, humorvoll-aufmunternder Ansage und fiktiver Belohnung).
   - Kontextbezogener Tages-Coach direkt auf der Übersicht (inkl. Ermutigung bei normalen Wasserschwankungen, wenn der 7-Tage-Trend trotzdem fällt) + „Neuer Impuls“-Button.
   - Pop-up-Benachrichtigung, sobald ein neues Achievement freigeschaltet wird.
2. **Privater Fortschrittsfoto-Tresor & Vorher/Nachher-Vergleich:**
   - Speicherung in privatem Supabase Storage Bucket (`progress-photos`, RLS pro `user_id`, nur kurzlebige Signed URLs).
   - Automatische Verknüpfung mit aktuellem Gewicht & RENPHO-KFA, Pose-Auswahl (Vorne/Seite/Rücken) und direkter Vorher/Nachher-Vergleich zweier Fotos nebeneinander inkl. Zeit- und Gewichtsdifferenz.
   - *Später optional:* Freiwillige Opt-in-KI-Einschätzung für Fotos.
3. **Influencer- & Vorbilder-Board:**
   - Eigene Sammlung motivierender Profile & Videos (YouTube, Instagram, TikTok, Website) mit Kategorie, persönlichem „Warum motiviert mich das?“-Spruch, automatischem YouTube-Thumbnail und anpinnbarem Dashboard-Spotlight.

### Phase 1.6: Feinschliff Grundlagenphase
- **Persönliches „Warum“:** Optionales Motivations-Statement im Profil & im Motivations-Tab, das der Dungeon-Coach gezielt aufgreift.
- **Ultraleichtes 2-Sekunden-Check-in:** Freiwilliger täglicher Wasser-Zähler (automatischer Richtwert ~35 ml/kg) sowie 1-Klick-Auswahl für Schlafqualität & Energie/Stimmung mit empathischer Coach-Reaktion.
- **Zwischen-Etappen & Wochen-Fazit:** Automatische 2-kg-Etappenziele und ein kompaktes Wochen-Fazit (echter 7-Tage-Trend vs. Formel-Prognose) direkt in der Fortschrittskarte.
- **1-Klick-Datenbackup:** Lokaler Export aller eigenen Daten als JSON & CSV.

### Phase 1.7: Wählbare Motivations-Welten (Themes & Streaks)
- **5 umschaltbare Motivations-Welten** (wählbar im Onboarding und jederzeit per 1 Klick im Header wechselbar):
  1. **Dungeon-AI** (*Dungeon Crawler Carl*-Stil)
  2. **System-Hunter** (*Solo Leveling*-Stil mit E→S-Rängen & Daily Quests)
  3. **Klinge & Fokus** (*Demon Slayer*-Stil mit Corps-Rängen bis Hashira)
  4. **Taktik-Agent** (*The Division*-Stil mit SHD-Orange & ISAC-Durchsagen)
  5. **Klar & Ruhig** (klassisch-wissenschaftlicher Modus ohne Gamification)
- Jedes Theme passt **Farbwelt/Akzente (Hell & Dunkel)**, **Rang-Leiter**, **Coach-Tonfall**, **Achievement-Terminologie** und die **Streak-Bezeichnung** an.

### Phase 2: Tagesablauf, Routinen, Sport & Google-Kalender-Sync *(umgesetzt)*
1. **Tagesansicht („Heute“) & Wochennavigation** mit 4 Farbkategorien:
   - **Sport & Aktivität** (Grün / Google `colorId: 10`, Netto-MET `(MET − 1) × Gewicht × Stunden` oder manueller Override → erhöht direkt das dynamische Tages-Kalorienziel inkl. Makro-Anpassung; klare Trennung erledigt vs. geplant)
   - **Arbeit** (Blau / Google `colorId: 9`)
   - **Ernährung & Einkauf** (Orange / Google `colorId: 6`)
   - **Sonstige Termine** (Lila / Google `colorId: 3`)
2. **Wiederholungen:** Einmalig, täglich, wöchentlich (mit Wochentagen Mo–So) oder monatlich (inkl. optionalem Enddatum & Überspringen einzelner Tage).
3. **Zwei-Wege-Sync mit dem privaten Google-Hauptkalender (`primary`):**
   - Browser-OAuth über **Google Identity Services (`VITE_GOOGLE_CLIENT_ID`)** unabhängig vom Supabase-Login.
   - Bestehende Handy-Termine aus `primary` werden in TagesTakt angezeigt und in die **automatische Konfliktprüfung** einbezogen.
   - Neue/geänderte TagesTakt-Termine werden standardmäßig farbcodiert (mit `RRULE` & `extendedProperties.private`) direkt in `primary` geschrieben (im Dialog optional auf „nur TagesTakt“ umschaltbar).
4. **Morgen- & Tagesroutinen (nur in TagesTakt, halten den Handy-Kalender sauber):**
   - Frei definierbar (inkl. Schnell-Vorlagen wie *10 Min. Dehnen*, *20 Liegestütze*), flexibel wiederholbar (täglich/wöchentlich/monatlich/einmalig) und nach Tagesblöcken (*Morgens / Mittags / Abends / Flexibel*) gruppiert.
   - Direkt auf der Übersicht und im Tagesplan abhakbar mit **eigenen Routine-Streaks** (spielfreie Tage brechen die Serie nicht) & voller Einbindung in alle **5 Motivations-Welten** (Bezeichnungen, Gesamt-Streak, neue Achievements & Coach-Impulse).
5. **Spracheingabe (Deutsch) für Termine & Routinen:**
   - Einsprechen von Datum, Uhrzeit/Zeitspanne, Dauer, Kategorie/Farbe, Sport-MET & Wiederholung; vor dem Speichern **1-Klick-Bestätigungsvorschau** inkl. live **Konflikt-Check**.

### Phase 3: Ernährung, Kochbuch, Food-Trends, Wochenplan & Einkaufsliste („Was & Wo“) *(umgesetzt)*
1. **Ernährungsprofil & Vorlieben-Setup:**
   - Auswahl des Ernährungsstils (*High-Protein, Ausgewogen, Low-Carb, Mediterran, Flexitarisch, Vegetarisch, Vegan*), Lieblingszutaten („Was esse ich gern?“), No-Gos/Abneigungen („Was gar nicht?“), **Guilty Pleasures** für bewusste Anlässe (z. B. Pizza, Burger, Eis) sowie bevorzugte Supermärkte in der Nähe (Standard: *Penny, Aldi, Rewe, Lidl* + eigene Läden).
2. **Eigenes Kochbuch / Rezeptspeicher:**
   - Eigene Gerichte mit **Bild-Upload** (privater Supabase Storage Bucket `recipe-images` mit clientseitiger JPEG-Komprimierung & Signed URLs), Kategorien (*Frühstück, Mittagessen, Abendessen, Hauptmahlzeit, Nachtisch, Snack*), Zutatenliste inkl. Standard-Laden je Zutat, Zubereitung und Nährwerten (umschaltbar zwischen *pro Portion* und *Gesamtrezept ÷ Portionen*).
   - Optional 3 gesunde Starter-Rezepte per 1 Klick ladbar.
3. **Geschmacks-Feedback (inkl. deutscher Spracheingabe):**
   - Direkte Bewertungs-Buttons an jeder Karte & in der Detailansicht (*Liebling ❤️ / Gut 👍 / Nicht nochmal 👎* + Notiz) sowie deutsche Spracheingabe (z. B. *„Skyr-Bowl Liebling, nächstes Mal mit Blaubeeren“*).
4. **Social-Media-Food-Trends („Aktuell im Trend“):**
   - Kuratierter Katalog diättauglicher TikTok-/Instagram-/YouTube-Trends, personalisiert nach Ernährungsstil, Vorlieben, No-Go-Warnung, Guilty-Pleasure-Fit-Alternativen & heutigem Rest-Budget – mit 1-Klick-Übernahme ins Kochbuch („Ausprobieren“) und direktem Feedback (*War was 👍 / War nichts 👎*).
5. **Wochen- & Wochenend-Mahlzeitenplaner:**
   - Mo–So-Planung (inkl. Schnellwechsel *Diese Woche / Nächste Woche / Wochenende*) mit **automatischem Live-Abgleich** von Kalorien & Makros (Protein/KH/Fett) gegen das **dynamische Tagesziel inkl. Sport-MET** aus Phase 1 & 2, Abhaken („gegessen“) & Guilty-Pleasure-Anlass-Marker.
6. **1-Klick-Einkaufsliste („Was & Wo“) & Supermarkt-Spar-Optimierer:**
   - 1-Klick-Übernahme aus Woche, nächster Woche oder Wochenende mit Mengen-Zusammenfassung & Einheiten-Normalisierung (`g`/`kg`, `ml`/`l`), gruppiert nach Laden mit großen Touch-Zeilen für schnelles Abhaken im Supermarkt + Spracheingabe für spontane Ergänzungen.
   - **Multi-Supermarkt-Spar-Optimierer & Live-Prospekt-Sync (Option B):** Berechnet für **1, 2, 3 oder 4 Märkte** (z. B. *Penny, Aldi, Rewe, Lidl*) die günstigste Markt-Kombination anhand realistischer Richtpreise + echter Wochen-Angebote. Unterstützt automatischen Live-Abruf über **Marktguru (`trev0n/marktguru-gazetki-scraper`)** oder **KaufDA (`hipersoft/kaufda-scraper`)** via kostenlosem Apify Free-Tier (lokaler Vite-Proxy `/api/supermarket-deals` + deploy-fertige Supabase Edge Function `fetch-supermarket-deals`), JSON-Import, Spracheingabe und 1-Klick-KaufDA-Suche direkt an jedem Einkaufsartikel.

### Phase 3.5: „Wirklich gegessen“ – Live-Kalorien-Countdown, Spracheingabe & Foto-KI (umgesetzt)
1. **Saubere Trennung von Planung (Wochenplan) und Realität (Gegessen):**
   - Eigener Bereich **„Gegessen“** neben *Wochenplan*, *Mein Kochbuch*, *Trend-Ideen* und *Einkauf* mit prominentem **Live-Kalorien-Countdown** (`Dynamisches Tagesziel inkl. Sport-MET − Wirklich gegessen = Noch X kcal offen`), Makro-Fortschrittsbalken und verständnisvollem Hinweis bei Überschreitungen.
   - **1-Klick-Übernahme aus dem Wochenplan:** Geplante Mahlzeiten des Tages lassen sich mit einem Klick (*„✓ Gegessen“*) und flexibel anpassbarer Portionsgröße ins echte Tagesprotokoll übernehmen.
2. **Spontane & unerwartete Mahlzeiten (Kollegen-Geburtstag, Kuchen, Einladungen, Heißhunger):**
   - **📸 Foto-KI (kostenlose Google Gemini API `gemini-3.5-flash-lite`):** Smartphone-Kamera / Dateiupload mit clientseitiger JPEG-Komprimierung, automatischer Kalorien- & Makro-Schätzung über `/api/analyze-meal-photo` (lokaler Vite-Proxy) bzw. Supabase Edge Function `analyze-meal-photo`, editierbarer Vorschau und privater Foto-Ablage im bestehenden Supabase-Bucket `recipe-images` (`<user_id>/food-logs/...`).
   - **🎤 Deutsche Spracheingabe:** Erkennt natürliche Sätze inklusive Kombinationen mehrerer Lebensmittel, Mengen/Gramm-Angaben und Situation/Anlass (*Einladung, Heißhunger/Verlockung, Spontan, Regulär*), z. B. *„Gerade ein Stück Käsekuchen und einen Cappuccino beim Kollegen zum Geburtstag gegessen“*.
   - **⌨️ 1-Klick-Schnell-Snacks & manuelle Eingabe:** 12 Alltagsklassiker (Käsekuchen, Schokokuchen, Cappuccino, Latte Macchiato, Apfel, Banane, Nüsse, Brezel, Proteinriegel, Schokoriegel, Döner, Stück Pizza) + freie Eingabe.

### Phase 4: Trainingsplan, Gestaltung, Durchführung, Sprach-Zähler & Trainingsmusik *(umgesetzt)*
1. **Trainingsplan-Gestaltung & Gym/Home-Ausrüstung:**
   - Eigener **5. Haupt-Tab „Training“** (Theme-angepasst für alle 5 Motivations-Welten) inkl. Schnellstart-Button auf der Übersicht.
   - Flexibler **Trainingsort- & Ausrüstungs-Kontext** (Standard: *Fitnessstudio*, jederzeit umschaltbar auf *Zuhause* oder *Flexibel* mit Equipment-Chips: Geräte, Langhantel, Kurzhanteln, Kabelzug, Körpergewicht, Bänder, Kettlebell, Cardio-Gerät).
   - Eigene Trainingspläne & Splits (inkl. 3 per 1 Klick ladbaren Starter-Plänen: *Gym Ganzkörper*, *Gym Push*, *Home-Workout*) mit Ziel-Sätzen, **Start-/Einstellgewicht (`target_weight_kg`)**, Wiederholungsbereich/Dauer, individueller Pausenzeit, Wochentagen & verknüpfter Trainings-Playlist sowie überall durchgängigen 2-Klick-Löschoptionen.
   - Erweiterte **Übungsbibliothek (55+ Gym- & Home-Übungen)** mit fehlertoleranter deutscher Wort-für-Wort-Suche, **1-Klick-Anlage eigener Übungen direkt im Plan-Editor** (mit automatischer Muskelgruppen- & Equipment-Erkennung), lokal gerenderten **SVG-Muskel-/Bewegungs-Illustrationen**, 3–4 Technik-Tipps (*Cues*), häufigen Fehlern & 1-Klick-Alternativen derselben Muskelgruppe.
2. **Mini-Ausführungsvideos, Vorbilder-Vorrang & Parallel-Player (0 €):**
   - Verknüpfung mit dem **Vorbilder-/Influencer-Board aus Phase 1.5 (`motivation_links`)**: Die Smart-Suche (*„Video suchen (Vorbilder zuerst)“*, `/api/youtube-search` in `dev` & `preview` + Edge Function `youtube-search`, 0 € via YouTube InnerTube JSON API + RSS-Feed) gibt **verifizierten Vorbild-Videos** (`★ Dein Vorbild`, strenge Kanal- & Titelprüfung) Vorrang und fällt sonst ehrlich auf die besten allgemeinen YouTube-Ausführungsvideos zurück.
   - Videos & Shorts lassen sich inkl. Start-Sekunde an jeder Übung speichern und im laufenden Workout **parallel inline oder oben angepinnt** abspielen (inkl. *Stumm für Trainingsmusik* & *Loop*).
3. **Aktive Durchführung, Tagesvergleich, Sprach-Zähler & Pausen-Timer:**
   - Schlanker, einhändig bedienbarer **Live-Workout-Modus** (LocalStorage-gesichert gegen versehentliches Neuladen + **Screen Wake Lock API** fürs Handy-Display).
   - **Satz-für-Satz-Abhaken**, automatischer **Pausen-Countdown-Timer** (`−15s / +15s / Weiter`) mit Web-Audio-Signalton & Vibration sowie **direkter Tagesvergleich** (*Letztes Mal mit Datum*, Live-Delta-Badge `↑ +2,5 kg` & aufklappbare *Vorherige Tage*).
   - **Deutscher Sprach-Zähler (Web Speech API):** Lautes Mitzählen während des Satzes (*„60 Kilo, eins, zwei, drei … zehn, Schluss“*) erkennt Gewicht, zählt live hoch und startet beim Stopp-Wort (*Schluss / Fertig / Stopp / Pause*) automatisch die Satzpause – ergänzt um kurzes Nach-Satz-Diktat (*„10 mit 62,5 Kilo“*).
4. **Trainings-Playlists mit Lautstärke-Balance (0 €):**
   - Eigene Trainings-Playlists mit **In-App-YouTube-Songsuche**, Direktlink-Import, offiziellem **YouTube-IFrame-Mini-Player** (Play/Pause/Next/Shuffle), **Pro-Song-Lautstärke-Regler (20–100 %)** für einheitliche Lautstärke, automatischem **Leiserdrehen (Auto-Ducking)** während aktiver Spracheingabe sowie optionalem Spotify-/YouTube-Music-Link.
5. **Verlauf, Bestleistungen (PRs) & Phase-2-Kalorienanrechnung:**
   - Trainingshistorie mit Satzdetails, automatische **PR-Erkennung** (Bestgewicht, geschätztes 1RM nach Epley), Recharts-Kraftverlauf pro Übung, neue Workout-Achievements & Integration in Aktivitäts-Streak & JSON-Backup.
   - Beim Abschluss werden reale Dauer & berechnete **Netto-MET-Kalorien** auf Wunsch mit 1 Klick als erledigte Sporteinheit in Phase 2 (`calendar_events`) übernommen → das dynamische Tages-Kalorienziel aktualisiert sich sofort.

### Phase 5: Personalisierbarer Funktionsumfang, Gesamtzusammenspiel & Ausblick
- **Individuelle Bereichs- & Inhaltsauswahl im Profil *(umgesetzt – Migration `009_phase5_feature_settings.sql`)*:**
  - Neuer Profil-Reiter **„Bereiche & Ansicht“** (auch im Onboarding für neue Nutzer/Freunde) mit einfachem Haken-Setzen für Haupt-Tabs (*Tagesplan, Training, Ernährung, Motivation*) sowie einzelne Kennzahlen, Karten und Unterfunktionen je Bereich (z. B. Makros, RENPHO-Analyse, Check-in, Routinen, Google-Sync, Playlists, Sprach-Zähler, Trend-Ideen, Spar-Optimierer, Motivations-Welten, Achievements, Fotos, Vorbilder).
  - **4 Schnell-Vorlagen per 1 Klick:** *Vollumfang* (Standard für bestehende Accounts), *Kompakt (Abnehmen)*, *Training & Ernährung* und *Minimalistisch (Nur Waage & Kalorien)* – alle Daten bleiben beim Ausblenden erhalten.
  - Speicherung in `health_profiles.feature_settings` (JSONB) mit automatischem LocalStorage-Fallback.
- **Energie- & Smartphone-Akku-Optimierung *(umgesetzt, 100 % inhaltsneutral)*:**
  - **Code-Splitting & Chunking:** `React.lazy()` + `Suspense` für sekundäre Tabs (*Tagesplan, Training, Ernährung, Motivation*), Profil-Wizard, Gewichtschart (Recharts) & Modals (inkl. PapaParse) sowie Vendor-Chunking in `vite.config.ts` → drastisch kleineres Start-Bundle für schnelles Parsen am Smartphone.
  - **Funkmodul & Netzwerk schonen:** Bedarfsgerechtes Laden in `App.tsx` (lädt beim Start nur Daten für im Profil aktivierte Bereiche und lädt bei Aktivierung automatisch nach), 42-Tage-Fenster-Cache in `useGoogleCalendar` (kein API-Call mehr bei einfachem Tagesblättern) sowie gebündelte DB-/Storage-Writes (Debouncing inkl. `pagehide`/`visibilitychange`-Flush für Check-in, Workout-Draft und Playlist-Lautstärke-Slider).
  - **Live-Workout & Hintergrund-Prozesse:** Isolierte `WorkoutElapsedStats`- und zeitstempelbasierte `WorkoutRestTimerBar`-Komponenten (keine 1-Sekunden-Re-Renders der gesamten Workout-Ansicht mehr), automatisches Pausieren aller Intervalle bei `document.hidden` (`LiveWorkoutView`, `CoachBanner`), `visibilitychange`-bewusster Screen Wake Lock, On-Demand-Laden der YouTube-IFrame-Engine erst beim Play-Klick, Überspringen ungenutzter Dashboard-Memos sowie `loading="lazy" decoding="async"` für Galerie- und Listenbilder.
- **UX- & Orientierungs-Optimierung (weniger Überladung, alle Funktionen erhalten) *(umgesetzt)*:**
  - **Schlanker Header & Handy-Bottom-Nav:** Statt 6 konkurrierender Header-Buttons nur noch **„Ansicht“** (Bereichs-Haken) und ein geordnetes **Menü-Popover** (Profil, Motivations-Welt, Hell/Dunkel, Backup, Abmelden); kurze Tab-Namen ohne lange Text-Badges sowie feste, daumenfreundliche **Smartphone-Bottom-Navigation** am unteren Bildschirmrand (`md:hidden`).
  - **Startseite geteilt in „Heute“ & „Waage & Verlauf“ (Tages-Cockpit · Variante A):** *Heute* nutzt eine rahmenlose Kopfzeile, einen vereinten ruhigen Energie-Ring- & 3-Spalten-Makro-Block (inkl. realem Gegessen-Fortschritt & BMR), 3 ruhige Schnell-Aktionen darunter, 2 kompakte Kacheln nebeneinander für **Gewicht & Etappe** (mit direktem *Kurve →*-Sprung) und **Wasser** (`+250 ml` / `+500 ml` / `−250 ml`), eine flache Tagesliste *„Heute dran“* ohne verschachtelte Innen-Boxen sowie eine einzeilige Schlaf-/Energie-Auswahl (`DailyCheckinCard` `compact-row`) und den kompakten Coach-Impuls; *Waage & Verlauf* bündelt Gewichtskurve, 11-Werte-RENPHO-Analyse, CSV-Import, Messhistorie & Formelerklärung 1 Klick daneben.
  - **Entschlackte Unterbereiche:** Kontextbezogener Einzel-Aktionsbutton je Unter-Tab in *Ernährung*, einklappbarer Geräte-Filter im *Training* sowie schmale einzeilige Google-Sync- und Tagesziel-Leiste im *Tagesplan*.
  - **Sanfter Demo- & Onboarding-Start:** Demo startet ruhig (*Klar & Ruhig*, kompakt) mit direktem **„Kompakt ↔ Alles zeigen“**-Umschalter im Banner.
  - **Mobile PWA, Lesbarkeit & automatische Food-Trends (0 €):** Echte PNG-App-Icons (`192×192`, `512×512`, `maskable`, `apple-touch-icon.png`) + 1-Klick-Install-Button (`usePwaInstall`), automatisch vergrößerte Smartphone-Schriftgrößen + pro-Gerät-Schriftgrößenregler (`Normal` / `Groß` / `Sehr groß`, `useFontScale`) im Menü sowie automatische wöchentliche Erneuerung der Social-Media-Food-Trends jeden Sonntag gegen 19:00 Uhr via GitHub Actions (`.github/workflows/update-food-trends.yml` + `scripts/update-food-trends.mjs` → `public/trends/live-trends.json`) mit klarem Stand-/Termin-Hinweis in *Ernährung → Aktuell im Trend*.
- **Übergreifende Optimierungen & Gesamtzusammenspiel:** Weiterer Feinschliff nach Bedarf.
- **Erweiterte Sprachsteuerung:** Übergreifende natürliche Sprachbefehle für alle Bereiche.
- **Forschungs-Ticket Android Health Connect:** Prüfen einer automatisierten Synchronisation von RENPHO Health → Google Health Connect → TagesTakt.

---

## 4. Technische Architektur & Datenmodell (Phase 1)

### Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, `vite-plugin-pwa`, Lucide Icons, Recharts, PapaParse
- **Backend / Cloud:** Supabase (PostgreSQL + Auth + RLS + Storage)
- **Hosting (später für Handy-Zugriff):** Vercel oder Netlify (kostenloses Kontingent, HTTPS für PWA & Mikrofon)

### Datenbank-Tabellen (Phase 1 – Supabase PostgreSQL mit RLS `auth.uid() = user_id`)
1. `health_profiles`
   - `user_id` (PK, FK `auth.users`), `display_name`, `biological_sex`, `birth_date`, `height_cm`, `start_weight_kg`, `target_weight_kg`, `activity_level` (Alltags-PAL), `bmr_formula` (`mifflin_st_jeor` | `katch_mcardle`), `daily_deficit_kcal`, `protein_g_per_kg`, `fat_g_per_kg`, `personal_why`, `motivation_theme`, `feature_settings` (JSONB, Migration `009_phase5_feature_settings.sql`), `onboarding_completed`, `created_at`, `updated_at`
2. `body_measurements`
   - `id` (UUID, PK), `user_id` (FK), `measured_at` (TIMESTAMPTZ, unique pro `user_id` für Duplikaterkennung), `source` (`manual` | `renpho_csv` | `voice`)
   - Vollständige RENPHO-Werte (alle optional außer `weight_kg`): `weight_kg`, `bmi`, `body_fat_pct`, `fat_free_mass_kg`, `subcutaneous_fat_pct`, `visceral_fat`, `body_water_pct`, `skeletal_muscle_pct`, `muscle_mass_kg`, `bone_mass_kg`, `protein_pct`, `bmr_kcal`, `metabolic_age`, `notes`, `raw_data` (JSONB als Reserve für zusätzliche Spalten), `created_at`
3. `calendar_events` *(Phase 2 – Migration `005_phase2_schedule_routines.sql`)*
   - `id` (UUID, PK), `user_id` (FK), `title`, `category` (`sport` | `work` | `nutrition` | `other`), `event_date`, `start_time`, `end_time`, `duration_minutes`, `recurrence_type` (`once` | `daily` | `weekly` | `monthly`), `recurrence_weekdays` (ISO 1..7), `recurrence_end_date`, `excluded_dates`, `completed_dates`, `sport_activity_id`, `met_value`, `calories_override`, `notes`, `sync_to_google`, `google_event_id`, `google_calendar_id`, `last_synced_at`
4. `routines` & `routine_completions` *(Phase 2 – Migration `005_phase2_schedule_routines.sql`)*
   - `routines`: `id`, `user_id`, `title`, `time_block` (`morning` | `midday` | `evening` | `flexible`), `preferred_time`, `duration_minutes`, `recurrence_type`, `recurrence_weekdays`, `start_date`, `notes`, `is_active`, `sort_order`
   - `routine_completions`: `id`, `user_id`, `routine_id` (FK `routines`), `completed_date` (unique `(routine_id, completed_date)`) für historische Routine-Streaks
5. `nutrition_preferences`, `recipes`, `trend_feedback`, `meal_plan_entries`, `shopping_list_items`, `store_weekly_deals` + privater Storage-Bucket `recipe-images` *(Phase 3 – Migration `006_phase3_nutrition_shopping.sql`)*
   - `nutrition_preferences`: `user_id` (PK), `diet_style`, `liked_foods`, `disliked_foods`, `guilty_pleasures`, `guilty_pleasure_note`, `preferred_stores`, `max_stores_preference`, `onboarding_completed`
   - `recipes`: `id`, `user_id`, `title`, `description`, `category` (`breakfast` | `lunch` | `dinner` | `main` | `dessert` | `snack`), `servings`, `prep_minutes`, `calories_kcal`, `protein_g`, `carbs_g`, `fat_g`, `ingredients` (JSONB), `instructions`, `image_path`, `rating`, `taste_notes`, `rated_at`, `source_trend_id`, `is_guilty_pleasure`
   - `trend_feedback`: PK `(user_id, trend_id)`, `status` (`saved` | `liked` | `disliked`), `notes`
   - `meal_plan_entries`: `id`, `user_id`, `plan_date`, `meal_slot`, `recipe_id` (nullable FK), `title`, `servings`, Nährwert-Snapshots, `is_consumed`, `is_guilty_pleasure`, `notes`
   - `shopping_list_items`: `id`, `user_id`, `name`, `amount`, `unit`, `store`, `estimated_price_eur`, `is_checked`, `source_week_start`, `recipe_titles`
   - `store_weekly_deals`: `id`, `user_id`, `store`, `item_name`, `price_eur`, `regular_price_eur`, `unit_label`, `valid_until`
6. `food_log_entries` *(Phase 3.5 – Migration `007_phase3_5_food_log.sql`)*
   - `id`, `user_id`, `log_date`, `meal_slot`, `title`, `servings`, `calories_kcal`, `protein_g`, `carbs_g`, `fat_g`, `source` (`planned` | `manual` | `voice` | `photo`), `occasion` (`regular` | `spontaneous` | `invitation` | `craving`), `meal_plan_entry_id` (nullable FK `meal_plan_entries`), `recipe_id` (nullable FK `recipes`), `image_path` (im privaten Bucket `recipe-images` unter `<user_id>/food-logs/...`), `notes`, `logged_at`
7. `workout_playlists`, `training_exercises`, `training_plans`, `training_plan_exercises`, `workout_sessions`, `workout_set_logs` *(Phase 4 – Migration `008_phase4_training_plans.sql`)*
   - `workout_playlists`: `id`, `user_id`, `name`, `description`, `external_url`, `master_volume`, `auto_duck_on_voice`, `tracks` (JSONB inkl. `youtubeVideoId` & `volumePct` je Track)
   - `training_exercises`: `id`, `user_id`, `builtin_key` (unique pro User für Video/Notiz-Overrides auf Basis-Übungen), `name`, `muscle_group`, `equipment`, `location`, `tracking_type`, `default_met`, `cues`, `common_mistakes`, `video_url`, `video_creator`, `video_start_seconds`, `illustration_key`, `notes`
   - `training_plans` & `training_plan_exercises`: Pläne (`location`, `available_equipment`, `focus_tag`, `scheduled_weekdays`, `default_met`, `playlist_id`, `external_music_url`) & geordnete Übungen (`target_sets`, `target_reps_min/max`, `target_duration_seconds`, `rest_seconds`)
   - `workout_sessions` & `workout_set_logs`: Durchgeführte Einheiten (reale Dauer, Netto-MET-kcal, Volumen, Gefühl, optional `calendar_event_id`) & geloggte Sätze (`weight_kg`, `reps`, `duration_seconds`, `logged_via`: `touch` | `voice_count` | `voice_dictation`)
