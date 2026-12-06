import type {
  CalendarEvent,
  DailySportCaloriesSummary,
  DayScheduleOccurrence,
  EventCategory,
  ExternalGoogleEvent,
  IsoWeekday,
  RecurrenceType,
  Routine,
  RoutineCompletion,
  RoutineStreakStats,
  RoutineTimeBlock,
  SportActivityPreset,
  TimeConflict,
} from '../types/schedule';

export interface EventCategoryMeta {
  id: EventCategory;
  label: string;
  shortLabel: string;
  description: string;
  /** Google Calendar API colorId (1–11) */
  googleColorId: string;
  googleColorName: string;
  dotClass: string;
  badgeClass: string;
  borderClass: string;
  softBgClass: string;
  activeButtonClass: string;
}

export const EVENT_CATEGORY_META: Record<EventCategory, EventCategoryMeta> = {
  sport: {
    id: 'sport',
    label: 'Sport & Aktivität',
    shortLabel: 'Sport',
    description: 'Training, Bewegung & MET-Kalorienbonus',
    googleColorId: '10', // Basilikum (Grün)
    googleColorName: 'Grün (Basilikum)',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    borderClass: 'border-l-emerald-500 border-emerald-200/80 dark:border-emerald-900/60',
    softBgClass: 'bg-emerald-50/70 dark:bg-emerald-950/25',
    activeButtonClass: 'border-emerald-500 bg-emerald-600 text-white',
  },
  work: {
    id: 'work',
    label: 'Arbeit',
    shortLabel: 'Arbeit',
    description: 'Job, Meetings, Fokusblöcke & Projekte',
    googleColorId: '9', // Blaubeere (Blau)
    googleColorName: 'Blau (Blaubeere)',
    dotClass: 'bg-sky-500',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
    borderClass: 'border-l-sky-500 border-sky-200/80 dark:border-sky-900/60',
    softBgClass: 'bg-sky-50/70 dark:bg-sky-950/25',
    activeButtonClass: 'border-sky-500 bg-sky-600 text-white',
  },
  nutrition: {
    id: 'nutrition',
    label: 'Ernährung & Einkauf',
    shortLabel: 'Ernährung',
    description: 'Kochen, Mealprep, Supermarkt & Mahlzeiten',
    googleColorId: '6', // Mandarine (Orange)
    googleColorName: 'Orange (Mandarine)',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    borderClass: 'border-l-amber-500 border-amber-200/80 dark:border-amber-900/60',
    softBgClass: 'bg-amber-50/70 dark:bg-amber-950/25',
    activeButtonClass: 'border-amber-500 bg-amber-600 text-white',
  },
  other: {
    id: 'other',
    label: 'Sonstige Termine',
    shortLabel: 'Sonstiges',
    description: 'Privat, Arzt, Familie & Erledigungen',
    googleColorId: '3', // Traube (Lila)
    googleColorName: 'Lila (Traube)',
    dotClass: 'bg-violet-500',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300',
    borderClass: 'border-l-violet-500 border-violet-200/80 dark:border-violet-900/60',
    softBgClass: 'bg-violet-50/70 dark:bg-violet-950/25',
    activeButtonClass: 'border-violet-500 bg-violet-600 text-white',
  },
};

export const EVENT_CATEGORY_LIST: EventCategoryMeta[] = [
  EVENT_CATEGORY_META.sport,
  EVENT_CATEGORY_META.work,
  EVENT_CATEGORY_META.nutrition,
  EVENT_CATEGORY_META.other,
];

export const RECURRENCE_LABELS: Record<RecurrenceType, string> = {
  once: 'Einmalig',
  daily: 'Täglich',
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
};

export const WEEKDAY_OPTIONS: Array<{ value: IsoWeekday; short: string; long: string }> = [
  { value: 1, short: 'Mo', long: 'Montag' },
  { value: 2, short: 'Di', long: 'Dienstag' },
  { value: 3, short: 'Mi', long: 'Mittwoch' },
  { value: 4, short: 'Do', long: 'Donnerstag' },
  { value: 5, short: 'Fr', long: 'Freitag' },
  { value: 6, short: 'Sa', long: 'Samstag' },
  { value: 7, short: 'So', long: 'Sonntag' },
];

