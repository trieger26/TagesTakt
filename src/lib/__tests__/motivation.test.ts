import { describe, expect, it } from 'vitest';
import {
  detectPlatform,
  evaluateAchievements,
  extractYouTubeThumbnail,
  normalizeUrl,
} from '../motivation';
import type { BodyMeasurement, HealthProfile, WeightTrendPoint } from '../../types/health';

const profile: HealthProfile = {
  user_id: 'u1',
  display_name: 'Timo',
  biological_sex: 'male',
  birth_date: '1991-06-15',
  height_cm: 180,
  start_weight_kg: 95,
  target_weight_kg: 80,
  activity_level: 'sedentary',
  bmr_formula: 'mifflin_st_jeor',
  daily_deficit_kcal: 500,
  protein_g_per_kg: 1.8,
  fat_g_per_kg: 0.85,
  onboarding_completed: true,
};

describe('motivation engine', () => {
  it('erkennt Plattformen und extrahiert YouTube-Thumbnails zuverlässig', () => {
    expect(detectPlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('youtube');
    expect(detectPlatform('https://instagram.com/example')).toBe('instagram');
    expect(detectPlatform('https://www.tiktok.com/@creator')).toBe('tiktok');
    expect(extractYouTubeThumbnail('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    );
    expect(extractYouTubeThumbnail('https://www.youtube.com/shorts/abc123XYZ00')).toBe(
      'https://img.youtube.com/vi/abc123XYZ00/hqdefault.jpg',
    );
    expect(normalizeUrl('instagram.com/test')).toBe('https://instagram.com/test');
  });

  it('schaltet Dungeon-Achievements anhand echter Fortschritte korrekt frei', () => {
    const measurements: BodyMeasurement[] = [
      {
        id: 'm1',
        user_id: 'u1',
        measured_at: '2026-12-05T07:00:00Z',
        source: 'voice',
        weight_kg: 89.5, // -5.5 kg -> 1kg, 2.5kg, 5kg und 25% (> 3.75kg) erreicht!
        bmi: null,
        body_fat_pct: null,
        fat_free_mass_kg: null,
        subcutaneous_fat_pct: null,
        visceral_fat: null,
        body_water_pct: null,
        skeletal_muscle_pct: null,
        muscle_mass_kg: null,
        bone_mass_kg: null,
        protein_pct: null,
        bmr_kcal: null,
        metabolic_age: null,
        notes: null,
        raw_data: null,
      },
    ];

    const trend: WeightTrendPoint[] = [
      {
        dateKey: '2026-12-04',
        label: '04.12.',
        measuredAt: '2026-12-04T07:00:00Z',
        weightKg: 90.0,
        trend7dKg: 90.2,
        bodyFatPct: null,
        muscleMassKg: null,
      },
      {
        dateKey: '2026-12-05',
        label: '05.12.',
        measuredAt: '2026-12-05T07:00:00Z',
        weightKg: 90.4, // höher als Trend
        trend7dKg: 90.0, // Trend trotzdem gefallen!
        bodyFatPct: null,
        muscleMassKg: null,
      },
    ];

    const items = evaluateAchievements(profile, measurements, trend, [], []);
    const byId = new Map(items.map((a) => [a.id, a]));

    expect(byId.get('dungeon_entry')?.unlocked).toBe(true);
    expect(byId.get('voice_commander')?.unlocked).toBe(true);
    expect(byId.get('lost_1kg')?.unlocked).toBe(true);
    expect(byId.get('lost_5kg')?.unlocked).toBe(true);
    expect(byId.get('quarter_way')?.unlocked).toBe(true);
    expect(byId.get('water_troll_immune')?.unlocked).toBe(true);
    expect(byId.get('halfway_hero')?.unlocked).toBe(false);
    expect(byId.get('evidence_a')?.unlocked).toBe(false);
  });
});
