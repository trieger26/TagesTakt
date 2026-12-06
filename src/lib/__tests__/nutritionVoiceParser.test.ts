import { describe, expect, it } from 'vitest';
import {
  parseVoiceRecipe,
  parseVoiceShoppingItem,
  parseVoiceTasteFeedback,
  parseVoiceWeeklyDeal,
} from '../nutritionVoiceParser';

describe('nutritionVoiceParser', () => {
  it('erkennt Geschmacks-Feedback (Liebling / Gut / Nicht nochmal), Rezept und Notiz', () => {
    const recipes = [
      { id: '1', title: 'Beeren-Skyr-Power-Bowl' },
      { id: '2', title: 'Hähnchen-Gemüse-Pfanne' },
    ];

    const fav = parseVoiceTasteFeedback(
      'Beeren-Skyr-Power-Bowl war mein Liebling nächstes Mal mit Blaubeeren',
      recipes,
    );
    expect(fav.rating).toBe('favorite');
    expect(fav.matchedRecipeId).toBe('1');
    expect(fav.note.toLowerCase()).toContain('blaubeeren');

    const skip = parseVoiceTasteFeedback('Hähnchen-Gemüse-Pfanne nicht nochmal war mir zu trocken', recipes);
    expect(skip.rating).toBe('skip');
    expect(skip.matchedRecipeId).toBe('2');

    const good = parseVoiceTasteFeedback('War was, gerne wieder mit etwas Chili');
    expect(good.rating).toBe('good');
    expect(good.note).toBe('Gerne wieder mit etwas Chili');
  });

  it('parst gesprochene Einkaufslisten-Artikel inkl. Menge, Einheit und Laden', () => {
    const item1 = parseVoiceShoppingItem('500 Gramm Magerquark bei Lidl', ['Penny', 'Aldi', 'Rewe', 'Lidl']);
    expect(item1.amount).toBe(500);
    expect(item1.unit).toBe('g');
    expect(item1.name).toBe('Magerquark');
    expect(item1.store).toBe('Lidl');

    const item2 = parseVoiceShoppingItem('zwei Liter Hafermilch dm');
    expect(item2.amount).toBe(2);
    expect(item2.unit).toBe('l');
    expect(item2.name).toBe('Hafermilch');
    expect(item2.store).toBe('dm');
  });

  it('parst gesprochene Prospekt-Wochenangebote inkl. Supermarkt und Euro/Cent-Preis', () => {
    const deal1 = parseVoiceWeeklyDeal('Lidl Skyr 1 Euro 19', ['Penny', 'Aldi', 'Rewe', 'Lidl']);
    expect(deal1.store).toBe('Lidl');
    expect(deal1.itemName).toBe('Skyr');
    expect(deal1.priceEur).toBe(1.19);

    const deal2 = parseVoiceWeeklyDeal('Penny Brokkoli 99 Cent', ['Penny', 'Aldi', 'Rewe', 'Lidl']);
    expect(deal2.store).toBe('Penny');
    expect(deal2.itemName).toBe('Brokkoli');
    expect(deal2.priceEur).toBe(0.99);

    const deal3 = parseVoiceWeeklyDeal('Rewe Hähnchenbrust 4,49 Euro');
    expect(deal3.store).toBe('Rewe');
    expect(deal3.itemName).toBe('Hähnchenbrust');
    expect(deal3.priceEur).toBe(4.49);
  });

  it('parst ein komplett eingesprochenes Rezept mit Zutaten, Läden, Zubereitung, Nährwerten & Bewertung', () => {
    const parsed = parseVoiceRecipe(
      'Hähnchen-Curry für 2 Portionen, Hauptmahlzeit, dauert 25 Minuten, pro Portion 520 Kalorien, 45 Gramm Eiweiß, 50 Gramm Kohlenhydrate, 14 Gramm Fett. Zutaten: 300 Gramm Hähnchenbrust bei Lidl 150 Gramm Basmatireis bei Aldi 200 Gramm Brokkoli bei Penny. Zubereitung: Zuerst Hähnchen klein schneiden und anbraten. Danach Brokkoli dazugeben und 15 Minuten köcheln lassen. Bewertung: Liebling, schmeckt auch am nächsten Tag super.',
      ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      'Lidl',
    );

    expect(parsed.title).toContain('Hähnchen-Curry');
    expect(parsed.category).toBe('main');
    expect(parsed.servings).toBe(2);
    expect(parsed.prepMinutes).toBe(25);
    expect(parsed.caloriesKcal).toBe(520);
    expect(parsed.proteinG).toBe(45);
    expect(parsed.carbsG).toBe(50);
    expect(parsed.fatG).toBe(14);
    expect(parsed.macrosEstimatedFromIngredients).toBe(false);
    expect(parsed.ingredients).toHaveLength(3);
    expect(parsed.ingredients[0]).toMatchObject({
      name: 'Hähnchenbrust',
      amount: 300,
      unit: 'g',
      store: 'Lidl',
    });
    expect(parsed.ingredients[1]).toMatchObject({
      name: 'Basmatireis',
      amount: 150,
      unit: 'g',
      store: 'Aldi',
    });
    expect(parsed.ingredients[2]).toMatchObject({
      name: 'Brokkoli',
      amount: 200,
      unit: 'g',
      store: 'Penny',
    });
    expect(parsed.instructions).toContain('1.');
    expect(parsed.instructions).toContain('2.');
    expect(parsed.rating).toBe('favorite');
  });

  it('schätzt Nährwerte automatisch aus Zutaten, wenn keine Kalorien eingesprochen wurden', () => {
    const parsed = parseVoiceRecipe(
      'Beeren-Quark-Bowl zum Nachtisch für 1 Portion dauert 5 Minuten Zutaten 250 Gramm Magerquark bei Penny 100 Gramm Beeren bei Aldi 1 Banane Zubereitung Quark cremig rühren und mit Beeren toppen',
      ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      'Lidl',
    );

    expect(parsed.category).toBe('dessert');
    expect(parsed.servings).toBe(1);
    expect(parsed.prepMinutes).toBe(5);
    expect(parsed.ingredients.length).toBeGreaterThanOrEqual(3);
    expect(parsed.macrosEstimatedFromIngredients).toBe(true);
    expect(parsed.caloriesKcal).toBeGreaterThan(250);
    expect(parsed.proteinG).toBeGreaterThan(28);
  });

  it('versteht völlig frei gesprochenes Chili mit "besteht aus", "einer. Dose", Thermomix-Zubereitung und Nachtrag am Ende', () => {
    const parsed = parseVoiceRecipe(
      'Ich habe hier also eine Einmalgericht machen angegeben. Okay eigenes kleines Chili dieses Chili besteht aus 400 Gramm Rinderhack, einer Dose Kidneybohnen, einer Dose Mais, einer Zwiebel, einer. Dose passierte Tomaten. Dazu noch. Knoblauch und entsprechende Gewürze. Knoblauch wird angebraten und auch das Fleisch im Anschluss wird. Werden alle Zutaten im Thermomix Zusammengegeben und. Abgeschmeckt. tomatenmark ein bisschen mit drin',
      ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      'Lidl',
    );

    expect(parsed.title).toBe('Chili con Carne hausgemacht');
    expect(parsed.ingredients.map((i) => i.name.toLowerCase())).toEqual(
      expect.arrayContaining([
        'rinderhack',
        'kidneybohnen',
        'mais',
        'zwiebel',
        'passierte tomaten',
        'knoblauch',
        'tomatenmark',
      ]),
    );
    expect(parsed.ingredients.find((i) => i.name.toLowerCase() === 'rinderhack')).toMatchObject({
      amount: 400,
      unit: 'g',
    });
    expect(parsed.ingredients.find((i) => i.name.toLowerCase() === 'kidneybohnen')).toMatchObject({
      amount: 1,
      unit: 'Dose',
    });
    expect(parsed.ingredients.find((i) => i.name.toLowerCase() === 'mais')).toMatchObject({
      amount: 1,
      unit: 'Dose',
    });
    expect(
      parsed.ingredients.find((i) => i.name.toLowerCase() === 'passierte tomaten'),
    ).toMatchObject({
      amount: 1,
      unit: 'Dose',
    });
    expect(parsed.instructions).toContain('Knoblauch wird angebraten');
    expect(parsed.instructions).toContain('Thermomix');
    expect(parsed.instructions.toLowerCase()).not.toContain('tomatenmark');
    // Realistische Nährwerte für 1/2 Chili-Topf (~650-720 kcal, ~55-65 g Protein)
    expect(parsed.macrosEstimatedFromIngredients).toBe(true);
    expect(parsed.caloriesKcal).toBeGreaterThan(550);
    expect(parsed.caloriesKcal).toBeLessThan(850);
    expect(parsed.proteinG).toBeGreaterThan(50);
  });
});