export const ROUTINE_BLOCK_META: Record<
  RoutineTimeBlock,
  { label: string; shortLabel: string; order: number }
> = {
  morning: { label: 'Morgens', shortLabel: 'Morgens', order: 0 },
  midday: { label: 'Mittags', shortLabel: 'Mittags', order: 1 },
  evening: { label: 'Abends', shortLabel: 'Abends', order: 2 },
  flexible: { label: 'Flexibel', shortLabel: 'Flexibel', order: 3 },
};

/**
 * Praxisnahe MET-Werte nach dem Compendium of Physical Activities (Ainsworth et al.).
 * Hinweis: Für den Kalorienbonus über dem Ruhetag-PAL rechnen wir mit Netto-MET (MET - 1).
 */
export const SPORT_ACTIVITY_PRESETS: SportActivityPreset[] = [
  {
    id: 'walking',
    label: 'Spaziergang / zügiges Gehen',
    met: 3.8,
    defaultDurationMin: 45,
    hint: 'ca. 5 km/h',
    keywords: ['spaziergang', 'spazieren', 'gehen', 'walking', 'walk', 'gassi', 'schritte'],
  },
  {
    id: 'jogging',
    label: 'Joggen / Laufen (moderat)',
    met: 8.0,
    defaultDurationMin: 35,
    hint: 'lockeres Tempo',
    keywords: ['joggen', 'jogging', 'laufen', 'lauftraining', 'run', 'dauerlauf'],
  },
  {
    id: 'running_fast',
    label: 'Laufen (flott / Intervall)',
    met: 10.0,
    defaultDurationMin: 30,
    hint: 'schnelles Tempo',
    keywords: ['sprint', 'intervalllauf', 'schnell laufen', 'tempolauf'],
  },
  {
    id: 'strength',
    label: 'Krafttraining / Fitnessstudio',
    met: 5.0,
    defaultDurationMin: 60,
    hint: 'Geräte & freie Gewichte',
    keywords: [
      'krafttraining',
      'gym',
      'fitnessstudio',
      'pumpen',
      'hantel',
      'gewichte',
      'oberkörper',
      'unterkörper',
      'ganzkörper',
      'push',
      'pull',
      'beintraining',
      'rücken',
    ],
  },
  {
    id: 'bodyweight',
    label: 'Home-Workout / Bodyweight',
    met: 5.5,
    defaultDurationMin: 30,
    hint: 'Liegestütze, Core, Calisthenics',
    keywords: ['home workout', 'homeworkout', 'bodyweight', 'calisthenics', 'workout', 'training'],
  },
  {
    id: 'cycling',
    label: 'Radfahren (moderat)',
    met: 6.8,
    defaultDurationMin: 45,
    hint: 'ca. 16–20 km/h',
    keywords: ['radfahren', 'fahrrad', 'radtour', 'biken', 'bike', 'radeln', 'cycling'],
  },
  {
    id: 'ergometer',
    label: 'Ergometer / Spinning / Crosstrainer',
    met: 7.5,
    defaultDurationMin: 40,
    hint: 'Ausdauer-Gerät',
    keywords: ['ergometer', 'spinning', 'crosstrainer', 'heimtrainer', 'cardio'],
  },
  {
    id: 'swimming',
    label: 'Schwimmen',
    met: 7.0,
    defaultDurationMin: 40,
    hint: 'Brust / Kraul moderat',
    keywords: ['schwimmen', 'schwimmbad', 'bahnen', 'kraulen'],
  },
  {
    id: 'hiit',
    label: 'HIIT / Zirkeltraining',
    met: 8.5,
    defaultDurationMin: 25,
    hint: 'hohe Intensität',
    keywords: ['hiit', 'zirkeltraining', 'zirkel', 'tabata', 'crossfit', 'intervall'],
  },
  {
    id: 'hiking',
    label: 'Wandern',
    met: 6.0,
    defaultDurationMin: 90,
    hint: 'Hügel / Gelände',
    keywords: ['wandern', 'wanderung', 'berg', 'hike', 'hiking'],
  },
  {
    id: 'rowing',
    label: 'Rudern',
    met: 7.0,
    defaultDurationMin: 30,
    hint: 'Rudergerät moderat',
    keywords: ['rudern', 'rudergerät', 'rowing'],
  },
  {
    id: 'ballsport',
    label: 'Ballsport (Fußball, Tennis, Badminton)',
    met: 7.5,
    defaultDurationMin: 60,
    hint: 'Spielsport',
    keywords: ['fußball', 'fussball', 'tennis', 'badminton', 'basketball', 'volleyball', 'squash', 'padel'],
  },
  {
    id: 'yoga',
    label: 'Yoga / Mobilität / Pilates',
    met: 2.8,
    defaultDurationMin: 30,
    hint: 'Mobilisation & Core',
    keywords: ['yoga', 'pilates', 'mobilität', 'mobility', 'dehnen', 'stretching'],
  },
  {
    id: 'custom',
    label: 'Sonstiger Sport (individueller MET)',
    met: 5.0,
    defaultDurationMin: 45,
    hint: 'MET oder kcal frei wählbar',
    keywords: ['sport', 'bewegung', 'aktivität'],
  },
];

