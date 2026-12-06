# AGENTS.md – Projektregeln für TagesTakt

Dieses Dokument definiert verbindliche Leitlinien für die Entwicklung von **TagesTakt**. Es wird von Antigravity in jeder Konversation automatisch berücksichtigt.

## 1. Projektziel
**TagesTakt – Gesundheitsorganisation** ist eine schlanke, alltagstaugliche persönliche Anwendung zum Gesundwerden, nachhaltigen Abnehmen und Strukturieren des Tagesablaufs auf wissenschaftlicher Basis. Sie verzahnt fünf Bereiche:
1. **Gesundheitsprofil & Waage** – Wissenschaftliche Bedarfsberechnung (Grundumsatz, dynamischer Tagesbedarf, Makros) & Gewichtstracking inkl. vollständigem RENPHO-Health-Import.
2. **Tagesablauf** – Übersicht über den Tag (einfache Tagesblöcke mit optionalen Uhrzeiten).
3. **Sport** – Trainings- und Aktivitätsplanung mit dynamischer Kalorienanrechnung (MET-basiert / manuell).
4. **Essen & Rezepte** – Wochenend-Mahlzeitenplanung, eigener Rezeptspeicher mit Bildern, Food-Trend-Vorschläge & Geschmacks-Feedback.
5. **Einkauf** – Automatisch ableitbare Einkaufsliste mit Zuordnung **was** gekauft wird und **wo** (Laden/Supermarkt).

Komfort-Querschnitt: **Spracheingabe (Voice Input)** für schnelle Eingaben am PC und Android-Smartphone.

## 2. Sprache & Kommunikation
- Kommunikation, Dokumentation und UI-Texte auf **Deutsch**.
- Code-Bezeichner (Variablen, Funktionen, Dateien, technische Begriffe) nach Wahl konsistent auf **Englisch** (Standard) – sobald der Tech-Stack feststeht, hier konkret ergänzen.

## 3. Arbeitsweise & Projektgedächtnis
- **Dokumentation aktuell halten:** Bei größeren Architekturentscheidungen oder neuen Features immer `docs/SPEC.md` und `TODO.md` mitpflegen.
- **Kleine, überprüfbare Schritte:** Änderungen sauber abgrenzen, sodass jeder Meilenstein lauffähig bleibt.
- **Keine unnötige Komplexität:** Fokus auf ein schlankes, gut bedienbares MVP statt Over-Engineering.
- **Vor größeren Umbauten planen:** Erst kurz Konzept/Dateien abstimmen, dann umsetzen.

## 4. Projektstruktur
```text
TagesTakt/
├── AGENTS.md        # Diese Projektregeln für Antigravity
├── README.md        # Kurzüberblick & Einstieg
├── TODO.md          # Roadmap & aktueller Aufgabenstand
├── docs/
│   └── SPEC.md      # Fachkonzept, Datenmodell & offene Entscheidungen
└── src/             # (wird angelegt, sobald der Tech-Stack feststeht)
```

## 5. Tech-Stack & Konventionen
- **Plattform / Framework:** React + TypeScript + Vite (PWA für Windows-PC & Android-Smartphone)
- **Styling & UI:** Tailwind CSS (hell & ruhig als Standard, umschaltbarer Dark Mode, klare Farbcodes je Bereich)
- **Backend & Datenspeicherung:** Supabase (PostgreSQL mit Row-Level Security, Supabase Auth mit E-Mail/Passwort für privaten Einzel-Account, Supabase Storage für Rezeptbilder ab Phase 2)
- **Visualisierung & CSV:** Recharts (Verlaufskurven inkl. 7-Tage-Trend) & PapaParse (RENPHO-Health-CSV-Import)
- **Spracheingabe:** Web Speech API (Browser-nativ auf Deutsch, progressiv erweiterbar)
- **Tests & Linting:** Vitest (insbesondere für wissenschaftliche Berechnungen & CSV-Parser), TypeScript Strict Mode, ESLint
- **Code-Konventionen:** UI-Texte & Dokumentation auf Deutsch; Code-Bezeichner (Dateien, Komponenten, Typen, Datenbankspalten) konsistent auf Englisch.
