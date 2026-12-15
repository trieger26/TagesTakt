# TagesTakt – Phasen- & Themenübersicht

Diese Übersicht fasst alle bisherigen Entwicklungsphasen von **TagesTakt – Gesundheitsorganisation** zusammen, damit du jederzeit sofort siehst, wo welches Feature entstanden ist und welche Datenbank-Migrationen dazugehören.

## Live-Links
- **Interaktive Demo (für Freunde):** https://trieger26.github.io/TagesTakt/?demo=1
- **App-Startseite (GitHub Pages):** https://trieger26.github.io/TagesTakt/
- **GitHub-Repository:** https://github.com/trieger26/TagesTakt

---

## Entwicklungsphasen im Überblick

| Phase | Fokus & Inhalte | SQL-Migrationen | Status |
| --- | --- | --- | --- |
| **Phase 1** | **Grundlagen, RENPHO-Waage & Themes** – Login (Supabase Auth), wissenschaftlicher Bedarfsrechner (Mifflin-St Jeor / Katch-McArdle, Ruhetag-PAL, Makros, 7-Tage-Trend), RENPHO-CSV-Import, 2-Sekunden-Check-in, 5 Motivations-Welten, Achievements, Fortschrittsfoto-Tresor, Vorbilder-Board & JSON/CSV-Backup | `001` – `004` | Fertig |
| **Phase 2** | **Tagesplan, Routinen & Google-Sync** – Tages-/Wochenansicht mit 4 Farbkategorien, Sport-MET-Kalorienanrechnung (dynamisches Tagesziel), Morgen-/Tagesroutinen inkl. Streaks, Spracheingabe & 2-Wege-Google-Kalender-Sync | `005` | Fertig |
| **Phase 3** | **Ernährung, Kochbuch, Einkauf & Gegessen** – Ernährungsprofil, Kochbuch mit Bildern & Spracheingabe, Food-Trend-Ideen, Wochen-/Wochenendplan, Einkaufsliste („Was & Wo“ + Multi-Supermarkt-Spar-Optimierer & Live-Prospekte) sowie *„Wirklich gegessen“* mit Live-Countdown & Foto-KI | `006`, `007` | Fertig |
| **Phase 4** | **Training, Live-Workout, Videos & Musik** – Eigener Tab „Training“, Gym/Home- & Ausrüstungsfilter, 55+ Übungen, Plan-Startgewichte & Tagesvergleich, Vorbilder-Vorrang-Videosuche & Parallel-Player, Live-Workout-Modus mit Pausen-Timer & deutschem Sprach-Zähler, Trainings-Playlists mit Pro-Song-Lautstärke & PRs/Kraftverlauf | `008` | Fertig |
| **Phase 5** | **Ansicht-Haken, Akku-Optimierung & GitHub-Live** – Individuelle Bereichs- & Inhaltsauswahl per Haken + 4 Schnell-Vorlagen (Direktbutton *„Ansicht“* in der Kopfzeile), umfassende Smartphone-Energie-/Akku-Optimierung (Code-Splitting, Lazy Loading, isolierte Workout-Timer, Wake Lock, On-Demand-YouTube) & GitHub-Pages-Livegang inkl. 1-Klick-Demo-Modus | `009` | Aktiv |

---

## Wichtige Projektdateien zum Weiterarbeiten
- `AGENTS.md` – Verbindliche Projektregeln (wird in jeder neuen Konversation automatisch geladen)
- `docs/SPEC.md` – Vollständige fachliche & technische Spezifikation
- `TODO.md` – Aktuelle Roadmap & nächste offene Punkte
- `README.md` – Anleitung für GitHub Pages, Secrets & lokalen Start