export function getSportPresetById(id: string | null | undefined): SportActivityPreset | null {
  if (!id) return null;
  return SPORT_ACTIVITY_PRESETS.find((item) => item.id === id) ?? null;
}

/**
 * Netto-MET-Berechnung: (MET - 1,0) * Körpergewicht(kg) * (Dauer_Minuten / 60).
 * Subtrahiert 1,0 MET Ruheumsatz, damit beim Addieren auf das Ruhetag-Ziel keine Doppelzählung entsteht.
 */
export function calculateNetSportCalories(
  metValue: number | null | undefined,
  durationMinutes: number,
  weightKg: number,
  caloriesOverride?: number | null,
): number {
  if (caloriesOverride != null && Number.isFinite(caloriesOverride) && caloriesOverride >= 0) {
    return Math.round(caloriesOverride);
  }
  if (metValue == null || !Number.isFinite(metValue) || durationMinutes <= 0 || weightKg <= 0) {
    return 0;
  }
  const netMet = Math.max(0.5, metValue - 1.0);
  return Math.max(0, Math.round(netMet * weightKg * (durationMinutes / 60)));
}

export function formatDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKey(dt);
}

/** ISO-Wochentag: 1 = Montag ... 7 = Sonntag */
export function getIsoWeekday(dateKey: string): IsoWeekday {
  const jsDay = parseDateKey(dateKey).getDay(); // 0 = So, 1 = Mo .. 6 = Sa
  return (jsDay === 0 ? 7 : jsDay) as IsoWeekday;
}

/** Gibt die 7 DateKeys (Mo..So) der Woche zurück, in der anchorDateKey liegt. */
export function getWeekDateKeys(anchorDateKey: string): string[] {
  const isoDay = getIsoWeekday(anchorDateKey);
  const mondayKey = addDaysToDateKey(anchorDateKey, -(isoDay - 1));
  return Array.from({ length: 7 }, (_, idx) => addDaysToDateKey(mondayKey, idx));
}

export function formatGermanDateLong(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatGermanDateShort(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
  });
}

