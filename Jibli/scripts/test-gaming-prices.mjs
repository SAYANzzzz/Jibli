import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { gamingPriceMillimes, gamingBasketTotal, preferredGamingOffer } from '../src/gamingPricing.ts';

test('rounds every unit upward to whole TND', () => {
  assert.equal(gamingPriceMillimes((9.01 - 5) / 3.7), 10000);
  assert.equal(gamingPriceMillimes((9 - 5) / 3.7), 9000);
  assert.equal(gamingPriceMillimes(0.98), 9000);
  assert.equal(gamingPriceMillimes(10), 42000);
});

test('missing or invalid purchase costs stay unpriced', () => {
  for (const value of [undefined, null, 0, -1, NaN, Infinity]) {
    assert.equal(gamingPriceMillimes(value), null);
  }
});

test('quantities multiply the rounded unit price, with unpriced items reported separately', () => {
  assert.deepEqual(gamingBasketTotal([
    { quantity: 2, priceMillimes: gamingPriceMillimes(0.98) },
    { quantity: 1, priceMillimes: gamingPriceMillimes(10) },
    { quantity: 3, priceMillimes: null },
  ]), { millimes: 60000, unpricedQuantity: 3 });
  assert.deepEqual(gamingBasketTotal([]), { millimes: 0, unpricedQuantity: 0 });
});

test('prefers Global, then Europe, retaining European account country restrictions', () => {
  const france = { usd: 5, region: 'France', regionGroup: 'Europe' };
  const global = { usd: 10, region: 'Global' };
  const us = { usd: 1, region: 'United States' };
  assert.equal(preferredGamingOffer([france, global]), global);
  assert.equal(preferredGamingOffer([us, france]), france);
  assert.equal(preferredGamingOffer([us]), null);
  assert.equal(preferredGamingOffer([{ ...global, usd: 0 }, france]), france);
});

test('every published package has a valid price, eligible region and traceable source', () => {
  const prices = JSON.parse(readFileSync(new URL('../src/gamingPurchasePrices.json', import.meta.url)));
  for (const [product, tiers] of Object.entries(prices)) {
    for (const [label, offers] of Object.entries(tiers)) {
      const offer = preferredGamingOffer(offers);
      assert.ok(offer, `${product}: ${label}`);
      assert.ok(gamingPriceMillimes(offer.usd) > 0);
      assert.equal(gamingPriceMillimes(offer.usd) % 1000, 0);
      assert.equal(new URL(offer.sourceUrl).hostname, 'www.eneba.com');
      assert.match(offer.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
      if (offer.regionGroup === 'Europe') assert.match(label, new RegExp(offer.region));
    }
  }
});
