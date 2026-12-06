import Papa from 'papaparse';
import type { NewBodyMeasurement, RenphoParseResult } from '../types/health';

type CanonicalField =
  | 'measured_at'
  | 'weight_kg'
  | 'bmi'
  | 'body_fat_pct'
  | 'fat_free_mass_kg'
  | 'subcutaneous_fat_pct'
  | 'visceral_fat'
  | 'body_water_pct'
  | 'skeletal_muscle_pct'
  | 'muscle_mass_kg'
  | 'bone_mass_kg'
  | 'protein_pct'
  | 'bmr_kcal'
  | 'metabolic_age'
  | 'notes';

const COLUMN_PATTERNS: Array<{ field: CanonicalField; patterns: RegExp[] }> = [
  {
    field: 'measured_at',
    patterns: [
      /^time\s*of\s*measurement$/i,
      /^zeit\s*der\s*messung$/i,
      /^messzeit/i,
      /^datum/i,
      /^date/i,
      /^time$/i,
    ],
  },
  {
    field: 'fat_free_mass_kg',
    patterns: [
      /fat[\s-]*free/i,
      /fettfrei/i,
      /lean\s*body/i,
      /magermasse/i,
    ],
  },
  {
    field: 'weight_kg',
    patterns: [
      /^weight/i,
      /^gewicht/i,
      /^körpergewicht/i,
      /^body\s*weight/i,
    ],
  },
  {
    field: 'bmi',
    patterns: [/^bmi\b/i, /body\s*mass\s*index/i],
  },
  {
    field: 'subcutaneous_fat_pct',
    patterns: [/subcutaneous/i, /subkutan/i, /unterhautfett/i],
  },
  {
    field: 'visceral_fat',
    patterns: [/visceral/i, /viszeral/i],
  },
  {
    field: 'body_fat_pct',
    patterns: [/^body\s*fat/i, /^körperfett/i, /^fettanteil/i, /^fat\s*\(%\)/i],
  },
  {
    field: 'body_water_pct',
    patterns: [/body\s*water/i, /körperwasser/i, /^wasser/i],
  },
  {
    field: 'skeletal_muscle_pct',
    patterns: [/skeletal\s*muscle/i, /skelettmuskel/i],
  },
  {
    field: 'muscle_mass_kg',
    patterns: [/muscle\s*mass/i, /muskelmasse/i],
  },
  {
    field: 'bone_mass_kg',
    patterns: [/bone\s*mass/i, /knochenmasse/i],
  },
  {
    field: 'protein_pct',
    patterns: [/protein/i, /eiweiß/i, /eiweiss/i],
  },
  {
    field: 'bmr_kcal',
    patterns: [/^bmr\b/i, /grundumsatz/i, /basal\s*metabolic/i],
  },
  {
    field: 'metabolic_age',
    patterns: [/metabolic\s*age/i, /metabolisches\s*alter/i, /stoffwechselalter/i],
  },
  {
    field: 'notes',
    patterns: [/^remarks?$/i, /^notes?$/i, /^notiz/i, /^bemerkung/i],
  },
];

const LB_TO_KG = 0.45359237;

function cleanHeader(header: string): string {
  return header.replace(/^\uFEFF/, '').trim();
}

function matchHeader(header: string): CanonicalField | null {
  const cleaned = cleanHeader(header);
  for (const entry of COLUMN_PATTERNS) {
    if (entry.patterns.some((regex) => regex.test(cleaned))) {
      return entry.field;
    }
  }
  return null;
}

/**
 * Extrahiert eine Zahl aus typischen RENPHO-Werten wie "84,3 kg", "21.5%", "185.2 lb", "1780 kcal".
 * Rechnet automatisch lb -> kg um, falls "lb" im Wert oder im Spaltennamen vorkommt.
 */
export function parseNumericValue(
  rawValue: string | number | undefined | null,
  columnHeader = '',
  convertMassUnits = false,
): number | null {
  if (rawValue == null) return null;
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? rawValue : null;
  }

  const str = rawValue.trim();
  if (!str || str === '--' || str === '-' || str.toLowerCase() === 'n/a') {
    return null;
  }

  const isPounds = /\blbs?\b/i.test(str) || /\blbs?\b/i.test(columnHeader);

  // Zahlenteil extrahieren (unterstützt Komma oder Punkt als Dezimaltrenner)
  const match = str.match(/-?\d+(?:[.,]\d+)?/);
  if (!match) return null;

  const normalized = match[0].replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return null;

  if (convertMassUnits && isPounds) {
    return Number((parsed * LB_TO_KG).toFixed(2));
  }

  return parsed;
}