export function timeToMinutes(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeEndTime(startTime: string | null, durationMinutes: number): string | null {
  const startMin = timeToMinutes(startTime);
  if (startMin == null) return null;
  const endMin = Math.min(23 * 60 + 59, startMin + Math.max(5, durationMinutes));
  return minutesToTime(endMin);
}

export function computeDurationMinutes(
  startTime: string | null,
  endTime: string | null,
  fallback = 60,
): number {
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (startMin == null || endMin == null) return fallback;
  const diff = endMin - startMin;
  return diff >= 5 ? diff : fallback;
}

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function doesRecurrenceMatchDate(params: {
  startDate: string;
  dateKey: string;
  recurrenceType: RecurrenceType;
  recurrenceWeekdays?: IsoWeekday[];
  recurrenceEndDate?: string | null;
  excludedDates?: string[];
}): boolean {
  const {
    startDate,
    dateKey,
    recurrenceType,
    recurrenceWeekdays = [],
    recurrenceEndDate = null,
    excludedDates = [],
  } = params;

  if (dateKey < startDate) return false;
  if (recurrenceEndDate && dateKey > recurrenceEndDate) return false;
  if (excludedDates.includes(dateKey)) return false;

  switch (recurrenceType) {
    case 'once':
      return dateKey === startDate;
    case 'daily':
      return true;
    case 'weekly': {
      const targetWeekday = getIsoWeekday(dateKey);
      if (recurrenceWeekdays.length > 0) {
        return recurrenceWeekdays.includes(targetWeekday);
      }
      return targetWeekday === getIsoWeekday(startDate);
    }
    case 'monthly': {
      const startDt = parseDateKey(startDate);
      const targetDt = parseDateKey(dateKey);
      const startDay = startDt.getDate();
      const maxDayInTargetMonth = getDaysInMonth(targetDt.getFullYear(), targetDt.getMonth());
      const effectiveDay = Math.min(startDay, maxDayInTargetMonth);
      return targetDt.getDate() === effectiveDay;
    }
    default:
      return false;
  }
}

export function inferCategoryFromGoogleColor(colorId: string | null | undefined): EventCategory {
  if (colorId === '10' || colorId === '2') return 'sport';
  if (colorId === '9' || colorId === '7' || colorId === '1') return 'work';
  if (colorId === '6' || colorId === '5') return 'nutrition';
  return 'other';
}

/**
 * Erzeugt die sortierte Tagesliste aus TagesTakt-Terminen + externen Google-Kalender-Terminen.
 * Verhindert Duplikate bei bereits verknüpften Zwei-Wege-Sync-Terminen.
 */
export function getDayScheduleOccurrences(
  dateKey: string,
  events: CalendarEvent[],
  externalGoogleEvents: ExternalGoogleEvent[],
  currentWeightKg: number,
): DayScheduleOccurrence[] {
  const occurrences: DayScheduleOccurrence[] = [];
  const linkedEventIds = new Set<string>();
  const linkedGoogleIds = new Set<string>();

  for (const ev of events) {
    if (
      !doesRecurrenceMatchDate({
        startDate: ev.event_date,
        dateKey,
        recurrenceType: ev.recurrence_type,
        recurrenceWeekdays: ev.recurrence_weekdays,
        recurrenceEndDate: ev.recurrence_end_date,
        excludedDates: ev.excluded_dates,
      })
    ) {
      continue;
    }

    linkedEventIds.add(ev.id);
    if (ev.google_event_id) {
      linkedGoogleIds.add(ev.google_event_id);
    }

    const endTime = ev.start_time
      ? ev.end_time ?? computeEndTime(ev.start_time, ev.duration_minutes)
      : null;

    const sportCaloriesKcal =
      ev.category === 'sport'
        ? calculateNetSportCalories(
            ev.met_value ?? getSportPresetById(ev.sport_activity_id)?.met ?? 5.0,
            ev.duration_minutes,
            currentWeightKg,
            ev.calories_override,
          )
        : 0;

    occurrences.push({
      occurrenceKey: `tt:${ev.id}:${dateKey}`,
      source: 'tagestakt',
      eventId: ev.id,
      dateKey,
      title: ev.title,
      category: ev.category,
      startTime: ev.start_time,
      endTime,
      durationMinutes: ev.duration_minutes,
      isAllDay: ev.start_time == null,
      recurrenceType: ev.recurrence_type,
      isCompleted: ev.completed_dates.includes(dateKey),
      sportCaloriesKcal,
      sportActivityId: ev.sport_activity_id,
      metValue: ev.met_value,
      caloriesOverride: ev.calories_override,
      notes: ev.notes,
      syncToGoogle: ev.sync_to_google,
      googleEventId: ev.google_event_id,
      googleHtmlLink: null,
      rawEvent: ev,
    });
  }

  for (const gEv of externalGoogleEvents) {
    if (gEv.dateKey !== dateKey) continue;
    if (gEv.tagestaktId && linkedEventIds.has(gEv.tagestaktId)) continue;
    if (linkedGoogleIds.has(gEv.googleEventId)) continue;
    if (gEv.recurringEventId && linkedGoogleIds.has(gEv.recurringEventId)) continue;

    occurrences.push({
      occurrenceKey: `gc:${gEv.googleEventId}:${dateKey}`,
      source: 'google',
      eventId: gEv.googleEventId,
      dateKey,
      title: gEv.title,
      category: gEv.category,
      startTime: gEv.startTime,
      endTime: gEv.endTime,
      durationMinutes: gEv.durationMinutes,
      isAllDay: gEv.isAllDay,
      recurrenceType: gEv.recurringEventId ? 'weekly' : 'once',
      isCompleted: false,
      sportCaloriesKcal: 0,
      sportActivityId: null,
      metValue: null,
      caloriesOverride: null,
      notes: gEv.notes,
      syncToGoogle: true,
      googleEventId: gEv.googleEventId,
      googleHtmlLink: gEv.htmlLink,
    });
  }

  return occurrences.sort((a, b) => {
    if (a.isAllDay && !b.isAllDay) return -1;
    if (!a.isAllDay && b.isAllDay) return 1;
    const aMin = timeToMinutes(a.startTime) ?? 0;
    const bMin = timeToMinutes(b.startTime) ?? 0;
    if (aMin !== bMin) return aMin - bMin;
    return a.title.localeCompare(b.title, 'de');
  });
}

export function summarizeDailySportCalories(
  occurrences: DayScheduleOccurrence[],
): DailySportCaloriesSummary {
  let completedKcal = 0;
  let plannedKcal = 0;
  let totalSessions = 0;
  let completedSessions = 0;

  for (const item of occurrences) {
    if (item.category !== 'sport' || item.sportCaloriesKcal <= 0) continue;
    totalSessions += 1;
    if (item.isCompleted) {
      completedKcal += item.sportCaloriesKcal;
      completedSessions += 1;
    } else {
      plannedKcal += item.sportCaloriesKcal;
    }
  }

  return {
    totalKcal: completedKcal + plannedKcal,
    completedKcal,
    plannedKcal,
    totalSessions,
    completedSessions,
  };
}

/**
 * Prüft, ob sich ein neuer oder geänderter Termin zeitlich mit bestehenden
 * TagesTakt- oder Google-Kalender-Terminen am selben Tag überschneidet.
 */
export function findTimeConflicts(params: {
  dateKey: string;
  startTime: string | null;
  endTime?: string | null;
  durationMinutes?: number;
  occurrences: DayScheduleOccurrence[];
  ignoreEventId?: string | null;
}): TimeConflict[] {
  const {
    dateKey,
    startTime,
    endTime = null,
    durationMinutes = 60,
    occurrences,
    ignoreEventId = null,
  } = params;

  const candidateStart = timeToMinutes(startTime);
  if (candidateStart == null) return [];

  const candidateEnd =
    timeToMinutes(endTime) ?? Math.min(1440, candidateStart + Math.max(5, durationMinutes));
  if (candidateEnd <= candidateStart) return [];

  const conflicts: TimeConflict[] = [];

  for (const item of occurrences) {
    if (item.dateKey !== dateKey) continue;
    if (ignoreEventId && item.eventId === ignoreEventId) continue;
    if (item.isAllDay || !item.startTime) continue;

    const existingStart = timeToMinutes(item.startTime);
    if (existingStart == null) continue;
    const existingEnd =
      timeToMinutes(item.endTime) ?? Math.min(1440, existingStart + Math.max(5, item.durationMinutes));

    // Echte zeitliche Überschneidung (direkt aneinander anschließende Termine kollidieren nicht)
    if (candidateStart < existingEnd && existingStart < candidateEnd) {
      conflicts.push({
        occurrenceKey: item.occurrenceKey,
        title: item.title,
        dateKey: item.dateKey,
        startTime: item.startTime,
        endTime: item.endTime ?? minutesToTime(existingEnd),
        source: item.source,
        category: item.category,
      });
    }
  }

  return conflicts;
}

export interface DayConflictPair {
  id: string;
  first: DayScheduleOccurrence;
  second: DayScheduleOccurrence;
}

/**
 * Findet alle Termin-Kollisionen (überschneidende Paare) innerhalb eines Tages –
 * sowohl zwischen TagesTakt-Terminen als auch mit Google-Kalender-Terminen.
 */
export function getDayConflictPairs(occurrences: DayScheduleOccurrence[]): DayConflictPair[] {
  const timed = occurrences.filter((o) => !o.isAllDay && o.startTime != null);
  const pairs: DayConflictPair[] = [];

  for (let i = 0; i < timed.length; i++) {
    const a = timed[i];
    const aStart = timeToMinutes(a.startTime);
    if (aStart == null) continue;
    const aEnd = timeToMinutes(a.endTime) ?? Math.min(1440, aStart + Math.max(5, a.durationMinutes));

    for (let j = i + 1; j < timed.length; j++) {
      const b = timed[j];
      const bStart = timeToMinutes(b.startTime);
      if (bStart == null) continue;
      const bEnd = timeToMinutes(b.endTime) ?? Math.min(1440, bStart + Math.max(5, b.durationMinutes));

      if (aStart < bEnd && bStart < aEnd) {
        pairs.push({
          id: `${a.occurrenceKey}__${b.occurrenceKey}`,
          first: a,
          second: b,
        });
      }
    }
  }

  return pairs;
}

export interface AlternativeTimeSlot {
  startTime: string;
  endTime: string;
  label: string;
}

/**
 * Schlägt bis zu 2 nahegelegene freie Zeitfenster am selben Tag vor (z. B. direkt nach
 * oder vor dem kollidierenden Termin), damit Konflikte per 1 Klick gelöst werden können.
 */
export function suggestAlternativeTimeSlots(params: {
  dateKey: string;
  desiredStartTime: string | null;
  durationMinutes: number;
  occurrences: DayScheduleOccurrence[];
  ignoreEventId?: string | null;
}): AlternativeTimeSlot[] {
  const { dateKey, desiredStartTime, durationMinutes, occurrences, ignoreEventId = null } = params;
  const desiredStart = timeToMinutes(desiredStartTime);
  if (desiredStart == null) return [];

  const dur = Math.max(15, Math.min(360, durationMinutes));
  const suggestions: AlternativeTimeSlot[] = [];
  const seen = new Set<string>();

  const isSlotFree = (startMin: number) => {
    if (startMin < 6 * 60 || startMin + dur > 23 * 60 + 30) return false;
    const startStr = minutesToTime(startMin);
    const endStr = minutesToTime(startMin + dur);
    return (
      findTimeConflicts({
        dateKey,
        startTime: startStr,
        endTime: endStr,
        durationMinutes: dur,
        occurrences,
        ignoreEventId,
      }).length === 0
    );
  };

  // 1. Nächster freier Slot NACH dem Wunschzeitpunkt (in 15-Minuten-Schritten)
  for (let offset = 15; offset <= 360; offset += 15) {
    const candidate = desiredStart + offset;
    if (isSlotFree(candidate)) {
      const startTime = minutesToTime(candidate);
      const endTime = minutesToTime(candidate + dur);
      const key = `${startTime}-${endTime}`;
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push({
          startTime,
          endTime,
          label: `Danach frei: ${startTime}–${endTime} Uhr`,
        });
      }
      break;
    }
  }

  // 2. Nächster freier Slot VOR dem Wunschzeitpunkt (in 15-Minuten-Schritten)
  for (let offset = 15; offset <= 240; offset += 15) {
    const candidate = desiredStart - offset;
    if (isSlotFree(candidate)) {
      const startTime = minutesToTime(candidate);
      const endTime = minutesToTime(candidate + dur);
      const key = `${startTime}-${endTime}`;
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push({
          startTime,
          endTime,
          label: `Vorher frei: ${startTime}–${endTime} Uhr`,
        });
      }
      break;
    }
  }

  return suggestions;
}

