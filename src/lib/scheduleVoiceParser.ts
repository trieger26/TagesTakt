import {
  SPORT_ACTIVITY_PRESETS,
  addDaysToDateKey,
  computeDurationMinutes,
  computeEndTime,
  formatDateKey,
  getIsoWeekday,
  minutesToTime,
} from './schedule';
import type {
  EventCategory,
  IsoWeekday,
  ParsedVoiceSchedule,
  RecurrenceType,
  RoutineTimeBlock,
  SportActivityPreset,
} from '../types/schedule';

const WEEKDAY_PATTERNS: Array<{ day: IsoWeekday; regex: RegExp; label: string }> = [
  { day: 1, regex: /\b(?:montags?|mo\.?)\b/i, label: 'Mo' },
  { day: 2, regex: /\b(?:dienstags?|di\.?)\b/i, label: 'Di' },
  { day: 3, regex: /\b(?:mittwochs?|mi\.?)\b/i, label: 'Mi' },
  { day: 4, regex: /\b(?:donnerstags?|do\.?)\b/i, label: 'Do' },
  { day: 5, regex: /\b(?:freitags?|fr\.?)\b/i, label: 'Fr' },
  { day: 6, regex: /\b(?:samstags?|sonnabends?|sa\.?)\b/i, label: 'Sa' },
  { day: 7, regex: /\b(?:sonntags?|so\.?)\b/i, label: 'So' },
];

const MONTH_NAME_MAP: Record<string, number> = {
  januar: 1,
  februar: 2,
  märz: 3,
  maerz: 3,
  april: 4,
  mai: 5,
  juni: 6,
  juli: 7,
  august: 8,
  september: 9,
  oktober: 10,
  november: 11,
  dezember: 12,
};

const WORK_KEYWORDS = [
  'arbeit',
  'meeting',
  'call',
  'telko',
  'büro',
  'buero',
  'homeoffice',
  'projekt',
  'präsentation',
  'praesentation',
  'kunden',
  'chef',
  'team',
  'standup',
  'workshop',
  'schicht',
  'blau',
];

const NUTRITION_KEYWORDS = [
  'einkauf',
  'einkaufen',
  'wocheneinkauf',
  'supermarkt',
  'rewe',
  'lidl',
  'aldi',
  'edeka',
  'kaufland',
  'dm',
  'wochenmarkt',
  'kochen',
  'mealprep',
  'meal prep',
  'vorkochen',
  'frühstück',
  'fruehstueck',
  'mittagessen',
  'abendessen',
  'ernährung',
  'ernaehrung',
  'orange',
];

const ROUTINE_TRIGGER_REGEX =
  /\b(routine|morgenroutine|abendroutine|tagesroutine|gewohnheit|checkliste|ritual|daily quest|protokoll|liegestütze|liegestuetze|dehnen|stretching|meditieren|meditation|vitamine|supplements|tagebuch)\b/i;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function buildValidTime(hour: number, minute = 0): string | null {
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return `${pad2(hour)}:${pad2(minute)}`;
}

function findMatchingSportPreset(lowerText: string): SportActivityPreset | null {
  for (const preset of SPORT_ACTIVITY_PRESETS) {
    if (preset.id === 'custom') continue;
    for (const kw of preset.keywords) {
      if (lowerText.includes(kw)) {
        return preset;
      }
    }
  }
  if (/\b(sport|training|bewegung|grün|gruen)\b/i.test(lowerText)) {
    return SPORT_ACTIVITY_PRESETS.find((p) => p.id === 'custom') ?? null;
  }
  return null;
}

function detectTimeBlock(lowerText: string, startTime: string | null): RoutineTimeBlock {
  if (/\b(morgens?|morgenroutine|früh|frueh|aufstehen)\b/i.test(lowerText)) return 'morning';
  if (/\b(mittags?|mittagspause)\b/i.test(lowerText)) return 'midday';
  if (/\b(abends?|abendroutine|vorm schlafen|schlafengehen|nachts?)\b/i.test(lowerText)) {
    return 'evening';
  }
  if (startTime) {
    const hour = Number(startTime.slice(0, 2));
    if (hour < 11) return 'morning';
    if (hour < 16) return 'midday';
    return 'evening';
  }
  return 'flexible';
}

