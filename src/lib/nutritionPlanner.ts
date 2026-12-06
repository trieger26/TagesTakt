import type {
  DayMealNutritionTotals,
  DietStyle,
  MealPlanEntry,
  MealSlot,
  NewShoppingListItem,
  Recipe,
  RecipeCategory,
  RecipeRating,
  ShoppingListItem,
  StorePriceAssignment,
  StoreSplitOption,
  StoreWeeklyDeal,
} from '../types/nutritionPlanner';

export const DIET_STYLE_META: Record<
  DietStyle,
  { label: string; shortLabel: string; description: string }
> = {
  balanced: {
    label: 'Ausgewogen & alltagstauglich',
    shortLabel: 'Ausgewogen',
    description: 'Mischkost mit Fokus auf Sättigung, Gemüse & ausreichend Protein.',
  },
  high_protein: {
    label: 'High-Protein (Muskelerhalt)',
    shortLabel: 'High-Protein',
    description: 'Eiweißreiche Gerichte, die beim Abnehmen besonders lange satt machen.',
  },
  low_carb: {
    label: 'Low-Carb / Wenig Kohlenhydrate',
    shortLabel: 'Low-Carb',
    description: 'Weniger Nudeln/Brot, mehr Gemüse, Eiweiß & gesunde Fette.',
  },
  mediterranean: {
    label: 'Mediterran',
    shortLabel: 'Mediterran',
    description: 'Viel Gemüse, Olivenöl, Fisch, Hülsenfrüchte & frische Kräuter.',
  },
  flexitarian: {
    label: 'Flexitarisch',
    shortLabel: 'Flexitarisch',
    description: 'Überwiegend pflanzlich, gelegentlich mageres Fleisch oder Fisch.',
  },
  vegetarian: {
    label: 'Vegetarisch',
    shortLabel: 'Vegetarisch',
    description: 'Kein Fleisch und Fisch – mit Skyr, Quark, Eiern, Käse & Hülsenfrüchten.',
  },
  vegan: {
    label: 'Vegan (rein pflanzlich)',
    shortLabel: 'Vegan',
    description: '100 % pflanzlich mit Linsen, Tofu, Hafer & Soja-Skyr.',
  },
};

export const RECIPE_CATEGORY_META: Record<
  RecipeCategory,
  { label: string; shortLabel: string; badgeClass: string; defaultSlot: MealSlot }
> = {
  breakfast: {
    label: 'Frühstück',
    shortLabel: 'Frühstück',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    defaultSlot: 'breakfast',
  },
  lunch: {
    label: 'Mittagessen',
    shortLabel: 'Mittag',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    defaultSlot: 'lunch',
  },
  dinner: {
    label: 'Abendessen',
    shortLabel: 'Abend',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    defaultSlot: 'dinner',
  },
  main: {
    label: 'Hauptmahlzeit',
    shortLabel: 'Hauptmahlzeit',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
    defaultSlot: 'lunch',
  },
  dessert: {
    label: 'Nachtisch',
    shortLabel: 'Nachtisch',
    badgeClass: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300',
    defaultSlot: 'dessert',
  },
  snack: {
    label: 'Snack',
    shortLabel: 'Snack',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
    defaultSlot: 'snack',
  },
};

export const RECIPE_CATEGORY_ORDER: RecipeCategory[] = [
  'breakfast',
  'lunch',
  'dinner',
  'main',
  'dessert',
  'snack',
];

export const MEAL_SLOT_META: Record<MealSlot, { label: string; shortLabel: string }> = {
  breakfast: { label: 'Frühstück', shortLabel: 'Frühstück' },
  lunch: { label: 'Mittagessen', shortLabel: 'Mittag' },
  dinner: { label: 'Abendessen', shortLabel: 'Abend' },
  dessert: { label: 'Nachtisch', shortLabel: 'Nachtisch' },
  snack: { label: 'Snack / Extra', shortLabel: 'Snack' },
};

export const MEAL_SLOT_ORDER: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'dessert', 'snack'];

export const RECIPE_RATING_META: Record<
  RecipeRating,
  { label: string; emoji: string; badgeClass: string; activeClass: string }
