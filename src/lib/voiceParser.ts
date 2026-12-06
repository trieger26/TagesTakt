export interface ParsedVoiceMeasurement {
  weightKg: number | null;
  bodyFatPct: number | null;
  transcript: string;
}

/**
 * Erkennt gesprochene Gewichts- und Körperfettangaben auf Deutsch, z. B.:
 * - "84,2 Kilo"
 * - "Heute 84 Komma 5 Kilogramm und 21,3 Prozent Körperfett"
 * - "Gewicht 83 Punkt 8"
 */
export function parseVoiceMeasurement(transcript: string): ParsedVoiceMeasurement {
  const normalized = transcript
    .toLowerCase()
    .replace(/\bkomma\b/g, '.')
    .replace(/\bpunkt\b/g, '.')
    .replace(/,/g, '.')
    .replace(/\s*\.\s*/g, '.');

  let weightKg: number | null = null;
  let bodyFatPct: number | null = null;

  // Körperfett explizit suchen (z. B. "21.4 prozent" oder "21.4 %")
  const fatMatch = normalized.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:%|prozent)/i);
  if (fatMatch) {
    const val = Number.parseFloat(fatMatch[1]);
    if (val >= 3 && val <= 70) {
      bodyFatPct = Number(val.toFixed(1));
    }
  }

  // Gewicht mit Einheit suchen (z. B. "84.5 kg / kilo / kilogramm")
  const weightWithUnitMatch = normalized.match(
    /(\d{2,3}(?:\.\d{1,2})?)\s*(?:kg|kilo|kilogramm)\b/i,
  );
  if (weightWithUnitMatch) {
    const val = Number.parseFloat(weightWithUnitMatch[1]);
    if (val >= 30 && val <= 350) {
      weightKg = Number(val.toFixed(2));
    }
  }

  // Fallback: Erste realistische Körpergewichtszahl (35..300) nehmen, die nicht die KFA-Zahl ist
  if (weightKg == null) {
    const allNumbers = normalized.match(/\d{2,3}(?:\.\d{1,2})?/g) ?? [];
    for (const token of allNumbers) {
      const val = Number.parseFloat(token);
      if (val >= 35 && val <= 300 && val !== bodyFatPct) {
        weightKg = Number(val.toFixed(2));
        break;
      }
    }
  }

  return {
    weightKg,
    bodyFatPct,
    transcript: transcript.trim(),
  };
}
