import { describe, expect, it } from 'vitest';
import { parseRenphoCsv } from '../renphoParser';

describe('renphoParser', () => {
  it('parst deutschen RENPHO-Health-Export mit allen Spalten und Komma-Dezimalen', () => {
    const csv = [
      'Zeit der Messung;Gewicht(kg);BMI;Körperfett(%);Fettfreies Körpergewicht(kg);Subkutanes Fett(%);Viszerales Fett;Körperwasser(%);Skelettmuskel(%);Muskelmasse(kg);Knochenmasse(kg);Protein(%);BMR(kcal);Metabolisches Alter;Notizen',
      '05.12.2026 07:30:00;91,4 kg;28,2;24,6%;68,9 kg;21,1%;11;54,2%;48,5%;65,4 kg;3,5 kg;17,2%;1860 kcal;37;Morgens nüchtern',
      '04.12.2026 07:25:00;91,8 kg;28,3;24,8%;69,0 kg;21,3%;11;54,0%;48,3%;65,5 kg;3,5 kg;17,1%;1865 kcal;37;',
    ].join('\n');

    const result = parseRenphoCsv(csv);
    expect(result.warnings).toHaveLength(0);
    expect(result.measurements).toHaveLength(2);

    const latest = result.measurements[0];
    expect(latest.weight_kg).toBe(91.4);
    expect(latest.bmi).toBe(28.2);
    expect(latest.body_fat_pct).toBe(24.6);
    expect(latest.fat_free_mass_kg).toBe(68.9);
    expect(latest.subcutaneous_fat_pct).toBe(21.1);
    expect(latest.visceral_fat).toBe(11);
    expect(latest.body_water_pct).toBe(54.2);
    expect(latest.skeletal_muscle_pct).toBe(48.5);
    expect(latest.muscle_mass_kg).toBe(65.4);
    expect(latest.bone_mass_kg).toBe(3.5);
    expect(latest.protein_pct).toBe(17.2);
    expect(latest.bmr_kcal).toBe(1860);
    expect(latest.metabolic_age).toBe(37);
    expect(latest.notes).toBe('Morgens nüchtern');
  });

  it('parst englischen RENPHO-Export inklusive lb-zu-kg Umrechnung und Duplikatfilter', () => {
    const csv = [
      'Time of Measurement,Weight(lb),BMI,Body Fat(%),Fat-free Body Weight(lb),Muscle Mass(lb),BMR(kcal),Metabolic Age',
      '"Dec 05, 2026 7:15:00 AM",200.0 lb,27.9,23.5%,153.0 lb,145.0 lb,1850,36',
      '"Dec 05, 2026 7:15:00 AM",200.0 lb,27.9,23.5%,153.0 lb,145.0 lb,1850,36',
    ].join('\n');

    const result = parseRenphoCsv(csv);
    expect(result.measurements).toHaveLength(1);
    expect(result.duplicateRowsInFile).toBe(1);
    expect(result.measurements[0].weight_kg).toBeCloseTo(90.72, 1);
    expect(result.measurements[0].fat_free_mass_kg).toBeCloseTo(69.4, 1);
  });
});
