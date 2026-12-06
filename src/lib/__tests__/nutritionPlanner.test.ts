import { describe, expect, it } from 'vitest';
import {
  buildShoppingItemsFromMealPlan,
  optimizeSupermarketSplits,
  summarizeDayMealNutrition,
} from '../nutritionPlanner';
import { rankFoodTrendsForUser } from '../foodTrends';
import type {
  MealPlanEntry,
  NutritionPreferences,
  Recipe,
  ShoppingListItem,
  StoreWeeklyDeal,
} from '../../types/nutritionPlanner';

const SAMPLE_RECIPES: Recipe[] = [
  {
    id: 'r1',
    user_id: 'u1',
    title: 'Skyr-Bowl',
    description: null,
    category: 'breakfast',
    servings: 1,
    prep_minutes: 5,
    calories_kcal: 400,
    protein_g: 35,
    carbs_g: 42,
    fat_g: 8,
    ingredients: [
      { id: 'i1', name: 'Skyr natur', amount: 250, unit: 'g', store: 'Lidl' },
      { id: 'i2', name: 'Haferflocken', amount: 50, unit: 'g', store: 'Aldi' },
    ],
    instructions: null,
    image_path: null,
    rating: 'favorite',
    taste_notes: null,
    rated_at: null,
    source_trend_id: null,
    is_guilty_pleasure: false,
  },
  {
    id: 'r2',
    user_id: 'u1',
    title: 'Hähnchen-Reis-Pfanne',
    description: null,
    category: 'main',
    servings: 2,
    prep_minutes: 20,
    calories_kcal: 550,
    protein_g: 50,
    carbs_g: 55,
    fat_g: 12,
    ingredients: [
      { id: 'i3', name: 'Hähnchenbrustfilet', amount: 400, unit: 'g', store: 'Lidl' },
      { id: 'i4', name: 'Skyr natur', amount: 500, unit: 'g', store: 'Lidl' },
      { id: 'i5', name: 'Brokkoli', amount: 300, unit: 'g', store: 'Penny' },
    ],
    instructions: null,
    image_path: null,
    rating: 'good',
    taste_notes: null,
    rated_at: null,
    source_trend_id: null,
    is_guilty_pleasure: false,
  },
];

