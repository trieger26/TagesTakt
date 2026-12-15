import { describe, expect, it } from 'vitest';
import {
  FOOD_TREND_CATALOG,
  computeNextWeeklyTrendUpdate,
  mergeLiveAndCuratedTrends,
  parseLiveFoodTrendsFeed,
  rankFoodTrendsForUser,
} from '../foodTrends';

describe('live weekly food trends', () => {
  it('calculates the next Sunday 18:00 UTC update slot accurately', () => {
    // Tuesday 2026-12-15 -> Sunday 2026-12-20 18:00 UTC
    const tuesday = new Date('2026-12-15T10:00:00.000Z');
    const nextFromTuesday = computeNextWeeklyTrendUpdate(tuesday);
    expect(nextFromTuesday.toISOString()).toBe('2026-12-20T18:00:00.000Z');

    // Sunday 19:00 UTC (already past 18:00 UTC) -> next Sunday 2026-12-27 18:00 UTC
    const sundayLate = new Date('2026-12-20T19:00:00.000Z');
    const nextFromSundayLate = computeNextWeeklyTrendUpdate(sundayLate);
    expect(nextFromSundayLate.toISOString()).toBe('2026-12-27T18:00:00.000Z');
  });

  it('validates and parses a live trends JSON feed while rejecting broken entries', () => {
    const parsed = parseLiveFoodTrendsFeed({
      updatedAt: '2026-12-15T18:00:00.000Z',
      nextUpdateAt: '2026-12-20T18:00:00.000Z',
      scheduleLabel: 'Jeden Sonntag gegen 19:00 Uhr (automatisch)',
      weekLabel: 'KW 51 / 2026',
      source: 'youtube-gemini',
      trends: [
        {
          id: 'live-1',
          title: 'High-Protein Airfryer Bagel',
          subtitle: 'Schnell & fluffig',
          imageUrl: 'https://i.ytimg.com/vi/abc12345678/hqdefault.jpg',
          sourceUrl: 'https://www.youtube.com/watch?v=abc12345678',
          platform: 'YouTube',
          trendReason: 'Diese Woche viral',
          category: 'breakfast',
          dietTags: ['high_protein'],
          foodTags: ['skyr', 'bagel'],
          prepMinutes: 15,
          servings: 1,
          caloriesKcal: 340,
          proteinG: 26,
          carbsG: 48,
          fatG: 3,
          ingredients: [{ name: 'Skyr', amount: 150, unit: 'g', store: 'Lidl' }],
          instructions: '1. Kneten\n2. Backen',
        },
        {
          id: 'broken-item',
          title: '',
          caloriesKcal: -50,
          ingredients: [],
        },
      ],
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.trends).toHaveLength(1);
    expect(parsed?.trends[0].isWeeklyFresh).toBe(true);
    expect(parsed?.trends[0].sourceUrl).toBe('https://www.youtube.com/watch?v=abc12345678');
  });

  it('merges fresh weekly trends ahead of curated catalog without duplicates and boosts fresh entries', () => {
    const liveItem = {
      ...FOOD_TREND_CATALOG[0],
      id: 'weekly-fresh-1',
      title: 'Frischer Wochen-Trend',
      isWeeklyFresh: true,
    };
    const duplicateByTitle = {
      ...FOOD_TREND_CATALOG[0],
      id: 'duplicate-id',
      isWeeklyFresh: true,
    };

    const merged = mergeLiveAndCuratedTrends([liveItem, duplicateByTitle], FOOD_TREND_CATALOG);
    expect(merged[0].id).toBe('weekly-fresh-1');
    expect(merged.length).toBe(FOOD_TREND_CATALOG.length + 1);

    const ranked = rankFoodTrendsForUser(null, [], new Set(), null, merged);
    expect(ranked[0].trend.id).toBe('weekly-fresh-1');
  });
});