const GERMAN_MONTHS: Record<string, number> = {
  jan: 0,
  januar: 0,
  feb: 1,
  februar: 1,
  mär: 2,
  mar: 2,
  märz: 2,
  apr: 3,
  april: 3,
  mai: 4,
  may: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oct: 9,
  oktober: 9,
  nov: 10,
  november: 10,
  dez: 11,
  dec: 11,
  dezember: 11,
};

/**
 * Parst deutsche und englische RENPHO-Zeitstempel robust in einen ISO-8601-String:
 * - "04.12.2026 07:35:12" / "04.12.2026, 07:35"
 * - "2026-12-04 07:35:12" / "2026/12/04 07:35:12"
 * - "Dec 04, 2026 07:35:12 AM" / "04. Dez. 2026 07:35:12"
 * - "12/04/2026 07:35:12 AM"
 */
export function parseRenphoTimestamp(rawValue: string | undefined | null): string | null {
  if (!rawValue) return null;
  const trimmed = rawValue.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;

  // 1. Deutsches Format: DD.MM.YYYY [HH:MM[:SS]]
  const deMatch = trimmed.match(
    /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (deMatch) {
    const [, d, m, y, hh = '08', mm = '00', ss = '00'] = deMatch;
    const date = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      Number(ss),
    );
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  // 2. ISO / YYYY-MM-DD oder YYYY/MM/DD [HH:MM[:SS]]
  const isoMatch = trimmed.match(
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?(?:\s*(AM|PM))?$/i,
  );
  if (isoMatch) {
    const [, y, m, d, hhRaw = '08', mm = '00', ss = '00', ampm] = isoMatch;
    let hh = Number(hhRaw);
    if (ampm) {
      const upper = ampm.toUpperCase();
      if (upper === 'PM' && hh < 12) hh += 12;
      if (upper === 'AM' && hh === 12) hh = 0;
    }
    const date = new Date(Number(y), Number(m) - 1, Number(d), hh, Number(mm), Number(ss));
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  // 3. Deutsches Textformat: "04. Dez. 2026 07:35:12"
  const deTextMatch = trimmed.match(
    /^(\d{1,2})\.?\s+([A-Za-zÄÖÜäöü]+)\.?\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (deTextMatch) {
    const [, d, monthWord, y, hh = '08', mm = '00', ss = '00'] = deTextMatch;
    const monthIndex = GERMAN_MONTHS[monthWord.toLowerCase()];
    if (monthIndex != null) {
      const date = new Date(
        Number(y),
        monthIndex,
        Number(d),
        Number(hh),
        Number(mm),
        Number(ss),
      );
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    }
  }

  // 4. Englisches Standardformat (z. B. "Dec 04, 2026 7:35:12 AM" oder ISO mit Zeitzone)
  const fallbackDate = new Date(trimmed);
  if (!Number.isNaN(fallbackDate.getTime())) {
    return fallbackDate.toISOString();
  }

  return null;
}

export function parseRenphoCsv(csvContent: string): RenphoParseResult {
  const warnings: string[] = [];
  const cleanedCsv = csvContent.replace(/^\uFEFF/, '').trim();

  if (!cleanedCsv) {
    return {
      measurements: [],
      skippedRows: 0,
      duplicateRowsInFile: 0,
      detectedColumns: [],
      warnings: ['Die Datei ist leer.'],
    };
  }

  const parsed = Papa.parse<Record<string, string>>(cleanedCsv, {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return {
      measurements: [],
      skippedRows: 0,
      duplicateRowsInFile: 0,
      detectedColumns: [],
      warnings: [`CSV konnte nicht gelesen werden: ${parsed.errors[0].message}`],
    };
  }

  const rawHeaders = parsed.meta.fields ?? [];
  const headerMap = new Map<string, CanonicalField>();
  const detectedColumns: string[] = [];

  for (const header of rawHeaders) {
    const canonical = matchHeader(header);
    if (canonical && !Array.from(headerMap.values()).includes(canonical)) {
      headerMap.set(header, canonical);
      detectedColumns.push(cleanHeader(header));
    }
  }

  const hasTimeCol = Array.from(headerMap.values()).includes('measured_at');
  const hasWeightCol = Array.from(headerMap.values()).includes('weight_kg');

  if (!hasTimeCol || !hasWeightCol) {
    return {
      measurements: [],
      skippedRows: parsed.data.length,
      duplicateRowsInFile: 0,
      detectedColumns,
      warnings: [
        'Wichtige RENPHO-Spalten („Zeit der Messung / Time of Measurement“ und „Gewicht / Weight“) wurden nicht erkannt. Bitte prüfe, ob es sich um einen RENPHO-Health-CSV-Export handelt.',
      ],
    };
  }

  const seenTimestamps = new Set<string>();
  const measurements: NewBodyMeasurement[] = [];
  let skippedRows = 0;
  let duplicateRowsInFile = 0;

  for (const row of parsed.data) {
    let measuredAt: string | null = null;
    let weightKg: number | null = null;
    let bmi: number | null = null;
    let bodyFatPct: number | null = null;
    let fatFreeMassKg: number | null = null;
    let subcutaneousFatPct: number | null = null;
    let visceralFat: number | null = null;
    let bodyWaterPct: number | null = null;
    let skeletalMusclePct: number | null = null;
    let muscleMassKg: number | null = null;
    let boneMassKg: number | null = null;
    let proteinPct: number | null = null;
    let bmrKcal: number | null = null;
    let metabolicAge: number | null = null;
    let notes: string | null = null;
    const rawData: Record<string, string | number | null> = {};

    for (const [header, value] of Object.entries(row)) {
      const cleanedKey = cleanHeader(header);
      if (value !== undefined && value !== '') {
        rawData[cleanedKey] = value.trim();
      }
      const field = headerMap.get(header);
      if (!field) continue;

      switch (field) {
        case 'measured_at':
          measuredAt = parseRenphoTimestamp(value);
          break;
        case 'weight_kg':
          weightKg = parseNumericValue(value, header, true);
          break;
        case 'bmi':
          bmi = parseNumericValue(value, header, false);
          break;
        case 'body_fat_pct':
          bodyFatPct = parseNumericValue(value, header, false);
          break;
        case 'fat_free_mass_kg':
          fatFreeMassKg = parseNumericValue(value, header, true);
          break;
        case 'subcutaneous_fat_pct':
          subcutaneousFatPct = parseNumericValue(value, header, false);
          break;
        case 'visceral_fat':
          visceralFat = parseNumericValue(value, header, false);
          break;
        case 'body_water_pct':
          bodyWaterPct = parseNumericValue(value, header, false);
          break;
        case 'skeletal_muscle_pct':
          skeletalMusclePct = parseNumericValue(value, header, false);
          break;
        case 'muscle_mass_kg':
          muscleMassKg = parseNumericValue(value, header, true);
          break;
        case 'bone_mass_kg':
          boneMassKg = parseNumericValue(value, header, true);
          break;
        case 'protein_pct':
          proteinPct = parseNumericValue(value, header, false);
          break;
        case 'bmr_kcal': {
          const parsedBmr = parseNumericValue(value, header, false);
          bmrKcal = parsedBmr != null ? Math.round(parsedBmr) : null;
          break;
        }
        case 'metabolic_age': {
          const parsedAge = parseNumericValue(value, header, false);
          metabolicAge = parsedAge != null ? Math.round(parsedAge) : null;
          break;
        }
        case 'notes':
          notes = value?.trim() || null;
          break;
      }
    }

    if (!measuredAt || weightKg == null || weightKg < 30 || weightKg > 350) {
      skippedRows += 1;
      continue;
    }

    if (seenTimestamps.has(measuredAt)) {
      duplicateRowsInFile += 1;
      continue;
    }
    seenTimestamps.add(measuredAt);

    measurements.push({
      measured_at: measuredAt,
      source: 'renpho_csv',
      weight_kg: Number(weightKg.toFixed(2)),
      bmi: bmi != null ? Number(bmi.toFixed(1)) : null,
      body_fat_pct: bodyFatPct != null ? Number(bodyFatPct.toFixed(1)) : null,
      fat_free_mass_kg: fatFreeMassKg != null ? Number(fatFreeMassKg.toFixed(2)) : null,
      subcutaneous_fat_pct:
        subcutaneousFatPct != null ? Number(subcutaneousFatPct.toFixed(1)) : null,
      visceral_fat: visceralFat != null ? Number(visceralFat.toFixed(1)) : null,
      body_water_pct: bodyWaterPct != null ? Number(bodyWaterPct.toFixed(1)) : null,
      skeletal_muscle_pct:
        skeletalMusclePct != null ? Number(skeletalMusclePct.toFixed(1)) : null,
      muscle_mass_kg: muscleMassKg != null ? Number(muscleMassKg.toFixed(2)) : null,
      bone_mass_kg: boneMassKg != null ? Number(boneMassKg.toFixed(2)) : null,
      protein_pct: proteinPct != null ? Number(proteinPct.toFixed(1)) : null,
      bmr_kcal: bmrKcal,
      metabolic_age: metabolicAge,
      notes,
      raw_data: Object.keys(rawData).length > 0 ? rawData : null,
    });
  }

  measurements.sort(
    (a, b) => new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime(),
  );

  if (skippedRows > 0) {
    warnings.push(`${skippedRows} Zeile(n) ohne gültiges Datum oder Gewicht wurden übersprungen.`);
  }

  return {
    measurements,
    skippedRows,
    duplicateRowsInFile,
    detectedColumns,
    warnings,
  };
}
