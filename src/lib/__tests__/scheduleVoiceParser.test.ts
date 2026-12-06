import { describe, expect, it } from 'vitest';
import { parseVoiceSchedule } from '../scheduleVoiceParser';

const REF_DATE = new Date('2026-12-06T12:00:00'); // Sonntag, 06.12.2026

describe('scheduleVoiceParser (Deutsch)', () => {
  it('erkennt einen Sporttermin mit Datum, Uhrzeit, Dauer und MET-Wert', () => {
    const parsed = parseVoiceSchedule('Morgen 18 Uhr 45 Minuten Joggen', REF_DATE);
    expect(parsed.kind).toBe('event');
    expect(parsed.category).toBe('sport');
    expect(parsed.sportActivityId).toBe('jogging');
    expect(parsed.metValue).toBe(8.0);
    expect(parsed.dateKey).toBe('2026-12-07');
    expect(parsed.startTime).toBe('18:00');
    expect(parsed.endTime).toBe('18:45');
    expect(parsed.durationMinutes).toBe(45);
    expect(parsed.recurrenceType).toBe('once');
    expect(parsed.title).toBe('Joggen');
  });

  it('erkennt wöchentliche Wiederholungen mit mehreren Wochentagen', () => {
    const parsed = parseVoiceSchedule(
      'Jeden Dienstag und Donnerstag 19 Uhr Krafttraining 60 Minuten',
      REF_DATE,
    );
    expect(parsed.kind).toBe('event');
    expect(parsed.category).toBe('sport');
    expect(parsed.sportActivityId).toBe('strength');
    expect(parsed.recurrenceType).toBe('weekly');
    expect(parsed.recurrenceWeekdays).toEqual([2, 4]);
    expect(parsed.dateKey).toBe('2026-12-08'); // Nächster Dienstag ab So 06.12.
    expect(parsed.startTime).toBe('19:00');
    expect(parsed.endTime).toBe('20:00');
  });

  it('erkennt Zeitspannen und Kategorien für Arbeit, Einkauf und Sonstiges', () => {
    const dentist = parseVoiceSchedule('Freitag 10 bis 11 Uhr 30 Zahnarzt', REF_DATE);
    expect(dentist.kind).toBe('event');
    expect(dentist.category).toBe('other');
    expect(dentist.dateKey).toBe('2026-12-11');
    expect(dentist.startTime).toBe('10:00');
    expect(dentist.endTime).toBe('11:30');
    expect(dentist.durationMinutes).toBe(90);
    expect(dentist.title).toBe('Zahnarzt');

    const shop = parseVoiceSchedule('Samstag 9 Uhr Wocheneinkauf bei Rewe', REF_DATE);
    expect(shop.category).toBe('nutrition');
    expect(shop.startTime).toBe('09:00');

    const work = parseVoiceSchedule('Am 15.12. um 14:30 Uhr Team-Meeting Arbeit', REF_DATE);
    expect(work.category).toBe('work');
    expect(work.dateKey).toBe('2026-12-15');
    expect(work.startTime).toBe('14:30');
  });

  it('erkennt Morgen- und Tagesroutinen zuverlässig getrennt von Kalenderterminen', () => {
    const stretch = parseVoiceSchedule('Routine jeden Morgen 10 Minuten Dehnen', REF_DATE);
    expect(stretch.kind).toBe('routine');
    expect(stretch.recurrenceType).toBe('daily');
    expect(stretch.timeBlock).toBe('morning');
    expect(stretch.durationMinutes).toBe(10);
    expect(stretch.title).toBe('Dehnen');

    const pushups = parseVoiceSchedule('Tägliche Routine 20 Liegestütze', REF_DATE);
    expect(pushups.kind).toBe('routine');
    expect(pushups.recurrenceType).toBe('daily');
    expect(pushups.title).toBe('20 Liegestütze');
  });
});
