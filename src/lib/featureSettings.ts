import type {
  FeatureGroupMeta,
  FeaturePresetId,
  FeaturePresetMeta,
  FeatureSettingKey,
  FeatureVisibilitySettings,
} from '../types/featureSettings';

export const DEFAULT_FEATURE_SETTINGS: FeatureVisibilitySettings = {
  overview_coach: true,
  overview_calories: true,
  overview_macros: true,
  overview_weight_progress: true,
  overview_checkin: true,
  overview_renpho: true,
  overview_science_info: true,
  overview_measurement_history: true,

  tab_schedule: true,
  schedule_routines: true,
  schedule_google_sync: true,
  schedule_sport_calories: true,

  tab_training: true,
  training_exercises: true,
  training_playlists: true,
  training_history: true,
  training_voice_counter: true,

  tab_nutrition: true,
  nutrition_eaten: true,
  nutrition_planner: true,
  nutrition_cookbook: true,
  nutrition_trends: true,
  nutrition_shopping: true,
  nutrition_price_optimizer: true,

  tab_motivation: true,
  motivation_themes: true,
  motivation_achievements: true,
  motivation_photos: true,
  motivation_links: true,
  motivation_why: true,
};

export const ALL_FEATURE_KEYS = Object.keys(DEFAULT_FEATURE_SETTINGS) as FeatureSettingKey[];

export function normalizeFeatureSettings(
  raw: Partial<FeatureVisibilitySettings> | Record<string, unknown> | null | undefined,
): FeatureVisibilitySettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_FEATURE_SETTINGS };
  }
  const rawRecord = raw as Record<string, unknown>;
  const normalized: FeatureVisibilitySettings = { ...DEFAULT_FEATURE_SETTINGS };
  for (const key of ALL_FEATURE_KEYS) {
    if (typeof rawRecord[key] === 'boolean') {
      normalized[key] = rawRecord[key] as boolean;
    }
  }
  return normalized;
}

