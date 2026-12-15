import { resolvePublicAssetUrl } from './assetUrl';
import type {
  DietStyle,
  FoodTrendIdea,
  LiveFoodTrendsFeed,
  NewRecipe,
  NutritionPreferences,
  RecipeCategory,
  TrendFeedback,
} from '../types/nutritionPlanner';

export const DEFAULT_TRENDS_SCHEDULE_LABEL = 'Jeden Sonntag gegen 19:00 Uhr (automatisch)';

let cachedLiveTrendsFeed: LiveFoodTrendsFeed | null = null;
let cachedLiveTrendsLoadedAt = 0;
const LIVE_TRENDS_CACHE_TTL_MS = 10 * 60 * 1000;

export const FOOD_TREND_CATALOG: FoodTrendIdea[] = [
  {
    id: 'trend-cottage-cheese-flatbread',
    title: 'Viral Cottage-Cheese-Wrap (Körniger Frischkäse)',
    subtitle: '2-Zutaten High-Protein-Fladen aus dem Ofen – extrem sättigend',
    imageUrl: '/trends/trend-cottage-cheese-flatbread.jpg',
    platform: 'TikTok',
    trendReason: 'Über 50 Mio. Aufrufe: ersetzt klassische Wraps mit fast 30 g extra Protein bei wenig KH.',
    category: 'lunch',
    dietTags: ['high_protein', 'low_carb', 'balanced', 'vegetarian'],
    foodTags: ['körniger frischkäse', 'eier', 'käse', 'wrap', 'putenbrust', 'rucola', 'tomaten'],
    prepMinutes: 25,
    servings: 1,
    caloriesKcal: 430,
    proteinG: 44,
    carbsG: 14,
    fatG: 20,
    ingredients: [
      { name: 'Körniger Frischkäse (light)', amount: 200, unit: 'g', store: 'Lidl' },
      { name: 'Eier', amount: 2, unit: 'Stück', store: 'Aldi' },
      { name: 'Putenbrust-Aufschnitt', amount: 60, unit: 'g', store: 'Lidl' },
      { name: 'Rucola', amount: 40, unit: 'g', store: 'Rewe' },
      { name: 'Cherrytomaten', amount: 80, unit: 'g', store: 'Penny' },
    ],
    instructions:
      '1. Körnigen Frischkäse, Eier, Salz, Pfeffer und etwas Knoblauchpulver fein pürieren.\n2. Dünn auf Backpapier streichen und bei 180 °C Umluft ca. 20–25 Min. goldbraun backen.\n3. Kurz abkühlen lassen, mit Putenbrust (oder Feta), Rucola und Tomaten belegen und einrollen.',
  },
  {
    id: 'trend-tiramisu-baked-oats',
    title: 'High-Protein Tiramisu Overnight Oats',
    subtitle: 'Schmeckt wie Dessert, liefert aber Frühstücks-Protein für den ganzen Vormittag',
    imageUrl: '/trends/trend-tiramisu-baked-oats.jpg',
    platform: 'Instagram',
    trendReason: 'Perfekt für Mealprep: abends in 3 Minuten anrühren, morgens direkt genießen.',
    category: 'breakfast',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['haferflocken', 'skyr', 'kaffee', 'kakao', 'süß', 'tiramisu', 'oats'],
    prepMinutes: 5,
    servings: 1,
    caloriesKcal: 410,
    proteinG: 34,
    carbsG: 48,
    fatG: 8,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['kuchen', 'tiramisu', 'schokolade', 'süßigkeiten', 'dessert'],
    ingredients: [
      { name: 'Haferflocken (zart)', amount: 50, unit: 'g', store: 'Aldi' },
      { name: 'Skyr natur', amount: 200, unit: 'g', store: 'Lidl' },
      { name: 'Espresso (abgekühlt)', amount: 40, unit: 'ml', store: 'Rewe' },
      { name: 'Backkakao', amount: 1, unit: 'TL', store: 'Aldi' },
      { name: 'Proteinpulver Vanille (optional)', amount: 15, unit: 'g', store: 'dm' },
    ],
    instructions:
      '1. Haferflocken mit kaltem Espresso, etwas Wasser/Milch und Süße nach Wahl mischen.\n2. Skyr mit Vanille-Protein glattrühren und als cremige Schicht daraufgeben.\n3. Über Nacht kaltstellen und vor dem Essen mit Backkakao bestäuben.',
  },
  {
    id: 'trend-cucumber-salmon-jar',
    title: 'Viral Gurken-Salat-Becher mit Räucherlachs & Frischkäse',
    subtitle: 'Knackiger „Sometimes you need to eat an entire cucumber“-Trend',
    imageUrl: '/trends/trend-cucumber-salmon-jar.jpg',
    platform: 'TikTok',
    trendReason: 'Extrem kalorienarm, hohes Volumen (viel Sättigung) und in 5 Minuten fertig.',
    category: 'dinner',
    dietTags: ['low_carb', 'high_protein', 'mediterranean', 'balanced'],
    foodTags: ['gurke', 'lachs', 'fisch', 'frischkäse', 'avocado', 'sesam', 'salat'],
    prepMinutes: 7,
    servings: 1,
    caloriesKcal: 390,
    proteinG: 32,
    carbsG: 12,
    fatG: 23,
    ingredients: [
      { name: 'Salatgurke', amount: 1, unit: 'Stück', store: 'Penny' },
      { name: 'Räucherlachs', amount: 100, unit: 'g', store: 'Lidl' },
      { name: 'Frischkäse light', amount: 50, unit: 'g', store: 'Aldi' },
      { name: 'Sojasauce', amount: 1, unit: 'EL', store: 'Rewe' },
      { name: 'Sesam', amount: 1, unit: 'TL', store: 'dm' },
    ],
    instructions:
      '1. Ganze Gurke fein in eine verschließbare Schüssel hobeln.\n2. Räucherlachs in Streifen, Frischkäse light, Sojasauce, etwas Zitronensaft und Sesam zugeben.\n3. Deckel drauf, 20 Sekunden kräftig schütteln – fertig!',
  },
  {
    id: 'trend-big-mac-tacos',
    title: 'High-Protein Smash-Burger-Tacos',
    subtitle: 'Burger-Feeling im Defizit mit magerem Rindertatar & leichter Joghurt-Sauce',
    imageUrl: '/trends/trend-big-mac-tacos.jpg',
    platform: 'TikTok',
    trendReason: 'Stillt Fast-Food-Heißhunger bei halben Kalorien und über 40 g Eiweiß.',
    category: 'main',
    dietTags: ['high_protein', 'balanced', 'flexitarian'],
    foodTags: ['burger', 'rind', 'hackfleisch', 'wrap', 'käse', 'salat', 'fast food'],
    prepMinutes: 15,
    servings: 1,
    caloriesKcal: 540,
    proteinG: 46,
    carbsG: 38,
    fatG: 21,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['burger', 'fast food', 'mcdonalds', 'pommes'],
    ingredients: [
      { name: 'Rinderhackfleisch (mager / light)', amount: 150, unit: 'g', store: 'Lidl' },
      { name: 'Protein-Wraps (klein)', amount: 2, unit: 'Stück', store: 'Rewe' },
      { name: 'Cheddar light (Scheiben)', amount: 1, unit: 'Stück', store: 'Aldi' },
      { name: 'Eisbergsalat', amount: 60, unit: 'g', store: 'Penny' },
      { name: 'Gewürzgurken', amount: 30, unit: 'g', store: 'Aldi' },
      { name: 'Skyr natur (für Burger-Sauce)', amount: 50, unit: 'g', store: 'Lidl' },
    ],
    instructions:
      '1. Mageres Hack dünn direkt auf die Wraps drücken, salzen und pfeffern.\n2. Mit der Fleischseite nach unten 3 Min. heiß anbraten, wenden, Cheddar schmelzen lassen.\n3. Mit Skyr + etwas Senf/Ketchup/Gurkenwürfeln und Eisbergsalat toppen.',
  },
  {
    id: 'trend-skyr-cheesecake-bowl',
    title: '5-Minuten Skyr-Cheesecake-Nachtisch im Glas',
    subtitle: 'Cremiger Käsekuchen-Genuss ohne Backen mit nur ~260 kcal',
    imageUrl: '/trends/trend-skyr-cheesecake-bowl.jpg',
    platform: 'Instagram',
    trendReason: 'Der beliebteste Diät-Nachtisch gegen abendlichen Süßhunger.',
    category: 'dessert',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['skyr', 'quark', 'beeren', 'keks', 'cheesecake', 'süß', 'nachtisch'],
    prepMinutes: 5,
    servings: 1,
    caloriesKcal: 265,
    proteinG: 28,
    carbsG: 26,
    fatG: 5,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['kuchen', 'eis', 'schokolade', 'süßigkeiten', 'dessert'],
    ingredients: [
      { name: 'Skyr natur', amount: 220, unit: 'g', store: 'Lidl' },
      { name: 'Tiefkühl-Beerenmix', amount: 80, unit: 'g', store: 'Aldi' },
      { name: 'Vollkorn-Butterkeks', amount: 2, unit: 'Stück', store: 'Penny' },
      { name: 'Zitronenabrieb / Vanille', amount: 1, unit: 'Prise', store: 'Rewe' },
    ],
    instructions:
      '1. Skyr mit Vanille, etwas Zitronensaft und Süße nach Wahl cremig rühren.\n2. Kekse grob zerbröseln und als Boden ins Glas geben.\n3. Creme darauf schichten und mit warmen oder aufgetauten Beeren toppen.',
  },
  {
    id: 'trend-crispy-rice-chicken-bowl',
    title: 'Crispy-Rice-Hähnchen-Bowl mit Edamame',
    subtitle: 'Knusprig gebackener Reis + saftiges Hähnchen + frisches Gemüse',
    imageUrl: '/trends/trend-crispy-rice-chicken-bowl.jpg',
    platform: 'YouTube',
    trendReason: 'Riesige Textur-Vielfalt: knusprig statt langweiliger „Reis mit Huhn“-Teller.',
    category: 'main',
    dietTags: ['high_protein', 'balanced', 'flexitarian'],
    foodTags: ['hähnchen', 'reis', 'gemüse', 'bowl', 'sojasauce', 'avocado', 'gurke'],
    prepMinutes: 25,
    servings: 2,
    caloriesKcal: 560,
    proteinG: 48,
    carbsG: 56,
    fatG: 14,
    ingredients: [
      { name: 'Hähnchenbrustfilet', amount: 300, unit: 'g', store: 'Lidl' },
      { name: 'Basmatireis (ungekocht)', amount: 130, unit: 'g', store: 'Aldi' },
      { name: 'Edamame (TK)', amount: 120, unit: 'g', store: 'Rewe' },
      { name: 'Salatgurke', amount: 0.5, unit: 'Stück', store: 'Penny' },
      { name: 'Karotten', amount: 100, unit: 'g', store: 'Penny' },
      { name: 'Sojasauce', amount: 2, unit: 'EL', store: 'Rewe' },
    ],
    instructions:
      '1. Gekochten Reis (gerne vom Vortag) mit 1 EL Sojasauce & 1 TL Öl im Ofen oder Airfryer bei 200 °C 15 Min. knusprig backen.\n2. Hähnchen würfeln, kräftig würzen und anbraten.\n3. Mit Edamame, Gurke, geraspelten Karotten und Knusper-Reis als Bowl anrichten.',
  },
  {
    id: 'trend-protein-pizza-wrap',
    title: '10-Minuten Knusper-Pizza-Wrap aus der Pfanne',
    subtitle: 'Pizzalust stillen mit knusprigem Rand, Tomate & Light-Mozzarella',
    imageUrl: '/trends/trend-protein-pizza-wrap.jpg',
    platform: 'Instagram',
    trendReason: 'Schneller als jeder Lieferdienst – passt sogar an Ruhetagen ins Defizit.',
    category: 'dinner',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['pizza', 'wrap', 'käse', 'mozzarella', 'tomaten', 'basilikum'],
    prepMinutes: 10,
    servings: 1,
    caloriesKcal: 450,
    proteinG: 36,
    carbsG: 34,
    fatG: 17,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['pizza', 'pasta', 'käse', 'fast food'],
    ingredients: [
      { name: 'Protein-Wrap', amount: 1, unit: 'Stück', store: 'Rewe' },
      { name: 'Passierte Tomaten', amount: 80, unit: 'g', store: 'Aldi' },
      { name: 'Mozzarella light', amount: 100, unit: 'g', store: 'Lidl' },
      { name: 'Champignons', amount: 60, unit: 'g', store: 'Penny' },
      { name: 'Oregano', amount: 1, unit: 'TL', store: 'Aldi' },
    ],
    instructions:
      '1. Passierte Tomaten mit Oregano, Salz und Knoblauch auf den Wrap streichen.\n2. Mit light Mozzarella und Champignons belegen.\n3. Bei 200 °C 8 Min. im Ofen oder Airfryer knusprig backen.',
  },
  {
    id: 'trend-frozen-yogurt-bark',
    title: 'Frozen Yogurt Berry Bark (Joghurt-Bruchschokolade)',
    subtitle: 'Eiskalter Protein-Snack zum Wegknuspern mit Beeren & Zartbitterschoko',
    imageUrl: '/trends/trend-frozen-yogurt-bark.jpg',
    platform: 'TikTok',
    trendReason: 'Perfekter Eis-Ersatz aus dem Gefrierfach für nur ca. 190 kcal pro Portion.',
    category: 'dessert',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['joghurt', 'skyr', 'beeren', 'schokolade', 'eis', 'nachtisch', 'snack'],
    prepMinutes: 10,
    servings: 3,
    caloriesKcal: 195,
    proteinG: 17,
    carbsG: 18,
    fatG: 6,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['eis', 'schokolade', 'süßigkeiten', 'dessert'],
    ingredients: [
      { name: 'Griechischer Joghurt 2 % oder Skyr', amount: 400, unit: 'g', store: 'Lidl' },
      { name: 'Himbeeren / Blaubeeren', amount: 150, unit: 'g', store: 'Aldi' },
      { name: 'Zartbitterschokolade (70 %)', amount: 30, unit: 'g', store: 'Penny' },
      { name: 'Honig', amount: 1, unit: 'EL', store: 'Rewe' },
    ],
    instructions:
      '1. Joghurt/Skyr mit Honig glattrühren und 1 cm dick auf Backpapier streichen.\n2. Beeren und fein gehackte Zartbitterschokolade darüber streuen.\n3. Mindestens 3 Stunden einfrieren und in Stücke brechen.',
  },
  {
    id: 'trend-sheet-pan-gnocchi',
    title: 'Ofen-Blech Gnocchi mit Feta, Brokkoli & Tomaten',
    subtitle: 'Alles auf ein Blech – kaum Abwasch, super mediterran',
    imageUrl: '/trends/trend-sheet-pan-gnocchi.jpg',
    platform: 'YouTube',
    trendReason: 'Null Stress nach Feierabend: 5 Min. Vorbereitung, den Rest macht der Ofen.',
    category: 'main',
    dietTags: ['mediterranean', 'vegetarian', 'balanced', 'flexitarian'],
    foodTags: ['gnocchi', 'feta', 'käse', 'brokkoli', 'tomaten', 'gemüse', 'pasta'],
    prepMinutes: 25,
    servings: 2,
    caloriesKcal: 520,
    proteinG: 24,
    carbsG: 64,
    fatG: 18,
    ingredients: [
      { name: 'Gnocchi (Kühlregal)', amount: 400, unit: 'g', store: 'Aldi' },
      { name: 'Feta light', amount: 150, unit: 'g', store: 'Lidl' },
      { name: 'Brokkoli', amount: 250, unit: 'g', store: 'Penny' },
      { name: 'Cherrytomaten', amount: 200, unit: 'g', store: 'Penny' },
      { name: 'Olivenöl', amount: 1, unit: 'EL', store: 'Rewe' },
    ],
    instructions:
      '1. Gnocchi, Brokkoliröschen, Cherrytomaten und gewürfelten Feta mit 1 EL Olivenöl & italienischen Kräutern mischen.\n2. Auf ein Blech geben und 20 Min. bei 200 °C Umluft rösten.\n3. Optional mit Zitronensaft und Pfeffer abschmecken.',
  },
  {
    id: 'trend-doener-protein-bowl',
    title: 'Hausgemachte Döner-Teller-Bowl (Fit-Version)',
    subtitle: 'Würziges Hähnchen, Rotkohl, Knoblauch-Skyr & knusprige Kartoffelspalten',
    imageUrl: '/trends/trend-doener-protein-bowl.jpg',
    platform: 'YouTube',
    trendReason: 'Schmeckt nach Dönerbude, bringt aber 50 g Protein und volle Kontrolle über Fette.',
    category: 'main',
    dietTags: ['high_protein', 'balanced', 'flexitarian'],
    foodTags: ['döner', 'hähnchen', 'kartoffeln', 'salat', 'knoblauch', 'skyr', 'rotkohl'],
    prepMinutes: 30,
    servings: 2,
    caloriesKcal: 575,
    proteinG: 51,
    carbsG: 58,
    fatG: 14,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['döner', 'gyros', 'pommes', 'fast food'],
    ingredients: [
      { name: 'Hähnchenbrustfilet', amount: 350, unit: 'g', store: 'Lidl' },
      { name: 'Kartoffeln (festkochend)', amount: 450, unit: 'g', store: 'Aldi' },
      { name: 'Rotkohl (frisch oder Glas)', amount: 150, unit: 'g', store: 'Penny' },
      { name: 'Tomaten', amount: 150, unit: 'g', store: 'Penny' },
      { name: 'Skyr natur (Knoblauch-Sauce)', amount: 150, unit: 'g', store: 'Lidl' },
    ],
    instructions:
      '1. Kartoffeln in Spalten schneiden, würzen und im Ofen/Airfryer 25 Min. backen.\n2. Hähnchen in dünne Streifen schneiden, mit Paprika, Kreuzkümmel, Oregano & Knoblauch scharf anbraten.\n3. Skyr mit Knoblauch, Kräutern & Zitrone verrühren und alles als Bowl anrichten.',
  },
  {
    id: 'trend-vegan-lentil-bolognese',
    title: 'High-Protein Rote-Linsen-Bolognese',
    subtitle: '100 % pflanzlich, extrem günstig & ideal zum Vorkochen für 3 Tage',
    imageUrl: '/trends/trend-vegan-lentil-bolognese.jpg',
    platform: 'Instagram',
    trendReason: 'Budget-Hit: unter 2 € pro Portion und voller Ballaststoffe + Pflanzenprotein.',
    category: 'main',
    dietTags: ['vegan', 'vegetarian', 'balanced', 'high_protein'],
    foodTags: ['linsen', 'pasta', 'nudeln', 'tomaten', 'karotten', 'vegan'],
    prepMinutes: 25,
    servings: 3,
    caloriesKcal: 495,
    proteinG: 26,
    carbsG: 78,
    fatG: 7,
    ingredients: [
      { name: 'Rote Linsen (trocken)', amount: 180, unit: 'g', store: 'dm' },
      { name: 'Vollkorn-Spaghetti', amount: 210, unit: 'g', store: 'Aldi' },
      { name: 'Gehackte Tomaten (Dose)', amount: 400, unit: 'g', store: 'Penny' },
      { name: 'Karotten', amount: 150, unit: 'g', store: 'Penny' },
      { name: 'Zwiebeln', amount: 1, unit: 'Stück', store: 'Aldi' },
    ],
    instructions:
      '1. Zwiebel und fein gewürfelte Karotten anbraten.\n2. Rote Linsen, gehackte Tomaten, 250 ml Gemüsebrühe und italienische Kräuter 15 Min. köcheln lassen.\n3. Mit al dente gekochten Vollkorn-Spaghetti servieren.',
  },
  {
    id: 'trend-protein-pudding-apple-crumble',
    title: 'Warmer Bratapfel-Crumble aus der Mikrowelle',
    subtitle: 'Herbstlicher Sattmacher-Nachtisch mit Zimt, Hafercrunch & Vanille-Protein',
    imageUrl: '/trends/trend-protein-pudding-apple-crumble.jpg',
    platform: 'TikTok',
    trendReason: 'In 4 Minuten fertig – perfekter warmer Abschluss am Abend ohne Kalorienbombe.',
    category: 'dessert',
    dietTags: ['balanced', 'high_protein', 'vegetarian', 'vegan'],
    foodTags: ['apfel', 'zimt', 'haferflocken', 'skyr', 'nachtisch', 'süß', 'snack'],
    prepMinutes: 6,
    servings: 1,
    caloriesKcal: 295,
    proteinG: 22,
    carbsG: 41,
    fatG: 5,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['kuchen', 'süßigkeiten', 'dessert', 'schokolade'],
    ingredients: [
      { name: 'Apfel', amount: 1, unit: 'Stück', store: 'Penny' },
      { name: 'Haferflocken (zart)', amount: 25, unit: 'g', store: 'Aldi' },
      { name: 'Skyr natur (oder Soja-Skyr)', amount: 150, unit: 'g', store: 'Lidl' },
      { name: 'Zimt', amount: 1, unit: 'TL', store: 'Aldi' },
    ],
    instructions:
      '1. Apfel würfeln, mit Zimt & 1 EL Wasser 2 Min. in der Mikrowelle weich garen.\n2. Haferflocken kurz anrösten (oder direkt darüber streuen) und mit Vanille-Skyr toppen.',
  },
];

