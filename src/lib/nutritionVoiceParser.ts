import { DEFAULT_STORES } from './nutritionPlanner';
import type {
  Recipe,
  RecipeCategory,
  RecipeIngredient,
  RecipeRating,
} from '../types/nutritionPlanner';

export interface ParsedVoiceFeedback {
  transcript: string;
  rating: RecipeRating | null;
  note: string;
  matchedRecipeId: string | null;
  matchedRecipeTitle: string | null;
}

export interface ParsedVoiceShoppingItem {
  transcript: string;
  name: string;
  amount: number | null;
  unit: string;
  store: string;
}

export interface ParsedVoiceDeal {
  transcript: string;
  store: string | null;
  itemName: string;
  priceEur: number | null;
}

export interface ParsedVoiceRecipe {
  transcript: string;
  title: string;
  category: RecipeCategory;
  servings: number;
  prepMinutes: number | null;
  caloriesKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  macrosEstimatedFromIngredients: boolean;
  ingredients: RecipeIngredient[];
  instructions: string;
  rating: RecipeRating | null;
  tasteNotes: string;
  isGuiltyPleasure: boolean;
  detectedHighlights: string[];
}

const NUMBER_WORDS: Record<string, number> = {
  ein: 1,
  eine: 1,
  einen: 1,
  einer: 1,
  einem: 1,
  eines: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  fünf: 5,
  fuenf: 5,
  sechs: 6,
  sieben: 7,
  acht: 8,
  neun: 9,
  zehn: 10,
};

const SKIP_PATTERNS = [
  /\bnicht\s+nochmal\b/i,
  /\bnicht\s+noch\s+mal\b/i,
  /\bnie\s+wieder\b/i,
  /\bwar\s+nichts\b/i,
  /\bhat\s+mir\s+nicht\s+geschmeckt\b/i,
  /\bschmeckt\s+nicht\b/i,
  /\bnicht\s+lecker\b/i,
  /\bnicht\s+gut\b/i,
  /\bdurchgefallen\b/i,
  /\bflop\b/i,
  /\bskip\b/i,
];

const FAVORITE_PATTERNS = [
  /\bliebling(?:sgericht|srezept)?\b/i,
  /\bfavorit\b/i,
  /\bmega(?:\s+lecker)?\b/i,
  /\bhammer\b/i,
  /\bgenial\b/i,
  /\bperfekt\b/i,
  /\btop\b/i,
  /\bliebe\s+(?:es|ich)\b/i,
  /\b10\s*von\s*10\b/i,
  /\b5\s*sterne\b/i,
  /\bsuper\s+lecker\b/i,
];

const GOOD_PATTERNS = [
  /\bwar\s+was\b/i,
  /\bwar\s+gut\b/i,
  /\bsehr\s+gut\b/i,
  /\bgut\b/i,
  /\blecker\b/i,
  /\bsolide\b/i,
  /\bokay\b/i,
  /\bok\b/i,
  /\bgerne\s+wieder\b/i,
  /\bkann\s+man\s+machen\b/i,
];

/**
 * Parst gesprochenes deutsches Geschmacks-Feedback zu einem Gericht:
 * erkennt Bewertung ("Liebling" / "Gut" / "Nicht nochmal"), optional passendes Rezept
 * aus dem Kochbuch und bereinigt die persönliche Notiz.
 */
export function parseVoiceTasteFeedback(
  transcript: string,
  recipes: Pick<Recipe, 'id' | 'title'>[] = [],
): ParsedVoiceFeedback {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();

  let rating: RecipeRating | null = null;
  if (SKIP_PATTERNS.some((rx) => rx.test(clean))) {
    rating = 'skip';
  } else if (FAVORITE_PATTERNS.some((rx) => rx.test(clean))) {
    rating = 'favorite';
  } else if (GOOD_PATTERNS.some((rx) => rx.test(clean))) {
    rating = 'good';
  }

  // Optional passendes Rezept aus dem Kochbuch finden
  let matchedRecipe: Pick<Recipe, 'id' | 'title'> | null = null;
  let bestScore = 0;

  for (const recipe of recipes) {
    const titleLower = recipe.title.toLowerCase();
    if (lower.includes(titleLower)) {
      if (titleLower.length > bestScore) {
        bestScore = titleLower.length;
        matchedRecipe = recipe;
      }
      continue;
    }
    const words = titleLower
      .split(/[\s\-(),]+/)
      .filter((w) => w.length >= 4);
    const hits = words.filter((w) => lower.includes(w));
    const score = hits.reduce((sum, w) => sum + w.length, 0);
    if (hits.length > 0 && score > bestScore) {
      bestScore = score;
      matchedRecipe = recipe;
    }
  }

  // Notiz säubern (Rezepttitel am Satzanfang und isolierte Rating-Trigger-Präfixe abziehen, aber Kontext erhalten)
  let note = clean;
  if (matchedRecipe) {
    const escaped = matchedRecipe.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    note = note.replace(new RegExp(`^${escaped}[,:\\-\\s]*`, 'i'), '').trim();
  }
  note = note
    .replace(/^(?:bewertung|feedback|notiz)[:\s]+/i, '')
    .replace(/^(?:war\s+)?(?:mein\s+)?(?:liebling|favorit|gut|lecker|nicht\s+nochmal|nicht\s+noch\s+mal|war\s+nichts|war\s+was)[,:\-\s!]*/i, '')
    .trim();

  if (note) {
    note = note.charAt(0).toUpperCase() + note.slice(1);
  }

  return {
    transcript: clean,
    rating,
    note,
    matchedRecipeId: matchedRecipe?.id ?? null,
    matchedRecipeTitle: matchedRecipe?.title ?? null,
  };
}

function detectStoreFromText(text: string, customStores: string[] = []): { store: string | null; stripped: string } {
  const allStores = Array.from(new Set([...customStores, ...DEFAULT_STORES])).filter(
    (s) => s.toLowerCase() !== 'sonstiges',
  );

  for (const store of allStores) {
    const escaped = store.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(`(?:\\b(?:bei|im|in|von|aus|beim)\\s+)?\\b${escaped}\\b`, 'i');
    if (rx.test(text)) {
      const stripped = text.replace(rx, ' ').replace(/\s+/g, ' ').trim();
      return { store, stripped };
    }
  }

  return { store: null, stripped: text };
}

/**
 * Parst deutsche Spracheingabe für die Einkaufsliste, z. B.:
 * - "500 Gramm Magerquark bei Lidl"
 * - "2 Liter Hafermilch dm"
 * - "3 Äpfel Penny"
 */
