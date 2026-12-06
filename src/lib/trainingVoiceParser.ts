export interface LiveVoiceRepCountResult {
  reps: number | null;
  weightKg: number | null;
  shouldFinishSet: boolean;
  finishKeyword: string | null;
  recognizedNumbers: number[];
}

export interface ParsedVoiceSetDictation {
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  setsCount: number | null;
  transcript: string;
  recognizedHints: string[];
}

const GERMAN_WORD_TO_NUMBER: Record<string, number> = {
  eins: 1,
  ein: 1,
  eine: 1,
  einen: 1,
  zwei: 2,
  zwo: 2,
  drei: 3,
  vier: 4,
  fuenf: 5,
  fünf: 5,
  sechs: 6,
  sieben: 7,
  acht: 8,
  neun: 9,
  zehn: 10,
  elf: 11,
  zwoelf: 12,
  zwölf: 12,
  dreizehn: 13,
  vierzehn: 14,
  fuenfzehn: 15,
  fünfzehn: 15,
  sechzehn: 16,
  siebzehn: 17,
  achtzehn: 18,
  neunzehn: 19,
  zwanzig: 20,
  einundzwanzig: 21,
  zweiundzwanzig: 22,
  dreiundzwanzig: 23,
  vierundzwanzig: 24,
  fuenfundzwanzig: 25,
  fünfundzwanzig: 25,
  sechsundzwanzig: 26,
  siebenundzwanzig: 27,
  achtundzwanzig: 28,
  neunundzwanzig: 29,
  dreissig: 30,
  dreißig: 30,
  vierzig: 40,
  fuenfzig: 50,
  fünfzig: 50,
};

const FINISH_KEYWORDS = [
  'schluss',
  'fertig',
  'stopp',
  'stop',
  'pause',
  'ende',
  'reicht',
  'ablegen',
  'geschafft',
  'abgehakt',
  'done',
];

function parseGermanDecimal(raw: string): number | null {
  const cleaned = raw.replace(',', '.').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseCompoundGermanNumber(word: string): number | null {
  const normalized = word.toLowerCase().trim();
  if (normalized in GERMAN_WORD_TO_NUMBER) {
    return GERMAN_WORD_TO_NUMBER[normalized];
  }
  // z. B. "einunddreißig" bis "neunundvierzig"
  const compound = normalized.match(
    /^(ein|eins|zwei|zwo|drei|vier|fünf|fuenf|sechs|sieben|acht|neun)und(zwanzig|dreißig|dreissig|vierzig|fünfzig|fuenfzig)$/,
  );
  if (compound) {
    const ones = GERMAN_WORD_TO_NUMBER[compound[1]] ?? 0;
    const tens = GERMAN_WORD_TO_NUMBER[compound[2]] ?? 0;
    if (ones > 0 && tens > 0) return tens + ones;
  }
  return null;
}

/**
 * Extrahiert ein gesprochenes Gewicht (z. B. "60 Kilo", "62,5 kg", "mit 75 Kilogramm")
 * und gibt zusätzlich den bereinigten Resttext ohne den Gewichtsausdruck zurück,
 * damit "60 Kilo" beim Live-Zählen nicht als 60 Wiederholungen gezählt wird!
 */
function extractWeightFromTranscript(transcript: string): {
  weightKg: number | null;
  cleanedText: string;
} {
  const patterns = [
    /(?:mit|bei|gewicht)?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:kilo(?:gramm)?|kg)\b/i,
    /gewicht\s*(?:ist|auf|:)?\s*(\d+(?:[.,]\d{1,2})?)\b/i,
  ];

  for (const regex of patterns) {
    const match = transcript.match(regex);
    if (match?.[1]) {
      const value = parseGermanDecimal(match[1]);
      if (value != null && value >= 0 && value <= 600) {
        const cleanedText = transcript.replace(match[0], ' ');
        return { weightKg: Math.round(value * 100) / 100, cleanedText };
      }
    }
  }

  return { weightKg: null, cleanedText: transcript };
}

/**
 * Parst laufendes Laut-Mitzählen während eines Satzes:
 * z. B. "60 Kilo eins zwei drei vier fünf sechs sieben acht neun zehn Schluss"
 * -> weightKg: 60, reps: 10, shouldFinishSet: true
 */