export interface ScoredTrendIdea {
  trend: FoodTrendIdea;
  score: number;
  matchReasons: string[];
  dislikedConflicts: string[];
  feedback: TrendFeedback | null;
  alreadyInCookbook: boolean;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Bewertet & sortiert Social-Media-Food-Trends anhand von Ernährungsstil, Vorlieben,
 * No-Gos (werden markiert/nach hinten sortiert), Guilty-Pleasure-Alternativen und bisherigem Feedback.
 */
export function rankFoodTrendsForUser(
  preferences: NutritionPreferences | null,
  feedbackList: TrendFeedback[],
  existingSourceTrendIds: Set<string>,
  remainingKcalToday?: number | null,
  catalog: FoodTrendIdea[] = FOOD_TREND_CATALOG,
): ScoredTrendIdea[] {
  const feedbackMap = new Map(feedbackList.map((f) => [f.trend_id, f]));
  const liked = (preferences?.liked_foods ?? []).map(normalizeToken).filter(Boolean);
  const disliked = (preferences?.disliked_foods ?? []).map(normalizeToken).filter(Boolean);
  const guilty = (preferences?.guilty_pleasures ?? []).map(normalizeToken).filter(Boolean);
  const dietStyle = preferences?.diet_style ?? 'balanced';

  const scored: ScoredTrendIdea[] = catalog.map((trend) => {
    const searchable = [
      trend.title,
      trend.subtitle,
      ...trend.foodTags,
      ...trend.ingredients.map((i) => i.name),
    ]
      .join(' ')
      .toLowerCase();

    let score = 50;
    const matchReasons: string[] = [];
    const dislikedConflicts: string[] = [];

    if (trend.isWeeklyFresh) {
      score += 12;
    }

    if (trend.dietTags.includes(dietStyle)) {
      score += 20;
      matchReasons.push('Passt zu deinem Ernährungsstil');
    }

    // Hoher Protein-Anteil gibt bei Abnehmzielen immer einen Bonus
    if (trend.proteinG >= 30) {
      score += 10;
      matchReasons.push(`Starkes Protein (${trend.proteinG} g)`);
    }

    // Vorlieben-Treffer
    for (const food of liked) {
      if (searchable.includes(food)) {
        score += 15;
        if (matchReasons.length < 3) {
          matchReasons.push(`Enthält ${food.charAt(0).toUpperCase()}${food.slice(1)}`);
        }
      }
    }

    // Guilty-Pleasure-Fit-Alternative
    if (trend.isGuiltyPleasureAlternative && guilty.length > 0) {
      const gpMatches = (trend.guiltyPleasureMatches ?? []).filter((m) =>
        guilty.some((g) => g.includes(m) || m.includes(g)),
      );
      if (gpMatches.length > 0) {
        score += 18;
        matchReasons.push('Smarte Alternative zu deinem Guilty Pleasure');
      }
    }

    // Passt ins verbleibende Tagesbudget?
    if (remainingKcalToday != null && remainingKcalToday > 150 && trend.caloriesKcal <= remainingKcalToday + 50) {
      score += 8;
      matchReasons.push('Passt ins heutige Rest-Budget');
    }

    // No-Go-Abgleich
    for (const bad of disliked) {
      if (searchable.includes(bad)) {
        dislikedConflicts.push(bad);
        score -= 80;
      }
    }

    const fb = feedbackMap.get(trend.id) ?? null;
    if (fb?.status === 'disliked') {
      score -= 120;
    } else if (fb?.status === 'liked') {
      score += 5;
    }

    return {
      trend,
      score,
      matchReasons: Array.from(new Set(matchReasons)).slice(0, 3),
      dislikedConflicts,
      feedback: fb,
      alreadyInCookbook: existingSourceTrendIds.has(trend.id),
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}

export function getTrendImageUrl(sourceTrendId: string | null | undefined): string | undefined {
  if (!sourceTrendId) return undefined;
  const liveRaw = cachedLiveTrendsFeed?.trends.find((t) => t.id === sourceTrendId)?.imageUrl;
  const raw = liveRaw ?? FOOD_TREND_CATALOG.find((t) => t.id === sourceTrendId)?.imageUrl;
  return raw ? resolvePublicAssetUrl(raw) : undefined;
}

const VALID_CATEGORIES = new Set<RecipeCategory>([
  'breakfast',
  'lunch',
  'dinner',
  'main',
  'dessert',
  'snack',
]);

const VALID_DIET_STYLES = new Set<DietStyle>([
  'balanced',
  'high_protein',
  'low_carb',
  'mediterranean',
  'vegetarian',
  'vegan',
  'flexitarian',
]);

const VALID_PLATFORMS = new Set<FoodTrendIdea['platform']>(['TikTok', 'Instagram', 'YouTube']);

export function computeNextWeeklyTrendUpdate(fromDate: Date = new Date()): Date {
  // Nächster Sonntag 18:00 UTC (~19:00 MEZ / 20:00 MESZ)
  const target = new Date(fromDate.getTime());
  const day = target.getUTCDay(); // 0 = Sonntag
  let daysUntilSunday = (7 - day) % 7;
  if (daysUntilSunday === 0 && target.getUTCHours() >= 18) {
    daysUntilSunday = 7;
  }
  target.setUTCDate(target.getUTCDate() + daysUntilSunday);
  target.setUTCHours(18, 0, 0, 0);
  return target;
}

export function parseLiveFoodTrendsFeed(raw: unknown): LiveFoodTrendsFeed | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.trends)) return null;

  const validTrends: FoodTrendIdea[] = [];
  for (const item of obj.trends) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    const id = typeof t.id === 'string' ? t.id.trim() : '';
    const title = typeof t.title === 'string' ? t.title.trim() : '';
    const subtitle = typeof t.subtitle === 'string' ? t.subtitle.trim() : '';
    const imageUrl = typeof t.imageUrl === 'string' ? t.imageUrl.trim() : '';
    const instructions = typeof t.instructions === 'string' ? t.instructions.trim() : '';
    const category = typeof t.category === 'string' && VALID_CATEGORIES.has(t.category as RecipeCategory)
      ? (t.category as RecipeCategory)
      : 'main';
    const platform =
      typeof t.platform === 'string' && VALID_PLATFORMS.has(t.platform as FoodTrendIdea['platform'])
        ? (t.platform as FoodTrendIdea['platform'])
        : 'YouTube';
    const caloriesKcal = Math.round(Number(t.caloriesKcal));
    const proteinG = Math.round(Number(t.proteinG));
    const carbsG = Math.round(Number(t.carbsG));
    const fatG = Math.round(Number(t.fatG));
    if (
      !id ||
      !title ||
      !imageUrl ||
      !instructions ||
      !Number.isFinite(caloriesKcal) ||
      caloriesKcal < 80 ||
      caloriesKcal > 1400 ||
      !Array.isArray(t.ingredients) ||
      t.ingredients.length === 0
    ) {
      continue;
    }

    const ingredients = t.ingredients
      .filter((ing): ing is Record<string, unknown> => Boolean(ing && typeof ing === 'object'))
      .map((ing) => ({
        name: String(ing.name ?? '').trim(),
        amount: ing.amount != null && Number.isFinite(Number(ing.amount)) ? Number(ing.amount) : null,
        unit: String(ing.unit ?? 'g').trim() || 'g',
        store: String(ing.store ?? 'Lidl').trim() || 'Lidl',
      }))
      .filter((ing) => ing.name.length > 0);

    if (ingredients.length === 0) continue;

    const dietTags = Array.isArray(t.dietTags)
      ? (t.dietTags.filter(
          (d): d is DietStyle => typeof d === 'string' && VALID_DIET_STYLES.has(d as DietStyle),
        ) as DietStyle[])
      : (['high_protein', 'balanced'] as DietStyle[]);

    const foodTags = Array.isArray(t.foodTags)
      ? t.foodTags.map((f) => String(f).trim().toLowerCase()).filter(Boolean)
      : [];

    validTrends.push({
      id,
      title,
      subtitle: subtitle || 'Frischer Social-Media-Trend mit starkem Eiweiß-Kalorien-Verhältnis',
      imageUrl,
      platform,
      trendReason:
        typeof t.trendReason === 'string' && t.trendReason.trim()
          ? t.trendReason.trim()
          : 'Diese Woche neu in den Social-Media-Food-Trends entdeckt.',
      category,
      dietTags: dietTags.length > 0 ? dietTags : ['high_protein', 'balanced'],
      foodTags,
      prepMinutes: Math.max(3, Math.min(90, Math.round(Number(t.prepMinutes) || 15))),
      servings: Math.max(1, Math.min(8, Math.round(Number(t.servings) || 1))),
      caloriesKcal,
      proteinG: Math.max(0, Number.isFinite(proteinG) ? proteinG : 25),
      carbsG: Math.max(0, Number.isFinite(carbsG) ? carbsG : 30),
      fatG: Math.max(0, Number.isFinite(fatG) ? fatG : 12),
      isGuiltyPleasureAlternative: Boolean(t.isGuiltyPleasureAlternative),
      guiltyPleasureMatches: Array.isArray(t.guiltyPleasureMatches)
        ? t.guiltyPleasureMatches.map((m) => String(m).trim().toLowerCase()).filter(Boolean)
        : undefined,
      ingredients,
      instructions,
      sourceUrl:
        typeof t.sourceUrl === 'string' && /^https?:\/\//i.test(t.sourceUrl.trim())
          ? t.sourceUrl.trim()
          : undefined,
      publishedAt: typeof t.publishedAt === 'string' ? t.publishedAt : undefined,
      isWeeklyFresh: true,
    });
  }