export const FEATURE_PRESETS: FeaturePresetMeta[] = [
  {
    id: 'full',
    label: 'Vollumfang',
    badge: 'Alle Bereiche',
    description:
      'Alle 5 Bereiche, Coaching-Welten, RENPHO-Analyse, Prospekt-Spar-Optimierer, Playlists & Sprach-Zähler.',
    settings: { ...DEFAULT_FEATURE_SETTINGS },
  },
  {
    id: 'compact',
    label: 'Kompakt (Abnehmen)',
    badge: 'Empfohlen für Einsteiger',
    description:
      'Schlanker Fokus auf Gewicht, Kalorienziel, „Wirklich gegessen“ & Kochbuch – ohne Kalender, Training & Gamification.',
    settings: {
      overview_coach: false,
      overview_calories: true,
      overview_macros: true,
      overview_weight_progress: true,
      overview_checkin: true,
      overview_renpho: false,
      overview_science_info: false,
      overview_measurement_history: true,

      tab_schedule: false,
      schedule_routines: false,
      schedule_google_sync: false,
      schedule_sport_calories: false,

      tab_training: false,
      training_exercises: false,
      training_playlists: false,
      training_history: false,
      training_voice_counter: false,

      tab_nutrition: true,
      nutrition_eaten: true,
      nutrition_planner: true,
      nutrition_cookbook: true,
      nutrition_trends: false,
      nutrition_shopping: true,
      nutrition_price_optimizer: false,

      tab_motivation: false,
      motivation_themes: false,
      motivation_achievements: false,
      motivation_photos: false,
      motivation_links: false,
      motivation_why: false,
    },
  },
  {
    id: 'fitness_nutrition',
    label: 'Training & Ernährung',
    badge: 'Fokus Gym & Essen',
    description:
      'Übersicht, Trainingspläne (ohne Musik/Sprach-Zähler) und Ernährung inkl. Einkaufsliste – ohne Tageskalender & Gamification.',
    settings: {
      overview_coach: false,
      overview_calories: true,
      overview_macros: true,
      overview_weight_progress: true,
      overview_checkin: true,
      overview_renpho: true,
      overview_science_info: false,
      overview_measurement_history: true,

      tab_schedule: false,
      schedule_routines: false,
      schedule_google_sync: false,
      schedule_sport_calories: false,

      tab_training: true,
      training_exercises: true,
      training_playlists: false,
      training_history: true,
      training_voice_counter: false,

      tab_nutrition: true,
      nutrition_eaten: true,
      nutrition_planner: true,
      nutrition_cookbook: true,
      nutrition_trends: false,
      nutrition_shopping: true,
      nutrition_price_optimizer: false,

      tab_motivation: false,
      motivation_themes: false,
      motivation_achievements: false,
      motivation_photos: true,
      motivation_links: false,
      motivation_why: false,
    },
  },
  {
    id: 'minimal',
    label: 'Minimalistisch',
    badge: 'Nur Waage & Kalorien',
    description:
      'Maximale Ruhe: nur die Übersicht mit Tages-Kalorienziel, Gewichtskurve und Messhistorie – sonst nichts.',
    settings: {
      overview_coach: false,
      overview_calories: true,
      overview_macros: false,
      overview_weight_progress: true,
      overview_checkin: false,
      overview_renpho: false,
      overview_science_info: false,
      overview_measurement_history: true,

      tab_schedule: false,
      schedule_routines: false,
      schedule_google_sync: false,
      schedule_sport_calories: false,

      tab_training: false,
      training_exercises: false,
      training_playlists: false,
      training_history: false,
      training_voice_counter: false,

      tab_nutrition: false,
      nutrition_eaten: false,
      nutrition_planner: false,
      nutrition_cookbook: false,
      nutrition_trends: false,
      nutrition_shopping: false,
      nutrition_price_optimizer: false,

      tab_motivation: false,
      motivation_themes: false,
      motivation_achievements: false,
      motivation_photos: false,
      motivation_links: false,
      motivation_why: false,
    },
  },
];

