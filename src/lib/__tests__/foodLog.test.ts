import { describe, expect, it } from 'vitest';
import {
  parseGeminiMealPhotoJson,
  parseVoiceFoodLog,
  summarizeFoodLogDay,
} from '../foodLog';
import type { DynamicDayNutrition } from '../nutrition';
import type { FoodLogEntry } from '../../types/nutritionPlanner';

const SAMPLE_TARGET: DynamicDayNutrition = {
  sportCaloriesKcal: 300,
  dynamicTdeeKcal: 2900,
  dynamicTargetKcal: 2400,
  macros: {
    proteinGrams: 160,
    proteinKcal: 640,
    fatGrams: 70,
    fatKcal: 630,
    carbsGrams: 283,
    carbsKcal: 1130,
    referenceWeightKg: 85,
  },
};

function makeEntry(partial: Partial<FoodLogEntry>): FoodLogEntry {
  return {
    id: partial.id ?? 'e-1',
    user_id: 'u-1',
    log_date: '2026-12-06',
    meal_slot: partial.meal_slot ?? 'lunch',
    title: partial.title ?? 'Testgericht',
    servings: partial.servings ?? 1,
    calories_kcal: partial.calories_kcal ?? 500,
    protein_g: partial.protein_g ?? 30,
    carbs_g: partial.carbs_g ?? 50,
    fat_g: partial.fat_g ?? 15,
    source: partial.source ?? 'manual',
    occasion: partial.occasion ?? 'regular',
    meal_plan_entry_id: partial.meal_plan_entry_id ?? null,
    recipe_id: partial.recipe_id ?? null,
    image_path: partial.image_path ?? null,
    notes: partial.notes ?? null,
    logged_at: '2026-12-06T12:00:00Z',
  };
}

describe('summarizeFoodLogDay', () => {
  it('berechnet Kalorien-Countdown und Makros inklusive Portionen korrekt', () => {
    const entries: FoodLogEntry[] = [
      makeEntry({
        id: 'e-1',
        title: 'Chili con Carne',
        servings: 1.5,
        calories_kcal: 520,
        protein_g: 42,
        carbs_g: 38,
        fat_g: 18,
        source: 'planned',
        meal_plan_entry_id: 'mp-1',
      }),
      makeEntry({
        id: 'e-2',
        title: 'Stück Käsekuchen',
        servings: 1,
        calories_kcal: 360,
        protein_g: 8,
        carbs_g: 36,
        fat_g: 20,
        source: 'voice',
        occasion: 'invitation',
      }),
    ];

    const sum = summarizeFoodLogDay(entries, SAMPLE_TARGET);
    expect(sum.eatenCaloriesKcal).toBe(1140);
    expect(sum.remainingCaloriesKcal).toBe(1260);
    expect(sum.eatenProteinG).toBe(71);
    expect(sum.remainingProteinG).toBe(89);
    expect(sum.plannedEntryCount).toBe(1);
    expect(sum.spontaneousEntryCount).toBe(1);
  });

  it('zeigt negative Restkalorien wenn das Tagesziel überschritten wurde', () => {
    const entries = [makeEntry({ calories_kcal: 2650, protein_g: 120 })];
    const sum = summarizeFoodLogDay(entries, SAMPLE_TARGET);
    expect(sum.remainingCaloriesKcal).toBe(-250);
  });
});

describe('parseVoiceFoodLog', () => {
  it('erkennt Geburtstagskuchen + Cappuccino beim Kollegen als Einladung mit kombinierten Kalorien', () => {
    const parsed = parseVoiceFoodLog(
      'Gerade ein Stück Käsekuchen und einen Cappuccino beim Kollegen zum Geburtstag gegessen',
    );
    expect(parsed.occasion).toBe('invitation');
    expect(parsed.matchedItems).toEqual(['Käsekuchen', 'Cappuccino']);
    expect(parsed.title).toBe('Käsekuchen & Cappuccino');
    expect(parsed.caloriesKcal).toBe(455);
    expect(parsed.proteinG).toBe(13);
  });

  it('skaliert Gramm-Angaben und erkennt mehrere gesunde Zutaten', () => {
    const parsed = parseVoiceFoodLog('200 Gramm Magerquark mit einer Banane zum Frühstück');
    expect(parsed.mealSlot).toBe('breakfast');
    expect(parsed.matchedItems).toEqual(['200 g Magerquark', 'Banane']);
    expect(parsed.caloriesKcal).toBe(241); // 136 + 105
    expect(parsed.proteinG).toBeCloseTo(25.3, 1);
  });

  it('erkennt Heißhunger / Verlockung sowie explizite Kalorienangaben', () => {
    const parsed = parseVoiceFoodLog(
      'Hatte tierischen Heißhunger und konnte der Verlockung nicht widerstehen, ein Schokoriegel 260 kcal',
    );
    expect(parsed.occasion).toBe('craving');
    expect(parsed.caloriesKcal).toBe(260);
    expect(parsed.title).toContain('Schokoriegel');
  });

  it('erkennt halbe Pizza bei Freunden realistisch', () => {
    const parsed = parseVoiceFoodLog('Halbe Pizza bei Freunden zum Abendessen');
    expect(parsed.occasion).toBe('invitation');
    expect(parsed.mealSlot).toBe('dinner');
    expect(parsed.caloriesKcal).toBe(410);
    expect(parsed.title).toBe('½ Pizza');
  });
});

describe('parseGeminiMealPhotoJson', () => {
  it('parst sauberes Gemini-JSON auch innerhalb von Markdown-Codefences', () => {
    const raw = `\`\`\`json
    {
      "title": "Käsekuchen mit Cappuccino",
      "estimated_portion": "1 Stück (140 g) + 1 Tasse",
      "calories_kcal": 455,
      "protein_g": 13.2,
      "carbs_g": 43.4,
      "fat_g": 24.8,
      "meal_slot": "snack",
      "confidence": "high",
      "notes": "Klassischer gebackener Käsekuchen mit Milchschaum."
    }
    \`\`\``;
    const result = parseGeminiMealPhotoJson(raw);
    expect(result.title).toBe('Käsekuchen mit Cappuccino');
    expect(result.caloriesKcal).toBe(455);
    expect(result.proteinG).toBe(13.2);
    expect(result.mealSlot).toBe('snack');
    expect(result.confidence).toBe('high');
  });

  it('fängt ungültige Slots und Extremwerte sicher ab', () => {
    const result = parseGeminiMealPhotoJson(
      JSON.stringify({
        title: 'Teller Pasta',
        calories_kcal: 99999,
        protein_g: -5,
        meal_slot: 'unknown_slot',
        confidence: 'super',
      }),
    );
    expect(result.caloriesKcal).toBe(5000);
    expect(result.proteinG).toBe(0);
    expect(result.mealSlot).toBe('snack');
    expect(result.confidence).toBe('medium');
  });
});