  if (validTrends.length === 0) return null;

  const updatedAt =
    typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
      ? obj.updatedAt
      : new Date().toISOString();
  const nextUpdateAt =
    typeof obj.nextUpdateAt === 'string' && !Number.isNaN(Date.parse(obj.nextUpdateAt))
      ? obj.nextUpdateAt
      : computeNextWeeklyTrendUpdate(new Date(updatedAt)).toISOString();

  const source =
    obj.source === 'youtube-gemini' ||
    obj.source === 'youtube-feed' ||
    obj.source === 'curated-rotation'
      ? obj.source
      : 'curated-rotation';

  return {
    updatedAt,
    nextUpdateAt,
    scheduleLabel:
      typeof obj.scheduleLabel === 'string' && obj.scheduleLabel.trim()
        ? obj.scheduleLabel.trim()
        : DEFAULT_TRENDS_SCHEDULE_LABEL,
    weekLabel: typeof obj.weekLabel === 'string' ? obj.weekLabel.trim() : '',
    source,
    trends: validTrends,
  };
}

export function mergeLiveAndCuratedTrends(
  liveTrends: FoodTrendIdea[],
  curatedCatalog: FoodTrendIdea[] = FOOD_TREND_CATALOG,
): FoodTrendIdea[] {
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: FoodTrendIdea[] = [];

  for (const item of [...liveTrends, ...curatedCatalog]) {
    const normTitle = item.title.trim().toLowerCase();
    if (seenIds.has(item.id) || seenTitles.has(normTitle)) continue;
    seenIds.add(item.id);
    seenTitles.add(normTitle);
    merged.push(item);
  }
  return merged;
}