export function parseVoiceShoppingItem(
  transcript: string,
  customStores: string[] = [],
  fallbackStore = 'Sonstiges',
): ParsedVoiceShoppingItem {
  let working = transcript.trim().replace(/^(?:kaufe|kaufen|brauche|noch|bitte)\s+/i, '');

  const storeResult = detectStoreFromText(working, customStores);
  working = storeResult.stripped;

  let amount: number | null = null;
  let unit = '';

  // Zuerst Zahl + Einheit am Anfang suchen
  const qtyRegex =
    /^(\d+(?:[.,]\d+)?|\b(?:ein|eine|einen|zwei|drei|vier|fünf|fuenf|sechs|sieben|acht|neun|zehn)\b)\s*(kg|kilogramm|g|gramm|ml|milliliter|l|liter|stück|stueck|stk\.?|packung(?:en)?|dose(?:n)?|becher|bund|el|tl)?\b\s*/i;

  const match = working.match(qtyRegex);
  if (match) {
    const rawNum = match[1].toLowerCase();
    const parsedNum =
      NUMBER_WORDS[rawNum] ?? Number.parseFloat(rawNum.replace(',', '.'));
    if (!Number.isNaN(parsedNum) && parsedNum > 0) {
      amount = parsedNum;
      const rawUnit = (match[2] ?? '').toLowerCase();
      if (rawUnit === 'kilogramm' || rawUnit === 'kg') unit = 'kg';
      else if (rawUnit === 'gramm' || rawUnit === 'g') unit = 'g';
      else if (rawUnit === 'milliliter' || rawUnit === 'ml') unit = 'ml';
      else if (rawUnit === 'liter' || rawUnit === 'l') unit = 'l';
      else if (rawUnit.startsWith('stück') || rawUnit.startsWith('stueck') || rawUnit.startsWith('stk')) unit = 'Stück';
      else if (rawUnit.startsWith('packung')) unit = 'Packung';
      else if (rawUnit.startsWith('dose')) unit = 'Dose';
      else if (rawUnit === 'becher') unit = 'Becher';
      else if (rawUnit === 'bund') unit = 'Bund';
      else if (rawUnit === 'el') unit = 'EL';
      else if (rawUnit === 'tl') unit = 'TL';
      else unit = 'Stück';

      working = working.slice(match[0].length).trim();
    }
  }

  const cleanName = working
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, '')
    .trim();

  const finalName = cleanName
    ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
    : transcript.trim();

  return {
    transcript: transcript.trim(),
    name: finalName,
    amount,
    unit,
    store: storeResult.store ?? fallbackStore,
  };
}

/**
 * Parst deutsche Spracheingabe für ein Wochenangebot aus dem Prospekt, z. B.:
 * - "Lidl Skyr 1 Euro 19"
 * - "Rewe Hähnchenbrust 4,49 Euro"
 * - "Penny Brokkoli 99 Cent"
 */
export function parseVoiceWeeklyDeal(
  transcript: string,
  customStores: string[] = [],
): ParsedVoiceDeal {
  let working = transcript.trim();
  const storeResult = detectStoreFromText(working, customStores);
  working = storeResult.stripped;

  let priceEur: number | null = null;

  // Muster 1: "1 Euro 19" / "4 € 49"
  const euroCentMatch = working.match(/(\d{1,3})\s*(?:euro|€)\s*(\d{1,2})\b/i);
  if (euroCentMatch) {
    const euros = Number(euroCentMatch[1]);
    const cents = Number(euroCentMatch[2].padEnd(2, '0').slice(0, 2));
    priceEur = Number((euros + cents / 100).toFixed(2));
    working = working.replace(euroCentMatch[0], ' ');
  } else {
    // Muster 2: "1,19 Euro" / "4.49 €" / "1 Komma 19"
    const decimalMatch = working.match(
      /(\d{1,3})\s*(?:[.,]|komma)\s*(\d{1,2})\s*(?:euro|€)?/i,
    );
    if (decimalMatch) {
      const euros = Number(decimalMatch[1]);
      const cents = Number(decimalMatch[2].padEnd(2, '0').slice(0, 2));
      priceEur = Number((euros + cents / 100).toFixed(2));
      working = working.replace(decimalMatch[0], ' ');
    } else {
      // Muster 3: "99 Cent"
      const centMatch = working.match(/(\d{1,3})\s*cent\b/i);
      if (centMatch) {
        priceEur = Number((Number(centMatch[1]) / 100).toFixed(2));
        working = working.replace(centMatch[0], ' ');
      } else {
        // Muster 4: "3 Euro"
        const wholeEuroMatch = working.match(/(\d{1,3})\s*(?:euro|€)\b/i);
        if (wholeEuroMatch) {
          priceEur = Number(wholeEuroMatch[1]);
          working = working.replace(wholeEuroMatch[0], ' ');
        }
      }
    }
  }

  const itemName = working
    .replace(/\b(?:für|fuer|kostet|nur|angebot|prospekt)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, '')
    .trim();

  return {
    transcript: transcript.trim(),
    store: storeResult.store,
    itemName: itemName ? itemName.charAt(0).toUpperCase() + itemName.slice(1) : '',
    priceEur,
  };
}

// -----------------------------------------------------------------------------
// Komplettes Rezept per deutscher Spracheingabe parsen (+ Nährwert-Schätzung)
// -----------------------------------------------------------------------------

interface NutrientEntry {
  keywords: string[];
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  /** Typisches Gewicht in Gramm für 1 Stück */
  gramsPerPiece?: number;
  /** Typisches Gewicht / Abtropfgewicht in Gramm für 1 Dose / Glas */
  gramsPerCan?: number;
  /** Typisches Gewicht in Gramm bei Mengenangabe ohne Zahl (z. B. "Knoblauch", "Tomatenmark ein bisschen") */
  defaultLooseGrams?: number;
}