> = {
  favorite: {
    label: 'Liebling',
    emoji: '❤️',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    activeClass: 'border-rose-500 bg-rose-600 text-white',
  },
  good: {
    label: 'Gut',
    emoji: '👍',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    activeClass: 'border-emerald-500 bg-emerald-600 text-white',
  },
  skip: {
    label: 'Nicht nochmal',
    emoji: '👎',
    badgeClass: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    activeClass: 'border-slate-500 bg-slate-700 text-white',
  },
};

export const DEFAULT_STORES = [
  'Penny',
  'Aldi',
  'Rewe',
  'Lidl',
  'Edeka',
  'Kaufland',
  'dm',
  'Wochenmarkt',
  'Sonstiges',
] as const;

export const INGREDIENT_UNITS = [
  'g',
  'kg',
  'ml',
  'l',
  'Stück',
  'EL',
  'TL',
  'Packung',
  'Dose',
  'Becher',
  'Bund',
  'Prise',
] as const;

export const QUICK_LIKED_SUGGESTIONS = [
  'Hähnchen',
  'Skyr',
  'Magerquark',
  'Eier',
  'Haferflocken',
  'Beeren',
  'Reis',
  'Kartoffeln',
  'Lachs',
  'Brokkoli',
  'Paprika',
  'Avocado',
  'Feta',
  'Pasta',
  'Wraps',
];

export const QUICK_DISLIKED_SUGGESTIONS = [
  'Pilze',
  'Oliven',
  'Fisch',
  'Koriander',
  'Rosenkohl',
  'Tomaten',
  'Käse',
  'Zwiebeln',
  'Körniger Frischkäse',
  'Tofu',
  'Linsen',
  'Scharf',
];

export const QUICK_GUILTY_PLEASURES = [
  'Pizza',
  'Burger',
  'Döner',
  'Eis',
  'Schokolade',
  'Pommes',
  'Kuchen',
  'Chips',
  'Pasta mit Sahnesauce',
];