export async function loadLiveFoodTrendsFeed(): Promise<LiveFoodTrendsFeed | null> {
  const now = Date.now();
  if (cachedLiveTrendsFeed && now - cachedLiveTrendsLoadedAt < LIVE_TRENDS_CACHE_TTL_MS) {
    return cachedLiveTrendsFeed;
  }

  try {
    const url = resolvePublicAssetUrl('/trends/live-trends.json');
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return cachedLiveTrendsFeed;
    const raw = (await res.json()) as unknown;
    const parsed = parseLiveFoodTrendsFeed(raw);
    if (parsed) {
      cachedLiveTrendsFeed = parsed;
      cachedLiveTrendsLoadedAt = now;
    }
    return parsed;
  } catch {
    return cachedLiveTrendsFeed;
  }
}

export function trendToNewRecipe(trend: FoodTrendIdea): NewRecipe {
  return {
    title: trend.title,
    description: `${trend.subtitle} (${trend.platform}-Trend)`,
    category: trend.category,
    servings: trend.servings,
    prep_minutes: trend.prepMinutes,
    calories_kcal: trend.caloriesKcal,
    protein_g: trend.proteinG,
    carbs_g: trend.carbsG,
    fat_g: trend.fatG,
    ingredients: trend.ingredients.map((ing, idx) => ({
      id: `ing-${idx + 1}-${Date.now()}`,
      ...ing,
    })),
    instructions: trend.instructions,
    image_path: null,
    rating: null,
    taste_notes: null,
    rated_at: null,
    source_trend_id: trend.id,
    is_guilty_pleasure: false,
  };
}

