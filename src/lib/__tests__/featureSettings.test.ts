import { describe, expect, it } from 'vitest';
import {
  ALL_FEATURE_KEYS,
  DEFAULT_FEATURE_SETTINGS,
  FEATURE_PRESETS,
  FEATURE_SETTING_GROUPS,
  countActiveMainTabs,
  countEnabledOptions,
  detectMatchingPreset,
  normalizeFeatureSettings,
} from '../featureSettings';

describe('featureSettings', () => {
  it('aktiviert standardmäßig alle Bereiche & Optionen für bestehende Nutzer', () => {
    const normalized = normalizeFeatureSettings(undefined);
    expect(normalized).toEqual(DEFAULT_FEATURE_SETTINGS);
    expect(countActiveMainTabs(normalized)).toBe(5);
    expect(countEnabledOptions(normalized)).toEqual({
      enabled: ALL_FEATURE_KEYS.length,
      total: ALL_FEATURE_KEYS.length,
    });
    expect(detectMatchingPreset(normalized)).toBe('full');
  });

  it('normalisiert partielle oder fehlerhafte DB-Objekte fehlertolerant', () => {
    const normalized = normalizeFeatureSettings({
      tab_training: false,
      overview_renpho: false,
      overview_macros: 'invalid' as unknown as boolean,
      unknown_key: false,
    });

    expect(normalized.tab_training).toBe(false);
    expect(normalized.overview_renpho).toBe(false);
    expect(normalized.overview_macros).toBe(true);
    expect(normalized.tab_nutrition).toBe(true);
    expect(countActiveMainTabs(normalized)).toBe(4);
    expect(detectMatchingPreset(normalized)).toBe('custom');
  });

  it('erkennt alle vordefinierten Schnell-Vorlagen eindeutig', () => {
    for (const preset of FEATURE_PRESETS) {
      expect(detectMatchingPreset(preset.settings)).toBe(preset.id);
    }

    const minimal = FEATURE_PRESETS.find((p) => p.id === 'minimal')!;
    expect(countActiveMainTabs(minimal.settings)).toBe(1);
    expect(minimal.settings.overview_calories).toBe(true);
    expect(minimal.settings.overview_weight_progress).toBe(true);
    expect(minimal.settings.tab_schedule).toBe(false);
    expect(minimal.settings.tab_training).toBe(false);
    expect(minimal.settings.tab_nutrition).toBe(false);
    expect(minimal.settings.tab_motivation).toBe(false);

    const compact = FEATURE_PRESETS.find((p) => p.id === 'compact')!;
    expect(countActiveMainTabs(compact.settings)).toBe(2);
    expect(compact.settings.tab_nutrition).toBe(true);
    expect(compact.settings.nutrition_eaten).toBe(true);
    expect(compact.settings.nutrition_price_optimizer).toBe(false);
  });

  it('bildet jeden Feature-Key genau einmal in den Profil-Gruppen ab', () => {
    const keysInGroups: string[] = [];
    for (const group of FEATURE_SETTING_GROUPS) {
      if (group.masterKey) {
        keysInGroups.push(group.masterKey);
      }
      for (const item of group.items) {
        keysInGroups.push(item.key);
      }
    }

    expect(new Set(keysInGroups).size).toBe(keysInGroups.length);
    expect(keysInGroups.sort()).toEqual([...ALL_FEATURE_KEYS].sort());
  });
});