// Wichtig: Spezifischere Zutaten (z. B. Tomatenmark, Passierte Tomaten, Kidneybohnen, Knoblauch)
// stehen VOR allgemeineren Begriffen (z. B. Tomaten, Bohnen, Zwiebel).
const GERMAN_INGREDIENT_NUTRIENTS: NutrientEntry[] = [
  { keywords: ['hähnchen', 'haehnchen', 'huhn', 'pute', 'putenbrust'], kcalPer100g: 115, proteinPer100g: 23, carbsPer100g: 0, fatPer100g: 2, gramsPerPiece: 160 },
  { keywords: ['rinderhack', 'tatar', 'rindfleisch'], kcalPer100g: 165, proteinPer100g: 21, carbsPer100g: 0, fatPer100g: 9, gramsPerPiece: 150 },
  { keywords: ['hackfleisch', 'hack', 'schweinehack', 'gemischtes hack'], kcalPer100g: 210, proteinPer100g: 19, carbsPer100g: 0, fatPer100g: 15, gramsPerPiece: 150 },
  { keywords: ['kochschinken', 'schinken'], kcalPer100g: 115, proteinPer100g: 20, carbsPer100g: 1, fatPer100g: 3, gramsPerPiece: 30 },
  { keywords: ['speck', 'bacon'], kcalPer100g: 340, proteinPer100g: 16, carbsPer100g: 0.5, fatPer100g: 30, gramsPerPiece: 25 },
  { keywords: ['lachs', 'räucherlachs'], kcalPer100g: 190, proteinPer100g: 20, carbsPer100g: 0, fatPer100g: 12, gramsPerPiece: 125 },
  { keywords: ['thunfisch'], kcalPer100g: 110, proteinPer100g: 25, carbsPer100g: 0, fatPer100g: 1, gramsPerPiece: 150, gramsPerCan: 150 },
  { keywords: ['garnelen', 'shrimps'], kcalPer100g: 85, proteinPer100g: 19, carbsPer100g: 0, fatPer100g: 1 },
  { keywords: ['tofu'], kcalPer100g: 130, proteinPer100g: 14, carbsPer100g: 2, fatPer100g: 7, gramsPerPiece: 200 },
  { keywords: ['skyr'], kcalPer100g: 63, proteinPer100g: 11, carbsPer100g: 4, fatPer100g: 0.2, gramsPerPiece: 450 },
  { keywords: ['magerquark', 'quark'], kcalPer100g: 68, proteinPer100g: 12, carbsPer100g: 4, fatPer100g: 0.3, gramsPerPiece: 250 },
  { keywords: ['körniger frischkäse', 'hüttenkäse'], kcalPer100g: 92, proteinPer100g: 13, carbsPer100g: 2, fatPer100g: 3.5, gramsPerPiece: 200 },
  { keywords: ['frischkäse', 'ricotta'], kcalPer100g: 150, proteinPer100g: 9, carbsPer100g: 4, fatPer100g: 11, gramsPerPiece: 175 },
  { keywords: ['sahne', 'schlagsahne', 'creme fraiche', 'schmand'], kcalPer100g: 240, proteinPer100g: 2.5, carbsPer100g: 3.5, fatPer100g: 24, gramsPerPiece: 200 },
  { keywords: ['joghurt'], kcalPer100g: 62, proteinPer100g: 5, carbsPer100g: 4.5, fatPer100g: 2, gramsPerPiece: 150 },
  { keywords: ['feta'], kcalPer100g: 220, proteinPer100g: 17, carbsPer100g: 1, fatPer100g: 16, gramsPerPiece: 150 },
  { keywords: ['mozzarella'], kcalPer100g: 185, proteinPer100g: 19, carbsPer100g: 1, fatPer100g: 11, gramsPerPiece: 125 },
  { keywords: ['käse', 'cheddar', 'parmesan', 'gouda'], kcalPer100g: 330, proteinPer100g: 25, carbsPer100g: 1, fatPer100g: 25, gramsPerPiece: 30 },
  { keywords: ['eier', 'ei'], kcalPer100g: 145, proteinPer100g: 12.5, carbsPer100g: 1, fatPer100g: 10, gramsPerPiece: 60 },
  { keywords: ['hafermilch', 'mandelmilch', 'sojamilch'], kcalPer100g: 42, proteinPer100g: 1.5, carbsPer100g: 6, fatPer100g: 1.5 },
  { keywords: ['kokosmilch'], kcalPer100g: 120, proteinPer100g: 1.5, carbsPer100g: 3, fatPer100g: 11, gramsPerCan: 400 },
  { keywords: ['milch'], kcalPer100g: 47, proteinPer100g: 3.4, carbsPer100g: 4.8, fatPer100g: 1.5 },
  { keywords: ['haferflocken', 'oats'], kcalPer100g: 370, proteinPer100g: 13.5, carbsPer100g: 59, fatPer100g: 7 },
  { keywords: ['reis', 'basmatireis', 'jasminreis'], kcalPer100g: 350, proteinPer100g: 7.5, carbsPer100g: 78, fatPer100g: 0.8 },
  { keywords: ['couscous', 'bulgur', 'quinoa'], kcalPer100g: 360, proteinPer100g: 13, carbsPer100g: 68, fatPer100g: 2.5 },
  { keywords: ['nudeln', 'spaghetti', 'pasta', 'penne'], kcalPer100g: 350, proteinPer100g: 12, carbsPer100g: 69, fatPer100g: 2 },
  { keywords: ['gnocchi'], kcalPer100g: 165, proteinPer100g: 4, carbsPer100g: 35, fatPer100g: 0.8, gramsPerPiece: 400 },
  { keywords: ['kartoffeln', 'süßkartoffel'], kcalPer100g: 75, proteinPer100g: 2, carbsPer100g: 16, fatPer100g: 0.1, gramsPerPiece: 120 },
  { keywords: ['wrap', 'tortilla'], kcalPer100g: 295, proteinPer100g: 10, carbsPer100g: 46, fatPer100g: 7, gramsPerPiece: 60 },
  { keywords: ['brot', 'brötchen', 'toast'], kcalPer100g: 245, proteinPer100g: 9, carbsPer100g: 45, fatPer100g: 2.5, gramsPerPiece: 50 },
  { keywords: ['mehl'], kcalPer100g: 345, proteinPer100g: 10, carbsPer100g: 71, fatPer100g: 1.5 },
  { keywords: ['kidneybohnen', 'schwarze bohnen', 'weiße bohnen'], kcalPer100g: 112, proteinPer100g: 8, carbsPer100g: 16, fatPer100g: 0.6, gramsPerCan: 255 },
  { keywords: ['mais', 'zuckermais'], kcalPer100g: 86, proteinPer100g: 3.2, carbsPer100g: 16, fatPer100g: 1.2, gramsPerCan: 285 },
  { keywords: ['linsen', 'rote linsen'], kcalPer100g: 340, proteinPer100g: 24, carbsPer100g: 56, fatPer100g: 1.5, gramsPerCan: 250 },
  { keywords: ['kichererbsen', 'bohnen', 'edamame', 'erbsen'], kcalPer100g: 120, proteinPer100g: 8.5, carbsPer100g: 15, fatPer100g: 2.5, gramsPerCan: 255 },
  { keywords: ['proteinpulver', 'whey'], kcalPer100g: 380, proteinPer100g: 78, carbsPer100g: 6, fatPer100g: 4.5, defaultLooseGrams: 30 },
  { keywords: ['tomatenmark'], kcalPer100g: 95, proteinPer100g: 4.5, carbsPer100g: 17, fatPer100g: 0.5, gramsPerPiece: 25, defaultLooseGrams: 25 },
  { keywords: ['passierte tomaten', 'gehackte tomaten', 'stückige tomaten', 'dosentomaten'], kcalPer100g: 26, proteinPer100g: 1.3, carbsPer100g: 4.2, fatPer100g: 0.2, gramsPerCan: 400 },
  { keywords: ['brokkoli', 'blumenkohl'], kcalPer100g: 34, proteinPer100g: 3, carbsPer100g: 4, fatPer100g: 0.3, gramsPerPiece: 400 },
  { keywords: ['paprika'], kcalPer100g: 31, proteinPer100g: 1, carbsPer100g: 6, fatPer100g: 0.3, gramsPerPiece: 150 },
  { keywords: ['gurke', 'salatgurke', 'zucchini'], kcalPer100g: 15, proteinPer100g: 0.7, carbsPer100g: 2.5, fatPer100g: 0.2, gramsPerPiece: 350 },
  { keywords: ['tomaten', 'cherrytomaten'], kcalPer100g: 22, proteinPer100g: 1, carbsPer100g: 3.5, fatPer100g: 0.2, gramsPerPiece: 100, gramsPerCan: 400 },
  { keywords: ['karotten', 'möhren'], kcalPer100g: 39, proteinPer100g: 1, carbsPer100g: 8, fatPer100g: 0.2, gramsPerPiece: 80 },
  { keywords: ['knoblauch'], kcalPer100g: 140, proteinPer100g: 6, carbsPer100g: 28, fatPer100g: 0.5, gramsPerPiece: 5, defaultLooseGrams: 8 },
  { keywords: ['zwiebel'], kcalPer100g: 40, proteinPer100g: 1.2, carbsPer100g: 8, fatPer100g: 0.1, gramsPerPiece: 80, defaultLooseGrams: 80 },
  { keywords: ['spinat', 'salat', 'rucola', 'rotkohl'], kcalPer100g: 23, proteinPer100g: 2.5, carbsPer100g: 2, fatPer100g: 0.3, gramsPerPiece: 150 },
  { keywords: ['champignons', 'pilze'], kcalPer100g: 22, proteinPer100g: 3, carbsPer100g: 1, fatPer100g: 0.3 },
  { keywords: ['avocado'], kcalPer100g: 160, proteinPer100g: 2, carbsPer100g: 2, fatPer100g: 15, gramsPerPiece: 150 },
  { keywords: ['banane'], kcalPer100g: 89, proteinPer100g: 1.1, carbsPer100g: 22, fatPer100g: 0.3, gramsPerPiece: 120 },
  { keywords: ['apfel', 'birne'], kcalPer100g: 52, proteinPer100g: 0.3, carbsPer100g: 13, fatPer100g: 0.2, gramsPerPiece: 150 },
  { keywords: ['beeren', 'himbeeren', 'blaubeeren', 'erdbeeren'], kcalPer100g: 45, proteinPer100g: 1, carbsPer100g: 9, fatPer100g: 0.3 },
  { keywords: ['pesto'], kcalPer100g: 420, proteinPer100g: 5, carbsPer100g: 6, fatPer100g: 42, defaultLooseGrams: 30 },
  { keywords: ['olivenöl', 'rapsöl', 'öl'], kcalPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100, defaultLooseGrams: 10 },
  { keywords: ['butter'], kcalPer100g: 740, proteinPer100g: 0.7, carbsPer100g: 0.6, fatPer100g: 82, defaultLooseGrams: 15 },
  { keywords: ['honig', 'ahornsirup'], kcalPer100g: 304, proteinPer100g: 0.4, carbsPer100g: 82, fatPer100g: 0, defaultLooseGrams: 15 },
  { keywords: ['schokolade', 'zartbitter'], kcalPer100g: 540, proteinPer100g: 7, carbsPer100g: 45, fatPer100g: 36, defaultLooseGrams: 25 },
  { keywords: ['backkakao', 'kakao'], kcalPer100g: 290, proteinPer100g: 20, carbsPer100g: 14, fatPer100g: 12, defaultLooseGrams: 10 },
  { keywords: ['nüsse', 'mandeln', 'walnüsse', 'cashew', 'erdnussbutter'], kcalPer100g: 600, proteinPer100g: 20, carbsPer100g: 14, fatPer100g: 52, defaultLooseGrams: 25 },
  { keywords: ['chiasamen', 'leinsamen', 'sesam'], kcalPer100g: 486, proteinPer100g: 17, carbsPer100g: 12, fatPer100g: 31, defaultLooseGrams: 10 },
  { keywords: ['sojasauce'], kcalPer100g: 53, proteinPer100g: 8, carbsPer100g: 5, fatPer100g: 0, defaultLooseGrams: 15 },
  { keywords: ['keks', 'butterkeks'], kcalPer100g: 440, proteinPer100g: 8, carbsPer100g: 72, fatPer100g: 13, gramsPerPiece: 8 },
];

