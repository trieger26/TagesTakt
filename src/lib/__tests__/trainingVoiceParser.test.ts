import { describe, expect, it } from 'vitest';
import {
  parseLiveVoiceRepCounter,
  parseVoiceSetDictation,
} from '../trainingVoiceParser';

describe('Phase 4 German voice rep counter & set dictation', () => {
  it('zählt laut mitgesprochene deutsche Wiederholungen und erkennt „Schluss“ zum Starten der Pause', () => {
    const midSet = parseLiveVoiceRepCounter('eins zwei drei vier fünf sechs');
    expect(midSet.reps).toBe(6);
    expect(midSet.shouldFinishSet).toBe(false);

    const finished = parseLiveVoiceRepCounter(
      '60 Kilo eins zwei drei vier fünf sechs sieben acht neun zehn Schluss',
    );
    expect(finished.weightKg).toBe(60);
    expect(finished.reps).toBe(10); // Darf "60" aus "60 Kilo" NICHT als 60 Wdh. zählen!
    expect(finished.shouldFinishSet).toBe(true);
    expect(finished.finishKeyword).toBe('schluss');
  });

  it('erkennt auch Ziffern, zusammengesetzte deutsche Zahlen und alternative Stopp-Wörter', () => {
    const res = parseLiveVoiceRepCounter('mit 62,5 kg 1 2 3 4 5 6 7 8 9 10 11 12 fertig');
    expect(res.weightKg).toBe(62.5);
    expect(res.reps).toBe(12);
    expect(res.shouldFinishSet).toBe(true);
    expect(res.finishKeyword).toBe('fertig');

    const compound = parseLiveVoiceRepCounter('zwanzig einundzwanzig zweiundzwanzig Pause');
    expect(compound.reps).toBe(22);
    expect(compound.shouldFinishSet).toBe(true);
  });

  it('parst kurze Nach-Satz-Diktate für Gewicht, Wiederholungen und Zeitübungen', () => {
    const strength = parseVoiceSetDictation('10 mit 62,5 Kilo');
    expect(strength.reps).toBe(10);
    expect(strength.weightKg).toBe(62.5);

    const altOrder = parseVoiceSetDictation('80 kg 8 Wiederholungen');
    expect(altOrder.weightKg).toBe(80);
    expect(altOrder.reps).toBe(8);

    const plank = parseVoiceSetDictation('1 Minute 15 Sekunden');
    expect(plank.durationSeconds).toBe(75);
  });
});
