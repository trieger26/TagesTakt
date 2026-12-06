export type EventCategory = 'sport' | 'work' | 'nutrition' | 'other';

export type RecurrenceType = 'once' | 'daily' | 'weekly' | 'monthly';

export type RoutineTimeBlock = 'morning' | 'midday' | 'evening' | 'flexible';

/** ISO-Wochentag: 1 = Montag ... 7 = Sonntag */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  category: EventCategory;
  event_date: string; // YYYY-MM-DD (Startdatum)
  start_time: string | null; // HH:MM oder null (ganztägig / flexibel)
  end_time: string | null; // HH:MM
  duration_minutes: number;
  recurrence_type: RecurrenceType;
  recurrence_weekdays: IsoWeekday[];
  recurrence_end_date: string | null; // YYYY-MM-DD
  excluded_dates: string[]; // YYYY-MM-DD
  completed_dates: string[]; // YYYY-MM-DD
  sport_activity_id: string | null;
  met_value: number | null;
  calories_override: number | null;
  notes: string | null;
  sync_to_google: boolean;
  google_event_id: string | null;
  google_calendar_id: string;
  last_synced_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export type NewCalendarEvent = Omit<
  CalendarEvent,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

export interface ExternalGoogleEvent {
  googleEventId: string;
  title: string;
  dateKey: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM (null bei Ganztages-Termin)
  endTime: string | null; // HH:MM
  durationMinutes: number;
  isAllDay: boolean;
  colorId: string | null;
  category: EventCategory;
  notes: string | null;
  htmlLink: string | null;
  tagestaktId: string | null;
  recurringEventId: string | null;
}

export interface DayScheduleOccurrence {
  occurrenceKey: string;
  source: 'tagestakt' | 'google';
  eventId: string; // CalendarEvent.id oder ExternalGoogleEvent.googleEventId
  dateKey: string; // YYYY-MM-DD
  title: string;
  category: EventCategory;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number;
  isAllDay: boolean;
  recurrenceType: RecurrenceType;
  isCompleted: boolean;
  sportCaloriesKcal: number;
  sportActivityId: string | null;
  metValue: number | null;
  caloriesOverride: number | null;
  notes: string | null;
  syncToGoogle: boolean;
  googleEventId: string | null;
  googleHtmlLink: string | null;
  rawEvent?: CalendarEvent;
}

export interface TimeConflict {
  occurrenceKey: string;
  title: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  source: 'tagestakt' | 'google';
  category: EventCategory;
}

export interface DailySportCaloriesSummary {
  totalKcal: number;
  completedKcal: number;
  plannedKcal: number;
  totalSessions: number;
  completedSessions: number;
}

export interface SportActivityPreset {
  id: string;
  label: string;
  met: number;
  defaultDurationMin: number;
  hint: string;
  keywords: string[];
}

export interface Routine {
  id: string;
  user_id: string;
  title: string;
  time_block: RoutineTimeBlock;
  preferred_time: string | null; // HH:MM
  duration_minutes: number | null;
  recurrence_type: RecurrenceType;
  recurrence_weekdays: IsoWeekday[];
  start_date: string; // YYYY-MM-DD
  notes: string | null;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export type NewRoutine = Omit<Routine, 'id' | 'user_id' | 'created_at' | 'updated_at'>;

export interface RoutineCompletion {
  id: string;
  user_id: string;
  routine_id: string;
  completed_date: string; // YYYY-MM-DD
  created_at?: string;
}

export interface RoutineStreakStats {
  currentStreak: number;
  bestStreak: number;
  totalCompletions: number;
}

export interface ParsedVoiceSchedule {
  kind: 'event' | 'routine';
  title: string;
  category: EventCategory;
  dateKey: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM
  endTime: string | null; // HH:MM
  durationMinutes: number;
  recurrenceType: RecurrenceType;
  recurrenceWeekdays: IsoWeekday[];
  sportActivityId: string | null;
  metValue: number | null;
  timeBlock: RoutineTimeBlock;
  notes: string | null;
  transcript: string;
  recognizedHints: string[];
}