/**
 * Prüft Konflikte für Einzeltermine oder die nächsten Termine einer Wiederholungs-Serie (bis 28 Tage).
 */
export function findSeriesConflicts(params: {
  startDateKey: string;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number;
  recurrenceType: RecurrenceType;
  recurrenceWeekdays: IsoWeekday[];
  recurrenceEndDate?: string | null;
  allEvents: CalendarEvent[];
  externalGoogleEvents: ExternalGoogleEvent[];
  currentWeightKg: number;
  ignoreEventId?: string | null;
}): TimeConflict[] {
  const {
    startDateKey,
    startTime,
    endTime,
    durationMinutes,
    recurrenceType,
    recurrenceWeekdays,
    recurrenceEndDate = null,
    allEvents,
    externalGoogleEvents,
    currentWeightKg,
    ignoreEventId = null,
  } = params;

  if (!startTime) return [];

  const checkDays = recurrenceType === 'once' ? 1 : 28;
  const maxMatchedDates = recurrenceType === 'once' ? 1 : 6;
  const allConflicts: TimeConflict[] = [];
  let matchedCount = 0;

  for (let offset = 0; offset < checkDays && matchedCount < maxMatchedDates; offset++) {
    const dk = addDaysToDateKey(startDateKey, offset);
    if (
      !doesRecurrenceMatchDate({
        startDate: startDateKey,
        dateKey: dk,
        recurrenceType,
        recurrenceWeekdays,
        recurrenceEndDate,
      })
    ) {
      continue;
    }
    matchedCount += 1;
    const occs = getDayScheduleOccurrences(dk, allEvents, externalGoogleEvents, currentWeightKg);
    const dayConflicts = findTimeConflicts({
      dateKey: dk,
      startTime,
      endTime,
      durationMinutes,
      occurrences: occs,
      ignoreEventId,
    });
    allConflicts.push(...dayConflicts);
  }

  return allConflicts;
}

