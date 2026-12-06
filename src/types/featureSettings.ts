export interface FeatureVisibilitySettings {
  // Übersicht (Startseite – immer sichtbar, einzelne Blöcke & Werte abwählbar)
  overview_coach: boolean;
  overview_calories: boolean;
  overview_macros: boolean;
  overview_weight_progress: boolean;
  overview_checkin: boolean;
  overview_renpho: boolean;
  overview_science_info: boolean;
  overview_measurement_history: boolean;

  // Haupt-Tab: Tagesplan & Unterfunktionen
  tab_schedule: boolean;
  schedule_routines: boolean;
  schedule_google_sync: boolean;
  schedule_sport_calories: boolean;

  // Haupt-Tab: Training & Unterfunktionen
  tab_training: boolean;
  training_exercises: boolean;
  training_playlists: boolean;
  training_history: boolean;
  training_voice_counter: boolean;

  // Haupt-Tab: Ernährung & Unterfunktionen
  tab_nutrition: boolean;
  nutrition_eaten: boolean;
  nutrition_planner: boolean;
  nutrition_cookbook: boolean;
  nutrition_trends: boolean;
  nutrition_shopping: boolean;
  nutrition_price_optimizer: boolean;

  // Haupt-Tab: Motivation & Gamification
  tab_motivation: boolean;
  motivation_themes: boolean;
  motivation_achievements: boolean;
  motivation_photos: boolean;
  motivation_links: boolean;
  motivation_why: boolean;
}

export type FeatureSettingKey = keyof FeatureVisibilitySettings;

export type FeaturePresetId = 'full' | 'compact' | 'fitness_nutrition' | 'minimal';

export interface FeatureToggleMeta {
  key: FeatureSettingKey;
  label: string;
  description: string;
  /** Optionaler übergeordneter Haupt-Tab-Schalter, von dem diese Option abhängt */
  parentKey?: FeatureSettingKey;
}

export interface FeatureGroupMeta {
  id: 'overview' | 'schedule' | 'training' | 'nutrition' | 'motivation';
  title: string;
  subtitle: string;
  /** Hauptschalter für den gesamten Tab (undefined bei Übersicht, da Startseite immer bleibt) */
  masterKey?: FeatureSettingKey;
  masterLabel?: string;
  items: FeatureToggleMeta[];
}

export interface FeaturePresetMeta {
  id: FeaturePresetId;
  label: string;
  badge: string;
  description: string;
  settings: FeatureVisibilitySettings;
}