export const STORE_BROCHURE_LINKS: Record<string, { label: string; url: string; badgeClass: string }> = {
  Penny: {
    label: 'Penny Prospekt',
    url: 'https://www.penny.de/angebote',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  },
  Aldi: {
    label: 'Aldi Angebote',
    url: 'https://www.aldi-sued.de/de/angebote.html',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  },
  Rewe: {
    label: 'Rewe Prospekt',
    url: 'https://www.rewe.de/angebote/',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  },
  Lidl: {
    label: 'Lidl Prospekt',
    url: 'https://www.lidl.de/c/billiger-montag/a10006065',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  },
  Edeka: {
    label: 'Edeka Angebote',
    url: 'https://www.edeka.de/angebote.jsp',
    badgeClass: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/60 dark:text-yellow-300',
  },
  Kaufland: {
    label: 'Kaufland Prospekt',
    url: 'https://filiale.kaufland.de/angebote/aktuelle-woche.html',
    badgeClass: 'bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-300',
  },
  dm: {
    label: 'dm Sortiment',
    url: 'https://www.dm.de/',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
};

export function getStoreBadgeClass(store: string): string {
  return (
    STORE_BROCHURE_LINKS[store]?.badgeClass ??
    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
  );
}

/**
 * Summiert geplante Mahlzeiten eines Tages (unter Berücksichtigung der gewählten Portionen).
 */
export function summarizeDayMealNutrition(entries: MealPlanEntry[]): DayMealNutritionTotals {
  let caloriesKcal = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let consumedCount = 0;
  let guiltyPleasureCount = 0;

  for (const entry of entries) {
    const mult = Math.max(0.1, Number(entry.servings) || 1);
    caloriesKcal += entry.calories_kcal * mult;
    proteinG += entry.protein_g * mult;
    carbsG += entry.carbs_g * mult;
    fatG += entry.fat_g * mult;
    if (entry.is_consumed) consumedCount += 1;
    if (entry.is_guilty_pleasure) guiltyPleasureCount += 1;
  }

  return {
    caloriesKcal: Math.round(caloriesKcal),
    proteinG: Number(proteinG.toFixed(1)),
    carbsG: Number(carbsG.toFixed(1)),
    fatG: Number(fatG.toFixed(1)),
    mealCount: entries.length,
    consumedCount,
    guiltyPleasureCount,
  };
}

function normalizeUnit(unit: string): { canonical: string; factor: number } {
  const cleaned = unit.trim().toLowerCase();
  if (cleaned === 'kg' || cleaned === 'kilogramm') return { canonical: 'g', factor: 1000 };
  if (cleaned === 'g' || cleaned === 'gramm') return { canonical: 'g', factor: 1 };
  if (cleaned === 'l' || cleaned === 'liter') return { canonical: 'ml', factor: 1000 };
  if (cleaned === 'ml' || cleaned === 'milliliter') return { canonical: 'ml', factor: 1 };
  if (cleaned === 'stk' || cleaned === 'stk.' || cleaned === 'stück' || cleaned === 'stueck') {
    return { canonical: 'Stück', factor: 1 };
  }
  return { canonical: unit.trim(), factor: 1 };
}

function formatReadableAmountAndUnit(amount: number | null, canonicalUnit: string): { amount: number | null; unit: string } {
  if (amount == null || Number.isNaN(amount)) {
    return { amount: null, unit: canonicalUnit };
  }
  if (canonicalUnit === 'g' && amount >= 1000) {
    return { amount: Number((amount / 1000).toFixed(2)), unit: 'kg' };
  }
  if (canonicalUnit === 'ml' && amount >= 1000) {
    return { amount: Number((amount / 1000).toFixed(2)), unit: 'l' };
  }
  return { amount: Number(amount.toFixed(1)), unit: canonicalUnit };
}

/**
 * Erzeugt aus geplanten Mahlzeiten eine zusammengefasste Einkaufsliste ("Was & Wo"):
 * skaliert Rezeptzutaten nach geplanten Portionen, addiert gleiche Zutaten + kompatible Einheiten
 * im selben Laden und merkt sich die beteiligten Gericht-Namen.
 */
export function buildShoppingItemsFromMealPlan(
  entries: MealPlanEntry[],
  recipes: Recipe[],
  sourceWeekStart: string | null = null,
): NewShoppingListItem[] {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));

  interface Bucket {
    name: string;
    store: string;
    canonicalUnit: string;
    amount: number | null;
    recipeTitles: Set<string>;
  }

  const buckets = new Map<string, Bucket>();

  for (const entry of entries) {
    if (!entry.recipe_id) continue;
    const recipe = recipeMap.get(entry.recipe_id);
    if (!recipe || recipe.ingredients.length === 0) continue;

    const recipeServings = Math.max(0.5, Number(recipe.servings) || 1);
    const scaleFactor = Math.max(0.1, Number(entry.servings) || 1) / recipeServings;

    for (const ing of recipe.ingredients) {
      const cleanName = ing.name.trim();
      if (!cleanName) continue;
      const store = ing.store.trim() || 'Sonstiges';
      const { canonical, factor } = normalizeUnit(ing.unit);
      const scaledAmount = ing.amount != null ? ing.amount * scaleFactor * factor : null;

      const key = `${cleanName.toLowerCase()}::${canonical.toLowerCase()}::${store.toLowerCase()}`;
      const existing = buckets.get(key);
      if (!existing) {
        buckets.set(key, {
          name: cleanName,
          store,
          canonicalUnit: canonical,
          amount: scaledAmount,
          recipeTitles: new Set([recipe.title]),
        });
      } else {
        if (scaledAmount != null) {
          existing.amount = (existing.amount ?? 0) + scaledAmount;
        }
        existing.recipeTitles.add(recipe.title);
      }
    }
  }

  return Array.from(buckets.values())
    .map((bucket) => {
      const readable = formatReadableAmountAndUnit(bucket.amount, bucket.canonicalUnit);
      const estimatedPrice = estimateBaselineItemPriceEur(bucket.name, bucket.store, readable.amount, readable.unit);
      return {
        name: bucket.name,
        amount: readable.amount,
        unit: readable.unit,
        store: bucket.store,
        estimated_price_eur: estimatedPrice,
        is_checked: false,
        source_week_start: sourceWeekStart,
        recipe_titles: Array.from(bucket.recipeTitles),
      };
    })
    .sort((a, b) => a.store.localeCompare(b.store, 'de') || a.name.localeCompare(b.name, 'de'));
}

// -----------------------------------------------------------------------------
// Supermarkt-Richtpreise & Multi-Markt-Spar-Optimierer ("In wie viele Märkte?")
// -----------------------------------------------------------------------------

