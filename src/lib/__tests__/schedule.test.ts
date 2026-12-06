import { describe, expect, it } from 'vitest';
import {
  calculateNetSportCalories,
  calculateRoutineStreak,
  doesRecurrenceMatchDate,
  findTimeConflicts,
  getDayConflictPairs,
  getDayScheduleOccurrences,
  getWeekDateKeys,
  suggestAlternativeTimeSlots,
  summarizeDailySportCalories,
} from '../schedule';
import { calculateDynamicDayNutrition, calculateNutritionSummary } from '../nutrition';
import type { HealthProfile } from '../../types/health';
import type { CalendarEvent, ExternalGoogleEvent, Routine, RoutineCompletion } from '../../types/schedule';

const sampleEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 'ev-1',
  user_id: 'u1',
  title: 'Joggen im Park',
  category: 'sport',
  event_date: '2026-12-01',
  start_time: '18:00',
  end_time: '18:45',
  duration_minutes: 45,
  recurrence_type: 'once',
  recurrence_weekdays: [],
  recurrence_end_date: null,
  excluded_dates: [],
  completed_dates: [],
  sport_activity_id: 'jogging',
  met_value: 8.0,
  calories_override: null,
  notes: null,
  sync_to_google: true,
  google_event_id: null,
  google_calendar_id: 'primary',
  last_synced_at: null,
  ...overrides,
});

