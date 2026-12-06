import type { NewStoreWeeklyDeal } from '../types/nutritionPlanner';

export type SupermarketDealsProvider = 'marktguru' | 'kaufda';
export type AldiRegion = 'aldi-sued' | 'aldi-nord';

export interface LiveDealsRequest {
  provider: SupermarketDealsProvider;
  apifyToken?: string;
  postalCode: string;
  city?: string;
  aldiRegion: AldiRegion;
  preferredStores: string[];
  keywords: string[];
}

export const APIFY_ACTOR_IDS: Record<SupermarketDealsProvider, string> = {
  marktguru: 'trev0n~marktguru-gazetki-scraper',
  kaufda: 'hipersoft~kaufda-scraper',
};

/**
 * Mappt unterschiedliche Schreibweisen aus Marktguru / KaufDA / Supermarkt-Feeds
 * auf die einheitlichen TagesTakt-Marktnamen (Penny, Aldi, Rewe, Lidl, ...).
 */
export function normalizeChainName(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (!lower) return 'Sonstiges';
  if (lower.includes('penny')) return 'Penny';
  if (lower.includes('aldi')) return 'Aldi';
  if (lower.includes('rewe')) return 'Rewe';
  if (lower.includes('lidl')) return 'Lidl';
  if (lower.includes('edeka')) return 'Edeka';
  if (lower.includes('kaufland')) return 'Kaufland';
  if (lower.includes('netto')) return 'Netto';
  if (lower.includes('norma')) return 'Norma';
  if (lower === 'dm' || lower.includes('dm-drogerie') || lower.includes('dm drogerie')) return 'dm';
  if (lower.includes('rossmann')) return 'Rossmann';
  return raw.trim();
}

function mapRetailersForGermany(preferredStores: string[], aldiRegion: AldiRegion): string[] {
  const list = Array.from(
    new Set(
      preferredStores
        .map((store) => {
          const norm = normalizeChainName(store);
          if (norm === 'Aldi') {
            return aldiRegion === 'aldi-nord' ? 'ALDI Nord' : 'ALDI SÜD';
          }
          if (norm === 'Rewe') return 'REWE';
          if (norm === 'Penny') return 'PENNY';
          if (norm === 'Edeka') return 'EDEKA';
          return norm;
        })
        .filter((s) => s !== 'Sonstiges' && s !== 'Wochenmarkt'),
    ),
  );
  return list.length > 0
    ? list
    : ['PENNY', aldiRegion === 'aldi-nord' ? 'ALDI Nord' : 'ALDI SÜD', 'REWE', 'Lidl'];
}

/**
 * Erstellt die passende Apify-Input-Konfiguration für Marktguru (Standard, inkl. PLZ & nächste Woche)
 * oder KaufDA.
 */
export function buildApifyActorPayload(req: LiveDealsRequest): Record<string, unknown> {
  const cleanKeywords = Array.from(
    new Set(
      req.keywords
        .map((k) => k.trim())
        .filter((k) => k.length >= 2)
        .slice(0, 20),
    ),
  );
  const retailers = mapRetailersForGermany(req.preferredStores, req.aldiRegion);

  if (req.provider === 'kaufda') {
    return {
      cities: [req.city?.trim() || 'Frankfurt'],
      retailers,
      keywords: cleanKeywords,
      includeOffers: true,
      maxBrochuresPerRetailer: 2,
      maxItems: 120,
    };
  }

  // Standard: trev0n~marktguru-gazetki-scraper (schnell, zuverlässig, PLZ-genau, aktuelle & nächste Woche!)
  const cleanPlz = req.postalCode.replace(/\D/g, '').slice(0, 5) || '60311';
  return {
    country: 'DE',
    postalCode: cleanPlz,
    retailers,
    searchTerms: cleanKeywords,
    outputType: 'offers',
    validity: 'currentAndUpcoming',
    maxItems: 80,
    includeRunSummary: false,
    proxyConfiguration: { useApifyProxy: false },
  };
}

function parseNumericPrice(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0 && raw <= 500) {
    return Number(raw.toFixed(2));
  }
  if (typeof raw === 'string') {
    const cleaned = raw
      .replace(/[€\s]/g, '')
      .replace(',', '.')
      .match(/\d+(?:\.\d{1,2})?/);
    if (cleaned) {
      const val = Number.parseFloat(cleaned[0]);
      if (!Number.isNaN(val) && val > 0 && val <= 500) {
        return Number(val.toFixed(2));
      }
    }
  }
  return null;
}

function extractIsoDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const isoMatch = raw.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const deMatch = raw.match(/\b(\d{2})\.(\d{2})\.(\d{4})\b/);
  if (deMatch) return `${deMatch[3]}-${deMatch[2]}-${deMatch[1]}`;
  return null;
}

/**
 * Normalisiert JSON-Datensätze aus Marktguru, KaufDA oder manuellen JSON-Imports
 * in saubere `NewStoreWeeklyDeal`-Einträge (dedupliziert, günstigster Preis gewinnt).
 */
export function parseExternalDealsPayload(
  rawItems: unknown,
  allowedStores?: string[],
): NewStoreWeeklyDeal[] {
  const list = Array.isArray(rawItems)
    ? rawItems
    : rawItems && typeof rawItems === 'object' && Array.isArray((rawItems as { items?: unknown }).items)
      ? ((rawItems as { items: unknown[] }).items)
      : [];

  const allowedSet =
    allowedStores && allowedStores.length > 0
      ? new Set(allowedStores.map((s) => normalizeChainName(s).toLowerCase()))
      : null;

  const bestByKey = new Map<string, NewStoreWeeklyDeal>();

  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;

    // Run-Summary-Datensätze ignorieren
    if (obj.recordType && obj.recordType !== 'offer') continue;

    const rawTitle =
      obj.title ??
      obj.name ??
      obj.item_name ??
      obj.productName ??
      obj.product_name ??
      obj.headline ??
      '';
    const itemName = String(rawTitle).trim();
    if (itemName.length < 2) continue;

    const rawStore =
      obj.retailer ??
      obj.store ??
      obj.chain ??
      obj.supermarket ??
      obj.publisherName ??
      obj.merchant ??
      '';
    const store = normalizeChainName(String(rawStore));
    if (store === 'Sonstiges') continue;
    if (allowedSet && !allowedSet.has(store.toLowerCase())) continue;

    const priceEur = parseNumericPrice(
      obj.price ?? obj.price_eur ?? obj.offerPrice ?? obj.currentPrice ?? obj.salesPrice,
    );
    if (priceEur == null) continue;

    const regularPriceEur = parseNumericPrice(
      obj.originalPrice ?? obj.regular_price_eur ?? obj.regularPrice ?? obj.oldPrice ?? obj.uvp,
    );

    const rawUnitLabel =
      obj.unit_label ??
      obj.description ??
      obj.unitPriceText ??
      obj.packSize ??
      (typeof obj.unitPrice === 'string' ? obj.unitPrice : null) ??
      obj.unit ??
      '';
    const unitLabel = String(rawUnitLabel).trim().slice(0, 60);

    const validityObj =
      obj.validityRange && typeof obj.validityRange === 'object'
        ? (obj.validityRange as Record<string, unknown>)
        : null;
    const validUntil = extractIsoDate(
      obj.valid_until ?? obj.validUntil ?? obj.validTo ?? obj.endDate ?? validityObj?.to,
    );

    const dedupeKey = `${store.toLowerCase()}::${itemName.toLowerCase()}`;
    const existing = bestByKey.get(dedupeKey);
    if (!existing || priceEur < existing.price_eur) {
      bestByKey.set(dedupeKey, {
        store,
        item_name: itemName.slice(0, 120),
        price_eur: priceEur,
        regular_price_eur:
          regularPriceEur != null && regularPriceEur > priceEur ? regularPriceEur : null,
        unit_label: unitLabel,
        valid_until: validUntil,
      });
    }
  }

  return Array.from(bestByKey.values()).sort(
    (a, b) => a.store.localeCompare(b.store, 'de') || a.item_name.localeCompare(b.item_name, 'de'),
  );
}

/**
 * Erzeugt einen direkten KaufDA-Suchlink für ein konkretes Produkt (für 1-Klick-Gegenprüfung im Browser).
 */
export function buildKaufdaSearchUrl(itemName: string, cityOrPlz?: string): string {
  const cleanItem = encodeURIComponent(itemName.trim());
  const cleanLoc = cityOrPlz?.trim();
  if (cleanLoc && !/^\d{5}$/.test(cleanLoc)) {
    return `https://www.kaufda.de/Angebote/${cleanItem}?city=${encodeURIComponent(cleanLoc)}`;
  }
  return `https://www.kaufda.de/Angebote/${cleanItem}`;
}
