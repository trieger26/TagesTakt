import { describe, expect, it } from 'vitest';
import {
  buildWeightTrendSeries,
  calculateAgeYears,
  calculateBmi,
  calculateKatchMcArdleBmr,
  calculateMifflinStJeorBmr,
  calculateNextMilestone,
  calculateNutritionSummary,
  calculateWaterTargetMl,
  calculateWeeklyRealityCheck,
} from '../nutrition';
import type { BodyMeasurement, HealthProfile } from '../../types/health';

const baseProfile: HealthProfile = {
  user_id: 'user-1',
  display_name: 'Timo',
  biological_sex: 'male',
  birth_date: '1991-06-15',
  height_cm: 180,
  start_weight_kg: 92,
  target_weight_kg: 80,
  activity_level: 'sedentary',
  bmr_formula: 'mifflin_st_jeor',
  daily_deficit_kcal: 500,
  protein_g_per_kg: 1.8,
  fat_g_per_kg: 0.85,
  onboarding_completed: true,
};

describe('nutrition engine', () => {
  it('berechnet das Alter exakt anhand des Geburtsdatums', () => {
    expect(calculateAgeYears('1991-06-15', new Date('2026-06-14'))).toBe(34);
    expect(calculateAgeYears('1991-06-15', new Date('2026-06-15'))).toBe(35);
  });

  it('berechnet BMI, Mifflin-St Jeor und Katch-McArdle korrekt', () => {
    expect(calculateBmi(92, 180)).toBe(28.4);
    // 10*92 + 6.25*180 - 5*35 + 5 = 920 + 1125 - 175 + 5 = 1875
    expect(calculateMifflinStJeorBmr(92, 180, 35, 'male')).toBe(1875);
    // 370 + 21.6 * 70 = 1882
    expect(calculateKatchMcArdleBmr(70)).toBe(1882);
  });

  it('berechnet Ruhetag-TDEE, Defizit, Makros und Zielprognose', () => {
    const summary = calculateNutritionSummary(baseProfile, null, new Date('2026-12-05'));
    expect(summary.ageYears).toBe(35);
    expect(summary.bmrKcal).toBe(1875);
    // 1875 * 1.2 = 2250
    expect(summary.restDayTdeeKcal).toBe(2250);
    // 2250 - 500 = 1750
    expect(summary.restDayTargetKcal).toBe(1750);
    expect(summary.safetyFloorApplied).toBe(false);
    // Referenzgewicht = Zielgewicht 80 kg -> Protein 144g, Fett 68g
    expect(summary.macros.referenceWeightKg).toBe(80);
    expect(summary.macros.proteinGrams).toBe(144);
    expect(summary.macros.fatGrams).toBe(68);
    expect(summary.remainingKgToTarget).toBe(12);
    expect(summary.estimatedWeeksToTarget).toBeGreaterThan(20);
  });

  it('wendet die gesundheitliche Sicherheitsuntergrenze bei zu hohem Defizit an', () => {
    const aggressiveProfile: HealthProfile = {
      ...baseProfile,
      start_weight_kg: 72,
      target_weight_kg: 68,
      daily_deficit_kcal: 900,
    };
    const summary = calculateNutritionSummary(aggressiveProfile, null, new Date('2026-12-05'));
    expect(summary.safetyFloorApplied).toBe(true);
    expect(summary.restDayTargetKcal).toBe(1500);
  });

  it('nutzt Katch-McArdle bei vorhandenem KFA und fällt ohne KFA sauber zurück', () => {
    const katchProfile: HealthProfile = { ...baseProfile, bmr_formula: 'katch_mcardle' };
    const withoutFat = calculateNutritionSummary(katchProfile, null, new Date('2026-12-05'));
    expect(withoutFat.usedFormula).toBe('mifflin_st_jeor');
    expect(withoutFat.formulaFallbackToMifflin).toBe(true);

    const measurement: BodyMeasurement = {
      id: 'm1',
      user_id: 'user-1',
      measured_at: '2026-12-05T07:00:00Z',
      source: 'renpho_csv',
      weight_kg: 90,
      bmi: 27.8,
      body_fat_pct: 22,
      fat_free_mass_kg: 70.2,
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
    };
    const withFat = calculateNutritionSummary(katchProfile, measurement, new Date('2026-12-05'));
    expect(withFat.usedFormula).toBe('katch_mcardle');
    expect(withFat.formulaFallbackToMifflin).toBe(false);
    expect(withFat.bmrKcal).toBe(Math.round(370 + 21.6 * 70.2));
  });

  it('glättet tägliche Gewichtsschwankungen über den 7-Tage-Trend', () => {
    const makeM = (day: string, weight: number): BodyMeasurement => ({
      id: day,
      user_id: 'u',
      measured_at: `${day}T07:00:00Z`,
      source: 'manual',
      weight_kg: weight,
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

    const series = buildWeightTrendSeries([
      makeM('2026-12-01', 90.0),
      makeM('2026-12-02', 89.4),
      makeM('2026-12-03', 90.6), // typischer Wasserschwankungs-Ausreißer
    ]);
    expect(series).toHaveLength(3);
    expect(series[2].weightKg).toBe(90.6);
    expect(series[2].trend7dKg).toBe(90.0);
  });

  it('berechnet Wasserziel, 2-kg-Etappen und Wochenfazit korrekt', () => {
    expect(calculateWaterTargetMl(90)).toBe(3150);
    expect(calculateWaterTargetMl(50)).toBe(2000); // Untergrenze
    expect(calculateWaterTargetMl(130)).toBe(3800); // Obergrenze

    const milestone = calculateNextMilestone(95, 92.4, 80, 2);
    expect(milestone?.etappeIndex).toBe(2);
    expect(milestone?.nextWeightKg).toBe(91);
    expect(milestone?.remainingKg).toBe(1.4);

    const check = calculateWeeklyRealityCheck(
      [
        {
          dateKey: '2026-11-21',
          label: '21.11.',
          measuredAt: '2026-11-21T07:00:00Z',
          weightKg: 92.0,
          trend7dKg: 92.0,
          bodyFatPct: null,
          muscleMassKg: null,
        },
        {
          dateKey: '2026-12-05',
          label: '05.12.',
          measuredAt: '2026-12-05T07:00:00Z',
          weightKg: 91.0,
          trend7dKg: 91.0,
          bodyFatPct: null,
          muscleMassKg: null,
        },
      ],
      -0.45,
    );
    expect(check.status).toBe('on_track');
    expect(check.actualWeeklyChangeKg).toBe(-0.5);
  });
});
