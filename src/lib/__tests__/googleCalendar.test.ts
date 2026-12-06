import { describe, expect, it } from 'vitest';
import {
  buildGoogleEventPayload,
  buildGoogleRrule,
  mapGoogleApiItemsToExternalEvents,
} from '../googleCalendar';
import type { CalendarEvent } from '../../types/schedule';

const baseEvent: CalendarEvent = {
  id: 'tt-42',
  user_id: 'u1',
  title: 'Krafttraining Oberkörper',
  category: 'sport',
  event_date: '2026-12-08',
  start_time: '18:30',
  end_time: '19:30',
  duration_minutes: 60,
  recurrence_type: 'weekly',
  recurrence_weekdays: [2, 4], // Di, Do
  recurrence_end_date: '2027-03-31',
  excluded_dates: [],
  completed_dates: [],
  sport_activity_id: 'strength',
  met_value: 5.0,
  calories_override: null,
  notes: 'Studio am Park',
  sync_to_google: true,
  google_event_id: null,
  google_calendar_id: 'primary',
  last_synced_at: null,
};

describe('googleCalendar sync mapping', () => {
  it('erzeugt farbcodierte Google-Calendar-Payloads inkl. RRULE und TagesTakt-Verknüpfung', () => {
    const payload = buildGoogleEventPayload(baseEvent, 'Europe/Berlin');
    expect(payload.summary).toBe('Krafttraining Oberkörper');
    expect(payload.colorId).toBe('10'); // Sport = Grün (Basilikum)
    expect(payload.start).toEqual({
      dateTime: '2026-12-08T18:30:00',
      timeZone: 'Europe/Berlin',
    });
    expect(payload.end).toEqual({
      dateTime: '2026-12-08T19:30:00',
      timeZone: 'Europe/Berlin',
    });
    expect(payload.recurrence).toEqual(['RRULE:FREQ=WEEKLY;BYDAY=TU,TH;UNTIL=20270331T235959Z']);
    expect(payload.extendedProperties.private).toEqual({
      tagestaktId: 'tt-42',
      tagestaktCategory: 'sport',
      tagestaktSource: 'tagestakt',
    });

    expect(
      buildGoogleRrule({
        recurrence_type: 'once',
        recurrence_weekdays: [],
        recurrence_end_date: null,
      }),
    ).toBeUndefined();
  });

  it('wandelt Google-API-Antworten inkl. Ganztagesterminen & Farben sauber um', () => {
    const mapped = mapGoogleApiItemsToExternalEvents([
      {
        id: 'g-meeting',
        status: 'confirmed',
        summary: 'Team-Meeting',
        colorId: '9',
        start: { dateTime: '2026-12-06T10:00:00+01:00' },
        end: { dateTime: '2026-12-06T11:30:00+01:00' },
      },
      {
        id: 'g-cancelled',
        status: 'cancelled',
        summary: 'Abgesagt',
      },
      {
        id: 'g-holiday',
        status: 'confirmed',
        summary: 'Geburtstag Mama',
        start: { date: '2026-12-07' },
        end: { date: '2026-12-08' },
      },
    ]);

    expect(mapped).toHaveLength(2);
    expect(mapped[0].category).toBe('work');
    expect(mapped[0].durationMinutes).toBe(90);
    expect(mapped[1].isAllDay).toBe(true);
    expect(mapped[1].dateKey).toBe('2026-12-07');
  });
});