interface BaselinePriceRule {
  keywords: string[];
  basePriceEur: number; // typischer Einkaufspreis pro Packung/Standardmenge
  refAmount?: number;
  refUnit?: 'g' | 'ml' | 'Stück';
  /** Markt-spezifische Faktoren (Discounter meist etwas günstiger als Vollsortimenter) */
  storeMultipliers?: Partial<Record<string, number>>;
}

const DEFAULT_STORE_FACTORS: Record<string, number> = {
  Aldi: 0.94,
  Lidl: 0.95,
  Penny: 0.96,
  Kaufland: 0.97,
  dm: 1.0,
  Rewe: 1.07,
  Edeka: 1.09,
  Wochenmarkt: 1.15,
};

const BASELINE_PRICE_RULES: BaselinePriceRule[] = [
  { keywords: ['hähnchen', 'haehnchen', 'pute', 'putenbrust'], basePriceEur: 4.49, refAmount: 400, refUnit: 'g', storeMultipliers: { Lidl: 0.92, Aldi: 0.94, Penny: 0.95, Rewe: 1.12 } },
  { keywords: ['hackfleisch', 'rinderhack', 'tatar'], basePriceEur: 4.29, refAmount: 400, refUnit: 'g', storeMultipliers: { Lidl: 0.93, Aldi: 0.93, Penny: 0.96, Rewe: 1.1 } },
  { keywords: ['lachs', 'räucherlachs', 'fisch'], basePriceEur: 3.99, refAmount: 150, refUnit: 'g', storeMultipliers: { Aldi: 0.92, Lidl: 0.94, Penny: 0.97, Rewe: 1.1 } },
  { keywords: ['skyr'], basePriceEur: 1.49, refAmount: 500, refUnit: 'g', storeMultipliers: { Lidl: 0.92, Aldi: 0.94, Penny: 0.96, Rewe: 1.08 } },
  { keywords: ['magerquark', 'quark'], basePriceEur: 1.39, refAmount: 500, refUnit: 'g', storeMultipliers: { Penny: 0.92, Aldi: 0.93, Lidl: 0.94, Rewe: 1.06 } },
  { keywords: ['körniger frischkäse', 'frischkäse', 'hüttenkäse'], basePriceEur: 1.19, refAmount: 200, refUnit: 'g', storeMultipliers: { Lidl: 0.92, Aldi: 0.93, Penny: 0.95, Rewe: 1.1 } },
  { keywords: ['joghurt'], basePriceEur: 1.69, refAmount: 500, refUnit: 'g' },
  { keywords: ['feta', 'mozzarella', 'cheddar', 'käse'], basePriceEur: 1.89, refAmount: 150, refUnit: 'g' },
  { keywords: ['eier', 'ei '], basePriceEur: 2.39, refAmount: 6, refUnit: 'Stück', storeMultipliers: { Aldi: 0.92, Penny: 0.94, Lidl: 0.95, Rewe: 1.08 } },
  { keywords: ['haferflocken'], basePriceEur: 0.79, refAmount: 500, refUnit: 'g' },
  { keywords: ['reis', 'basmatireis'], basePriceEur: 1.99, refAmount: 500, refUnit: 'g' },
  { keywords: ['gnocchi', 'spaghetti', 'nudeln', 'pasta'], basePriceEur: 1.59, refAmount: 400, refUnit: 'g' },
  { keywords: ['wrap', 'tortilla'], basePriceEur: 2.29, refAmount: 4, refUnit: 'Stück', storeMultipliers: { Rewe: 1.0, Lidl: 0.92, Aldi: 0.94, Penny: 0.96 } },
  { keywords: ['beeren', 'himbeeren', 'blaubeeren'], basePriceEur: 2.69, refAmount: 300, refUnit: 'g' },
  { keywords: ['brokkoli'], basePriceEur: 1.49, refAmount: 500, refUnit: 'g', storeMultipliers: { Penny: 0.9, Aldi: 0.93, Lidl: 0.94, Rewe: 1.08 } },
  { keywords: ['paprika'], basePriceEur: 1.99, refAmount: 3, refUnit: 'Stück' },
  { keywords: ['gurke', 'salatgurke'], basePriceEur: 0.99, refAmount: 1, refUnit: 'Stück', storeMultipliers: { Penny: 0.9, Lidl: 0.92, Aldi: 0.93, Rewe: 1.1 } },
  { keywords: ['tomaten', 'cherrytomaten'], basePriceEur: 1.79, refAmount: 250, refUnit: 'g' },
  { keywords: ['kartoffeln'], basePriceEur: 2.19, refAmount: 1000, refUnit: 'g' },
  { keywords: ['salat', 'rucola', 'eisbergsalat', 'rotkohl'], basePriceEur: 1.39, refAmount: 150, refUnit: 'g' },
  { keywords: ['karotten', 'möhren'], basePriceEur: 1.29, refAmount: 500, refUnit: 'g' },
  { keywords: ['champignons', 'pilze'], basePriceEur: 1.79, refAmount: 250, refUnit: 'g' },
  { keywords: ['avocado'], basePriceEur: 1.49, refAmount: 1, refUnit: 'Stück' },
  { keywords: ['apfel', 'banane'], basePriceEur: 0.65, refAmount: 1, refUnit: 'Stück' },
  { keywords: ['linsen', 'edamame', 'bohnen', 'kichererbsen'], basePriceEur: 1.99, refAmount: 300, refUnit: 'g', storeMultipliers: { dm: 0.95, Aldi: 0.92, Lidl: 0.94, Rewe: 1.06 } },
  { keywords: ['sojasauce', 'olivenöl', 'honig', 'kakao', 'backkakao'], basePriceEur: 2.49 },
  { keywords: ['milch', 'hafermilch'], basePriceEur: 1.19, refAmount: 1000, refUnit: 'ml' },
  { keywords: ['proteinpulver', 'chiasamen', 'sesam'], basePriceEur: 2.99, storeMultipliers: { dm: 0.92, Rewe: 1.06, Lidl: 0.96, Aldi: 0.96 } },
  { keywords: ['schokolade', 'keks', 'butterkeks'], basePriceEur: 1.49 },
];

