import type {
  ActivityLevel,
  BiologicalSex,
  BmrFormula,
  BodyMeasurement,
  HealthProfile,
  MacroTargets,
  NextMilestoneInfo,
  NutritionSummary,
  WeeklyRealityCheck,
  WeightTrendPoint,
} from '../types/health';

export const ACTIVITY_LEVEL_META: Record<
  ActivityLevel,
  { label: string; shortLabel: string; description: string; pal: number }
> = {
  sedentary: {
    label: 'Überwiegend sitzend (Büro / Homeoffice)',
    shortLabel: 'Sitzend',
    description: 'Wenig Alltagsbewegung, unter ca. 5.000 Schritte/Tag (Sport wird separat dynamisch addiert).',
    pal: 1.2,
  },
  lightly_active: {
    label: 'Leicht aktiv im Alltag',
    shortLabel: 'Leicht aktiv',
    description: 'Gemischter Alltag mit Stehen & Gehen, ca. 5.000–8.000 Schritte/Tag (ohne Sport).',
    pal: 1.35,
  },
  moderately_active: {
    label: 'Aktiv im Alltag / Beruf',
    shortLabel: 'Aktiv',
    description: 'Viel Bewegung auf den Beinen (z. B. Handwerk, Pflege), ca. 8.000–12.000 Schritte/Tag.',
    pal: 1.5,
  },
  very_active: {
    label: 'Körperlich sehr fordernder Alltag',
    shortLabel: 'Sehr aktiv',
    description: 'Dauerhaft hohe körperliche Alltagsbelastung, über 12.000 Schritte/Tag.',
    pal: 1.65,
  },
};

export const DEFICIT_PRESETS = [
  {
    id: 'gentle',
    label: 'Sanft & sehr gut durchhaltbar',
    deficitKcal: 300,
    hint: 'ca. 0,25–0,3 kg/Woche',
  },
  {
    id: 'moderate',
    label: 'Moderat (wissenschaftlicher Standard)',
    deficitKcal: 500,
    hint: 'ca. 0,45 kg/Woche',
  },
  {
    id: 'ambitious',
    label: 'Ambitioniert',
    deficitKcal: 700,
    hint: 'ca. 0,6–0,65 kg/Woche',
  },
  {
    id: 'maintain',
    label: 'Gewicht halten',
    deficitKcal: 0,
    hint: 'Erhaltungskalorien',
  },
] as const;

const KCAL_PER_KG_FAT = 7700;

export function calculateAgeYears(birthDateIso: string, referenceDate: Date = new Date()): number {
  const parts = birthDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return 30;
  }
  const [year, month, day] = parts;
  let age = referenceDate.getFullYear() - year;
  const monthDiff = referenceDate.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < day)) {
    age -= 1;
  }
  return Math.max(14, Math.min(110, age));
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  if (heightM <= 0) return 0;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function getBmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Untergewicht';
  if (bmi < 25) return 'Normalgewicht';
  if (bmi < 30) return 'Übergewicht';
  if (bmi < 35) return 'Adipositas Grad I';
  if (bmi < 40) return 'Adipositas Grad II';
  return 'Adipositas Grad III';
}

export function calculateMifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  sex: BiologicalSex,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

export function calculateKatchMcArdleBmr(leanBodyMassKg: number): number {
  return Math.round(370 + 21.6 * leanBodyMassKg);
}

export function getSafetyFloorKcal(sex: BiologicalSex): number {
  return sex === 'male' ? 1500 : 1200;
}

export function calculateMacros(
  targetKcal: number,
  currentWeightKg: number,
  targetWeightKg: number,
  proteinGPerKg: number,
  fatGPerKg: number,
): MacroTargets {
  // Beim Abnehmen orientieren sich Protein- und Fettziele am Zielgewicht (verhindert unnötig hohe Werte bei höherem Ausgangsgewicht).
  const referenceWeightKg =
    targetWeightKg > 0 && targetWeightKg < currentWeightKg
      ? targetWeightKg
      : currentWeightKg;

  let proteinGrams = Math.round(referenceWeightKg * proteinGPerKg);
  let fatGrams = Math.max(40, Math.round(referenceWeightKg * fatGPerKg));

  let proteinKcal = proteinGrams * 4;
  let fatKcal = fatGrams * 9;

  // Mindest-Kohlenhydrate für Alltag & kognitive Leistungsfähigkeit sicherstellen
  const minCarbKcal = 200; // 50 g
  if (proteinKcal + fatKcal + minCarbKcal > targetKcal) {
    const availableForProteinAndFat = Math.max(400, targetKcal - minCarbKcal);
    const ratio = availableForProteinAndFat / (proteinKcal + fatKcal);
    proteinGrams = Math.max(60, Math.round(proteinGrams * ratio));
    fatGrams = Math.max(35, Math.round(fatGrams * ratio));
    proteinKcal = proteinGrams * 4;
    fatKcal = fatGrams * 9;
  }

  const remainingKcal = Math.max(0, targetKcal - proteinKcal - fatKcal);
  const carbsGrams = Math.round(remainingKcal / 4);
  const carbsKcal = carbsGrams * 4;

  return {
    proteinGrams,
    proteinKcal,
    fatGrams,
    fatKcal,
    carbsGrams,
    carbsKcal,
    referenceWeightKg: Number(referenceWeightKg.toFixed(1)),
  };
}

