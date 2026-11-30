// Unit tests for src/format.ts (offline).
// Usage: bun run build && node --test scripts/format.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatEvent, formatMarket, num } from '../dist/format.js';
import { makeMarket } from './fixtures.mjs';

test('num: decimal strings and numbers become numbers', () => {
  assert.equal(num('0.62'), 0.62);
  assert.equal(num(3), 3);
  assert.equal(num('0'), 0);
  assert.equal(num('-0.03'), -0.03);
});

test('num: missing or unparsable values become null (never NaN)', () => {
  for (const value of [null, undefined, '', 'abc', 'NaN', Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(num(value), null, String(value));
  }
});

test('formatMarket: identity, status and outcomes', () => {
  const view = formatMarket(makeMarket());
  assert.equal(view.id, '101');
  assert.equal(view.slug, 'will-it-rain');
  assert.equal(view.question, 'Will it rain tomorrow?');
  assert.equal(view.conditionId, '0xabc');
  assert.deepEqual(view.status, {
    active: true,
    closed: false,
    archived: false,
    acceptingOrders: true,
    resolutionStatus: 'unresolved',
    startDate: '2026-11-01T00:00:00Z',
    endDate: '2026-12-01T00:00:00Z',
    closedTime: null,
  });
  assert.deepEqual(view.outcomes, [
    { outcome: 'yes', label: 'Yes', tokenId: '111', price: 0.62 },
    { outcome: 'no', label: 'No', tokenId: '222', price: 0.38 },
  ]);
  assert.equal(view.impliedProbabilityYes, 0.62);
});

test('formatMarket: prices, price changes, volume and liquidity are numbers; absent values are null', () => {
  const view = formatMarket(makeMarket());
  assert.deepEqual(view.prices, { bestBid: 0.61, bestAsk: 0.63, lastTradePrice: 0.62, spread: 0.02 });
  assert.deepEqual(view.priceChange, { '1h': 0.005, '1d': -0.03, '1w': 0.1, '1m': null, '1y': null });
  // volumeNum / liquidityNum take precedence over the string fields when present.
  assert.deepEqual(view.volume, { total: 1200, last24h: 300, last1w: 700, last1m: 1100, last1y: 1200 });
  assert.equal(view.volumeCurrency, 'USD');
  assert.equal(view.liquidity, 55);
});

test('formatMarket: falls back to volume / liquidity when the numeric variants are missing', () => {
  const base = makeMarket();
  const view = formatMarket(
    makeMarket({ metrics: { ...base.metrics, volumeNum: undefined, liquidityNum: null } }),
  );
  assert.equal(view.volume.total, 1000.5);
  assert.equal(view.liquidity, 50);
});

test('formatMarket: events and tags are mapped with string ids', () => {
  const view = formatMarket(makeMarket());
  assert.deepEqual(view.events, [{ id: '7', slug: 'weather-event', title: 'Weather' }]);
  assert.deepEqual(view.tags, [{ id: '3', slug: 'weather', label: 'Weather' }]);
});

test('formatMarket: description and resolutionSource only appear with { detail: true }', () => {
  const plain = formatMarket(makeMarket());
  assert.equal('description' in plain, false);
  assert.equal('resolutionSource' in plain, false);
  const detailed = formatMarket(makeMarket(), { detail: true });
  assert.equal(detailed.description, 'Resolves yes if it rains.');
  assert.equal(detailed.resolutionSource, 'weather.example');
});

test('formatMarket: missing optional fields become null, and a null token ID is preserved', () => {
  const base = makeMarket();
  const view = formatMarket(
    makeMarket({
      slug: undefined,
      question: null,
      category: undefined,
      outcomes: { yes: { label: 'Yes', tokenId: null, price: null }, no: base.outcomes.no },
    }),
  );
  assert.equal(view.slug, null);
  assert.equal(view.question, null);
  assert.equal(view.category, null);
  assert.equal(view.outcomes[0].tokenId, null);
  assert.equal(view.outcomes[0].price, null);
  assert.equal(view.impliedProbabilityYes, null);
});

test('formatEvent: summarises an event and counts its markets', () => {
  const view = formatEvent({
    id: 9,
    slug: 'some-event',
    title: 'Some event',
    category: null,
    state: { active: true, closed: false },
    metrics: { volume24hr: '12.5', volume: '100', liquidity: undefined },
    markets: [makeMarket(), makeMarket({ id: '102' })],
  });
  assert.deepEqual(view, {
    id: '9',
    slug: 'some-event',
    title: 'Some event',
    category: null,
    active: true,
    closed: false,
    volumeCurrency: 'USD',
    volume24h: 12.5,
    volume: 100,
    liquidity: null,
    marketCount: 2,
  });
});