export function estimateBaselineItemPriceEur(
  itemName: string,
  store: string,
  amount: number | null = null,
  unit = '',
): number {
  const lower = itemName.toLowerCase();
  const matched = BASELINE_PRICE_RULES.find((rule) =>
    rule.keywords.some((kw) => lower.includes(kw)),
  );

  const base = matched?.basePriceEur ?? 1.99;
  const storeFactor =
    matched?.storeMultipliers?.[store] ?? DEFAULT_STORE_FACTORS[store] ?? 1.0;

  let packMultiplier = 1;
  if (matched?.refAmount && matched.refUnit && amount != null && amount > 0) {
    const norm = normalizeUnit(unit);
    if (norm.canonical === matched.refUnit) {
      const totalCanonical = amount * norm.factor;
      // Auf ganze/halbe haushaltsübliche Packungen aufrunden, mindestens 1 Packung
      packMultiplier = Math.max(1, Math.ceil(totalCanonical / matched.refAmount));
    }
  }

  return Number((base * storeFactor * packMultiplier).toFixed(2));
}

function findMatchingDeal(
  itemName: string,
  store: string,
  deals: StoreWeeklyDeal[],
): StoreWeeklyDeal | null {
  const lowerItem = itemName.toLowerCase().trim();
  const lowerStore = store.toLowerCase().trim();
  let best: StoreWeeklyDeal | null = null;

  for (const deal of deals) {
    if (deal.store.toLowerCase().trim() !== lowerStore) continue;
    const lowerDeal = deal.item_name.toLowerCase().trim();
    if (!lowerDeal) continue;
    const isMatch =
      lowerItem === lowerDeal ||
      lowerItem.includes(lowerDeal) ||
      lowerDeal.includes(lowerItem);
    if (isMatch) {
      if (!best || deal.price_eur < best.price_eur) {
        best = deal;
      }
    }
  }
  return best;
}

function getCombinations<T>(items: T[], size: number): T[][] {
  if (size <= 0 || size > items.length) return [];
  if (size === 1) return items.map((item) => [item]);
  const result: T[][] = [];
  for (let i = 0; i <= items.length - size; i++) {
    const head = items[i];
    const tailCombos = getCombinations(items.slice(i + 1), size - 1);
    for (const tail of tailCombos) {
      result.push([head, ...tail]);
    }
  }
  return result;
}