export const FEATURE_SETTING_GROUPS: FeatureGroupMeta[] = [
  {
    id: 'overview',
    title: 'Übersicht (Startseite)',
    subtitle: 'Wähle aus, welche Kennzahlen, Karten und Waagen-Details auf deiner Startseite erscheinen.',
    items: [
      {
        key: 'overview_calories',
        label: 'Kalorienziel & Grundumsatz',
        description: 'Zeigt dein tägliches Kalorienziel (inkl. Sport-Bonus) und deinen Grundumsatz.',
      },
      {
        key: 'overview_macros',
        label: 'Makronährstoffe (Protein, Fett, Carbs)',
        description: 'Zeigt die täglichen Gramm-Ziele für Protein, Fette und Kohlenhydrate.',
      },
      {
        key: 'overview_weight_progress',
        label: 'Zielgewicht, Etappen & Gewichtskurve',
        description: 'Zeigt Fortschrittsbalken, 2-kg-Etappen, Wochen-Fazit und die 7-Tage-Trendkurve.',
      },
      {
        key: 'overview_checkin',
        label: '2-Sekunden-Check-in (Wasser, Schlaf & Stimmung)',
        description: 'Schneller Wasser-Zähler sowie 1-Klick-Auswahl für Schlaf und Energie.',
      },
      {
        key: 'overview_renpho',
        label: 'RENPHO-Körperanalyse & CSV-Import',
        description: 'CSV-Import-Button, 11-Werte-Körperanalyse und KFA-/Muskel-Spalten in der Historie.',
      },
      {
        key: 'overview_coach',
        label: 'Motivations-Coach & Vorbild-Spotlight',
        description: 'Das große Tages-Coach-Banner oben auf der Übersicht.',
      },
      {
        key: 'overview_science_info',
        label: 'Wissenschaftliche Formelerklärung',
        description: 'Aufklappbare Erklärung zu Grundumsatz, PAL-Faktor und Defizit.',
      },
      {
        key: 'overview_measurement_history',
        label: 'Messhistorie-Tabelle',
        description: 'Liste der letzten gespeicherten Gewichtsmessungen zum Nachsehen & Löschen.',
      },
    ],
  },
  {
    id: 'schedule',
    title: 'Tagesplan & Routinen',
    subtitle: 'Tagesablauf, Termine, Google-Kalender-Sync und tägliche Routinen.',
    masterKey: 'tab_schedule',
    masterLabel: 'Bereich „Tagesplan“ anzeigen',
    items: [
      {
        key: 'schedule_routines',
        label: 'Tägliche Routinen & Streaks',
        description: 'Checkliste für Morgen-/Abendroutinen (z. B. Dehnen, Liegestütze) im Tagesplan & auf der Übersicht.',
        parentKey: 'tab_schedule',
      },
      {
        key: 'schedule_google_sync',
        label: 'Google-Kalender-Synchronisation',
        description: 'Verbindungs-Leiste & 2-Wege-Sync mit deinem Google-Hauptkalender.',
        parentKey: 'tab_schedule',
      },
      {
        key: 'schedule_sport_calories',
        label: 'Dynamische Sport-Kalorien-Box im Tagesplan',
        description: 'Zeigt das angepasste Tages-Kalorienziel & Makros oben im Tagesplan.',
        parentKey: 'tab_schedule',
      },
    ],
  },
  {
    id: 'training',
    title: 'Training & Workouts',
    subtitle: 'Trainingspläne, Live-Workout-Modus, Übungsvideos, Musik & Kraftverlauf.',
    masterKey: 'tab_training',
    masterLabel: 'Bereich „Training“ anzeigen',
    items: [
      {
        key: 'training_exercises',
        label: 'Übungsbibliothek & Ausführungsvideos',
        description: 'Reiter „Übungen & Videos“ mit 55+ Übungen, Technik-Cues und Vorbild-Videosuche.',
        parentKey: 'tab_training',
      },
      {
        key: 'training_playlists',
        label: 'Trainingsmusik & YouTube-Playlists',
        description: 'Reiter „Playlist“ und integrierter Musik-Mini-Player während des Workouts.',
        parentKey: 'tab_training',
      },
      {
        key: 'training_history',
        label: 'Verlauf, Kraftkurve & Bestleistungen (PRs)',
        description: 'Reiter „Verlauf & PRs“ mit Trainingshistorie und Fortschrittsdiagramm.',
        parentKey: 'tab_training',
      },
      {
        key: 'training_voice_counter',
        label: 'Sprach-Zähler & Diktat im Live-Workout',
        description: 'Mikrofon-Buttons zum lauten Mitzählen („1, 2, 3 … Schluss“) und Satz-Diktat.',
        parentKey: 'tab_training',
      },
    ],
  },
  {
    id: 'nutrition',
    title: 'Ernährung & Einkauf',
    subtitle: 'Kalorienzähler („Gegessen“), Wochenplan, Kochbuch, Trend-Ideen & Einkaufsliste.',
    masterKey: 'tab_nutrition',
    masterLabel: 'Bereich „Ernährung“ anzeigen',
    items: [
      {
        key: 'nutrition_eaten',
        label: '„Wirklich gegessen“ (Live-Countdown & Foto-KI)',
        description: 'Tagesprotokoll für echte Mahlzeiten & Snacks inkl. Foto-KI und Spracheingabe.',
        parentKey: 'tab_nutrition',
      },
      {
        key: 'nutrition_planner',
        label: 'Wochen- & Wochenend-Mahlzeitenplaner',
        description: 'Vorausplanung für Woche und Wochenende inkl. Kalorienabgleich.',
        parentKey: 'tab_nutrition',
      },
      {
        key: 'nutrition_cookbook',
        label: 'Eigenes Kochbuch / Rezeptspeicher',
        description: 'Rezepte mit Bildern, Zutaten, Nährwerten und Geschmacksbewertung.',
        parentKey: 'tab_nutrition',
      },
      {
        key: 'nutrition_trends',
        label: 'Food-Trend-Ideen',
        description: 'Rezeptideen aus Social-Media-Trends passend zu deinen Vorlieben.',
        parentKey: 'tab_nutrition',
      },
      {
        key: 'nutrition_shopping',
        label: 'Einkaufsliste („Was & Wo“)',
        description: 'Einkaufszettel gruppiert nach Supermarkt zum schnellen Abhaken.',
        parentKey: 'tab_nutrition',
      },
      {
        key: 'nutrition_price_optimizer',
        label: 'Supermarkt-Spar-Optimierer & Prospekte',
        description: 'Preisvergleich über mehrere Märkte und Live-Prospekt-Abruf innerhalb der Einkaufsliste.',
        parentKey: 'tab_nutrition',
      },
    ],
  },
  {
    id: 'motivation',
    title: 'Motivation & Gamification',
    subtitle: 'Motivations-Welten, Ränge, Achievements, Fortschrittsfotos und Vorbilder.',
    masterKey: 'tab_motivation',
    masterLabel: 'Bereich „Motivation & Fortschritt“ anzeigen',
    items: [
      {
        key: 'motivation_themes',
        label: 'Motivations-Welten & Ränge (Design-Umschalter)',
        description: 'Zeigt die 5 Themenwelten (Dungeon-AI, Solo Leveling usw.) im Header – aus = ruhiges Standard-Design.',
      },
      {
        key: 'motivation_achievements',
        label: 'Achievements, Pop-ups & Aktivitäts-Streaks',
        description: 'Meilenstein-Trophäen, Erfolgs-Meldungen und Tages-Serien.',
      },
      {
        key: 'motivation_why',
        label: 'Persönliches „Warum“',
        description: 'Dein Motivations-Anker im Motivations-Bereich.',
        parentKey: 'tab_motivation',
      },
      {
        key: 'motivation_photos',
        label: 'Privater Fortschrittsfoto-Tresor',
        description: 'Geschützter Bereich für Vorher-/Nachher-Fotos.',
        parentKey: 'tab_motivation',
      },
      {
        key: 'motivation_links',
        label: 'Vorbilder- & Influencer-Board',
        description: 'Eigene Sammlung motivierender Kanäle & Videos (wird auch für Training-Videos genutzt).',
        parentKey: 'tab_motivation',
      },
    ],
  },
];