describe('nutritionPlanner', () => {
  it('summiert Tages-Kalorien und Makros mit Portionsskalierung korrekt', () => {
    const entries: MealPlanEntry[] = [
      {
        id: 'm1',
        user_id: 'u1',
        plan_date: '2026-12-06',
        meal_slot: 'breakfast',
        recipe_id: 'r1',
        title: 'Skyr-Bowl',
        servings: 1.5,
        calories_kcal: 400,
        protein_g: 35,
        carbs_g: 42,
        fat_g: 8,
        is_consumed: true,
        is_guilty_pleasure: false,
        notes: null,
      },
      {
        id: 'm2',
        user_id: 'u1',
        plan_date: '2026-12-06',
        meal_slot: 'lunch',
        recipe_id: 'r2',
        title: 'Hähnchen-Reis-Pfanne',
        servings: 1,
        calories_kcal: 550,
        protein_g: 50,
        carbs_g: 55,
        fat_g: 12,
        is_consumed: false,
        is_guilty_pleasure: false,
        notes: null,
      },
    ];

    const totals = summarizeDayMealNutrition(entries);
    expect(totals.caloriesKcal).toBe(1150);
    expect(totals.proteinG).toBe(102.5);
    expect(totals.carbsG).toBe(118);
    expect(totals.fatG).toBe(24);
    expect(totals.mealCount).toBe(2);
    expect(totals.consumedCount).toBe(1);
  });

  it('aggregiert Zutaten aus dem Wochenplan und rechnet Einheiten sauber zusammen', () => {
    const entries: MealPlanEntry[] = [
      {
        id: 'm1',
        user_id: 'u1',
        plan_date: '2026-12-06',
        meal_slot: 'breakfast',
        recipe_id: 'r1',
        title: 'Skyr-Bowl',
        servings: 2, // 2 × 250g = 500g Skyr natur (Lidl)
        calories_kcal: 400,
        protein_g: 35,
        carbs_g: 42,
        fat_g: 8,
        is_consumed: false,
        is_guilty_pleasure: false,
        notes: null,
      },
      {
        id: 'm2',
        user_id: 'u1',
        plan_date: '2026-12-06',
        meal_slot: 'lunch',
        recipe_id: 'r2',
        title: 'Hähnchen-Reis-Pfanne',
        servings: 2, // 2/2 × 500g = 500g Skyr natur (Lidl) -> gesamt 1000g = 1 kg
        calories_kcal: 550,
        protein_g: 50,
        carbs_g: 55,
        fat_g: 12,
        is_consumed: false,
        is_guilty_pleasure: false,
        notes: null,
      },
    ];

    const items = buildShoppingItemsFromMealPlan(entries, SAMPLE_RECIPES, '2026-11-30');
    const skyr = items.find((i) => i.name === 'Skyr natur');
    expect(skyr).toBeDefined();
    expect(skyr?.amount).toBe(1);
    expect(skyr?.unit).toBe('kg');
    expect(skyr?.store).toBe('Lidl');
    expect(skyr?.recipe_titles).toContain('Skyr-Bowl');
    expect(skyr?.recipe_titles).toContain('Hähnchen-Reis-Pfanne');
  });

  it('berechnet optimale 1-, 2-, 3- und 4-Supermarkt-Aufteilungen inkl. Wochen-Angeboten', () => {
    const openItems: ShoppingListItem[] = [
      {
        id: 's1',
        user_id: 'u1',
        name: 'Hähnchenbrustfilet',
        amount: 400,
        unit: 'g',
        store: 'Rewe',
        estimated_price_eur: null,
        is_checked: false,
        source_week_start: null,
        recipe_titles: [],
      },
      {
        id: 's2',
        user_id: 'u1',
        name: 'Skyr natur',
        amount: 500,
        unit: 'g',
        store: 'Rewe',
        estimated_price_eur: null,
        is_checked: false,
        source_week_start: null,
        recipe_titles: [],
      },
      {
        id: 's3',
        user_id: 'u1',
        name: 'Brokkoli',
        amount: 500,
        unit: 'g',
        store: 'Rewe',
        estimated_price_eur: null,
        is_checked: false,
        source_week_start: null,
        recipe_titles: [],
      },
    ];

    const deals: StoreWeeklyDeal[] = [
      {
        id: 'd1',
        user_id: 'u1',
        store: 'Lidl',
        item_name: 'Hähnchenbrustfilet',
        price_eur: 2.99,
        regular_price_eur: 4.49,
        unit_label: '400 g',
        valid_until: null,
      },
      {
        id: 'd2',
        user_id: 'u1',
        store: 'Penny',
        item_name: 'Brokkoli',
        price_eur: 0.79,
        regular_price_eur: 1.49,
        unit_label: '500 g',
        valid_until: null,
      },
      {
        id: 'd3',
        user_id: 'u1',
        store: 'Aldi',
        item_name: 'Skyr',
        price_eur: 0.89,
        regular_price_eur: 1.49,
        unit_label: '500 g',
        valid_until: null,
      },
    ];

    const options = optimizeSupermarketSplits(
      openItems,
      ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      deals,
    );

    expect(options).toHaveLength(4);
    expect(options[0].storeCount).toBe(1);
    expect(options[2].storeCount).toBe(3);
    // 3 Märkte (Lidl + Penny + Aldi) treffen alle 3 Angebote: 2.99 + 0.79 + 0.89 = 4.67 €
    expect(options[2].totalPriceEur).toBe(4.67);
    expect(options[2].dealHitsCount).toBe(3);
    expect(options[2].savingsVsBestSingleEur).toBeGreaterThan(0.5);
    expect(options[2].totalPriceEur).toBeLessThan(options[0].totalPriceEur);
  });

  it('sortiert Food-Trends nach Vorlieben, Guilty Pleasures und filtert No-Gos nach hinten', () => {
    const prefs: NutritionPreferences = {
      user_id: 'u1',
      diet_style: 'high_protein',
      liked_foods: ['Hähnchen', 'Skyr'],
      disliked_foods: ['Lachs', 'Fisch'],
      guilty_pleasures: ['Pizza'],
      guilty_pleasure_note: null,
      preferred_stores: ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      max_stores_preference: 2,
      onboarding_completed: true,
    };

    const ranked = rankFoodTrendsForUser(prefs, [], new Set());
    const salmonTrend = ranked.find((r) => r.trend.id === 'trend-cucumber-salmon-jar');
    const pizzaTrend = ranked.find((r) => r.trend.id === 'trend-protein-pizza-wrap');

    expect(salmonTrend?.dislikedConflicts.length).toBeGreaterThan(0);
    expect(pizzaTrend?.matchReasons.some((m) => m.includes('Guilty Pleasure'))).toBe(true);
    expect(ranked.indexOf(pizzaTrend!)).toBeLessThan(ranked.indexOf(salmonTrend!));
  });
});
