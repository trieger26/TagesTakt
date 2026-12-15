#!/usr/bin/env node
/**
 * Wöchentlicher 0-€-Updater für Social-Media-Food-Trends in TagesTakt.
 * Läuft automatisch jeden Sonntag gegen 19:00 Uhr über GitHub Actions
 * (.github/workflows/update-food-trends.yml) und aktualisiert public/trends/live-trends.json.
 *
 * Ablauf (100 % kostenlos):
 * 1. Sucht über die öffentliche YouTube-Suche aktuelle High-Protein- & Abnehm-Food-Trends.
 * 2. Falls GEMINI_API_KEY (Free Tier) vorhanden ist, erstellt Gemini daraus strukturierte
 *    deutsche Rezeptkarten mit realistischen Makros, Supermarkt-Zutaten & echten Video-Links.
 * 3. Falls kein Key gesetzt oder das Free-Tier-Limit erreicht ist, greift eine wöchentlich
 *    rotierende Auswahl aus 12 zusätzlichen Trend-Rezepten (kombiniert mit echten YouTube-Links).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT_DIR, 'public', 'trends', 'live-trends.json');

const YOUTUBE_CONSENT_COOKIE = 'SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmRlIAEaBgiAo_CmBg';
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
};

function getIsoWeekInfo(date = new Date()) {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNumber = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  return {
    weekNumber,
    year: tmp.getUTCFullYear(),
    label: `KW ${String(weekNumber).padStart(2, '0')} / ${tmp.getUTCFullYear()}`,
  };
}

function computeNextSundayUpdateUtc(fromDate = new Date()) {
  const target = new Date(fromDate.getTime());
  const day = target.getUTCDay();
  let daysUntilSunday = (7 - day) % 7;
  if (daysUntilSunday === 0 && target.getUTCHours() >= 18) {
    daysUntilSunday = 7;
  }
  target.setUTCDate(target.getUTCDate() + daysUntilSunday);
  target.setUTCHours(18, 0, 0, 0);
  return target;
}

async function readLocalEnvKey(keyName) {
  if (process.env[keyName]) return process.env[keyName].trim();
  try {
    const raw = await fs.readFile(path.join(ROOT_DIR, '.env'), 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(new RegExp(`^${keyName}=(.*)$`));
      if (m?.[1]) return m[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch {
    // kein lokales .env (z. B. in GitHub Actions)
  }
  return '';
}

function extractVideosFromInnerTube(data, limit = 8) {
  const results = [];
  const seen = new Set();

  function walk(node) {
    if (!node || typeof node !== 'object' || results.length >= limit) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }

    const vr = node.videoRenderer;
    if (vr && typeof vr.videoId === 'string' && !seen.has(vr.videoId)) {
      const title =
        vr.title?.runs?.map((r) => r.text).join('').trim() ||
        vr.title?.simpleText?.trim() ||
        '';
      const channel =
        vr.ownerText?.runs?.[0]?.text?.trim() ||
        vr.longBylineText?.runs?.[0]?.text?.trim() ||
        'YouTube';
      if (title.length >= 6) {
        seen.add(vr.videoId);
        results.push({
          videoId: vr.videoId,
          title,
          channel,
          url: `https://www.youtube.com/watch?v=${vr.videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`,
        });
      }
    }

    for (const val of Object.values(node)) {
      if (results.length >= limit) break;
      if (val && typeof val === 'object') walk(val);
    }
  }

  walk(data);
  return results;
}

async function searchYouTubeFoodTrends(query, limit = 6) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        ...BROWSER_HEADERS,
        'Content-Type': 'application/json',
        Origin: 'https://www.youtube.com',
        Referer: 'https://www.youtube.com/',
        Cookie: YOUTUBE_CONSENT_COOKIE,
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20241120.01.00',
            hl: 'de',
            gl: 'DE',
          },
        },
        query,
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return extractVideosFromInnerTube(data, limit);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// 12 zusätzliche wöchentlich rotierende Trend-Rezepte (separat vom Basis-Katalog!)
const ROTATING_TREND_POOL = [
  {
    id: 'weekly-airfryer-protein-bagels',
    title: '2-Zutaten Skyr-Protein-Bagels (Airfryer)',
    subtitle: 'Außen knusprig, innen fluffig – viraler Frühstücks-Trend ohne Hefe',
    imageUrl: '/trends/trend-cottage-cheese-flatbread.jpg',
    platform: 'TikTok',
    trendReason: 'Millionenfach geklickter Airfryer-Hack: in 18 Minuten frische Protein-Bagels.',
    category: 'breakfast',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['skyr', 'bagel', 'airfryer', 'mehl', 'frühstück', 'brötchen', 'sesam'],
    prepMinutes: 18,
    servings: 2,
    caloriesKcal: 340,
    proteinG: 24,
    carbsG: 54,
    fatG: 2,
    ingredients: [
      { name: 'Skyr natur', amount: 250, unit: 'g', store: 'Lidl' },
      { name: 'Dinkelmehl Type 630', amount: 220, unit: 'g', store: 'Aldi' },
      { name: 'Backpulver', amount: 2, unit: 'TL', store: 'Aldi' },
      { name: 'Sesam oder Everything-Bagel-Gewürz', amount: 1, unit: 'EL', store: 'Rewe' },
    ],
    instructions:
      '1. Skyr, Mehl, Backpulver und 1 Prise Salz kurz zu einem glatten Teig kneten.\n2. Zwei Bagels formen, mit etwas Wasser bestreichen und mit Sesam bestreuen.\n3. Im Airfryer bei 175 °C ca. 14–16 Min. goldbraun backen.',
  },
  {
    id: 'weekly-viral-tunacado-toast',
    title: 'Viral High-Protein Tunacado Crispy Toast',
    subtitle: 'Vom Joe-&-The-Juice-Hype inspiriert – kalorienbewusst mit leichter Pesto-Creme',
    imageUrl: '/trends/trend-crispy-rice-chicken-bowl.jpg',
    platform: 'TikTok',
    trendReason: 'Einer der beliebtesten Lunch-Trends für schnelle Sättigung im Büro oder Homeoffice.',
    category: 'lunch',
    dietTags: ['high_protein', 'mediterranean', 'balanced'],
    foodTags: ['thunfisch', 'avocado', 'toast', 'sandwich', 'tomaten', 'pesto'],
    prepMinutes: 10,
    servings: 1,
    caloriesKcal: 465,
    proteinG: 41,
    carbsG: 36,
    fatG: 17,
    ingredients: [
      { name: 'Thunfisch im eigenen Saft', amount: 120, unit: 'g', store: 'Lidl' },
      { name: 'Protein-Toast oder Vollkornbrot', amount: 2, unit: 'Scheiben', store: 'Rewe' },
      { name: 'Avocado (reif)', amount: 50, unit: 'g', store: 'Aldi' },
      { name: 'Skyr natur (statt Mayo)', amount: 40, unit: 'g', store: 'Lidl' },
      { name: 'Tomate & grünes Pesto (1 TL)', amount: 1, unit: 'Portion', store: 'Penny' },
    ],
    instructions:
      '1. Thunfisch abtropfen lassen und mit Skyr, Zitronensaft, Salz und Pfeffer cremig verrühren.\n2. Brot kross toasten, dünn mit Pesto bestreichen und mit Avocado- & Tomatenscheiben belegen.\n3. Thunfisch-Creme daraufgeben, zuklappen und warm genießen.',
  },
  {
    id: 'weekly-garlic-parmesan-chicken-pasta',
    title: 'One-Pot Creamy Garlic-Chicken Protein-Pasta',
    subtitle: 'Cremige Knoblauch-Frischkäse-Sauce ohne Sahne – in 1 Pfanne fertig',
    imageUrl: '/trends/trend-sheet-pan-gnocchi.jpg',
    platform: 'Instagram',
    trendReason: 'Trend-Mealprep mit über 48 g Eiweiß pro Portion und minimalem Abwasch.',
    category: 'main',
    dietTags: ['high_protein', 'balanced'],
    foodTags: ['pasta', 'nudeln', 'hähnchen', 'knoblauch', 'frischkäse', 'parmesan', 'spinat'],
    prepMinutes: 20,
    servings: 1,
    caloriesKcal: 530,
    proteinG: 49,
    carbsG: 54,
    fatG: 12,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['pasta', 'nudeln', 'carbonara', 'sahnesauce'],
    ingredients: [
      { name: 'Hähnchenbrustfilet', amount: 150, unit: 'g', store: 'Lidl' },
      { name: 'High-Protein Pasta (oder Vollkorn)', amount: 75, unit: 'g', store: 'Rewe' },
      { name: 'Frischkäse light', amount: 50, unit: 'g', store: 'Aldi' },
      { name: 'Babyspinat', amount: 60, unit: 'g', store: 'Penny' },
      { name: 'Parmesan (gerieben)', amount: 15, unit: 'g', store: 'Lidl' },
    ],
    instructions:
      '1. Pasta al dente kochen und eine halbe Tasse Kochwasser aufbewahren.\n2. Hähnchenwürfel mit Knoblauch und Paprika scharf anbraten, dann Spinat kurz zusammenfallen lassen.\n3. Frischkäse light, Parmesan und etwas Pastawasser einrühren und alles mit der Pasta schwenken.',
  },
  {
    id: 'weekly-viral-dubai-skyr-bowl',
    title: 'Fit Dubai-Style Pistazien-Schoko Skyr-Bowl',
    subtitle: 'Der Pistazien-Knusper-Trend als diättaugliche 360-kcal-Protein-Version',
    imageUrl: '/trends/trend-skyr-cheesecake-bowl.jpg',
    platform: 'TikTok',
    trendReason: 'Greift den viralen Pistazien-Schoko-Trend mit 32 g Protein und Bruchteil der Kalorien auf.',
    category: 'dessert',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['pistazien', 'schokolade', 'skyr', 'dessert', 'süß', 'dubai'],
    prepMinutes: 6,
    servings: 1,
    caloriesKcal: 360,
    proteinG: 32,
    carbsG: 26,
    fatG: 13,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['schokolade', 'dubai', 'süßigkeiten', 'dessert', 'kuchen'],
    ingredients: [
      { name: 'Skyr natur', amount: 250, unit: 'g', store: 'Lidl' },
      { name: 'Pistazienmus (100 %)', amount: 15, unit: 'g', store: 'dm' },
      { name: 'Zartbitterschokolade (70 %)', amount: 15, unit: 'g', store: 'Aldi' },
      { name: 'Hafer-Crunchy zuckerarm (als Knusper)', amount: 15, unit: 'g', store: 'Rewe' },
    ],
    instructions:
      '1. Skyr mit Süße nach Wahl glattrühren und in eine Schale geben.\n2. Pistazienmus und Crunchy als Schicht darauf verteilen.\n3. Zartbitterschokolade kurz schmelzen, dünn darüberträufeln und 5 Min. kaltstellen bis sie knackt.',
  },
  {
    id: 'weekly-crispy-smashed-potato-bowl',
    title: 'Crispy Smashed-Potato Bowl mit Kräuterquark & Lachs',
    subtitle: 'Ultra-knusprige Quetschkartoffeln aus dem Airfryer mit hoher Sättigung',
    imageUrl: '/trends/trend-cucumber-salmon-jar.jpg',
    platform: 'Instagram',
    trendReason: 'Kartoffeln haben den höchsten Sättigungsindex – als Smashed-Bowl extrem beliebt.',
    category: 'dinner',
    dietTags: ['high_protein', 'mediterranean', 'balanced'],
    foodTags: ['kartoffeln', 'lachs', 'quark', 'airfryer', 'bowl', 'kräuter'],
    prepMinutes: 25,
    servings: 1,
    caloriesKcal: 485,
    proteinG: 39,
    carbsG: 48,
    fatG: 14,
    ingredients: [
      { name: 'Drillinge / kleine Kartoffeln', amount: 250, unit: 'g', store: 'Penny' },
      { name: 'Magerquark', amount: 150, unit: 'g', store: 'Aldi' },
      { name: 'Räucherlachs (oder Stremellachs)', amount: 90, unit: 'g', store: 'Lidl' },
      { name: 'Salatgurke & Schnittlauch', amount: 100, unit: 'g', store: 'Penny' },
    ],
    instructions:
      '1. Kartoffeln vorkochen, mit einem Glas flachdrücken, leicht einsprühen/würzen und im Airfryer bei 200 °C 12 Min. knusprig backen.\n2. Magerquark mit Mineralwasser, Schnittlauch, Salz und Zitrone glattrühren.\n3. Knusperkartoffeln mit Kräuterquark, Lachs und Gurkenwürfeln in einer Bowl anrichten.',
  },
  {
    id: 'weekly-protein-gyros-pita-pocket',
    title: 'High-Protein Hähnchen-Gyros Pita mit Tzatziki',
    subtitle: 'Imbiss-Klassiker in 15 Minuten – über 45 g Protein, unter 500 kcal',
    imageUrl: '/trends/trend-doener-protein-bowl.jpg',
    platform: 'YouTube',
    trendReason: 'Perfektes Feierabend-Essen nach dem Training ohne Reue.',
    category: 'main',
    dietTags: ['high_protein', 'mediterranean', 'balanced'],
    foodTags: ['gyros', 'hähnchen', 'tzatziki', 'pita', 'griechisch', 'knoblauch'],
    prepMinutes: 15,
    servings: 1,
    caloriesKcal: 490,
    proteinG: 46,
    carbsG: 49,
    fatG: 11,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['gyros', 'döner', 'fast food', 'imbiss'],
    ingredients: [
      { name: 'Hähnchen-Geschnetzeltes', amount: 160, unit: 'g', store: 'Lidl' },
      { name: 'Vollkorn-Pita-Tasche', amount: 1, unit: 'Stück', store: 'Rewe' },
      { name: 'Skyr natur + geraspelte Gurke (Tzatziki)', amount: 100, unit: 'g', store: 'Aldi' },
      { name: 'Rotkohl oder Eisbergsalat & Tomate', amount: 80, unit: 'g', store: 'Penny' },
    ],
    instructions:
      '1. Hähnchen mit Gyros-Gewürz (Oregano, Paprika, Knoblauch) scharf anbraten.\n2. Skyr mit ausgedrückter Gurke, Knoblauch und Salz zu Blitz-Tzatziki mischen.\n3. Warme Pita aufschneiden, mit Salat, Tzatziki und knusprigem Gyros füllen.',
  },
  {
    id: 'weekly-apple-cinnamon-protein-mugcake',
    title: '90-Sekunden Apfel-Zimt Protein-Tassenkuchen',
    subtitle: 'Warmer Kuchen-Snack direkt aus der Mikrowelle gegen Nachmittags-Heißhunger',
    imageUrl: '/trends/trend-protein-pudding-apple-crumble.jpg',
    platform: 'TikTok',
    trendReason: 'Geht schneller als ein Kaffee und liefert 28 g Protein bei unter 300 kcal.',
    category: 'snack',
    dietTags: ['high_protein', 'balanced', 'vegetarian'],
    foodTags: ['apfel', 'zimt', 'kuchen', 'haferflocken', 'snack', 'süß'],
    prepMinutes: 4,
    servings: 1,
    caloriesKcal: 295,
    proteinG: 28,
    carbsG: 34,
    fatG: 5,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['kuchen', 'süßigkeiten', 'apfelkuchen', 'dessert'],
    ingredients: [
      { name: 'Haferflocken (fein)', amount: 35, unit: 'g', store: 'Aldi' },
      { name: 'Proteinpulver Vanille', amount: 25, unit: 'g', store: 'dm' },
      { name: 'Apfel (klein gewürfelt)', amount: 80, unit: 'g', store: 'Penny' },
      { name: 'Milch 1,5 % oder Haferdrink + Zimt', amount: 80, unit: 'ml', store: 'Lidl' },
    ],
    instructions:
      '1. Haferflocken, Proteinpulver, 1/2 TL Backpulver, Zimt und Milch in einer großen Tasse verrühren.\n2. Apfelwürfel unterheben.\n3. Bei 700–800 W ca. 75–90 Sekunden in der Mikrowelle backen (nicht zu lange, damit er saftig bleibt).',
  },
  {
    id: 'weekly-korean-beef-rice-bowl',
    title: '15-Minuten Korean Beef & Brokkoli Bowl',
    subtitle: 'Süß-würziges Rinderhack mit Sesam, Ingwer & Reis – Mealprep-Favorit',
    imageUrl: '/trends/trend-crispy-rice-chicken-bowl.jpg',
    platform: 'YouTube',
    trendReason: 'Extrem beliebt auf Fitness-YouTube: 4 Portionen in 15 Minuten vorgekocht.',
    category: 'lunch',
    dietTags: ['high_protein', 'balanced'],
    foodTags: ['rind', 'hackfleisch', 'reis', 'brokkoli', 'asiatisch', 'sesam', 'bowl'],
    prepMinutes: 15,
    servings: 1,
    caloriesKcal: 525,
    proteinG: 42,
    carbsG: 56,
    fatG: 14,
    ingredients: [
      { name: 'Rinderhackfleisch (mager)', amount: 150, unit: 'g', store: 'Lidl' },
      { name: 'Basmatireis (ungekocht)', amount: 65, unit: 'g', store: 'Aldi' },
      { name: 'Brokkoli', amount: 150, unit: 'g', store: 'Penny' },
      { name: 'Sojasauce, Knoblauch, Ingwer & 1 TL Honig', amount: 2, unit: 'EL', store: 'Rewe' },
    ],
    instructions:
      '1. Reis kochen und Brokkoliröschen die letzten 5 Min. mitdämpfen.\n2. Mageres Rinderhack krümelig anbraten, mit Sojasauce, Knoblauch, Ingwer und etwas Honig ablöschen.\n3. Auf Reis & Brokkoli anrichten und mit Sesam bestreuen.',
  },
  {
    id: 'weekly-viral-feta-egg-breakfast-wrap',
    title: 'Viral Pesto-Feta-Rührei Protein-Wrap',
    subtitle: 'Knusprig in der Pfanne mit geschmolzenem Feta – in 7 Minuten fertig',
    imageUrl: '/trends/trend-protein-pizza-wrap.jpg',
    platform: 'Instagram',
    trendReason: 'Der schnelle Frühstücks-Wrap-Hit mit kräftigem Geschmack und 33 g Protein.',
    category: 'breakfast',
    dietTags: ['high_protein', 'low_carb', 'vegetarian', 'mediterranean'],
    foodTags: ['eier', 'feta', 'wrap', 'spinat', 'frühstück', 'käse'],
    prepMinutes: 7,
    servings: 1,
    caloriesKcal: 410,
    proteinG: 33,
    carbsG: 24,
    fatG: 20,
    ingredients: [
      { name: 'Eier', amount: 2, unit: 'Stück', store: 'Aldi' },
      { name: 'Hirtenkäse / Feta light', amount: 45, unit: 'g', store: 'Lidl' },
      { name: 'Protein-Wrap', amount: 1, unit: 'Stück', store: 'Rewe' },
      { name: 'Babyspinat & Cherrytomaten', amount: 70, unit: 'g', store: 'Penny' },
    ],
    instructions:
      '1. Feta in einer beschichteten Pfanne zerbröseln, Eier darüber aufschlagen und Spinat zugeben.\n2. Wrap direkt auf das stockende Ei drücken, nach 2 Min. mit einem Teller wenden.\n3. Tomaten darauf verteilen, eng einrollen und knusprig genießen.',
  },
  {
    id: 'weekly-cottage-cheese-lasagna-bowl',
    title: 'Viral High-Protein Lasagne-Bowl (ohne Bechamelsauce)',
    subtitle: 'Cremiger körniger Frischkäse ersetzt die schwere Sauce – 48 g Protein',
    imageUrl: '/trends/trend-vegan-lentil-bolognese.jpg',
    platform: 'TikTok',
    trendReason: 'Lasagne-Geschmack in 15 Minuten aus einer Schüssel ohne Kalorienbombe.',
    category: 'main',
    dietTags: ['high_protein', 'balanced'],
    foodTags: ['lasagne', 'tomaten', 'hackfleisch', 'körniger frischkäse', 'käse', 'pasta'],
    prepMinutes: 18,
    servings: 1,
    caloriesKcal: 515,
    proteinG: 48,
    carbsG: 44,
    fatG: 15,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['lasagne', 'pasta', 'pizza', 'auflauf'],
    ingredients: [
      { name: 'Rinderhack (mager) oder Soja-Hack', amount: 140, unit: 'g', store: 'Lidl' },
      { name: 'Passierte Tomaten', amount: 180, unit: 'ml', store: 'Aldi' },
      { name: 'Körniger Frischkäse light', amount: 100, unit: 'g', store: 'Lidl' },
      { name: 'Lasagneplatten (zerbrochen)', amount: 55, unit: 'g', store: 'Penny' },
      { name: 'Mozzarella light (gerieben)', amount: 25, unit: 'g', store: 'Aldi' },
    ],
    instructions:
      '1. Hack anbraten, passierte Tomaten, italienische Kräuter und etwas Wasser zugeben.\n2. Zerbrochene Lasagneplatten direkt 10 Min. in der Sauce weichköcheln.\n3. Körnigen Frischkäse als Kleckse unterziehen, mit Mozzarella bestreuen und kurz schmelzen lassen.',
  },
  {
    id: 'weekly-frozen-berry-protein-fluff',
    title: 'Mega-Volumen Beeren-Protein-Eis (Ninja-Creami-Alternative)',
    subtitle: 'Riesige Schüssel Softeis aus dem normalen Mixer – nur 210 kcal',
    imageUrl: '/trends/trend-frozen-yogurt-bark.jpg',
    platform: 'YouTube',
    trendReason: 'Der Klassiker der Volume-Eating-Community: riesige Portion bei winzigen Kalorien.',
    category: 'dessert',
    dietTags: ['high_protein', 'low_carb', 'vegetarian', 'balanced'],
    foodTags: ['beeren', 'eis', 'skyr', 'dessert', 'süß', 'volume'],
    prepMinutes: 5,
    servings: 1,
    caloriesKcal: 215,
    proteinG: 29,
    carbsG: 19,
    fatG: 2,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['eis', 'dessert', 'süßigkeiten', 'milchshake'],
    ingredients: [
      { name: 'Tiefkühl-Beerenmix', amount: 180, unit: 'g', store: 'Aldi' },
      { name: 'Skyr natur', amount: 150, unit: 'g', store: 'Lidl' },
      { name: 'Proteinpulver Vanille oder Beere', amount: 15, unit: 'g', store: 'dm' },
      { name: 'Spritzer Zitronensaft', amount: 1, unit: 'TL', store: 'Penny' },
    ],
    instructions:
      '1. Gefrorene Beeren mit Skyr, Proteinpulver und Zitronensaft in einen starken Mixer/Zerkleinerer geben.\n2. 60–90 Sekunden cremig aufmixen, bis eine dicke Softeis-Konsistenz entsteht.\n3. Direkt löffeln!',
  },
  {
    id: 'weekly-high-protein-flammkuchen-wrap',
    title: 'Knuspriger Elsässer Protein-Flammkuchen (10 Min.)',
    subtitle: 'Hauchdünner Wrap mit Skyr, Schinkenwürfeln & roten Zwiebeln',
    imageUrl: '/trends/trend-protein-pizza-wrap.jpg',
    platform: 'Instagram',
    trendReason: 'Feierabend-Hit mit halb so vielen Kalorien wie klassischer Flammkuchen.',
    category: 'dinner',
    dietTags: ['high_protein', 'low_carb', 'balanced'],
    foodTags: ['flammkuchen', 'skyr', 'schinken', 'zwiebeln', 'wrap', 'schnell'],
    prepMinutes: 10,
    servings: 1,
    caloriesKcal: 385,
    proteinG: 34,
    carbsG: 33,
    fatG: 11,
    isGuiltyPleasureAlternative: true,
    guiltyPleasureMatches: ['flammkuchen', 'pizza', 'fast food'],
    ingredients: [
      { name: 'Protein-Wrap (groß)', amount: 1, unit: 'Stück', store: 'Rewe' },
      { name: 'Skyr natur + 1 EL Frischkäse light', amount: 100, unit: 'g', store: 'Lidl' },
      { name: 'Schinkenwürfel mager (2 % Fett)', amount: 75, unit: 'g', store: 'Aldi' },
      { name: 'Rote Zwiebel & Frühlingszwiebel', amount: 50, unit: 'g', store: 'Penny' },
    ],
    instructions:
      '1. Skyr mit Frischkäse, Salz, Pfeffer und etwas Muskat verrühren und dünn auf den Wrap streichen.\n2. Mit feinen Zwiebelringen und mageren Schinkenwürfeln belegen.\n3. Bei 200 °C im Ofen oder Airfryer 7–8 Min. kross backen.',
  },
];

async function enrichWithGemini(apiKey, ytVideos, weekInfo) {
  if (!apiKey || ytVideos.length === 0) return null;

  const videoListText = ytVideos
    .slice(0, 10)
    .map(
      (v, i) =>
        `${i + 1}. Titel: "${v.title}" | Kanal: "${v.channel}" | URL: ${v.url} | Thumbnail: ${v.thumbnailUrl}`,
    )
    .join('\n');

  const prompt = `Du bist ein deutscher Ernährungs- & Fitness-Redakteur für die App TagesTakt.
Hier sind aktuelle YouTube-Food-Videos aus ${weekInfo.label}:
${videoListText}

Wähle die 6 besten, alltagstauglichen und diättauglichen (High-Protein / ausgewogen / schnell zubereitet) Gerichte aus diesen Videos aus und erstelle daraus ein JSON-Array mit exakt 6 Objekten.
Jedes Objekt MUSS exakt diese Felder haben:
{
  "id": "live-${weekInfo.year}-w${weekInfo.weekNumber}-<kurzer-slug>",
  "title": "Deutscher knackiger Rezepttitel",
  "subtitle": "Kurzer Appetitmacher (1 Satz)",
  "imageUrl": "EXAKTE Thumbnail-URL aus der obigen Liste",
  "sourceUrl": "EXAKTE Video-URL aus der obigen Liste",
  "platform": "YouTube" | "TikTok" | "Instagram",
  "trendReason": "1 kurzer Satz, warum das Gericht gerade im Trend liegt",
  "category": "breakfast" | "lunch" | "dinner" | "main" | "dessert" | "snack",
  "dietTags": ["high_protein", "balanced" ... nur aus: balanced, high_protein, low_carb, mediterranean, vegetarian, vegan, flexitarian],
  "foodTags": ["zutat1", "zutat2", ... kleingeschrieben],
  "prepMinutes": 15,
  "servings": 1,
  "caloriesKcal": 450,
  "proteinG": 38,
  "carbsG": 40,
  "fatG": 14,
  "isGuiltyPleasureAlternative": false,
  "guiltyPleasureMatches": [],
  "ingredients": [{ "name": "Skyr natur", "amount": 200, "unit": "g", "store": "Lidl" }],
  "instructions": "1. Schritt eins.\\n2. Schritt zwei.\\n3. Schritt drei."
}
Nutze realistische Kalorien & Makros (4*P + 4*KH + 9*F ungefähr = caloriesKcal) und normale deutsche Supermärkte (Lidl, Aldi, Rewe, Penny, dm). Antworte NUR mit dem reinen JSON-Array.`;

  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              responseMimeType: 'application/json',
            },
          }),
        },
      );
      if (res.status === 404) continue;
      if (!res.ok) return null;

      const json = await res.json();
      const rawText =
        json?.candidates?.[0]?.content?.parts
          ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
          .join('\n')
          .trim() ?? '';
      if (!rawText) return null;

      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length >= 3) {
        return parsed.slice(0, 6);
      }
    } catch {
      // nächsten Kandidaten probieren
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function pickRotatingFallbackTrends(weekInfo) {
  const offset = ((weekInfo.weekNumber - 1) * 3) % ROTATING_TREND_POOL.length;
  const baseItems = [];
  for (let i = 0; i < 6; i++) {
    baseItems.push(ROTATING_TREND_POOL[(offset + i) % ROTATING_TREND_POOL.length]);
  }

  // Zu jedem rotierenden Gericht gezielt ein passendes deutsches YouTube-Video suchen (kein zufälliger Link!)
  const matchedVideos = await Promise.all(
    baseItems.map(async (item) => {
      const hits = await searchYouTubeFoodTrends(`${item.title} Rezept`, 2);
      return hits[0] ?? null;
    }),
  );

  const publishedAt = new Date().toISOString();
  return baseItems.map((base, idx) => ({
    ...base,
    id: `${base.id}-w${weekInfo.weekNumber}`,
    publishedAt,
    ...(matchedVideos[idx]?.url ? { sourceUrl: matchedVideos[idx].url } : {}),
    isWeeklyFresh: true,
  }));
}

async function main() {
  const now = new Date();
  const weekInfo = getIsoWeekInfo(now);
  const nextUpdate = computeNextSundayUpdateUtc(now);

  // Rotierende Suchanfragen je Kalenderwoche für echte Abwechslung
  const querySets = [
    ['viral high protein rezept shorts deutsch', 'abnehm rezept trend tiktok 2026'],
    ['high protein airfryer rezept deutsch', 'schnelles mealprep abnehmen rezept'],
    ['low calorie dessert high protein deutsch', 'viral protein bowl rezept deutsch'],
    ['schnelles abendessen wenig kalorien viel protein', 'viral wrap rezept high protein'],
  ];
  const activeQueries = querySets[weekInfo.weekNumber % querySets.length];

  const foundLists = await Promise.all(activeQueries.map((q) => searchYouTubeFoodTrends(q, 6)));
  const ytVideos = [];
  const seenIds = new Set();
  for (const list of foundLists) {
    for (const v of list) {
      if (seenIds.has(v.videoId)) continue;
      seenIds.add(v.videoId);
      ytVideos.push(v);
    }
  }

  const geminiKey = await readLocalEnvKey('GEMINI_API_KEY');
  let trends = null;
  let source = 'curated-rotation';

  if (geminiKey && ytVideos.length > 0) {
    const aiTrends = await enrichWithGemini(geminiKey, ytVideos, weekInfo);
    if (aiTrends && aiTrends.length >= 3) {
      trends = aiTrends.map((t) => ({
        ...t,
        publishedAt: now.toISOString(),
        isWeeklyFresh: true,
      }));
      source = 'youtube-gemini';
    }
  }

  if (!trends) {
    trends = await pickRotatingFallbackTrends(weekInfo);
    source = trends.some((t) => Boolean(t.sourceUrl)) ? 'youtube-feed' : 'curated-rotation';
  }

  const payload = {
    updatedAt: now.toISOString(),
    nextUpdateAt: nextUpdate.toISOString(),
    scheduleLabel: 'Jeden Sonntag gegen 19:00 Uhr (automatisch)',
    weekLabel: weekInfo.label,
    source,
    trends,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');

  console.log(
    `[TagesTakt Food Trends] ${trends.length} Trends für ${weekInfo.label} gespeichert (Quelle: ${source}, YouTube-Treffer: ${ytVideos.length}).`,
  );
}

main().catch((err) => {
  console.error('[TagesTakt Food Trends] Fehler:', err);
  process.exit(1);
});