function ingredientToEstimatedGrams(ing: RecipeIngredient, entry: NutrientEntry): number {
  const u = ing.unit.trim().toLowerCase();
  if (ing.amount == null) {
    return entry.defaultLooseGrams ?? entry.gramsPerPiece ?? 30;
  }
  const amt = ing.amount;
  if (u === 'g' || u === 'gramm' || u === 'ml' || u === 'milliliter') return amt;
  if (u === 'kg' || u === 'kilogramm' || u === 'l' || u === 'liter') return amt * 1000;
  if (u === 'el') return amt * 15;
  if (u === 'tl') return amt * 5;
  if (u === 'prise') return amt * 1;
  if (u === 'dose') return amt * (entry.gramsPerCan ?? 400);
  if (u === 'packung' || u === 'becher') return amt * (entry.gramsPerPiece ?? 200);
  if (u === 'bund') return amt * 50;
  return amt * (entry.gramsPerPiece ?? 100);
}

/**
 * Schätzt Kalorien & Makronährstoffe pro Portion anhand der erkannten Zutatenliste
 * (als praktischer Startwert, falls beim Einsprechen keine Nährwerte genannt wurden).
 */
export function estimateRecipeMacrosFromIngredients(
  ingredients: RecipeIngredient[],
  servings = 1,
): { kcal: number; proteinG: number; carbsG: number; fatG: number; matchedCount: number } {
  let totalKcal = 0;
  let totalP = 0;
  let totalC = 0;
  let totalF = 0;
  let matchedCount = 0;

  for (const ing of ingredients) {
    const lower = ing.name.toLowerCase();
    const matched = GERMAN_INGREDIENT_NUTRIENTS.find((entry) =>
      entry.keywords.some((kw) =>
        kw.length <= 2 ? new RegExp(`\\b${kw}\\b`, 'i').test(lower) : lower.includes(kw),
      ),
    );
    if (!matched) continue;
    matchedCount += 1;
    const grams = ingredientToEstimatedGrams(ing, matched);
    const factor = grams / 100;
    totalKcal += matched.kcalPer100g * factor;
    totalP += matched.proteinPer100g * factor;
    totalC += matched.carbsPer100g * factor;
    totalF += matched.fatPer100g * factor;
  }

  const div = Math.max(0.5, servings || 1);
  return {
    kcal: Math.round(totalKcal / div),
    proteinG: Number((totalP / div).toFixed(1)),
    carbsG: Number((totalC / div).toFixed(1)),
    fatG: Number((totalF / div).toFixed(1)),
    matchedCount,
  };
}

function parseSpokenNumber(token: string): number | null {
  const lower = token.trim().toLowerCase();
  if (lower === 'halb' || lower === 'halbe' || lower === 'halben' || lower === 'halbes') return 0.5;
  if (lower in NUMBER_WORDS) return NUMBER_WORDS[lower];
  const num = Number.parseFloat(lower.replace(',', '.'));
  return Number.isNaN(num) ? null : num;
}

function normalizeSpokenUnit(rawUnit: string): string {
  const u = rawUnit.trim().toLowerCase();
  if (!u) return 'Stück';
  if (u === 'gramm' || u === 'g') return 'g';
  if (u === 'kilogramm' || u === 'kilo' || u === 'kg') return 'kg';
  if (u === 'milliliter' || u === 'ml') return 'ml';
  if (u === 'liter' || u === 'l') return 'l';
  if (u.startsWith('esslöffel') || u.startsWith('essloeffel') || u === 'el') return 'EL';
  if (u.startsWith('teelöffel') || u.startsWith('teeloeffel') || u === 'tl') return 'TL';
  if (u.startsWith('dose')) return 'Dose';
  if (u.startsWith('packung') || u.startsWith('päckchen') || u.startsWith('paeckchen')) return 'Packung';
  if (u.startsWith('becher')) return 'Becher';
  if (u.startsWith('bund')) return 'Bund';
  if (u.startsWith('prise')) return 'Prise';
  if (u.startsWith('stück') || u.startsWith('stueck') || u.startsWith('stk') || u.startsWith('scheibe')) {
    return 'Stück';
  }
  return 'Stück';
}