export function calculateNutritionSummary(
  profile: HealthProfile,
  latestMeasurement?: BodyMeasurement | null,
  referenceDate: Date = new Date(),
): NutritionSummary {
  const ageYears = calculateAgeYears(profile.birth_date, referenceDate);
  const currentWeightKg = latestMeasurement?.weight_kg ?? profile.start_weight_kg;
  const bmi = calculateBmi(currentWeightKg, profile.height_cm);
  const bmiCategory = getBmiCategory(bmi);

  let usedFormula: BmrFormula = profile.bmr_formula;
  let formulaFallbackToMifflin = false;
  let bmrKcal: number;

  if (profile.bmr_formula === 'katch_mcardle') {
    const leanMass =
      latestMeasurement?.fat_free_mass_kg ??
      (latestMeasurement?.body_fat_pct != null
        ? currentWeightKg * (1 - latestMeasurement.body_fat_pct / 100)
        : null);

    if (leanMass != null && leanMass > 25 && leanMass < currentWeightKg) {
      bmrKcal = calculateKatchMcArdleBmr(leanMass);
    } else {
      usedFormula = 'mifflin_st_jeor';
      formulaFallbackToMifflin = true;
      bmrKcal = calculateMifflinStJeorBmr(
        currentWeightKg,
        profile.height_cm,
        ageYears,
        profile.biological_sex,
      );
    }
  } else {
    bmrKcal = calculateMifflinStJeorBmr(
      currentWeightKg,
      profile.height_cm,
      ageYears,
      profile.biological_sex,
    );
  }

  const palFactor = ACTIVITY_LEVEL_META[profile.activity_level]?.pal ?? 1.2;
  const restDayTdeeKcal = Math.round(bmrKcal * palFactor);

  const safetyFloorKcal = getSafetyFloorKcal(profile.biological_sex);
  const rawTarget = restDayTdeeKcal - profile.daily_deficit_kcal;
  const safetyFloorApplied = profile.daily_deficit_kcal > 0 && rawTarget < safetyFloorKcal;
  const restDayTargetKcal = Math.round(
    safetyFloorApplied ? Math.min(restDayTdeeKcal, safetyFloorKcal) : Math.max(safetyFloorKcal, rawTarget),
  );
  const effectiveDeficitKcal = restDayTdeeKcal - restDayTargetKcal;

  const macros = calculateMacros(
    restDayTargetKcal,
    currentWeightKg,
    profile.target_weight_kg,
    profile.protein_g_per_kg,
    profile.fat_g_per_kg,
  );

  const remainingKgToTarget = Number((currentWeightKg - profile.target_weight_kg).toFixed(1));
  const expectedWeeklyChangeKg = Number(((-effectiveDeficitKcal * 7) / KCAL_PER_KG_FAT).toFixed(2));

  let estimatedWeeksToTarget: number | null = null;
  let estimatedTargetDate: string | null = null;

  if (remainingKgToTarget > 0.1 && expectedWeeklyChangeKg < -0.05) {
    const weeks = remainingKgToTarget / Math.abs(expectedWeeklyChangeKg);
    estimatedWeeksToTarget = Math.ceil(weeks);
    const targetDate = new Date(referenceDate.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
    estimatedTargetDate = targetDate.toISOString().slice(0, 10);
  }

  return {
    ageYears,
    currentWeightKg: Number(currentWeightKg.toFixed(1)),
    bmi,
    bmiCategory,
    bmrKcal,
    usedFormula,
    formulaFallbackToMifflin,
    palFactor,
    restDayTdeeKcal,
    requestedDeficitKcal: profile.daily_deficit_kcal,
    effectiveDeficitKcal,
    restDayTargetKcal,
    safetyFloorKcal,
    safetyFloorApplied,
    macros,
    remainingKgToTarget,
    expectedWeeklyChangeKg,
    estimatedWeeksToTarget,
    estimatedTargetDate,
  };
}

/**
 * Gruppiert Messungen pro Kalendertag (Tagesdurchschnitt bei Mehrfachmessungen)
 * und berechnet für jeden Tag einen echten 7-Tage-Trend (gleitender Durchschnitt der letzten 7 Kalendertage).
 */
export function buildWeightTrendSeries(measurements: BodyMeasurement[]): WeightTrendPoint[] {
  if (measurements.length === 0) return [];

  const sorted = [...measurements].sort(
    (a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime(),
  );

  interface DailyBucket {
    dateKey: string;
    measuredAt: string;
    weights: number[];
    bodyFats: number[];
    muscleMasses: number[];
  }

  const dailyMap = new Map<string, DailyBucket>();

  for (const m of sorted) {
    const dateKey = m.measured_at.slice(0, 10);
    let bucket = dailyMap.get(dateKey);
    if (!bucket) {
      bucket = {
        dateKey,
        measuredAt: m.measured_at,
        weights: [],
        bodyFats: [],
        muscleMasses: [],
      };
      dailyMap.set(dateKey, bucket);
    }
    bucket.measuredAt = m.measured_at;
    bucket.weights.push(m.weight_kg);
    if (m.body_fat_pct != null) bucket.bodyFats.push(m.body_fat_pct);
    if (m.muscle_mass_kg != null) bucket.muscleMasses.push(m.muscle_mass_kg);
  }

  const dailyPoints = Array.from(dailyMap.values()).map((bucket) => {
    const avgWeight = bucket.weights.reduce((s, v) => s + v, 0) / bucket.weights.length;
    const avgFat =
      bucket.bodyFats.length > 0
        ? Number((bucket.bodyFats.reduce((s, v) => s + v, 0) / bucket.bodyFats.length).toFixed(1))
        : null;
    const avgMuscle =
      bucket.muscleMasses.length > 0
        ? Number((bucket.muscleMasses.reduce((s, v) => s + v, 0) / bucket.muscleMasses.length).toFixed(1))
        : null;

    const [, month, day] = bucket.dateKey.split('-');
    return {
      dateKey: bucket.dateKey,
      label: `${day}.${month}.`,
      measuredAt: bucket.measuredAt,
      timestamp: new Date(`${bucket.dateKey}T12:00:00Z`).getTime(),
      weightKg: Number(avgWeight.toFixed(2)),
      bodyFatPct: avgFat,
      muscleMassKg: avgMuscle,
    };
  });

  const SEVEN_DAYS_MS = 6 * 24 * 60 * 60 * 1000;

  return dailyPoints.map((point, index) => {
    let sum = 0;
    let count = 0;
    for (let j = index; j >= 0; j--) {
      if (point.timestamp - dailyPoints[j].timestamp <= SEVEN_DAYS_MS) {
        sum += dailyPoints[j].weightKg;
        count += 1;
      } else {
        break;
      }
    }
    const trend7dKg = Number((sum / Math.max(1, count)).toFixed(2));
    return {
      dateKey: point.dateKey,
      label: point.label,
      measuredAt: point.measuredAt,
      weightKg: Number(point.weightKg.toFixed(1)),
      trend7dKg: Number(trend7dKg.toFixed(1)),
      bodyFatPct: point.bodyFatPct,
      muscleMassKg: point.muscleMassKg,
    };
  });
}

export interface DynamicDayNutrition {
  sportCaloriesKcal: number;
  dynamicTdeeKcal: number;
  dynamicTargetKcal: number;
  macros: MacroTargets;
}

/**
 * Addiert den Netto-Sportverbrauch des Tages dynamisch auf das Ruhetag-Kalorienziel
 * und passt die Makronährstoffe (primär Kohlenhydrate bei stabilem Protein-Schutz) an.
 */
export function calculateDynamicDayNutrition(
  summary: NutritionSummary,
  profile: HealthProfile,
  sportCaloriesKcal: number,
): DynamicDayNutrition {
  const bonus = Math.max(0, Math.round(sportCaloriesKcal));
  const dynamicTdeeKcal = summary.restDayTdeeKcal + bonus;
  const dynamicTargetKcal = summary.restDayTargetKcal + bonus;
  const macros = calculateMacros(
    dynamicTargetKcal,
    summary.currentWeightKg,
    profile.target_weight_kg,
    profile.protein_g_per_kg,
    profile.fat_g_per_kg,
  );

  return {
    sportCaloriesKcal: bonus,
    dynamicTdeeKcal,
    dynamicTargetKcal,
    macros,
  };
}

/**
 * Empfohlene tägliche Flüssigkeitsmenge (~35 ml pro kg Körpergewicht,
 * praxisnah begrenzt zwischen 2.000 ml und 3.800 ml, gerundet auf 50 ml).
 */
export function calculateWaterTargetMl(weightKg: number): number {
  const raw = Math.max(2000, Math.min(3800, weightKg * 35));
  return Math.round(raw / 50) * 50;
}

/**
 * Berechnet die nächste greifbare 2-kg-Zwischenetappe auf dem Weg zum Zielgewicht.
 */
export function calculateNextMilestone(
  startWeightKg: number,
  currentWeightKg: number,
  targetWeightKg: number,
  stepKg = 2,
): NextMilestoneInfo | null {
  if (currentWeightKg <= targetWeightKg + 0.05 || startWeightKg <= targetWeightKg + 0.1) {
    return null;
  }

  const lostSoFar = Math.max(0, startWeightKg - currentWeightKg);
  const completedSteps = Math.floor(lostSoFar / stepKg);
  const etappeStartKg = Number((startWeightKg - completedSteps * stepKg).toFixed(1));
  const nextWeightKg = Number(
    Math.max(targetWeightKg, startWeightKg - (completedSteps + 1) * stepKg).toFixed(1),
  );
  const etappeSpan = Math.max(0.1, etappeStartKg - nextWeightKg);
  const remainingKg = Number(Math.max(0, currentWeightKg - nextWeightKg).toFixed(1));
  const etappeProgressPct = Math.max(
    0,
    Math.min(100, Math.round(((etappeStartKg - currentWeightKg) / etappeSpan) * 100)),
  );

  return {
    etappeIndex: completedSteps + 1,
    nextWeightKg,
    remainingKg,
    etappeProgressPct,
  };
}

/**
 * Vergleicht den realen 7-Tage-Trend der letzten 7–28 Tage mit dem theoretischen Formel-Plan.
 */
export function calculateWeeklyRealityCheck(
  trendSeries: WeightTrendPoint[],
  expectedWeeklyChangeKg: number,
): WeeklyRealityCheck {
  if (trendSeries.length < 2) {
    return {
      status: 'need_more_data',
      actualWeeklyChangeKg: null,
      daysSpan: 0,
      summaryText: 'Wochen-Fazit erscheint automatisch ab ca. 7 Tagen Messverlauf.',
    };
  }

  const latest = trendSeries[trendSeries.length - 1];
  const latestMs = new Date(`${latest.dateKey}T12:00:00Z`).getTime();

  // Suche Referenzpunkt möglichst zwischen 7 und 28 Tagen zurück
  let reference = trendSeries[0];
  for (let i = trendSeries.length - 2; i >= 0; i--) {
    const candidateMs = new Date(`${trendSeries[i].dateKey}T12:00:00Z`).getTime();
    const diffDays = (latestMs - candidateMs) / (24 * 60 * 60 * 1000);
    if (diffDays <= 28) {
      reference = trendSeries[i];
    } else {
      break;
    }
  }

  const refMs = new Date(`${reference.dateKey}T12:00:00Z`).getTime();
  const daysSpan = Math.round((latestMs - refMs) / (24 * 60 * 60 * 1000));

  if (daysSpan < 6) {
    return {
      status: 'need_more_data',
      actualWeeklyChangeKg: null,
      daysSpan,
      summaryText: `Noch ${Math.max(1, 7 - daysSpan)} Tag(e) bis zum ersten automatischen Wochen-Fazit.`,
    };
  }

  const deltaKg = latest.trend7dKg - reference.trend7dKg;
  const actualWeeklyChangeKg = Number(((deltaKg / daysSpan) * 7).toFixed(2));

  if (expectedWeeklyChangeKg < -0.05) {
    if (actualWeeklyChangeKg <= expectedWeeklyChangeKg * 1.35 && actualWeeklyChangeKg < -0.75) {
      return {
        status: 'faster',
        actualWeeklyChangeKg,
        daysSpan,
        summaryText: `Wochen-Fazit: ${actualWeeklyChangeKg.toFixed(2)} kg/Woche (flotter als Plan – achte auf genug Protein & Energie).`,
      };
    }
    if (actualWeeklyChangeKg <= -0.15) {
      return {
        status: 'on_track',
        actualWeeklyChangeKg,
        daysSpan,
        summaryText: `Wochen-Fazit: ${actualWeeklyChangeKg.toFixed(2)} kg/Woche (Plan: ${expectedWeeklyChangeKg.toFixed(2)} kg) – voll im gesunden Korridor!`,
      };
    }
    return {
      status: 'plateau',
      actualWeeklyChangeKg,
      daysSpan,
      summaryText: `Wochen-Fazit: ${actualWeeklyChangeKg >= 0 ? '+' : ''}${actualWeeklyChangeKg.toFixed(2)} kg/Woche (über ${daysSpan} T.) – Trend stagniert leicht; entspannt beobachten oder Defizit prüfen.`,
    };
  }

  return {
    status: 'on_track',
    actualWeeklyChangeKg,
    daysSpan,
    summaryText: `Wochen-Fazit: ${actualWeeklyChangeKg >= 0 ? '+' : ''}${actualWeeklyChangeKg.toFixed(2)} kg/Woche über die letzten ${daysSpan} Tage.`,
  };
}