function nextDateForWeekday(referenceDateKey: string, targetIsoWeekday: IsoWeekday): string {
  const currentWeekday = getIsoWeekday(referenceDateKey);
  let delta = targetIsoWeekday - currentWeekday;
  if (delta < 0) delta += 7;
  return addDaysToDateKey(referenceDateKey, delta);
}

/**
 * Versteht natürliche deutsche Spracheingaben für Termine (4 Farbkategorien, Sport-MET,
 * Wiederholungen, Uhrzeiten, Dauer) und Tagesroutinen.
 */
export function parseVoiceSchedule(
  transcript: string,
  referenceDate: Date = new Date(),
): ParsedVoiceSchedule {
  const cleanRaw = transcript.trim().replace(/\s+/g, ' ');
  const lower = cleanRaw.toLowerCase();
  const todayKey = formatDateKey(referenceDate);
  const recognizedHints: string[] = [];

  // 1. Typ erkennen: Routine vs. Termin
  const hasExplicitEventWord = /\b(termin|kalender|meeting|arzt|zahnarzt|einkauf|joggen|krafttraining)\b/i.test(
    lower,
  );
  const hasExplicitRoutineWord =
    /\b(routine|morgenroutine|abendroutine|tagesroutine|gewohnheit|checkliste|ritual|daily quest|protokoll)\b/i.test(
      lower,
    );
  const hasTimeRange =
    /\b(?:von\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:uhr\s*(?:\d{1,2})?)?\s*(?:bis|-)\s*\d{1,2}(?:[:.]\d{2})?/i.test(
      lower,
    );

  const isRoutine =
    hasExplicitRoutineWord ||
    (!hasExplicitEventWord &&
      !hasTimeRange &&
      (ROUTINE_TRIGGER_REGEX.test(lower) || /\bjeden\s+(?:morgen|abend|mittag)\b/i.test(lower)));

  const kind: 'event' | 'routine' = isRoutine ? 'routine' : 'event';
  if (kind === 'routine') {
    recognizedHints.push('Routine (nur in TagesTakt)');
  }

  // 2. Wiederholung erkennen
  let recurrenceType: RecurrenceType = kind === 'routine' ? 'daily' : 'once';
  const recurrenceWeekdays: IsoWeekday[] = [];

  const hasRecurringCue =
    /\b(jeden|jede|jedes|täglich|taeglich|wöchentlich|woechentlich|monatlich|immer|werktags)\b/i.test(
      lower,
    ) || /\b(?:montags|dienstags|mittwochs|donnerstags|freitags|samstags|sonntags)\b/i.test(lower);

  for (const wp of WEEKDAY_PATTERNS) {
    if (wp.regex.test(lower)) {
      recurrenceWeekdays.push(wp.day);
    }
  }

  if (/\bwerktags\b/i.test(lower)) {
    recurrenceType = 'weekly';
    recurrenceWeekdays.splice(0, recurrenceWeekdays.length, 1, 2, 3, 4, 5);
    recognizedHints.push('Wiederholung: Werktags (Mo–Fr)');
  } else if (/\b(monatlich|jeden monat)\b/i.test(lower)) {
    recurrenceType = 'monthly';
    recognizedHints.push('Wiederholung: Monatlich');
  } else if (
    recurrenceWeekdays.length > 0 &&
    (hasRecurringCue || recurrenceWeekdays.length > 1 || /\b(?:montags|dienstags|mittwochs|donnerstags|freitags|samstags|sonntags)\b/i.test(lower))
  ) {
    recurrenceType = 'weekly';
    recognizedHints.push(
      `Wöchentlich (${recurrenceWeekdays
        .map((d) => WEEKDAY_PATTERNS.find((w) => w.day === d)?.label ?? '')
        .join(', ')})`,
    );
  } else if (/\b(täglich|taeglich|jeden tag|jeden morgen|jeden abend|jeden mittag)\b/i.test(lower)) {
    recurrenceType = 'daily';
    recognizedHints.push('Wiederholung: Täglich');
  } else if (/\bwöchentlich|woechentlich\b/i.test(lower)) {
    recurrenceType = 'weekly';
    recognizedHints.push('Wiederholung: Wöchentlich');
  } else if (/\beinmalig\b/i.test(lower)) {
    recurrenceType = 'once';
  }

  // 3. Datum erkennen
  let dateKey = todayKey;
  let explicitDateFound = false;

  // "am 15.12.2026" oder "15.12."
  const numericDateMatch = lower.match(/\b(\d{1,2})\.(\d{1,2})\.(?:(\d{4}))?/);
  if (numericDateMatch) {
    const day = Number(numericDateMatch[1]);
    const month = Number(numericDateMatch[2]);
    const year = numericDateMatch[3] ? Number(numericDateMatch[3]) : referenceDate.getFullYear();
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      dateKey = `${year}-${pad2(month)}-${pad2(day)}`;
      explicitDateFound = true;
      recognizedHints.push(`Datum: ${pad2(day)}.${pad2(month)}.${year}`);
    }
  }

  // "am 15. Dezember"
  if (!explicitDateFound) {
    const namedDateMatch = lower.match(
      /\b(\d{1,2})\.?\s+(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/i,
    );
    if (namedDateMatch) {
      const day = Number(namedDateMatch[1]);
      const month = MONTH_NAME_MAP[namedDateMatch[2].toLowerCase()];
      if (month && day >= 1 && day <= 31) {
        dateKey = `${referenceDate.getFullYear()}-${pad2(month)}-${pad2(day)}`;
        explicitDateFound = true;
        recognizedHints.push(`Datum: ${pad2(day)}.${pad2(month)}.`);
      }
    }
  }

  if (!explicitDateFound) {
    if (/\bübermorgen|uebermorgen\b/i.test(lower)) {
      dateKey = addDaysToDateKey(todayKey, 2);
      recognizedHints.push('Datum: Übermorgen');
    } else if (/\bmorgen\b/i.test(lower) && !/\bjeden\s+morgen\b/i.test(lower)) {
      dateKey = addDaysToDateKey(todayKey, 1);
      recognizedHints.push('Datum: Morgen');
    } else if (/\bheute\b/i.test(lower)) {
      dateKey = todayKey;
      recognizedHints.push('Datum: Heute');
    } else if (recurrenceWeekdays.length > 0) {
      // Nächsten passenden Wochentag wählen (auch bei wöchentlicher Wiederholung, damit der Konflikt-Check den echten Termin-Tag prüft!)
      const candidates = recurrenceWeekdays.map((wd) => nextDateForWeekday(todayKey, wd)).sort();
      dateKey = candidates[0] ?? todayKey;
      recognizedHints.push(
        `Start: ${WEEKDAY_PATTERNS.find((w) => w.day === getIsoWeekday(dateKey))?.label ?? ''} (${dateKey.slice(8, 10)}.${dateKey.slice(5, 7)}.)`,
      );
    }
  }

  // 4. Uhrzeit & Zeitspanne erkennen
  let startTime: string | null = null;
  let endTime: string | null = null;
  let durationMinutes = kind === 'routine' ? 10 : 60;
  let durationExplicit = false;

  // 4a. Zeitspanne: "10 bis 11 Uhr 30", "10:00 bis 11:30", "von 14 Uhr bis 15 Uhr 15"
  const rangeMatch = lower.match(
    /\b(?:von\s+)?(\d{1,2})(?:[:.](\d{2})|\s*uhr(?:\s*(\d{1,2})(?!\s*(?:minuten?|min\.?|stunden?|std\.?)))?)?\s*(?:bis|-)\s*(\d{1,2})(?:[:.](\d{2})|\s*uhr(?:\s*(\d{1,2})(?!\s*(?:minuten?|min\.?|stunden?|std\.?)))?)(?:\s*uhr)?\b/i,
  );
  if (rangeMatch) {
    const sh = Number(rangeMatch[1]);
    const sm = Number(rangeMatch[2] ?? rangeMatch[3] ?? 0);
    const eh = Number(rangeMatch[4]);
    const em = Number(rangeMatch[5] ?? rangeMatch[6] ?? 0);
    const parsedStart = buildValidTime(sh, sm);
    const parsedEnd = buildValidTime(eh, em);
    if (parsedStart && parsedEnd) {
      startTime = parsedStart;
      endTime = parsedEnd;
      durationMinutes = computeDurationMinutes(startTime, endTime, 60);
      durationExplicit = true;
      recognizedHints.push(`Zeit: ${startTime}–${endTime} Uhr`);
    }
  }

  // 4b. Einzelne Uhrzeit ("um 18 Uhr 30", "18:30 Uhr", "um 9 Uhr", "halb 8")
  // Wichtig: Zahl nach "Uhr" nur als Minute werten, wenn sie NICHT zu "45 Minuten" / "1 Stunde" gehört!
  if (!startTime) {
    const singleUhrMatch = lower.match(
      /\b(?:um\s+)?(\d{1,2})\s*uhr(?:\s*(\d{1,2})(?!\s*(?:minuten?|min\.?|stunden?|std\.?)))?\b/i,
    );
    const singleColonMatch = lower.match(/\b(?:um\s+)?(\d{1,2}):(\d{2})(?:\s*uhr)?\b/i);
    const halfMatch = lower.match(/\bhalb\s+(\d{1,2})\b/i);

    if (singleColonMatch) {
      startTime = buildValidTime(Number(singleColonMatch[1]), Number(singleColonMatch[2]));
    } else if (singleUhrMatch) {
      startTime = buildValidTime(Number(singleUhrMatch[1]), Number(singleUhrMatch[2] ?? 0));
    } else if (halfMatch) {
      const targetHour = Number(halfMatch[1]);
      if (targetHour >= 1 && targetHour <= 24) {
        startTime = buildValidTime((targetHour - 1 + 24) % 24, 30);
      }
    }

    if (startTime) {
      recognizedHints.push(`Start: ${startTime} Uhr`);
    }
  }

  // 5. Dauer erkennen ("45 Minuten", "1,5 Stunden", "eine halbe Stunde", "anderthalb Stunden")
  if (!durationExplicit) {
    const minMatch = lower.match(/\b(\d{1,3})\s*(?:minuten?|min\.?)\b/i);
    const hourMatch = lower.match(/\b(\d+(?:[,.]\d+)?)\s*(?:stunden?|std\.?)\b/i);
    if (/\b(?:eine\s+)?halbe\s+stunde\b/i.test(lower)) {
      durationMinutes = 30;
      durationExplicit = true;
    } else if (/\banderthalb\s+stunden?\b/i.test(lower)) {
      durationMinutes = 90;
      durationExplicit = true;
    } else if (minMatch) {
      durationMinutes = Math.max(5, Math.min(720, Number(minMatch[1])));
      durationExplicit = true;
    } else if (hourMatch) {
      const hours = Number.parseFloat(hourMatch[1].replace(',', '.'));
      if (Number.isFinite(hours) && hours > 0) {
        durationMinutes = Math.max(10, Math.min(720, Math.round(hours * 60)));
        durationExplicit = true;
      }
    }

    if (durationExplicit) {
      recognizedHints.push(`Dauer: ${durationMinutes} Min.`);
    }
  }

  // 6. Kategorie & Sport-MET erkennen
  const matchedSport = findMatchingSportPreset(lower);
  let category: EventCategory = 'other';
  let sportActivityId: string | null = null;
  let metValue: number | null = null;

  if (NUTRITION_KEYWORDS.some((kw) => lower.includes(kw))) {
    category = 'nutrition';
  } else if (WORK_KEYWORDS.some((kw) => lower.includes(kw))) {
    category = 'work';
  } else if (matchedSport && kind === 'event') {
    category = 'sport';
    sportActivityId = matchedSport.id;
    metValue = matchedSport.met;
    if (!durationExplicit) {
      durationMinutes = matchedSport.defaultDurationMin;
    }
    recognizedHints.push(`Sport: ${matchedSport.label} (MET ${matchedSport.met})`);
  }

  if (startTime && !endTime) {
    endTime = computeEndTime(startTime, durationMinutes);
  }
  if (!startTime && kind === 'event') {
    // Sinnvoller Default für geplante Termine ohne genannte Uhrzeit bleibt null (ganztägig / flexibel)
    endTime = null;
  }

  const timeBlock = detectTimeBlock(lower, startTime);

  // 7. Titel bereinigen
  let titleCandidate = cleanRaw
    .replace(
      /\b(?:von\s+)?\d{1,2}(?:[:.]\d{2}|\s*uhr(?:\s*\d{1,2})?)?\s*(?:bis|-)\s*\d{1,2}(?:[:.]\d{2}|\s*uhr(?:\s*\d{1,2})?)(?:\s*uhr)?\b/gi,
      ' ',
    )
    .replace(/\b(?:um\s+)?\d{1,2}:\d{2}(?:\s*uhr)?\b/gi, ' ')
    .replace(
      /\b(?:um\s+)?\d{1,2}\s*uhr(?:\s*\d{1,2}(?!\s*(?:minuten?|min\.?|stunden?|std\.?)))?\b/gi,
      ' ',
    )
    .replace(/\bhalb\s+\d{1,2}\b/gi, ' ')
    .replace(/\b(?:am\s+)?\d{1,2}\.\d{1,2}\.(?:\d{4})?\b/gi, ' ')
    .replace(
      /\b(?:am\s+)?\d{1,2}\.?\s+(?:januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/gi,
      ' ',
    )
    .replace(/\b\d{1,3}\s*(?:minuten?|min\.?)\b/gi, ' ')
    .replace(/\b\d+(?:[,.]\d+)?\s*(?:stunden?|std\.?)\b/gi, ' ')
    .replace(/\b(?:eine\s+halbe\s+stunde|anderthalb\s+stunden?)\b/gi, ' ')
    .replace(
      /\b(jeden\s+morgen|jeden\s+abend|jeden\s+mittag|jeden\s+tag|jeden\s+monat|jeden|jede|jedes|täglich|taeglich|tägliche|taegliche|wöchentlich|woechentlich|wöchentliche|woechentliche|monatlich|monatliche|werktags|einmalig|heute|übermorgen|uebermorgen|morgen|morgens|mittags|abends)\b/gi,
      ' ',
    )
    .replace(
      /\b(montags?|dienstags?|mittwochs?|donnerstags?|freitags?|samstags?|sonnabends?|sonntags?)\b/gi,
      ' ',
    )
    .replace(
      /\b(neue\s+routine|routine|morgenroutine|abendroutine|tagesroutine|neuer\s+termin|termin|eintragen|planen|bitte|kategorie)\b/gi,
      ' ',
    )
    .replace(/\b(am|um|für|fuer|und)\b/gi, ' ')
    .replace(/[.,;:!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!titleCandidate) {
    titleCandidate = matchedSport?.label ?? cleanRaw;
  }

  // Ersten Buchstaben groß schreiben
  const title =
    titleCandidate.length > 0
      ? titleCandidate.charAt(0).toUpperCase() + titleCandidate.slice(1)
      : kind === 'routine'
        ? 'Neue Routine'
        : 'Neuer Termin';

  // Bei wöchentlicher Wiederholung ohne konkret erkannten Wochentag -> Wochentag des Startdatums vorbelegen
  const finalWeekdays: IsoWeekday[] =
    recurrenceType === 'weekly'
      ? recurrenceWeekdays.length > 0
        ? Array.from(new Set(recurrenceWeekdays)).sort((a, b) => a - b)
        : [getIsoWeekday(dateKey)]
      : [];

  // Sicherstellen, dass endTime konsistent ist
  const normalizedEndTime =
    startTime && endTime
      ? endTime
      : startTime
        ? minutesToTime((Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5)) + durationMinutes) % 1440)
        : null;

  return {
    kind,
    title,
    category,
    dateKey,
    startTime,
    endTime: normalizedEndTime,
    durationMinutes,
    recurrenceType,
    recurrenceWeekdays: finalWeekdays,
    sportActivityId,
    metValue,
    timeBlock,
    notes: null,
    transcript: cleanRaw,
    recognizedHints,
  };
}
