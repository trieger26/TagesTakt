import { describe, expect, it } from 'vitest';
import { THEME_LIST, getThemeConfig, getThemeRankLabel } from '../themes';
import { calculateActivityStreak, evaluateAchievements } from '../motivation';
import type { BodyMeasurement, DailyCheckin, HealthProfile } from '../../types/health';

const sampleProfile: HealthProfile = {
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
  motivation_theme: 'solo_leveling',
  onboarding_completed: true,
};

describe('themes & streak', () => {
  it('stellt alle 5 Motivations-Welten vollständig mit eigenen Rängen bereit', () => {
    expect(THEME_LIST).toHaveLength(5);
    expect(getThemeRankLabel('solo_leveling', 0, 17)).toContain('E-Rang');
    expect(getThemeRankLabel('solo_leveling', 17, 17)).toContain('Schattenmonarch');
    expect(getThemeRankLabel('demon_slayer', 17, 17)).toContain('Hashira');
    expect(getThemeRankLabel('the_division', 0, 17)).toContain('SHD');
    expect(getThemeConfig('calm_science').name).toBe('Klar & Ruhig');
  });

  it('passt Achievement-Titel und Ansagen an das aktive Theme an', () => {
    const solo = evaluateAchievements(sampleProfile, [], [], [], [], null, 2500, 'solo_leveling');
    const division = evaluateAchievements(sampleProfile, [], [], [], [], null, 2500, 'the_division');
    expect(solo[0].title).toContain('Erwachen');
    expect(division[0].title).toContain('SHD-Uplink');
    expect(solo[0].title).not.toBe(division[0].title);
  });

  it('berechnet den Aktivitäts-Streak über Messungen und heutiges Check-in', () => {
    const makeM = (day: string): BodyMeasurement => ({
      id: day,
      user_id: 'u1',
      measured_at: `${day}T08:00:00Z`,
      source: 'manual',
      weight_kg: 90,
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
    });

    const todayCheckin: DailyCheckin = {
      user_id: 'u1',
      checkin_date: '2026-12-06',
      water_ml: 500,
      sleep_quality: null,
      mood_level: null,
    };

    const streak = calculateActivityStreak(
      [makeM('2026-12-04'), makeM('2026-12-05')],
      todayCheckin,
      new Date('2026-12-06T12:00:00'),
    );
    expect(streak).toBe(3);
  });

  it('berücksichtigt Routinen-Abschlüsse im Aktivitäts-Streak und schaltet Phase-2-Achievements frei', () => {
    const streak = calculateActivityStreak(
      [],
      null,
      new Date('2026-12-06T12:00:00'),
      [
        { id: 'c1', user_id: 'u1', routine_id: 'r1', completed_date: '2026-12-05' },
        { id: 'c2', user_id: 'u1', routine_id: 'r1', completed_date: '2026-12-06' },
      ],
    );
    expect(streak).toBe(2);

    const achievements = evaluateAchievements(
      sampleProfile,
      [],
      [],
      [],
      [],
      null,
      2500,
      'solo_leveling',
      {
        routineCompletions: [
          { id: 'c1', user_id: 'u1', routine_id: 'r1', completed_date: '2026-12-06' },
        ],
        maxRoutineStreak: 7,
      },
    );
    const routineBuilder = achievements.find((a) => a.id === 'routine_builder');
    const routineStreak7 = achievements.find((a) => a.id === 'routine_streak_7');
    expect(routineBuilder?.unlocked).toBe(true);
    expect(routineStreak7?.unlocked).toBe(true);
    expect(routineBuilder?.title).toContain('Daily Quest');
  });
});