/**
 * 3 alltagstaugliche Starter-Rezepte (optional per 1-Klick im leeren Kochbuch ladbar).
 */
export function buildStarterRecipes(): NewRecipe[] {
  return [
    {
      title: 'Beeren-Skyr-Power-Bowl',
      description: 'Cremiges High-Protein-Frühstück in 4 Minuten',
      category: 'breakfast',
      servings: 1,
      prep_minutes: 5,
      calories_kcal: 385,
      proteinG: undefined as never, // replaced below
      protein_g: 34,
      carbs_g: 44,
      fat_g: 7,
      ingredients: [
        { id: 'st-1-1', name: 'Skyr natur', amount: 250, unit: 'g', store: 'Lidl' },
        { id: 'st-1-2', name: 'Haferflocken (zart)', amount: 40, unit: 'g', store: 'Aldi' },
        { id: 'st-1-3', name: 'Tiefkühl-Beerenmix', amount: 100, unit: 'g', store: 'Aldi' },
        { id: 'st-1-4', name: 'Chiasamen', amount: 10, unit: 'g', store: 'dm' },
      ],
      instructions:
        '1. Skyr mit 2 EL Wasser glattrühren.\n2. Haferflocken, Beeren und Chiasamen darüber geben und nach Geschmack mit etwas Zimt toppen.',
      image_path: null,
      rating: 'good',
      taste_notes: 'Super schnell unter der Woche',
      rated_at: new Date().toISOString(),
      source_trend_id: null,
      is_guilty_pleasure: false,
    },
    {
      title: 'Hähnchen-Gemüse-Pfanne mit Basmatireis',
      description: 'Klassische, saftige Hauptmahlzeit – ideal auch zum Vorkochen',
      category: 'main',
      servings: 2,
      prep_minutes: 20,
      calories_kcal: 530,
      protein_g: 49,
      carbs_g: 55,
      fat_g: 11,
      ingredients: [
        { id: 'st-2-1', name: 'Hähnchenbrustfilet', amount: 350, unit: 'g', store: 'Lidl' },
        { id: 'st-2-2', name: 'Basmatireis (ungekocht)', amount: 130, unit: 'g', store: 'Aldi' },
        { id: 'st-2-3', name: 'Brokkoli', amount: 250, unit: 'g', store: 'Penny' },
        { id: 'st-2-4', name: 'Paprika', amount: 1, unit: 'Stück', store: 'Penny' },
        { id: 'st-2-5', name: 'Sojasauce', amount: 2, unit: 'EL', store: 'Rewe' },
      ],
      instructions:
        '1. Reis nach Packungsangabe kochen.\n2. Hähnchen würfeln, in 1 TL Öl anbraten, dann Brokkoli & Paprika 6 Min. mitbraten.\n3. Mit Sojasauce, Paprikapulver und Pfeffer abschmecken.',
      image_path: null,
      rating: 'favorite',
      taste_notes: 'Hält lange satt und schmeckt auch aufgewärmt',
      rated_at: new Date().toISOString(),
      source_trend_id: null,
      is_guilty_pleasure: false,
    },
    {
      title: 'Schoko-Quark-Mousse (Diät-Nachtisch)',
      description: 'Süßer Abend-Nachtisch mit über 28 g Eiweiß',
      category: 'dessert',
      servings: 1,
      prep_minutes: 5,
      calories_kcal: 245,
      protein_g: 31,
      carbs_g: 18,
      fat_g: 4,
      ingredients: [
        { id: 'st-3-1', name: 'Magerquark', amount: 250, unit: 'g', store: 'Penny' },
        { id: 'st-3-2', name: 'Backkakao', amount: 10, unit: 'g', store: 'Aldi' },
        { id: 'st-3-3', name: 'Milch 1,5 %', amount: 50, unit: 'ml', store: 'Aldi' },
        { id: 'st-3-4', name: 'Banane (halb)', amount: 0.5, unit: 'Stück', store: 'Rewe' },
      ],
      instructions:
        '1. Magerquark mit Milch, Backkakao und Süße nach Wahl luftig rühren.\n2. Mit Bananenscheiben garnieren und gekühlt genießen.',
      image_path: null,
      rating: null,
      taste_notes: null,
      rated_at: null,
      source_trend_id: null,
      is_guilty_pleasure: false,
    },
  ].map((r) => {
    const { proteinG: _unused, ...clean } = r as NewRecipe & { proteinG?: never };
    return clean;
  });
}
