import type { DynamicDayNutrition } from './nutrition';
import type {
  DayFoodLogSummary,
  FoodLogEntry,
  FoodLogOccasion,
  FoodLogSource,
  MealPhotoAnalysisResult,
  MealSlot,
} from '../types/nutritionPlanner';

export const FOOD_LOG_OCCASION_META: Record<
  FoodLogOccasion,
  { label: string; shortLabel: string; emoji: string; badgeClass: string }
> = {
  regular: {
    label: 'Regulär / Geplant',
    shortLabel: 'Regulär',
    emoji: '🍽️',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
  },
  spontaneous: {
    label: 'Spontan zwischendurch',
    shortLabel: 'Spontan',
    emoji: '⚡',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  },
  invitation: {
    label: 'Einladung / Geburtstag / Kollegen',
    shortLabel: 'Einladung',
    emoji: '🎂',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
  },
  craving: {
    label: 'Heißhunger / Verlockung',
    shortLabel: 'Verlockung',
    emoji: '🍫',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  },
};

export const FOOD_LOG_SOURCE_META: Record<
  FoodLogSource,
  { label: string; badgeClass: string }
> = {
  planned: {
    label: 'Aus Plan',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  manual: {
    label: 'Eingetippt',
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  voice: {
    label: 'Eingesprochen',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
  },
  photo: {
    label: 'Foto-KI',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
};

export interface QuickSnackPreset {
  id: string;
  title: string;
  emoji: string;
  mealSlot: MealSlot;
  occasion: FoodLogOccasion;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  portionLabel: string;
}

export const QUICK_SNACK_PRESETS: QuickSnackPreset[] = [
  {
    id: 'cheesecake',
    title: 'Stück Käsekuchen',
    emoji: '🍰',
    mealSlot: 'snack',
    occasion: 'invitation',
    caloriesKcal: 360,
    proteinG: 8,
    carbsG: 36,
    fatG: 20,
    portionLabel: '1 Stück (~140 g)',
  },
  {
    id: 'chocolate_cake',
    title: 'Stück Schokokuchen',
    emoji: '🎂',
    mealSlot: 'snack',
    occasion: 'invitation',
    caloriesKcal: 410,
    proteinG: 6,
    carbsG: 48,
    fatG: 21,
    portionLabel: '1 Stück (~120 g)',
  },
  {
    id: 'cappuccino',
    title: 'Cappuccino',
    emoji: '☕',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 95,
    proteinG: 5,
    carbsG: 7,
    fatG: 5,
    portionLabel: '1 Tasse (~200 ml)',
  },
  {
    id: 'latte_macchiato',
    title: 'Latte Macchiato',
    emoji: '🥛',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 135,
    proteinG: 7,
    carbsG: 10,
    fatG: 7,
    portionLabel: '1 Glas (~250 ml)',
  },
  {
    id: 'apple',
    title: 'Apfel',
    emoji: '🍎',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 85,
    proteinG: 0.5,
    carbsG: 20,
    fatG: 0.3,
    portionLabel: '1 mittelgroßer Apfel',
  },
  {
    id: 'banana',
    title: 'Banane',
    emoji: '🍌',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 105,
    proteinG: 1.3,
    carbsG: 24,
    fatG: 0.4,
    portionLabel: '1 Banane (~120 g)',
  },
  {
    id: 'nuts',
    title: 'Handvoll Nüsse',
    emoji: '🥜',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 185,
    proteinG: 6,
    carbsG: 5,
    fatG: 16,
    portionLabel: 'ca. 30 g gemischt',
  },
  {
    id: 'pretzel',
    title: 'Laugenbrezel',
    emoji: '🥨',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 265,
    proteinG: 8,
    carbsG: 50,
    fatG: 3.5,
    portionLabel: '1 Brezel (~85 g)',
  },
  {
    id: 'protein_bar',
    title: 'Proteinriegel',
    emoji: '💪',
    mealSlot: 'snack',
    occasion: 'spontaneous',
    caloriesKcal: 210,
    proteinG: 20,
    carbsG: 18,
    fatG: 7,
    portionLabel: '1 Riegel (~55 g)',
  },
  {
    id: 'chocolate_bar',
    title: 'Schokoriegel / Süßigkeit',
    emoji: '🍫',
    mealSlot: 'snack',
    occasion: 'craving',
    caloriesKcal: 240,
    proteinG: 3,
    carbsG: 29,
    fatG: 12,
    portionLabel: '1 Riegel (~45 g)',
  },
  {
    id: 'doener',
    title: 'Döner Kebab',
    emoji: '🥙',
    mealSlot: 'lunch',
    occasion: 'spontaneous',
    caloriesKcal: 680,
    proteinG: 36,
    carbsG: 62,
    fatG: 31,
    portionLabel: '1 Döner im Fladenbrot',
  },
  {
    id: 'pizza_slice',
    title: 'Stück Pizza',
    emoji: '🍕',
    mealSlot: 'dinner',
    occasion: 'invitation',
    caloriesKcal: 290,
    proteinG: 12,
    carbsG: 33,
    fatG: 12,
    portionLabel: '1 Stück (~115 g)',
  },
];

/**
 * Berechnet den tatsächlichen Kalorien-Countdown ("Wie viel habe ich heute noch offen?")
 * und die erreichten Makronährstoffe für einen Tag.
 */
export function summarizeFoodLogDay(
  entries: FoodLogEntry[],
  dynamicTarget: DynamicDayNutrition,
): DayFoodLogSummary {
  let eatenCaloriesKcal = 0;
  let eatenProteinG = 0;
  let eatenCarbsG = 0;
  let eatenFatG = 0;
  let plannedEntryCount = 0;
  let spontaneousEntryCount = 0;

  for (const entry of entries) {
    const mult = Math.max(0.1, Number(entry.servings) || 1);
    eatenCaloriesKcal += entry.calories_kcal * mult;
    eatenProteinG += entry.protein_g * mult;
    eatenCarbsG += entry.carbs_g * mult;
    eatenFatG += entry.fat_g * mult;

    if (entry.source === 'planned' || entry.meal_plan_entry_id) {
      plannedEntryCount += 1;
    } else {
      spontaneousEntryCount += 1;
    }
  }

  const roundedKcal = Math.round(eatenCaloriesKcal);
  const roundedProtein = Number(eatenProteinG.toFixed(1));
  const roundedCarbs = Number(eatenCarbsG.toFixed(1));
  const roundedFat = Number(eatenFatG.toFixed(1));

  return {
    eatenCaloriesKcal: roundedKcal,
    eatenProteinG: roundedProtein,
    eatenCarbsG: roundedCarbs,
    eatenFatG: roundedFat,
    targetCaloriesKcal: dynamicTarget.dynamicTargetKcal,
    targetProteinG: dynamicTarget.macros.proteinGrams,
    targetCarbsG: dynamicTarget.macros.carbsGrams,
    targetFatG: dynamicTarget.macros.fatGrams,
    remainingCaloriesKcal: dynamicTarget.dynamicTargetKcal - roundedKcal,
    remainingProteinG: Number((dynamicTarget.macros.proteinGrams - roundedProtein).toFixed(1)),
    entryCount: entries.length,
    plannedEntryCount,
    spontaneousEntryCount,
  };
}

// -----------------------------------------------------------------------------
// Deutscher Sprach-Parser für "Wirklich gegessen" (spontan, Einladung, Snacks)
// -----------------------------------------------------------------------------

interface EverydayFoodEntry {
  displayName: string;
  keywords: string[];
  /** Standard-Einzelportion (z. B. 1 Stück Kuchen, 1 Tasse Cappuccino, 1 Apfel) */
  kcalPerUnit: number;
  proteinPerUnit: number;
  carbsPerUnit: number;
  fatPerUnit: number;
  /** Optional pro 100 g / 100 ml falls User Gramm oder Milliliter nennt */
  kcalPer100?: number;
  proteinPer100?: number;
  carbsPer100?: number;
  fatPer100?: number;
  defaultSlot: MealSlot;
}

const EVERYDAY_FOOD_DB: EverydayFoodEntry[] = [
  // Kuchen, Gebäck & Süßes (typische Kollegen-/Geburtstags-Klassiker)
  { displayName: 'Käsekuchen', keywords: ['käsekuchen', 'kaesekuchen', 'cheesecake'], kcalPerUnit: 360, proteinPerUnit: 8, carbsPerUnit: 36, fatPerUnit: 20, kcalPer100: 260, proteinPer100: 6, carbsPer100: 26, fatPer100: 14, defaultSlot: 'snack' },
  { displayName: 'Schokokuchen', keywords: ['schokokuchen', 'schokoladenkuchen', 'brownie'], kcalPerUnit: 410, proteinPerUnit: 6, carbsPerUnit: 48, fatPerUnit: 21, kcalPer100: 360, proteinPer100: 5, carbsPer100: 42, fatPer100: 18, defaultSlot: 'snack' },
  { displayName: 'Apfelkuchen', keywords: ['apfelkuchen', 'apfelstrudel'], kcalPerUnit: 310, proteinPerUnit: 4, carbsPerUnit: 44, fatPerUnit: 13, kcalPer100: 230, proteinPer100: 3, carbsPer100: 33, fatPer100: 9.5, defaultSlot: 'snack' },
  { displayName: 'Kuchen', keywords: ['kuchen', 'torte', 'muffin', 'berliner', 'krapfen', 'donut'], kcalPerUnit: 350, proteinPerUnit: 5.5, carbsPerUnit: 42, fatPerUnit: 17, kcalPer100: 310, proteinPer100: 5, carbsPer100: 38, fatPer100: 15, defaultSlot: 'snack' },
  { displayName: 'Croissant', keywords: ['croissant', 'schokocroissant'], kcalPerUnit: 270, proteinPerUnit: 5.5, carbsPerUnit: 29, fatPerUnit: 14.5, defaultSlot: 'breakfast' },
  { displayName: 'Laugenbrezel', keywords: ['laugenbrezel', 'brezel', 'breze', 'laugenstange'], kcalPerUnit: 265, proteinPerUnit: 8, carbsPerUnit: 50, fatPerUnit: 3.5, defaultSlot: 'snack' },
  { displayName: 'Brötchen', keywords: ['brötchen', 'broetchen', 'semmel'], kcalPerUnit: 190, proteinPerUnit: 6, carbsPerUnit: 36, fatPerUnit: 2, defaultSlot: 'breakfast' },
  { displayName: 'Belegtes Brötchen', keywords: ['belegtes brötchen', 'belegte semmel', 'käsebrötchen', 'wurstbrötchen', 'mettbrot'], kcalPerUnit: 370, proteinPerUnit: 15, carbsPerUnit: 38, fatPerUnit: 17, defaultSlot: 'breakfast' },
  { displayName: 'Schokoriegel', keywords: ['schokoriegel', 'snickers', 'mars', 'twix', 'bueno', 'hanuta', 'duplo'], kcalPerUnit: 240, proteinPerUnit: 3.5, carbsPerUnit: 28, fatPerUnit: 12.5, defaultSlot: 'snack' },
  { displayName: 'Schokolade', keywords: ['schokolade', 'praline', 'pralinen'], kcalPerUnit: 160, proteinPerUnit: 2, carbsPerUnit: 16, fatPerUnit: 9.5, kcalPer100: 540, proteinPer100: 6.5, carbsPer100: 55, fatPer100: 32, defaultSlot: 'snack' },
  { displayName: 'Gummibärchen', keywords: ['gummibärchen', 'haribo', 'fruchtgummi'], kcalPerUnit: 170, proteinPerUnit: 3, carbsPerUnit: 38, fatPerUnit: 0.2, kcalPer100: 343, proteinPer100: 6.9, carbsPer100: 77, fatPer100: 0.5, defaultSlot: 'snack' },
  { displayName: 'Kekse', keywords: ['keks', 'kekse', 'cookie', 'cookies'], kcalPerUnit: 110, proteinPerUnit: 1.5, carbsPerUnit: 14, fatPerUnit: 5, kcalPer100: 480, proteinPer100: 6, carbsPer100: 64, fatPer100: 22, defaultSlot: 'snack' },
  { displayName: 'Chips', keywords: ['chips', 'kartoffelchips', 'flips', 'nachos'], kcalPerUnit: 215, proteinPerUnit: 2.5, carbsPerUnit: 21, fatPerUnit: 13.5, kcalPer100: 535, proteinPer100: 6, carbsPer100: 52, fatPer100: 34, defaultSlot: 'snack' },
  { displayName: 'Eis', keywords: ['eis', 'kugel eis', 'eiscreme', 'magnum', 'cornetto'], kcalPerUnit: 165, proteinPerUnit: 3, carbsPerUnit: 20, fatPerUnit: 8, kcalPer100: 210, proteinPer100: 3.5, carbsPer100: 25, fatPer100: 10.5, defaultSlot: 'dessert' },
  { displayName: 'Proteinriegel', keywords: ['proteinriegel', 'eiweißriegel', 'eiweissriegel'], kcalPerUnit: 210, proteinPerUnit: 20, carbsPerUnit: 18, fatPerUnit: 7, defaultSlot: 'snack' },
  { displayName: 'Proteinshake', keywords: ['proteinshake', 'eiweißshake', 'whey shake'], kcalPerUnit: 160, proteinPerUnit: 28, carbsPerUnit: 5, fatPerUnit: 2.5, defaultSlot: 'snack' },

  // Kaffee & Getränke mit Kalorien
  { displayName: 'Cappuccino', keywords: ['cappuccino'], kcalPerUnit: 95, proteinPerUnit: 5, carbsPerUnit: 7, fatPerUnit: 5, kcalPer100: 48, proteinPer100: 2.5, carbsPer100: 3.5, fatPer100: 2.5, defaultSlot: 'snack' },
  { displayName: 'Latte Macchiato', keywords: ['latte macchiato', 'milchkaffee', 'flat white'], kcalPerUnit: 135, proteinPerUnit: 7, carbsPerUnit: 10, fatPerUnit: 7, kcalPer100: 54, proteinPer100: 2.8, carbsPer100: 4, fatPer100: 2.8, defaultSlot: 'snack' },
  { displayName: 'Cola / Limo', keywords: ['cola', 'fanta', 'sprite', 'limo', 'eistee', 'spezi'], kcalPerUnit: 140, proteinPerUnit: 0, carbsPerUnit: 35, fatPerUnit: 0, kcalPer100: 42, proteinPer100: 0, carbsPer100: 10.6, fatPer100: 0, defaultSlot: 'snack' },
  { displayName: 'Bier', keywords: ['bier', 'pils', 'weizen', 'radler'], kcalPerUnit: 190, proteinPerUnit: 2, carbsPerUnit: 14, fatPerUnit: 0, kcalPer100: 43, proteinPer100: 0.5, carbsPer100: 3.2, fatPer100: 0, defaultSlot: 'snack' },
  { displayName: 'Wein', keywords: ['wein', 'rotwein', 'weißwein', 'prosecco', 'sekt', 'aperol'], kcalPerUnit: 150, proteinPerUnit: 0.2, carbsPerUnit: 5, fatPerUnit: 0, kcalPer100: 78, proteinPer100: 0.1, carbsPer100: 2.5, fatPer100: 0, defaultSlot: 'snack' },

  // Obst, Milchprodukte & gesunde Snacks
  { displayName: 'Apfel', keywords: ['apfel', 'äpfel'], kcalPerUnit: 85, proteinPerUnit: 0.5, carbsPerUnit: 20, fatPerUnit: 0.3, kcalPer100: 52, proteinPer100: 0.3, carbsPer100: 14, fatPer100: 0.2, defaultSlot: 'snack' },
  { displayName: 'Banane', keywords: ['banane', 'bananen'], kcalPerUnit: 105, proteinPerUnit: 1.3, carbsPerUnit: 24, fatPerUnit: 0.4, kcalPer100: 89, proteinPer100: 1.1, carbsPer100: 23, fatPer100: 0.3, defaultSlot: 'snack' },
  { displayName: 'Nüsse', keywords: ['nüsse', 'nuesse', 'mandeln', 'walnüsse', 'cashews', 'erdnüsse', 'studentenfutter'], kcalPerUnit: 185, proteinPerUnit: 6, carbsPerUnit: 5, fatPerUnit: 16, kcalPer100: 615, proteinPer100: 20, carbsPer100: 16, fatPer100: 53, defaultSlot: 'snack' },
  { displayName: 'Magerquark', keywords: ['magerquark', 'quark'], kcalPerUnit: 170, proteinPerUnit: 30, carbsPerUnit: 10, fatPerUnit: 0.8, kcalPer100: 68, proteinPer100: 12, carbsPer100: 4, fatPer100: 0.3, defaultSlot: 'breakfast' },
  { displayName: 'Skyr', keywords: ['skyr'], kcalPerUnit: 160, proteinPerUnit: 27, carbsPerUnit: 10, fatPerUnit: 0.5, kcalPer100: 64, proteinPer100: 11, carbsPer100: 4, fatPer100: 0.2, defaultSlot: 'breakfast' },
  { displayName: 'Joghurt', keywords: ['joghurt', 'jogurt'], kcalPerUnit: 125, proteinPerUnit: 7, carbsPerUnit: 10, fatPerUnit: 6, kcalPer100: 65, proteinPer100: 3.5, carbsPer100: 5, fatPer100: 3.5, defaultSlot: 'snack' },
  { displayName: 'Gekochtes Ei', keywords: ['eier', 'spiegelei', 'rührei', 'ei'], kcalPerUnit: 85, proteinPerUnit: 7, carbsPerUnit: 0.6, fatPerUnit: 6, kcalPer100: 145, proteinPer100: 12.5, carbsPer100: 1, fatPer100: 10, defaultSlot: 'breakfast' },

  // Fast Food, Restaurant & Einladungs-Mahlzeiten
  { displayName: 'Döner Kebab', keywords: ['döner', 'doener', 'dürüm', 'dueruem', 'yufka'], kcalPerUnit: 680, proteinPerUnit: 36, carbsPerUnit: 62, fatPerUnit: 31, defaultSlot: 'lunch' },
  { displayName: 'Pizza', keywords: ['pizza', 'pizzastück'], kcalPerUnit: 820, proteinPerUnit: 34, carbsPerUnit: 96, fatPerUnit: 33, kcalPer100: 255, proteinPer100: 10.5, carbsPer100: 30, fatPer100: 10, defaultSlot: 'dinner' },
  { displayName: 'Burger', keywords: ['burger', 'cheeseburger', 'hamburger', 'big mac'], kcalPerUnit: 590, proteinPerUnit: 29, carbsPerUnit: 46, fatPerUnit: 32, defaultSlot: 'dinner' },
  { displayName: 'Pommes', keywords: ['pommes', 'fritten'], kcalPerUnit: 380, proteinPerUnit: 5, carbsPerUnit: 48, fatPerUnit: 18, kcalPer100: 290, proteinPer100: 3.5, carbsPer100: 37, fatPer100: 14, defaultSlot: 'lunch' },
  { displayName: 'Currywurst', keywords: ['currywurst', 'bratwurst', 'bockwurst'], kcalPerUnit: 420, proteinPerUnit: 17, carbsPerUnit: 16, fatPerUnit: 32, defaultSlot: 'lunch' },
  { displayName: 'Pasta / Nudeln', keywords: ['pasta', 'spaghetti', 'nudeln', 'lasagne', 'bolognese', 'carbonara'], kcalPerUnit: 580, proteinPerUnit: 22, carbsPerUnit: 74, fatPerUnit: 20, kcalPer100: 165, proteinPer100: 6.5, carbsPer100: 21, fatPer100: 5.5, defaultSlot: 'lunch' },
  { displayName: 'Schnitzel', keywords: ['schnitzel'], kcalPerUnit: 540, proteinPerUnit: 36, carbsPerUnit: 24, fatPerUnit: 33, defaultSlot: 'lunch' },
  { displayName: 'Salat', keywords: ['salat', 'bowl', 'caesar'], kcalPerUnit: 320, proteinPerUnit: 16, carbsPerUnit: 22, fatPerUnit: 18, defaultSlot: 'lunch' },
  { displayName: 'Sushi', keywords: ['sushi', 'maki', 'nigiri'], kcalPerUnit: 440, proteinPerUnit: 18, carbsPerUnit: 68, fatPerUnit: 9, defaultSlot: 'dinner' },
  { displayName: 'Wrap', keywords: ['wrap', 'burrito', 'sandwich'], kcalPerUnit: 430, proteinPerUnit: 22, carbsPerUnit: 44, fatPerUnit: 18, defaultSlot: 'lunch' },
];

const NUMBER_WORDS: Record<string, number> = {
  ein: 1,
  eine: 1,
  einen: 1,
  einem: 1,
  einer: 1,
  eins: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  fünf: 5,
  fuenf: 5,
  sechs: 6,
  halb: 0.5,
  halbe: 0.5,
  halben: 0.5,
  halbes: 0.5,
  viertel: 0.25,
  anderthalb: 1.5,
  eineinhalb: 1.5,
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function detectOccasion(lower: string): FoodLogOccasion {
  if (
    /(kolleg|geburtstag|eingeladen|einladung|freunde|freundin|familie|feier|party|restaurant|caf[eé]|kantine|büro|buero|oma|eltern|hochzeit)/.test(
      lower,
    )
  ) {
    return 'invitation';
  }
  if (
    /(heißhunger|heisshunger|verlockung|nicht widerstehen|lust auf|genascht|nasch|sünde|suende|schwach geworden)/.test(
      lower,
    )
  ) {
    return 'craving';
  }
  if (/(spontan|zwischendurch|unterwegs|schnell|snack|bäcker|baecker|kiosk|tanke|gerade|eben)/.test(lower)) {
    return 'spontaneous';
  }
  return 'regular';
}

function detectExplicitMealSlot(lower: string): MealSlot | null {
  if (/(frühstück|fruehstueck|morgens)/.test(lower)) return 'breakfast';
  if (/(mittag|mittags|mittagessen)/.test(lower)) return 'lunch';
  if (/(abend|abends|abendessen)/.test(lower)) return 'dinner';
  if (/(nachtisch|dessert)/.test(lower)) return 'dessert';
  if (/(snack|zwischendurch|nachmittag|kaffee und kuchen|kaffeepause)/.test(lower)) return 'snack';
  return null;
}

export interface ParsedVoiceFoodLog {
  title: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  mealSlot: MealSlot;
  occasion: FoodLogOccasion;
  matchedItems: string[];
  notes: string;
  transcript: string;
}

/**
 * Parst natürlich gesprochene deutsche Sätze über tatsächlich gegessene Mahlzeiten oder Snacks
 * (z. B. "Gerade ein Stück Käsekuchen und einen Cappuccino beim Kollegen zum Geburtstag gegessen").
 */
export function parseVoiceFoodLog(rawTranscript: string): ParsedVoiceFoodLog {
  const transcript = rawTranscript.replace(/\s+/g, ' ').trim();
  const lower = transcript.toLowerCase();
  const occasion = detectOccasion(lower);
  const explicitSlot = detectExplicitMealSlot(lower);

  // Explizite Kalorienangabe (z. B. "450 kcal" oder "300 Kalorien") erkennen
  const explicitKcalMatch = lower.match(/(\d{2,4})\s*(?:kcal|kalorien)(?![a-zäöüß])/i);
  const explicitKcal = explicitKcalMatch ? Number(explicitKcalMatch[1]) : null;

  // Segmente nach "und", "+", "," oder "mit" aufteilen, damit mehrere Lebensmittel separat gezählt werden
  const segments = transcript
    .split(/\s*(?:\bund\b|\bmit\b|\+|,|;)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  interface MatchedHit {
    entry: EverydayFoodEntry;
    multiplier: number;
    gramsOrMl: number | null;
    label: string;
  }

  const hits: MatchedHit[] = [];
  const usedDisplayNames = new Set<string>();

  for (const segment of segments) {
    const segLower = segment.toLowerCase();

    // Längstes passendes Keyword bevorzugen (z. B. "käsekuchen" vor "kuchen", "belegtes brötchen" vor "brötchen")
    let bestEntry: EverydayFoodEntry | null = null;
    let bestKeywordLen = 0;

    for (const entry of EVERYDAY_FOOD_DB) {
      for (const kw of entry.keywords) {
        const re = new RegExp(`(?<![a-zäöüß])${escapeRegExp(kw)}(?![a-zäöüß])`, 'i');
        if (re.test(segLower) && kw.length > bestKeywordLen) {
          bestEntry = entry;
          bestKeywordLen = kw.length;
        }
      }
    }

    if (!bestEntry || usedDisplayNames.has(bestEntry.displayName)) continue;
    usedDisplayNames.add(bestEntry.displayName);

    // Prüfen ob Gramm/ml genannt wurden (z. B. "200 Gramm Magerquark", "300 ml Cola")
    const gramMatch = segLower.match(
      /(\d+(?:[.,]\d+)?)\s*(?:g|gramm|ml|milliliter)(?![a-zäöüß])/i,
    );
    let gramsOrMl: number | null = null;
    let multiplier = 1;

    if (gramMatch && bestEntry.kcalPer100 != null) {
      gramsOrMl = Number(gramMatch[1].replace(',', '.'));
    } else {
      // Sonderfall "Stück Pizza" -> 1 Stück = ~0.35 ganze Pizza (~290 kcal)
      const isPizzaSlice =
        bestEntry.displayName === 'Pizza' && /(stück|stueck|slice|pizzastück)/i.test(segLower);

      const numDigitMatch = segLower.match(/(\d+(?:[.,]\d+)?)/);
      if (numDigitMatch) {
        multiplier = Math.min(10, Math.max(0.25, Number(numDigitMatch[1].replace(',', '.'))));
      } else {
        for (const [word, val] of Object.entries(NUMBER_WORDS)) {
          const wordRe = new RegExp(`(?<![a-zäöüß])${word}(?![a-zäöüß])`, 'i');
          if (wordRe.test(segLower)) {
            multiplier = val;
            break;
          }
        }
      }

      if (isPizzaSlice) {
        multiplier = Number((multiplier * 0.35).toFixed(2));
      }
    }

    const label =
      gramsOrMl != null
        ? `${Math.round(gramsOrMl)} g ${bestEntry.displayName}`
        : multiplier === 0.5
          ? `½ ${bestEntry.displayName}`
          : multiplier > 1 && Number.isInteger(multiplier)
            ? `${multiplier}× ${bestEntry.displayName}`
            : bestEntry.displayName;

    hits.push({ entry: bestEntry, multiplier, gramsOrMl, label });
  }

  let totalKcal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;

  for (const hit of hits) {
    if (hit.gramsOrMl != null && hit.entry.kcalPer100 != null) {
      const factor = hit.gramsOrMl / 100;
      totalKcal += hit.entry.kcalPer100 * factor;
      totalProtein += (hit.entry.proteinPer100 ?? 0) * factor;
      totalCarbs += (hit.entry.carbsPer100 ?? 0) * factor;
      totalFat += (hit.entry.fatPer100 ?? 0) * factor;
    } else {
      totalKcal += hit.entry.kcalPerUnit * hit.multiplier;
      totalProtein += hit.entry.proteinPerUnit * hit.multiplier;
      totalCarbs += hit.entry.carbsPerUnit * hit.multiplier;
      totalFat += hit.entry.fatPerUnit * hit.multiplier;
    }
  }

  const finalKcal =
    explicitKcal != null && explicitKcal > 0 ? Math.round(explicitKcal) : Math.round(totalKcal);

  const matchedItems = hits.map((h) => h.label);
  const title =
    matchedItems.length > 0
      ? matchedItems.join(' & ')
      : buildFallbackSpokenTitle(transcript);

  const mealSlot: MealSlot =
    explicitSlot ?? hits[0]?.entry.defaultSlot ?? (occasion === 'invitation' ? 'snack' : 'snack');

  return {
    title,
    caloriesKcal: finalKcal,
    proteinG: Number(totalProtein.toFixed(1)),
    carbsG: Number(totalCarbs.toFixed(1)),
    fatG: Number(totalFat.toFixed(1)),
    mealSlot,
    occasion,
    matchedItems,
    notes: transcript,
    transcript,
  };
}

function buildFallbackSpokenTitle(transcript: string): string {
  const cleaned = transcript
    .replace(
      /^(?:ich habe|hab|habe|gerade|eben|vorhin|heute|spontan|leider)\s+/i,
      '',
    )
    .replace(/\s+(?:gegessen|getrunken|gehabt|verspeist|genascht)[.!?]*$/i, '')
    .trim();
  if (!cleaned) return 'Spontane Mahlzeit';
  const short = cleaned.length > 64 ? `${cleaned.slice(0, 61).trim()}…` : cleaned;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

// -----------------------------------------------------------------------------
// Gemini Vision Foto-Analyse Prompt & JSON-Parser
// -----------------------------------------------------------------------------

export const MEAL_PHOTO_GEMINI_PROMPT = `Du bist ein sachlicher, hilfreicher deutschsprachiger Ernährungsberater.
Analysiere das Foto einer Mahlzeit, eines Snacks oder eines Getränks und schätze realistische Nährwerte für die sichtbare Portion.
Antworte AUSSCHLIESSLICH als gültiges JSON-Objekt mit genau diesen Feldern (keine Markdown-Codeblöcke, kein Zusatztext):
{
  "title": "Kurzer, klarer deutscher Name des Gerichts (z. B. 'Stück Käsekuchen mit Cappuccino' oder 'Hähnchen-Reis-Bowl')",
  "estimated_portion": "Geschätzte sichtbare Menge auf Deutsch (z. B. '1 Teller (~380 g)' oder '1 Stück (~140 g)')",
  "calories_kcal": 420,
  "protein_g": 24.5,
  "carbs_g": 45.0,
  "fat_g": 15.0,
  "meal_slot": "breakfast | lunch | dinner | dessert | snack",
  "confidence": "high | medium | low",
  "notes": "Kurzer sachlicher 1-Satz-Hinweis auf Deutsch zu erkannten Zutaten / Unsicherheiten (z. B. Öl, Sauce, genaue Größe)."
}
Regeln:
- Realistische deutsche Standard-Portionsgrößen annehmen, nicht extrem über- oder unterschätzen.
- Wenn kein Essen oder Getränk erkennbar ist, setze calories_kcal auf 0, confidence auf "low" und erkläre das kurz in notes.`;

const VALID_MEAL_SLOTS = new Set<MealSlot>(['breakfast', 'lunch', 'dinner', 'dessert', 'snack']);
const VALID_CONFIDENCE = new Set<'high' | 'medium' | 'low'>(['high', 'medium', 'low']);

function clampNum(val: unknown, min: number, max: number, decimals = 1): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  const clamped = Math.min(max, Math.max(min, num));
  return decimals === 0 ? Math.round(clamped) : Number(clamped.toFixed(decimals));
}

/**
 * Parst und validiert die JSON-Antwort von Google Gemini Vision für ein Essensfoto.
 */
export function parseGeminiMealPhotoJson(rawText: string): MealPhotoAnalysisResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    } else {
      throw new Error('Die KI-Antwort konnte nicht als Nährwert-JSON gelesen werden.');
    }
  }

  const rawSlot = String(parsed.meal_slot ?? parsed.mealSlot ?? 'snack').toLowerCase().trim();
  const mealSlot: MealSlot = VALID_MEAL_SLOTS.has(rawSlot as MealSlot)
    ? (rawSlot as MealSlot)
    : 'snack';

  const rawConfidence = String(parsed.confidence ?? 'medium').toLowerCase().trim();
  const confidence: 'high' | 'medium' | 'low' = VALID_CONFIDENCE.has(
    rawConfidence as 'high' | 'medium' | 'low',
  )
    ? (rawConfidence as 'high' | 'medium' | 'low')
    : 'medium';

  const title = String(parsed.title ?? '').trim() || 'Erkannte Mahlzeit';
  const estimatedPortion =
    String(parsed.estimated_portion ?? parsed.estimatedPortion ?? '').trim() || '1 Portion';
  const notes = String(parsed.notes ?? '').trim();

  return {
    title,
    estimatedPortion,
    caloriesKcal: clampNum(parsed.calories_kcal ?? parsed.caloriesKcal, 0, 5000, 0),
    proteinG: clampNum(parsed.protein_g ?? parsed.proteinG, 0, 350, 1),
    carbsG: clampNum(parsed.carbs_g ?? parsed.carbsG, 0, 600, 1),
    fatG: clampNum(parsed.fat_g ?? parsed.fatG, 0, 300, 1),
    mealSlot,
    confidence,
    notes,
  };
}
