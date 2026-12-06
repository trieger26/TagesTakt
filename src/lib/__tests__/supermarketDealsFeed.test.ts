import { describe, expect, it } from 'vitest';
import {
  buildApifyActorPayload,
  buildKaufdaSearchUrl,
  normalizeChainName,
  parseExternalDealsPayload,
} from '../supermarketDealsFeed';

describe('supermarketDealsFeed', () => {
  it('normalisiert deutsche Supermarktnamen sauber auf TagesTakt-Ketten', () => {
    expect(normalizeChainName('ALDI SÜD')).toBe('Aldi');
    expect(normalizeChainName('aldi-nord')).toBe('Aldi');
    expect(normalizeChainName('PENNY Markt')).toBe('Penny');
    expect(normalizeChainName('REWE')).toBe('Rewe');
    expect(normalizeChainName('Lidl Plus')).toBe('Lidl');
    expect(normalizeChainName('dm-drogerie markt')).toBe('dm');
  });

  it('baut passende Apify-Payloads für Marktguru (PLZ + nächste Woche) und KaufDA', () => {
    const mgPayload = buildApifyActorPayload({
      provider: 'marktguru',
      postalCode: '60311',
      aldiRegion: 'aldi-sued',
      preferredStores: ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      keywords: ['Rinderhack', 'Skyr', 'Mais'],
    });
    expect(mgPayload.country).toBe('DE');
    expect(mgPayload.postalCode).toBe('60311');
    expect(mgPayload.validity).toBe('currentAndUpcoming');
    expect(mgPayload.retailers).toEqual(['PENNY', 'ALDI SÜD', 'REWE', 'Lidl']);
    expect(mgPayload.searchTerms).toEqual(['Rinderhack', 'Skyr', 'Mais']);

    const kaufdaPayload = buildApifyActorPayload({
      provider: 'kaufda',
      postalCode: '60311',
      city: 'Frankfurt',
      aldiRegion: 'aldi-nord',
      preferredStores: ['Penny', 'Aldi', 'Rewe', 'Lidl'],
      keywords: ['Skyr'],
    });
    expect(kaufdaPayload.cities).toEqual(['Frankfurt']);
    expect(kaufdaPayload.retailers).toEqual(['PENNY', 'ALDI Nord', 'REWE', 'Lidl']);
  });

  it('normalisiert echte Marktguru- und KaufDA-JSON-Angebote und dedupliziert nach günstigstem Preis', () => {
    const raw = [
      {
        recordType: 'offer',
        retailer: 'Lidl',
        title: 'Skyr Natur',
        description: 'Gekühlt. Je 1 kg',
        price: 2.19,
        regularPrice: null,
        validTo: '2026-12-12T22:59:59.000Z',
      },
      {
        recordType: 'offer',
        retailer: 'PENNY',
        title: 'Sonnenmais',
        description: 'Natursüß, je 3 x 150 g',
        price: 1.49,
        regularPrice: 1.99,
        validTo: '2026-12-12T22:59:59.000Z',
      },
      {
        recordType: 'summary',
        title: 'Run Summary',
        retailer: 'Lidl',
        price: 1,
      },
      {
        recordType: 'offer',
        title: 'Irrelevanter Markt',
        retailer: 'Globus',
        price: 1.99,
      },
    ];

    const deals = parseExternalDealsPayload(raw, ['Penny', 'Aldi', 'Rewe', 'Lidl']);
    expect(deals).toHaveLength(2);
    expect(deals.find((d) => d.store === 'Lidl')).toMatchObject({
      item_name: 'Skyr Natur',
      price_eur: 2.19,
      unit_label: 'Gekühlt. Je 1 kg',
      valid_until: '2026-12-12',
    });
    expect(deals.find((d) => d.store === 'Penny')).toMatchObject({
      item_name: 'Sonnenmais',
      price_eur: 1.49,
      regular_price_eur: 1.99,
      valid_until: '2026-12-12',
    });
  });

  it('erzeugt direkte KaufDA-Suchlinks inkl. Stadt', () => {
    expect(buildKaufdaSearchUrl('Rinderhack', 'Frankfurt')).toBe(
      'https://www.kaufda.de/Angebote/Rinderhack?city=Frankfurt',
    );
  });
});