/**
 * Berechnet für k = 1 .. N (z. B. 1, 2, 3 oder 4 Supermärkte aus Penny, Aldi, Rewe, Lidl)
 * exakt die günstigste Supermarkt-Kombination für alle offenen Einkaufsartikel
 * inkl. Abgleich mit eigenen Wochen-Angeboten und Ersparnis gegenüber „nur 1 Markt“.
 */
export function optimizeSupermarketSplits(
  openItems: ShoppingListItem[],
  candidateStores: string[],
  weeklyDeals: StoreWeeklyDeal[],
): StoreSplitOption[] {
  const stores = Array.from(
    new Set(
      candidateStores
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.toLowerCase() !== 'sonstiges'),
    ),
  ).slice(0, 6);

  if (openItems.length === 0 || stores.length === 0) {
    return [];
  }

  // Preis-Matrix je Artikel & Markt vorberechnen
  const priceMatrix = new Map<
    string,
    Map<string, { priceEur: number; isDealPrice: boolean; dealLabel?: string }>
  >();

  for (const item of openItems) {
    const row = new Map<string, { priceEur: number; isDealPrice: boolean; dealLabel?: string }>();
    for (const store of stores) {
      const deal = findMatchingDeal(item.name, store, weeklyDeals);
      if (deal) {
        row.set(store, {
          priceEur: Number(deal.price_eur.toFixed(2)),
          isDealPrice: true,
          dealLabel: deal.unit_label
            ? `${deal.item_name} (${deal.unit_label})`
            : deal.item_name,
        });
      } else {
        row.set(store, {
          priceEur: estimateBaselineItemPriceEur(item.name, store, item.amount, item.unit),
          isDealPrice: false,
        });
      }
    }
    priceMatrix.set(item.id, row);
  }

  const maxK = Math.min(stores.length, 4);
  const rawOptions: Omit<StoreSplitOption, 'savingsVsBestSingleEur'>[] = [];

  for (let k = 1; k <= maxK; k++) {
    const combos = getCombinations(stores, k);
    let bestOption: Omit<StoreSplitOption, 'savingsVsBestSingleEur'> | null = null;

    for (const combo of combos) {
      let total = 0;
      let dealHitsCount = 0;
      const assignments: StorePriceAssignment[] = [];

      for (const item of openItems) {
        const itemPrices = priceMatrix.get(item.id)!;
        let chosenStore = combo[0];
        let bestInfo = itemPrices.get(chosenStore)!;

        for (let idx = 1; idx < combo.length; idx++) {
          const st = combo[idx];
          const info = itemPrices.get(st)!;
          // Günstigerer Preis gewinnt; bei Gleichstand bevorzugen wir den bisherigen Standard-Laden des Artikels
          if (
            info.priceEur < bestInfo.priceEur - 0.001 ||
            (Math.abs(info.priceEur - bestInfo.priceEur) <= 0.001 && st === item.store)
          ) {
            chosenStore = st;
            bestInfo = info;
          }
        }

        total += bestInfo.priceEur;
        if (bestInfo.isDealPrice) dealHitsCount += 1;
        assignments.push({
          itemId: item.id,
          itemName: item.name,
          chosenStore,
          priceEur: bestInfo.priceEur,
          isDealPrice: bestInfo.isDealPrice,
          dealLabel: bestInfo.dealLabel,
        });
      }

      const roundedTotal = Number(total.toFixed(2));
      if (
        !bestOption ||
        roundedTotal < bestOption.totalPriceEur - 0.001 ||
        (Math.abs(roundedTotal - bestOption.totalPriceEur) <= 0.001 &&
          dealHitsCount > bestOption.dealHitsCount)
      ) {
        bestOption = {
          storeCount: k,
          stores: combo,
          totalPriceEur: roundedTotal,
          dealHitsCount,
          assignments,
        };
      }
    }

    if (bestOption) {
      rawOptions.push(bestOption);
    }
  }

  const bestSinglePrice = rawOptions[0]?.totalPriceEur ?? 0;

  return rawOptions.map((opt) => ({
    ...opt,
    savingsVsBestSingleEur: Number(Math.max(0, bestSinglePrice - opt.totalPriceEur).toFixed(2)),
  }));
}

export function formatEuro(value: number): string {
  return `${value.toFixed(2).replace('.', ',')} €`;
}