/**
 * Bereinigt typische Web-Speech-API-Artefakte im Deutschen (zufällige Punkte mitten im Satz,
 * z. B. "einer. Dose", "Dazu noch. Knoblauch", "im Anschluss wird. Werden", "und. Abgeschmeckt").
 */
function normalizeSpeechText(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    // Zufällige Punkte nach Artikeln, Präpositionen, Zahlwörtern, Konjunktionen entfernen
    .replace(
      /\b(ein|eine|einen|einer|einem|eines|zwei|drei|vier|fünf|fuenf|sechs|dazu\s+noch|noch|und|oder|mit|bei|aus|für|fuer|im|in|am|an|auf|zu|zum|zur|der|die|das|den|dem|des)\.\s+/gi,
      '$1 ',
    )
    // Versprecher / Doppelverben durch Pausen glätten ("wird. Werden" -> "werden")
    .replace(/\bwird\.?\s+werden\b/gi, 'werden')
    .replace(/\bist\.?\s+sind\b/gi, 'sind')
    // Zufällige Punkte nach Zahlen vor Einheiten ("400. Gramm" -> "400 Gramm")
    .replace(/(\d+)\.\s+(?=(?:gramm|g|kg|kilo|ml|liter|l|dose|packung|stück|el|tl)\b)/gi, '$1 ')
    .trim();
}

const COOKING_ACTION_REGEX =
  /\b(?:angebraten|anbraten|gebraten|braten|gekocht|kochen|köcheln|koecheln|gebacken|backen|verrühren|verruehren|verrührt|mischen|gemischt|zusammengegeben|zusammengeben|abschmecken|abgeschmeckt|erhitzen|erhitzt|schneiden|geschnitten|würfeln|gewürfelt|pürieren|puerieren|püriert|servieren|serviert|thermomix|pfanne|backofen|airfryer|kochtopf|mikrowelle|dünsten|gedünstet|ablöschen|abgelöscht|aufkochen|übergießen|toppen|garnieren|wird\s+ange|werden\s+alle)\b/i;

const LATE_INGREDIENT_REGEX =
  /\b(?:mit\s+drin|kommt\s+noch\s+(?:rein|dazu)|noch\s+mit\s+rein|ein\s+bisschen|bisschen\s+mit|hab(?:e)?\s+ich\s+vergessen)\b/i;

function splitAndParseIngredients(
  rawSection: string,
  customStores: string[],
  defaultStore: string,
): RecipeIngredient[] {
  const cleaned = rawSection
    .replace(/^(?:sind|wären|waeren|aus|:|\s)+/i, '')
    .trim();
  if (!cleaned) return [];

  // Trenne an Kommas, Semikolons, Zeilenumbrüchen, Punkten, "und" / "sowie" / "dazu noch"
  // UND vor jeder neuen Mengenangabe (wichtig bei diktierten Listen ohne Kommas).
  const withBoundaries = cleaned
    .replace(/[;\n]+/g, ' | ')
    .replace(/\.\s+/g, ' | ')
    .replace(/\s*,\s*/g, ' | ')
    .replace(/\s+\b(?:und|sowie|außerdem|ausserdem|dazu\s+noch|und\s+dazu|noch)\b\s+/gi, ' | ')
    .replace(
      /\s+(?=(?:\d+(?:[.,]\d+)?(?:g|kg|ml|l)\b|\d+(?:[.,]\d+)?\s+(?!prozent\b|%|uhr\b|minuten\b|min\b)[a-zäöüßA-ZÄÖÜ]{2,}|\b(?:ein|eine|einen|einer|einem|halbe|halben|zwei|drei|vier|fünf|fuenf|sechs|sieben|acht|neun|zehn)\b\s+(?!prozent\b|%|uhr\b|minuten\b|min\b)[a-zäöüßA-ZÄÖÜ]{2,}))/gi,
      ' | ',
    );

  const chunks = withBoundaries
    .split('|')
    .map((c) => c.replace(/^[\s.,:-]+|[\s.,:-]+$/g, '').trim())
    .filter((c) => c.length >= 2);

  const qtyPattern =
    /^(\d+(?:[.,]\d+)?|\b(?:ein|eine|einen|einer|einem|halbe|halben|halbes|zwei|drei|vier|fünf|fuenf|sechs|sieben|acht|neun|zehn)\b)\s*(kg|kilo|kilogramm|g|gramm|ml|milliliter|l|liter|esslöffel|essloeffel|el|teelöffel|teeloeffel|tl|stück|stueck|stk\.?|dose(?:n)?|packung(?:en)?|päckchen|paeckchen|becher|bund|prise(?:n)?|scheibe(?:n)?)?\b\s*/i;

  const parsed: RecipeIngredient[] = [];
  chunks.forEach((chunk, idx) => {
    const storeDetected = detectStoreFromText(chunk, customStores);
    let rest = storeDetected.stripped
      .replace(/^(?:dazu\s+noch|dazu|noch|und\s+auch|auch)\s+/i, '')
      .trim();
    let amount: number | null = null;
    let unit = 'Stück';

    const m = rest.match(qtyPattern);
    if (m) {
      const num = parseSpokenNumber(m[1]);
      if (num != null && num > 0) {
        amount = num;
        unit = normalizeSpokenUnit(m[2] ?? '');
        rest = rest.slice(m[0].length).trim();
      }
    }

    const cleanName = rest
      .replace(/^(?:von|vom|etwas|ein\s+bisschen|bisschen|entsprechende)\s+/i, '')
      .replace(/\s+(?:ein\s+bisschen\s+mit\s+drin|bisschen\s+mit\s+drin|mit\s+drin|kommt\s+noch\s+rein|noch\s+dazu)$/i, '')
      .replace(/^[\s.,:-]+|[\s.,:-]+$/g, '')
      .trim();

    if (!cleanName || cleanName.length < 2) return;

    parsed.push({
      id: `voice-ing-${idx + 1}-${Date.now()}`,
      name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
      amount,
      unit: amount != null ? unit : '',
      store: storeDetected.store ?? defaultStore,
    });
  });

  return parsed;
}

function formatSpokenInstructions(raw: string): string {
  const cleaned = raw.replace(/^[:\s-]+/, '').trim();
  if (!cleaned) return '';

  // Trenne an Satzenden oder typischen deutschen Schritt-Übergängen
  const stepParts = cleaned
    .replace(
      /\s+(?=\b(?:danach|anschließend|anschliessend|im\s+anschluss|zum\s+schluss|am\s+ende|als\s+nächstes|als\s+naechstes)\b)/gi,
      '. ',
    )
    .split(/(?:\.\s+|\n+)/)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter((s) => s.length >= 3);

  if (stepParts.length <= 1) {
    const single = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    return single.endsWith('.') ? single : `${single}.`;
  }

  return stepParts
    .map((step, i) => `${i + 1}. ${step.charAt(0).toUpperCase() + step.slice(1)}.`)
    .join('\n');
}

const FILLER_VERB_REGEX =
  /\b(?:habe|hab|möchte|moechte|will|würde|wuerde|angegeben|machen|mache|besteht|wird|werden|kann|könnte|soll|gibt|brauche|brauchen|genommen|nehme|gesagt|erzähle|probiere)\b/i;

/**
 * Erzeugt aus dem gesprochenen Kopftext + den erkannten Zutaten einen kurzen,
 * appetitlichen Kochbuch-Namen (nie einen langen diktierten Fließtext).
 */
