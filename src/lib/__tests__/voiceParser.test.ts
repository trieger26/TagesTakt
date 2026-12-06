import { describe, expect, it } from 'vitest';
import { parseVoiceMeasurement } from '../voiceParser';

describe('voiceParser', () => {
  it('erkennt gesprochenes Gewicht und Körperfett auf Deutsch', () => {
    const res = parseVoiceMeasurement('Heute 84 Komma 5 Kilogramm und 21,3 Prozent Körperfett');
    expect(res.weightKg).toBe(84.5);
    expect(res.bodyFatPct).toBe(21.3);
  });

  it('erkennt schlichtes Gewicht ohne Einheit', () => {
    const res = parseVoiceMeasurement('Gewicht 91,2');
    expect(res.weightKg).toBe(91.2);
    expect(res.bodyFatPct).toBeNull();
  });
});