describe('schedule, MET & conflict engine', () => {
  it('berechnet Netto-MET-Sportkalorien ohne Doppelzählung und respektiert manuelles Override', () => {
    // Netto-MET = (8.0 - 1.0) = 7.0; 7.0 * 90 kg * 0.75 h = 472.5 -> 473 kcal
    expect(calculateNetSportCalories(8.0, 45, 90, null)).toBe(473);
    // Manuelles Override schlägt MET-Formel
    expect(calculateNetSportCalories(8.0, 45, 90, 520)).toBe(520);
  });

  it('erhöht das dynamische Tages-Kalorienziel und ergänzt primär Kohlenhydrate', () => {
    const profile: HealthProfile = {
      user_id: 'u1',
      display_name: 'Timo',
      biological_sex: 'male',
      birth_date: '1991-06-15',
      height_cm: 180,
      start_weight_kg: 92,
      target_weight_kg: 80,
      activity_level: 'sedentary',
      bmr_formula: 'mifflin_st_jeor',
      daily_deficit_kcal: 500,
      protein_g_per_kg: 1.8,
      fat_g_per_kg: 0.85,
      onboarding_completed: true,
    };
    const restSummary = calculateNutritionSummary(profile, null, new Date('2026-12-06'));
    const dynamic = calculateDynamicDayNutrition(restSummary, profile, 400);

    expect(dynamic.dynamicTargetKcal).toBe(restSummary.restDayTargetKcal + 400);
    expect(dynamic.macros.proteinGrams).toBe(restSummary.macros.proteinGrams);
    expect(dynamic.macros.carbsGrams).toBe(restSummary.macros.carbsGrams + 100);
  });

  it('prüft Wiederholungen (einmalig, täglich, wöchentlich mit Tagen, monatlich inkl. Monatsende) & Ausnahmen', () => {
    expect(
      doesRecurrenceMatchDate({
        startDate: '2026-12-01',
        dateKey: '2026-12-06',
        recurrenceType: 'daily',
        excludedDates: ['2026-12-06'],
      }),
    ).toBe(false);

    // Wöchentlich Mo(1) & Do(4): 2026-12-07 ist Montag, 2026-12-08 ist Dienstag
    expect(
      doesRecurrenceMatchDate({
        startDate: '2026-12-01',
        dateKey: '2026-12-07',
        recurrenceType: 'weekly',
        recurrenceWeekdays: [1, 4],
      }),
    ).toBe(true);
    expect(
      doesRecurrenceMatchDate({
        startDate: '2026-12-01',
        dateKey: '2026-12-08',
        recurrenceType: 'weekly',
        recurrenceWeekdays: [1, 4],
      }),
    ).toBe(false);

    // Monatlich am 31. -> trifft im Februar den 28.
    expect(
      doesRecurrenceMatchDate({
        startDate: '2026-01-31',
        dateKey: '2026-02-28',
        recurrenceType: 'monthly',
      }),
    ).toBe(true);

    const week = getWeekDateKeys('2026-12-06'); // Sonntag -> Woche Mo 30.11. bis So 06.12.
    expect(week[0]).toBe('2026-11-30');
    expect(week[6]).toBe('2026-12-06');
  });

  it('dedupliziert verknüpfte Google-Termine, erkennt Überschneidungen und summiert geplante vs. erledigte Sport-kcal', () => {
    const ttSport = sampleEvent({
      id: 'ev-sport',
      event_date: '2026-12-06',
      start_time: '18:00',
      end_time: '18:45',
      duration_minutes: 45,
      met_value: 8.0,
      google_event_id: 'g-1',
      completed_dates: ['2026-12-06'],
    });
    const ttWalk = sampleEvent({
      id: 'ev-walk',
      title: 'Abendspaziergang',
      event_date: '2026-12-06',
      start_time: '20:00',
      end_time: '20:30',
      duration_minutes: 30,
      met_value: 4.0,
    });
    const googleEvents: ExternalGoogleEvent[] = [
      {
        // Gleicher Termin wie ttSport -> darf nicht doppelt erscheinen
        googleEventId: 'g-1',
        title: 'Joggen im Park',
        dateKey: '2026-12-06',
        startTime: '18:00',
        endTime: '18:45',
        durationMinutes: 45,
        isAllDay: false,
        colorId: '10',
        category: 'sport',
        notes: null,
        htmlLink: null,
        tagestaktId: 'ev-sport',
        recurringEventId: null,
      },
      {
        // Externer Handy-Termin (Zahnarzt)
        googleEventId: 'g-2',
        title: 'Zahnarzt',
        dateKey: '2026-12-06',
        startTime: '14:00',
        endTime: '15:00',
        durationMinutes: 60,
        isAllDay: false,
        colorId: '3',
        category: 'other',
        notes: null,
        htmlLink: 'https://calendar.google.com/event?eid=g2',
        tagestaktId: null,
        recurringEventId: null,
      },
    ];

    const occurrences = getDayScheduleOccurrences('2026-12-06', [ttSport, ttWalk], googleEvents, 90);
    expect(occurrences).toHaveLength(3);
    expect(occurrences[0].title).toBe('Zahnarzt');

    // Konflikt um 14:30-15:30 mit Zahnarzt, aber KEIN Konflikt um 15:00-16:00
    const conflicts = findTimeConflicts({
      dateKey: '2026-12-06',
      startTime: '14:30',
      endTime: '15:30',
      occurrences,
    });
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].title).toBe('Zahnarzt');
    expect(conflicts[0].source).toBe('google');

    const adjacent = findTimeConflicts({
      dateKey: '2026-12-06',
      startTime: '15:00',
      endTime: '16:00',
      occurrences,
    });
    expect(adjacent).toHaveLength(0);

    // Automatischer Ausweich-Vorschlag bei Kollision um 14:30 (Zahnarzt 14:00-15:00)
    const alternatives = suggestAlternativeTimeSlots({
      dateKey: '2026-12-06',
      desiredStartTime: '14:30',
      durationMinutes: 45,
      occurrences,
    });
    expect(alternatives.length).toBeGreaterThanOrEqual(1);
    expect(alternatives[0].startTime).toBe('15:00');
    expect(alternatives[0].endTime).toBe('15:45');

    // Tages-Kollisionspaare erkennen
    const overlappingEvent = sampleEvent({
      id: 'ev-overlap',
      title: 'Call',
      category: 'work',
      event_date: '2026-12-06',
      start_time: '14:30',
      end_time: '15:15',
      duration_minutes: 45,
    });
    const occsWithOverlap = getDayScheduleOccurrences(
      '2026-12-06',
      [ttSport, overlappingEvent],
      googleEvents,
      90,
    );
    const pairs = getDayConflictPairs(occsWithOverlap);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].first.title).toBe('Zahnarzt');
    expect(pairs[0].second.title).toBe('Call');

    const sportSummary = summarizeDailySportCalories(occurrences);
    expect(sportSummary.completedKcal).toBe(473);
    expect(sportSummary.plannedKcal).toBe(135); // (4-1)*90*0.5 = 135
    expect(sportSummary.totalKcal).toBe(608);
    expect(sportSummary.completedSessions).toBe(1);
    expect(sportSummary.totalSessions).toBe(2);
  });

  it('berechnet Routine-Streaks korrekt ohne Bruch an spielfreien Tagen', () => {
    const routine: Routine = {
      id: 'r-1',
      user_id: 'u1',
      title: '20 Liegestütze',
      time_block: 'morning',
      preferred_time: '07:15',
      duration_minutes: 5,
      recurrence_type: 'weekly',
      recurrence_weekdays: [1, 3, 5], // Mo, Mi, Fr
      start_date: '2026-11-30', // Mo
      notes: null,
      is_active: true,
      sort_order: 0,
    };

    const completions: RoutineCompletion[] = [
      { id: 'c1', user_id: 'u1', routine_id: 'r-1', completed_date: '2026-11-30' }, // Mo
      { id: 'c2', user_id: 'u1', routine_id: 'r-1', completed_date: '2026-12-02' }, // Mi
      { id: 'c3', user_id: 'u1', routine_id: 'r-1', completed_date: '2026-12-04' }, // Fr
    ];

    // Am Sonntag (2026-12-06) ist die Routine nicht fällig -> Serie bleibt bei 3!
    const stats = calculateRoutineStreak(routine, completions, '2026-12-06');
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.totalCompletions).toBe(3);
  });
});