export function doesRoutineMatchDate(routine: Routine, dateKey: string): boolean {
  if (!routine.is_active) return false;
  return doesRecurrenceMatchDate({
    startDate: routine.start_date,
    dateKey,
    recurrenceType: routine.recurrence_type,
    recurrenceWeekdays: routine.recurrence_weekdays,
  });
}

/**
 * Berechnet den aktuellen und längsten Streak einer Routine unter Berücksichtigung ihrer
 * tatsächlichen Fälligkeitstage (z. B. Mo/Mi/Fr bricht am Dienstag nicht ab).
 */
export function calculateRoutineStreak(
  routine: Routine,
  completions: RoutineCompletion[],
  referenceDateKey: string,
): RoutineStreakStats {
  const completedDates = new Set<string>();
  for (const c of completions) {
    if (c.routine_id === routine.id) {
      completedDates.add(c.completed_date);
    }
  }

  const totalCompletions = completedDates.size;
  if (totalCompletions === 0) {
    return { currentStreak: 0, bestStreak: 0, totalCompletions: 0 };
  }

  const sortedCompleted = Array.from(completedDates).sort();
  const earliestCompleted = sortedCompleted[0];
  const scanStart = earliestCompleted < routine.start_date ? earliestCompleted : routine.start_date;

  // Aktueller Streak: rückwärts ab referenceDateKey
  let currentStreak = 0;
  let cursor = referenceDateKey;
  for (let steps = 0; steps < 400 && cursor >= scanStart; steps++) {
    const isDue = doesRecurrenceMatchDate({
      startDate: scanStart,
      dateKey: cursor,
      recurrenceType: routine.recurrence_type,
      recurrenceWeekdays: routine.recurrence_weekdays,
    });
    const isDone = completedDates.has(cursor);

    if (isDone) {
      currentStreak += 1;
    } else if (isDue) {
      // Heute darf noch offen sein, ohne die bisherige Serie zu brechen
      if (cursor !== referenceDateKey) {
        break;
      }
    }
    cursor = addDaysToDateKey(cursor, -1);
  }

  // Bester Streak: vorwärts von scanStart bis max(referenceDateKey, letzter Abschluss)
  const latestCompleted = sortedCompleted[sortedCompleted.length - 1];
  const scanEnd = latestCompleted > referenceDateKey ? latestCompleted : referenceDateKey;

  let bestStreak = 0;
  let running = 0;
  let forwardCursor = scanStart;
  for (let steps = 0; steps < 730 && forwardCursor <= scanEnd; steps++) {
    const isDue = doesRecurrenceMatchDate({
      startDate: scanStart,
      dateKey: forwardCursor,
      recurrenceType: routine.recurrence_type,
      recurrenceWeekdays: routine.recurrence_weekdays,
    });
    const isDone = completedDates.has(forwardCursor);

    if (isDone) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (isDue && forwardCursor !== referenceDateKey) {
      running = 0;
    }
    forwardCursor = addDaysToDateKey(forwardCursor, 1);
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    totalCompletions,
  };
}