function buildSmartRecipeTitle(
  rawHeader: string,
  fullText: string,
  ingredients: RecipeIngredient[],
  category: RecipeCategory,
): string {
  const lowerAll = `${rawHeader} ${fullText}`.toLowerCase();
  const ingText = ingredients.map((i) => i.name.toLowerCase()).join(' ');
  const combined = `${lowerAll} ${ingText}`;

  const hasMeat = /\b(?:rinderhack|hackfleisch|hack|rind|schwein|pute|hähnchen|haehnchen|huhn|speck|schinken|tatar|fleisch)\b/i.test(
    combined,
  );
  const hasChicken = /\b(?:hähnchen|haehnchen|huhn|pute|putenbrust)\b/i.test(combined);
  const hasSalmon = /\b(?:lachs|räucherlachs)\b/i.test(combined);
  const hasTuna = /\bthunfisch\b/i.test(combined);
  const hasThermomix = /\bthermomix\b/i.test(lowerAll);

  // 1. Typische Gerichte erkennen und direkt schön benennen
  if (/\bchili\b/i.test(lowerAll)) {
    if (hasMeat) return 'Chili con Carne hausgemacht';
    return 'Chili sin Carne hausgemacht';
  }
  if (/\bbolognese\b/i.test(lowerAll)) {
    if (/\blinsen\b/i.test(combined)) return 'Rote-Linsen-Bolognese';
    return 'Spaghetti Bolognese hausgemacht';
  }
  if (/\blasagne\b/i.test(lowerAll)) {
    return hasMeat ? 'Lasagne hausgemacht' : 'Gemüse-Lasagne hausgemacht';
  }
  if (/\bcurry\b/i.test(lowerAll)) {
    if (hasChicken) return 'Hähnchen-Curry';
    if (/\bkichererbsen\b/i.test(combined)) return 'Kichererbsen-Curry';
    if (/\blinsen\b/i.test(combined)) return 'Linsen-Curry';
    return 'Gemüse-Curry hausgemacht';
  }
  if (/\b(?:pfannkuchen|pancake(?:s)?)\b/i.test(lowerAll)) {
    if (/\bbanane\b/i.test(combined)) return 'Bananen-Protein-Pfannkuchen';
    return 'Protein-Pfannkuchen hausgemacht';
  }
  if (/\b(?:gulasch|geschnetzeltes)\b/i.test(lowerAll)) {
    return /\bgeschnetzeltes\b/i.test(lowerAll)
      ? hasChicken
        ? 'Hähnchen-Geschnetzeltes'
        : 'Geschnetzeltes hausgemacht'
      : 'Gulasch hausgemacht';
  }
  if (/\b(?:tiramisu)\b/i.test(lowerAll)) {
    return /\b(?:haferflocken|oats)\b/i.test(combined)
      ? 'Tiramisu Overnight Oats'
      : 'Tiramisu-Dessert hausgemacht';
  }
  if (/\b(?:cheesecake|käsekuchen)\b/i.test(lowerAll)) {
    return /\bskyr\b/i.test(combined) ? 'Skyr-Cheesecake im Glas' : 'Protein-Cheesecake';
  }
  if (/\b(?:crumble|bratapfel)\b/i.test(lowerAll)) {
    return 'Warmer Bratapfel-Crumble';
  }
  if (/\b(?:frikadellen|buletten|hackbällchen)\b/i.test(lowerAll)) {
    return 'Hausgemachte Hackbällchen';
  }
  if (/\b(?:omelett|rührei|frittata)\b/i.test(lowerAll)) {
    if (/\bomelett\b/i.test(lowerAll)) return 'Gemüse-Omelett';
    if (/\brührei\b/i.test(lowerAll)) return 'Protein-Rührei';
    return 'Ofen-Frittata';
  }

  // 2. Bereits sauber gesprochenen kurzen Titel aus dem Header bereinigen
  let cleanedHeader = rawHeader
    .replace(/^(?:(?:okay|ok|also|ähm|aehm|ja|so|hi|hallo|nun)[,\s]+)+/i, '')
    .replace(
      /^(?:neues\s+rezept|rezept|gericht|ich\s+möchte\s+(?:ein\s+rezept\s+)?anlegen|ich\s+mache(?:\s+mir)?(?:\s+heute)?|heute\s+(?:gibt\s+es|mache\s+ich)|speichere|erstelle|einmalgericht\s+machen)[:\s,-]*/i,
      '',
    )
    .replace(/\s+\b(?:dieses|diese|dieser|das|der|die|es)\s+[a-zäöüßA-ZÄÖÜ\-]+$/i, '')
    .replace(/\b(?:für|fuer|ergibt)\s+(?:\d+(?:[.,]\d+)?|ein|eine|zwei|drei|vier|fünf|fuenf|sechs|acht)\s*portion(?:en)?\b/gi, ' ')
    .replace(/\b(?:zum|als|fürs|fuers|kategorie)\s+(?:frühstück|fruehstueck|mittagessen|abendessen|hauptmahlzeit|hauptgericht|nachtisch|dessert|snack)\b/gi, ' ')
    .replace(/\b(?:hauptmahlzeit|hauptgericht|frühstück|fruehstueck|mittagessen|abendessen|nachtisch|dessert|snack)\b/gi, ' ')
    .replace(/\b(?:dauert|zeit|in)?\s*(?:\d{1,3}\s*(?:minuten|min\.?)|(?:eine\s+)?halbe\s+stunde|(?:eine|1)\s+stunde)\b/gi, ' ')
    .replace(/\b(?:pro\s+portion|mit|hat|circa|ca\.?)?\s*\d{2,4}\s*(?:kcal|kilokalorien|kalorien)\b/gi, ' ')
    .replace(/\b\d{1,3}(?:[.,]\d)?\s*(?:g|gramm)?\s*(?:protein|eiweiß|eiweiss|kohlenhydrate(?:n)?|kh|carbs|fett(?:e)?)\b/gi, ' ')
    .replace(/\b(?:guilty\s+pleasure|cheat\s*meal)\b/gi, ' ')
    .replace(/\b(?:eigenes|eigene|mein|meine|kleines|kleine|schnelles|schnelle|leckeres|leckere)\b/gi, ' ')
    .replace(/\b(?:pro\s+portion|und|mit|hat)\s*$/gi, ' ')
    .replace(/[.,;:\-]+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Falls mehrere Sätze im Header waren, nur das kürzeste sinnvolle Fragment behalten
  if (cleanedHeader.includes('.')) {
    const candidates = cleanedHeader
      .split('.')
      .map((s) => s.trim())
      .filter((s) => s.length >= 3 && !FILLER_VERB_REGEX.test(s));
    cleanedHeader = candidates[candidates.length - 1] ?? '';
  }

  const headerWords = cleanedHeader.split(/\s+/).filter(Boolean);
  if (
    cleanedHeader.length >= 3 &&
    cleanedHeader.length <= 42 &&
    headerWords.length <= 5 &&
    !FILLER_VERB_REGEX.test(cleanedHeader)
  ) {
    return cleanedHeader.charAt(0).toUpperCase() + cleanedHeader.slice(1);
  }

  // 3. Fallback: Appetitlichen Namen aus den 2–3 wichtigsten Zutaten + Zubereitungsart bauen
  const SKIP_TITLE_INGREDIENTS = /\b(?:salz|pfeffer|gewürze|gewuerze|wasser|öl|olivenöl|rapsöl|knoblauch|zwiebel|essig|brühe|zitrone)\b/i;
  const keyIngredients = ingredients
    .map((i) => i.name.trim())
    .filter((name) => name.length >= 3 && !SKIP_TITLE_INGREDIENTS.test(name))
    .slice(0, 3);

  if (keyIngredients.length > 0) {
    const mainTwo = keyIngredients.slice(0, 2).join('-');
    if (category === 'dessert' || category === 'breakfast') {
      return `${mainTwo}-Bowl`;
    }
    if (/\b(?:salat)\b/i.test(lowerAll)) return `${mainTwo}-Salat`;
    if (/\b(?:suppe|eintopf)\b/i.test(lowerAll)) return `${keyIngredients[0]}-Eintopf`;
    if (/\b(?:ofen|blech|backen|gebacken|auflauf)\b/i.test(lowerAll)) {
      return `${mainTwo}-Auflauf`;
    }
    if (/\b(?:pasta|nudeln|spaghetti|penne)\b/i.test(combined)) {
      return hasSalmon
        ? 'Lachs-Pasta hausgemacht'
        : hasTuna
          ? 'Thunfisch-Pasta hausgemacht'
          : `Pasta mit ${keyIngredients[0]}`;
    }
    if (/\b(?:wrap|tortilla)\b/i.test(combined)) return `${keyIngredients[0]}-Wrap`;
    if (hasThermomix) return `${mainTwo}-Topf (Thermomix)`;
    if (keyIngredients.length >= 3) {
      return `${keyIngredients[0]}-${keyIngredients[1]}-Pfanne mit ${keyIngredients[2]}`;
    }
    return `${mainTwo}-Pfanne`;
  }

  // Letzter sauberer Fallback
  const fallbackWords = rawHeader
    .replace(/^(?:okay|ok|also|ähm|ja|so)[,\s]+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(' ');
  return fallbackWords
    ? fallbackWords.charAt(0).toUpperCase() + fallbackWords.slice(1)
    : 'Hausgemachtes Rezept';
}

/**
 * Parst ein komplett auf Deutsch eingesprochenes Rezept – sowohl strukturiert ("Zutaten: ... Zubereitung: ...")
 * als auch völlig frei gesprochen ("Dieses Chili besteht aus 400g Rinderhack, ... Knoblauch wird angebraten...").
 */
export function parseVoiceRecipe(
  transcript: string,
  customStores: string[] = [],
  defaultStore = 'Lidl',
): ParsedVoiceRecipe {
  const raw = normalizeSpeechText(transcript);
  const highlights: string[] = [];

  // 1. Abschnitte erkennen (Header | Zutaten | Zubereitung | Bewertung)
  type SectionKey = 'header' | 'ingredients' | 'instructions' | 'feedback';
  const markers: Array<{ key: SectionKey; index: number; endIndex: number }> = [];

  // Zutaten-Trigger: "besteht aus", "man braucht", "kommt rein", ODER "Zutaten" (NICHT "alle Zutaten" / "die Zutaten"!)
  const ingredientsPatterns = [
    /\b(?:besteht\s+aus|enthält|enthaelt|drin\s+(?:ist|sind)|kommt\s+rein|kommen\s+rein|man\s+braucht|wir\s+brauchen|du\s+brauchst|ich\s+brauche|braucht\s+man)\b[:\s]*/i,
    /(?<!\b(?:alle|die|diese|den|der)\s)\bzutaten\b[:\s]*/i,
  ];

  let ingMatch: RegExpExecArray | null = null;
  for (const rx of ingredientsPatterns) {
    const m = rx.exec(raw);
    if (m && (ingMatch === null || m.index < ingMatch.index)) {
      ingMatch = m;
    }
  }

  // Fallback falls weder "Zutaten" noch "besteht aus" gesagt wurde: erste Mengenangabe im Text suchen
  if (!ingMatch) {
    const firstQty =
      /\b(?:\d+(?:[.,]\d+)?|ein|eine|einen|einer|zwei|drei|vier)\s+(?:kg|kilo|g|gramm|ml|l|liter|dose|packung|becher|el|tl|esslöffel|teelöffel)\b/i.exec(
        raw,
      );
    if (firstQty && firstQty.index > 3) {
      markers.push({ key: 'ingredients', index: firstQty.index, endIndex: firstQty.index });
    }
  } else {
    markers.push({
      key: 'ingredients',
      index: ingMatch.index,
      endIndex: ingMatch.index + ingMatch[0].length,
    });
  }

  const explicitInstMatch =
    /\b(?:zubereitung|anleitung|so\s+geht(?:'s|\s+es)|zubereiten|gekocht\s+wird)\b[:\s]*/i.exec(raw);
  if (explicitInstMatch) {
    markers.push({
      key: 'instructions',
      index: explicitInstMatch.index,
      endIndex: explicitInstMatch.index + explicitInstMatch[0].length,
    });
  }

  const feedbackMatch = /\b(?:bewertung|geschmack(?:s-?feedback)?|feedback)\b[:\s]*/i.exec(raw);
  if (feedbackMatch) {
    markers.push({
      key: 'feedback',
      index: feedbackMatch.index,
      endIndex: feedbackMatch.index + feedbackMatch[0].length,
    });
  }

  markers.sort((a, b) => a.index - b.index);

  const sections: Record<SectionKey, string> = {
    header: markers.length > 0 ? raw.slice(0, markers[0].index).trim() : raw,
    ingredients: '',
    instructions: '',
    feedback: '',
  };

  for (let i = 0; i < markers.length; i++) {
    const current = markers[i];
    const nextStart = markers[i + 1]?.index ?? raw.length;
    sections[current.key] = raw.slice(current.endIndex, nextStart).trim();
  }

  // Natürlicher Übergang von Zutaten -> Zubereitung ohne explizites Wort "Zubereitung"
  // (z. B. "... Dazu noch Knoblauch und Gewürze. Knoblauch wird angebraten und ...")
  if (sections.ingredients && !sections.instructions) {
    const sentences = sections.ingredients.split(/(?<=[.!?])\s+/);
    const firstCookingIdx = sentences.findIndex((s) => COOKING_ACTION_REGEX.test(s));
    if (firstCookingIdx > 0) {
      sections.ingredients = sentences.slice(0, firstCookingIdx).join(' ').trim();
      sections.instructions = sentences.slice(firstCookingIdx).join(' ').trim();
    } else if (firstCookingIdx === 0 && sentences.length === 1) {
      // Innerhalb eines einzelnen langen Satzes ohne Punkte nach dem ersten Kochverb-Satzanfang suchen
      const cookingClause =
        /\.\s+([^.]*?(?:angebraten|anbraten|gekocht|kochen|köcheln|gebacken|verrühren|zusammengegeben|abgeschmeckt|thermomix|pfanne|ofen).*)$/i.exec(
          sections.ingredients,
        );
      if (cookingClause && cookingClause.index != null) {
        sections.instructions = cookingClause[1].trim();
        sections.ingredients = sections.ingredients.slice(0, cookingClause.index).trim();
      }
    }
  }

  // Nachträglich am Ende der Zubereitung erwähnte Zutaten abfangen (z. B. "tomatenmark ein bisschen mit drin")
  const lateIngredientChunks: string[] = [];
  if (sections.instructions) {
    const instSentences = sections.instructions.split(/(?<=[.!?])\s+/);
    const keptSentences: string[] = [];
    for (const s of instSentences) {
      if (LATE_INGREDIENT_REGEX.test(s) && !COOKING_ACTION_REGEX.test(s)) {
        lateIngredientChunks.push(s);
      } else {
        keptSentences.push(s);
      }
    }
    sections.instructions = keptSentences.join(' ').trim();
  }

  // 2. Kategorie erkennen (im Header oder gesamten Text)
  const lowerHeader = sections.header.toLowerCase();
  const lowerAll = raw.toLowerCase();
  let category: RecipeCategory = 'main';
  if (/\b(?:nachtisch|dessert|süßspeise|suessspeise|cheesecake|crumble|mousse|tiramisu|kuchen)\b/i.test(lowerHeader)) {
    category = 'dessert';
  } else if (/\b(?:frühstück|fruehstueck|morgens|overnight\s+oats|porridge|pfannkuchen|pancake)\b/i.test(lowerHeader)) {
    category = 'breakfast';
  } else if (/\b(?:mittagessen|mittags)\b/i.test(lowerHeader)) {
    category = 'lunch';
  } else if (/\b(?:abendessen|abends|abendbrot)\b/i.test(lowerHeader)) {
    category = 'dinner';
  } else if (/\b(?:snack|zwischendurch|riegel|shake)\b/i.test(lowerHeader)) {
    category = 'snack';
  } else if (/\bhauptmahlzeit|hauptgericht\b/i.test(lowerHeader)) {
    category = 'main';
  } else if (/\b(?:nachtisch|dessert)\b/i.test(lowerAll)) {
    category = 'dessert';
  } else if (/\b(?:frühstück|fruehstueck)\b/i.test(lowerAll)) {
    category = 'breakfast';
  }

  // 3. Portionen erkennen
  let servings = 2;
  const servingsMatch = raw.match(
    /(?:für|fuer|ergibt|macht)?\s*(\d+(?:[.,]\d+)?|\b(?:ein|eine|zwei|drei|vier|fünf|fuenf|sechs|acht)\b)\s*portion(?:en)?\b/i,
  );
  if (servingsMatch) {
    const num = parseSpokenNumber(servingsMatch[1]);
    if (num != null && num > 0 && num <= 20) {
      servings = num;
      highlights.push(`${servings} ${servings === 1 ? 'Portion' : 'Portionen'}`);
    }
  }

  // 4. Zubereitungszeit erkennen
  let prepMinutes: number | null = null;
  const prepMinMatch = raw.match(/(?:dauert|zeit|circa|ca\.?|in)?\s*(\d{1,3})\s*(?:minuten|min\.?)\b/i);
  if (prepMinMatch) {
    const mins = Number(prepMinMatch[1]);
    if (mins >= 1 && mins <= 480) {
      prepMinutes = mins;
      highlights.push(`${prepMinutes} Min.`);
    }
  } else if (/\b(?:eine\s+)?halbe\s+stunde\b/i.test(raw)) {
    prepMinutes = 30;
    highlights.push('30 Min.');
  } else if (/\b(?:eine|1)\s+stunde\b/i.test(raw)) {
    prepMinutes = 60;
    highlights.push('60 Min.');
  }

  // 5. Explizit gesprochene Nährwerte erkennen
  const extractMacroNum = (rx: RegExp): number | null => {
    const m = raw.match(rx);
    if (!m) return null;
    const val = Number.parseFloat(m[1].replace(',', '.'));
    return Number.isNaN(val) ? null : val;
  };

  let caloriesKcal = extractMacroNum(/(\d{2,4})\s*(?:kcal|kilokalorien|kalorien)(?![a-zäöüß])/i);
  let proteinG = extractMacroNum(
    /(\d{1,3}(?:[.,]\d)?)\s*(?:g|gramm)?\s*(?:protein|eiweiß|eiweiss)(?![a-zäöüß])/i,
  );
  let carbsG = extractMacroNum(
    /(\d{1,3}(?:[.,]\d)?)\s*(?:g|gramm)?\s*(?:kohlenhydrate(?:n)?|kh|carbs)(?![a-zäöüß])/i,
  );
  let fatG = extractMacroNum(/(\d{1,3}(?:[.,]\d)?)\s*(?:g|gramm)?\s*fett(?:e)?(?![a-zäöüß])/i);

  // 6. Guilty Pleasure erkennen
  const isGuiltyPleasure = /\b(?:guilty\s+pleasure|cheat\s*meal|besonderer\s+anlass|sünde|suende)\b/i.test(
    raw,
  );

  // 7. Zutaten parsen (inkl. nachträglich erwähnter Zutaten am Ende)
  const combinedIngredientsText = [sections.ingredients, ...lateIngredientChunks]
    .filter(Boolean)
    .join(', ');
  const ingredients = splitAndParseIngredients(combinedIngredientsText, customStores, defaultStore);
  if (ingredients.length > 0) {
    highlights.push(`${ingredients.length} Zutaten`);
  }

  // 8. Falls keine Nährwerte eingesprochen wurden -> automatisch aus Zutaten schätzen!
  let macrosEstimatedFromIngredients = false;
  if (
    caloriesKcal == null &&
    proteinG == null &&
    carbsG == null &&
    fatG == null &&
    ingredients.length > 0
  ) {
    const est = estimateRecipeMacrosFromIngredients(ingredients, servings);
    if (est.matchedCount > 0 && est.kcal > 0) {
      caloriesKcal = est.kcal;
      proteinG = est.proteinG;
      carbsG = est.carbsG;
      fatG = est.fatG;
      macrosEstimatedFromIngredients = true;
      highlights.push(`~${est.kcal} kcal/Port. geschätzt`);
    }
  } else if (caloriesKcal != null) {
    highlights.push(`${Math.round(caloriesKcal)} kcal`);
  }

  // 9. Zubereitung formatieren
  const instructions = formatSpokenInstructions(sections.instructions);
  if (instructions) {
    highlights.push('Zubereitung');
  }

  // 10. Geschmacks-Feedback parsen (falls Abschnitt vorhanden)
  let rating: RecipeRating | null = null;
  let tasteNotes = '';
  if (sections.feedback) {
    const fb = parseVoiceTasteFeedback(sections.feedback);
    rating = fb.rating;
    tasteNotes = fb.note;
    if (rating) highlights.push('Bewertung');
  }

  // 11. Kurzen, schönen Kochbuch-Titel aus Header + Zutaten generieren
  const title = buildSmartRecipeTitle(sections.header, raw, ingredients, category);
  if (title) {
    highlights.unshift(`„${title}“`);
  }

  return {
    transcript: raw,
    title,
    category,
    servings,
    prepMinutes,
    caloriesKcal: caloriesKcal != null ? Math.round(caloriesKcal) : null,
    proteinG,
    carbsG,
    fatG,
    macrosEstimatedFromIngredients,
    ingredients,
    instructions,
    rating,
    tasteNotes,
    isGuiltyPleasure,
    detectedHighlights: highlights,
  };
}