export function detectMatchingPreset(
  settings: FeatureVisibilitySettings,
): FeaturePresetId | 'custom' {
  for (const preset of FEATURE_PRESETS) {
    const matches = ALL_FEATURE_KEYS.every((key) => settings[key] === preset.settings[key]);
    if (matches) return preset.id;
  }
  return 'custom';
}

export function countActiveMainTabs(settings: FeatureVisibilitySettings): number {
  return (
    1 + // Übersicht ist immer aktiv
    (settings.tab_schedule ? 1 : 0) +
    (settings.tab_training ? 1 : 0) +
    (settings.tab_nutrition ? 1 : 0) +
    (settings.tab_motivation ? 1 : 0)
  );
}

export function countEnabledOptions(settings: FeatureVisibilitySettings): {
  enabled: number;
  total: number;
} {
  let enabled = 0;
  for (const key of ALL_FEATURE_KEYS) {
    if (settings[key]) enabled += 1;
  }
  return { enabled, total: ALL_FEATURE_KEYS.length };
}

function getLocalStorageKey(userId: string): string {
  return `tagestakt_feature_settings_${userId}`;
}

export function readLocalFeatureSettings(userId: string): FeatureVisibilitySettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Record<string, unknown>>;
    return normalizeFeatureSettings(parsed);
  } catch {
    return null;
  }
}

export function saveLocalFeatureSettings(
  userId: string,
  settings: FeatureVisibilitySettings,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getLocalStorageKey(userId), JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}