export function parseLiveVoiceRepCounter(transcript: string): LiveVoiceRepCountResult {
  const trimmed = transcript.trim();
  if (!trimmed) {
    return {
      reps: null,
      weightKg: null,
      shouldFinishSet: false,
      finishKeyword: null,
      recognizedNumbers: [],
    };
  }

  const { weightKg, cleanedText } = extractWeightFromTranscript(trimmed);
  const lower = cleanedText.toLowerCase();

  let finishKeyword: string | null = null;
  for (const kw of FINISH_KEYWORDS) {
    const re = new RegExp(`(?:^|[\\s,.!?])${kw}(?:$|[\\s,.!?])`, 'i');
    if (re.test(lower)) {
      finishKeyword = kw;
      break;
    }
  }

  const tokens = lower
    .replace(/[.,!?;:()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const recognizedNumbers: number[] = [];
  for (const token of tokens) {
    if (/^\d{1,3}$/.test(token)) {
      const n = Number(token);
      if (n >= 1 && n <= 150) {
        recognizedNumbers.push(n);
      }
      continue;
    }
    const wordNum = parseCompoundGermanNumber(token);
    if (wordNum != null && wordNum >= 1 && wordNum <= 150) {
      recognizedNumbers.push(wordNum);
    }
  }

  let reps: number | null = null;
  if (recognizedNumbers.length > 0) {
    // Beim normalen Hochzählen ("1, 2, 3, ..., 10") ist der höchste bzw. letzte plausible Wert maßgeblich.
    // Falls jemand sich kurz verspricht oder korrigiert, nehmen wir das Maximum innerhalb der Zählfolge.
    reps = Math.max(...recognizedNumbers);
  }

  return {
    reps,
    weightKg,
    shouldFinishSet: finishKeyword !== null,
    finishKeyword,
    recognizedNumbers,
  };
}

/**
 * Parst ein kurzes Nach-Satz-Diktat, z. B.:
 * - "10 mit 62,5 Kilo"
 * - "60 kg 12 Wiederholungen"
 * - "3 Sätze 10 mal 50 Kilo"
 * - "45 Sekunden"
 */
export function parseVoiceSetDictation(transcript: string): ParsedVoiceSetDictation {
  const trimmed = transcript.trim();
  const hints: string[] = [];

  if (!trimmed) {
    return {
      weightKg: null,
      reps: null,
      durationSeconds: null,
      setsCount: null,
      transcript: '',
      recognizedHints: [],
    };
  }

  let working = trimmed;

  // 1. Gewicht
  const { weightKg, cleanedText } = extractWeightFromTranscript(working);
  working = cleanedText;
  if (weightKg != null) {
    hints.push(`Gewicht: ${String(weightKg).replace('.', ',')} kg`);
  }

  // 2. Dauer (Sekunden / Minuten)
  let durationSeconds: number | null = null;
  const minMatch = working.match(/(\d+(?:[.,]\d+)?)\s*(?:minuten|minute|min)\b/i);
  const secMatch = working.match(/(\d+)\s*(?:sekunden|sekunde|sek|s)\b/i);
  if (minMatch?.[1]) {
    const mins = parseGermanDecimal(minMatch[1]);
    if (mins != null && mins > 0 && mins <= 240) {
      durationSeconds = Math.round(mins * 60);
      working = working.replace(minMatch[0], ' ');
    }
  }
  if (secMatch?.[1]) {
    const secs = Number(secMatch[1]);
    if (Number.isFinite(secs) && secs > 0 && secs <= 3600) {
      durationSeconds = (durationSeconds ?? 0) + secs;
      working = working.replace(secMatch[0], ' ');
    }
  }
  if (durationSeconds != null) {
    hints.push(`Dauer: ${durationSeconds} Sek.`);
  }

  // 3. Satzanzahl optional (z. B. "3 Sätze")
  let setsCount: number | null = null;
  const setsMatch = working.match(/(\d+|eins|ein|zwei|drei|vier|fünf|fuenf|sechs)\s*(?:sätze|saetze|satz)\b/i);
  if (setsMatch?.[1]) {
    const n = /^\d+$/.test(setsMatch[1])
      ? Number(setsMatch[1])
      : parseCompoundGermanNumber(setsMatch[1]);
    if (n != null && n >= 1 && n <= 15) {
      setsCount = n;
      hints.push(`${n} Sätze`);
      working = working.replace(setsMatch[0], ' ');
    }
  }

  // 4. Wiederholungen (explizit "12 Wiederholungen" / "10 mal" oder verbliebene Zahl)
  let reps: number | null = null;
  const explicitRepsMatch = working.match(
    /(\d+|eins|ein|zwei|zwo|drei|vier|fünf|fuenf|sechs|sieben|acht|neun|zehn|elf|zwölf|zwoelf|dreizehn|vierzehn|fünfzehn|fuenfzehn|sechzehn|siebzehn|achtzehn|neunzehn|zwanzig)\s*(?:wiederholungen|wdh|reps|mal|stück|stueck)\b/i,
  );
  if (explicitRepsMatch?.[1]) {
    const n = /^\d+$/.test(explicitRepsMatch[1])
      ? Number(explicitRepsMatch[1])
      : parseCompoundGermanNumber(explicitRepsMatch[1]);
    if (n != null && n >= 1 && n <= 200) {
      reps = n;
    }
  }

  if (reps == null && durationSeconds == null) {
    const live = parseLiveVoiceRepCounter(working);
    if (live.reps != null) {
      reps = live.reps;
    }
  }

  if (reps != null) {
    hints.push(`${reps} Wdh.`);
  }

  return {
    weightKg,
    reps,
    durationSeconds,
    setsCount,
    transcript: trimmed,
    recognizedHints: hints,
  };
}
