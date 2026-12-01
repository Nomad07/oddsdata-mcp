// Offline unit tests for the order book, trades, holders and event formatters, the multi-market
// resolver, and the input schemas of the eight market-data tools.
// Usage: bun run build && node --test scripts/market-data.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RequestRejectedError } from '@polymarket/client';
import { formatHolder, formatOrderBook, formatSearchEvent, formatTrade } from '../dist/marketData.js';
import { byToken, collectTokenIds, requireResolved, resolutionEnvelope, resolveMarkets } from '../dist/resolve.js';
import { atMostOneIdentifier } from '../dist/schemas.js';
import { lastTradePricesInput } from '../dist/tools/getLastTradePrices.js';
import { marketHoldersInput } from '../dist/tools/getMarketHolders.js';
import { marketPricesInput } from '../dist/tools/getMarketPrices.js';
import { marketSpreadInput } from '../dist/tools/getMarketSpread.js';
import { openInterestInput } from '../dist/tools/getOpenInterest.js';
import { orderBookInput } from '../dist/tools/getOrderBook.js';
import { publicTradesInput } from '../dist/tools/getPublicTrades.js';
import { searchEventsInput } from '../dist/tools/searchEvents.js';
import { makeError, makeEvent, makeHolder, makeMarket, makeOrderBook, makeTrade } from './fixtures.mjs';

// --- order book ---------------------------------------------------------------------------------

test('formatOrderBook sorts both sides best price first and accumulates size', () => {
  const view = formatOrderBook(makeOrderBook(), 10);
  assert.deepEqual(view.bids.map((l) => l.price), [0.61, 0.6, 0.58]);
  assert.deepEqual(view.asks.map((l) => l.price), [0.63, 0.64, 0.66]);
  assert.deepEqual(view.bids.map((l) => l.cumulativeSize), [50, 150.5, 450.5]);
  assert.deepEqual(view.asks.map((l) => l.cumulativeSize), [25.25, 85.25, 125.25]);
  assert.equal(view.truncated, false);
});

test('formatOrderBook summary: best bid/ask, midpoint, spread and totals', () => {
  const { summary } = formatOrderBook(makeOrderBook(), 10);
  assert.equal(summary.bestBid, 0.61);
  assert.equal(summary.bestAsk, 0.63);
  assert.equal(summary.midpoint, 0.62);
  assert.equal(summary.spread, 0.02, 'no floating point noise');
  assert.equal(summary.bidLevels, 3);
  assert.equal(summary.askLevels, 3);
  assert.equal(summary.bidSizeTotal, 450.5);
  assert.equal(summary.askSizeTotal, 125.25);
});

test('formatOrderBook trims to depth but keeps whole-book totals, and flags truncation', () => {
  const view = formatOrderBook(makeOrderBook(), 1);
  assert.equal(view.bids.length, 1);
  assert.equal(view.asks.length, 1);
  assert.equal(view.truncated, true);
  assert.equal(view.summary.bidLevels, 3);
  assert.equal(view.summary.bidSizeTotal, 450.5);
});

test('formatOrderBook handles an empty side without inventing a spread', () => {
  const view = formatOrderBook(makeOrderBook({ asks: [] }), 10);
  assert.equal(view.summary.bestAsk, null);
  assert.equal(view.summary.midpoint, null);
  assert.equal(view.summary.spread, null);
  assert.deepEqual(view.asks, []);
  assert.equal(view.truncated, false);
});

test('formatOrderBook metadata: ISO time, tick size, min order size and last trade', () => {
  const { book } = formatOrderBook(makeOrderBook(), 5);
  assert.equal(book.timestamp, new Date(1_796_132_548_963).toISOString());
  assert.equal(book.tickSize, 0.01);
  assert.equal(book.minOrderSize, 5);
  assert.equal(book.lastTradePrice, 0.62);
  assert.equal(book.negRisk, false);
  assert.equal(formatOrderBook(makeOrderBook({ timestamp: null }), 5).book.timestamp, null);
});

// --- trades and holders -------------------------------------------------------------------------

test('formatTrade: numbers, ISO time, value in USDC, and only public trader fields', () => {
  const view = formatTrade(makeTrade());
  assert.equal(view.price, 0.62);
  assert.equal(view.shares, 10);
  assert.equal(view.valueUsdc, 6.2);
  assert.equal(view.time, new Date(1_796_132_545_000).toISOString());
  assert.equal(view.side, 'BUY');
  assert.equal(view.outcome, 'Yes');
  assert.deepEqual(view.trader, { wallet: '0x7e9d23b88b720aee471f7c69180f84ae22c7e7b4', name: null, pseudonym: 'Kind-Supreme-Pot' });
  assert.deepEqual(view.market, { title: 'Will it rain tomorrow?', slug: 'will-it-rain', eventSlug: 'weather-event' });
  assert.equal(JSON.stringify(view).includes('bio'), false, 'bio is not exposed');
  assert.equal(JSON.stringify(view).includes('profileImage'), false, 'profile images are not exposed');
});

test('formatTrade tolerates missing optional fields', () => {
  const view = formatTrade(makeTrade({ title: undefined, slug: undefined, eventSlug: undefined, outcome: undefined, outcomeIndex: undefined }));
  assert.deepEqual(view.market, { title: null, slug: null, eventSlug: null });
  assert.equal(view.outcome, null);
  assert.equal(view.outcomeIndex, null);
});

test('formatHolder: PnL fields appear only when requested', () => {
  const plain = formatHolder(makeHolder(), false);
  assert.deepEqual(Object.keys(plain), ['wallet', 'shares', 'name', 'pseudonym', 'verified']);
  assert.equal(plain.shares, 399442.13);
  const withPnl = formatHolder(makeHolder(), true);
  assert.equal(withPnl.avgPrice, 0.41);
  assert.equal(withPnl.currentValueUsdc, 2000);
  assert.equal(withPnl.totalPnlUsdc, 1000);
  assert.equal(JSON.stringify(withPnl).includes('bio'), false);
});

// --- events -------------------------------------------------------------------------------------

test('formatSearchEvent lists the busiest markets first and caps them', () => {
  const view = formatSearchEvent(makeEvent(4), 2);
  assert.deepEqual(view.markets.map((m) => m.id), ['103', '102']);
  assert.equal(view.marketsTruncated, true);
  assert.equal(view.marketCount, 4);
  assert.equal(view.markets[0].impliedProbabilityYes, 0.62);
  assert.equal(view.openInterest, 1234.5);
  assert.equal(view.endDate, '2026-12-31T00:00:00Z');
  assert.deepEqual(view.tags, [{ id: '5', slug: 'politics', label: 'Politics' }]);
});

test('formatSearchEvent with maxMarkets 0 leaves the market list out', () => {
  const view = formatSearchEvent(makeEvent(3), 0);
  assert.equal('markets' in view, false);
  assert.equal(view.marketCount, 3);
});

// --- resolver -----------------------------------------------------------------------------------

function fakeClient(table) {
  return {
    async fetchMarket(request) {
      const key = request.id ?? request.slug ?? request.url;
      const hit = table[key];
      if (hit instanceof Error) throw hit;
      if (!hit) throw makeError(RequestRejectedError, { message: `Market ${key} not found` });
      return hit;
    },
  };
}

test('resolveMarkets: resolves, de-duplicates by market identity and reports failures', async () => {
  const rain = makeMarket({ id: '101', slug: 'will-it-rain' });
  const snow = makeMarket({ id: '202', slug: 'will-it-snow', conditionId: '0xdef', outcomes: { yes: { label: 'Yes', tokenId: '333', price: '0.1' }, no: { label: 'No', tokenId: null, price: '0.9' } } });
  const client = fakeClient({ 'will-it-rain': rain, 101: rain, 'will-it-snow': snow });
  const result = await resolveMarkets(client, ['will-it-rain', '101', 'will-it-snow', 'will-it-snow', 'gone']);

  assert.deepEqual(result.resolved.map((r) => r.summary.id), ['101', '202']);
  assert.equal(result.requested, 4, 'distinct input strings');
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0].requested, 'gone');
  assert.equal(result.failed[0].error.code, 'not_found');
  assert.equal(result.duplicatesRemoved, 2, 'one repeated string and one slug/id pair');
  assert.deepEqual(resolutionEnvelope(result), { requested: 4, succeeded: 2, failedCount: 1, duplicatesRemoved: 2 });
  assert.deepEqual(result.resolved[1].outcomes, [
    { outcome: 'yes', label: 'Yes', tokenId: '333' },
    { outcome: 'no', label: 'No', tokenId: null },
  ]);
  assert.doesNotThrow(() => requireResolved(result));
});

test('resolveMarkets: collectTokenIds skips missing tokens and repeats', async () => {
  const a = makeMarket({ id: '1' });
  const b = makeMarket({ id: '2', outcomes: { yes: { label: 'Yes', tokenId: '111', price: '0.5' }, no: { label: 'No', tokenId: null, price: '0.5' } } });
  const result = await resolveMarkets(fakeClient({ a, b }), ['a', 'b']);
  assert.deepEqual(collectTokenIds(result.resolved), ['111', '222']);
});

test('requireResolved rethrows the first error when nothing resolved, keeping its error code', async () => {
  const result = await resolveMarkets(fakeClient({}), ['nope']);
  assert.throws(() => requireResolved(result), RequestRejectedError);
});

test('byToken reads SDK results keyed by token ID and tolerates absence', () => {
  assert.equal(byToken({ 111: '0.5' }, '111'), '0.5');
  assert.equal(byToken({ 111: '0.5' }, '222'), undefined);
  assert.equal(byToken({ 111: '0.5' }, null), undefined);
  assert.equal(byToken(undefined, '111'), undefined);
});

// --- input schemas ------------------------------------------------------------------------------

test('get_order_book input: one identifier, outcome and depth defaults and ranges', () => {
  assert.deepEqual(orderBookInput.parse({ slug: 's' }), { slug: 's', outcome: 'yes', depth: 10 });
  assert.equal(orderBookInput.parse({ id: '1', outcome: 'no', depth: 100 }).depth, 100);
  assert.equal(orderBookInput.safeParse({}).success, false);
  assert.equal(orderBookInput.safeParse({ id: '1', slug: 's' }).success, false);
  assert.equal(orderBookInput.safeParse({ id: '1', depth: 0 }).success, false);
  assert.equal(orderBookInput.safeParse({ id: '1', depth: 101 }).success, false);
  assert.equal(orderBookInput.safeParse({ id: '1', outcome: 'maybe' }).success, false);
});

test('get_market_prices, get_market_spread, get_last_trade_prices input: 1 to 10 markets', () => {
  for (const schema of [marketPricesInput, marketSpreadInput, lastTradePricesInput]) {
    const list = (n) => Array.from({ length: n }, (_, i) => `m${i}`);
    assert.equal(schema.safeParse({}).success, false, 'markets is required');
    assert.equal(schema.safeParse({ markets: [] }).success, false);
    assert.equal(schema.safeParse({ markets: list(1) }).success, true);
    assert.equal(schema.safeParse({ markets: list(10) }).success, true);
    assert.equal(schema.safeParse({ markets: list(11) }).success, false);
    assert.equal(schema.safeParse({ markets: ['a', '  '] }).success, false);
    assert.deepEqual(schema.parse({ markets: [' a '] }), { markets: ['a'] });
  }
});

test('get_open_interest input: markets are optional, but never empty', () => {
  assert.deepEqual(openInterestInput.parse({}), {});
  assert.deepEqual(openInterestInput.parse({ markets: ['a'] }), { markets: ['a'] });
  assert.equal(openInterestInput.safeParse({ markets: [] }).success, false);
  assert.equal(openInterestInput.safeParse({ markets: Array.from({ length: 11 }, (_, i) => `m${i}`) }).success, false);
});

test('get_market_holders input: one identifier, limit, minShares, includePnl and cursor', () => {
  assert.deepEqual(marketHoldersInput.parse({ id: '1' }), { id: '1', limit: 10, includePnl: false });
  assert.equal(marketHoldersInput.safeParse({}).success, false);
  assert.equal(marketHoldersInput.safeParse({ id: '1', slug: 's' }).success, false);
  assert.equal(marketHoldersInput.safeParse({ id: '1', limit: 0 }).success, false);
  assert.equal(marketHoldersInput.safeParse({ id: '1', limit: 51 }).success, false);
  assert.equal(marketHoldersInput.safeParse({ id: '1', minShares: -1 }).success, false);
  assert.equal(marketHoldersInput.safeParse({ id: '1', minShares: 100, includePnl: true }).success, true);
  assert.equal(marketHoldersInput.safeParse({ id: '1', cursor: '' }).success, false);
});

test('get_public_trades input: market is optional, but id and slug are not both allowed', () => {
  assert.deepEqual(publicTradesInput.parse({}), { limit: 20 });
  assert.deepEqual(publicTradesInput.parse({ slug: 's', side: 'sell', minTradeUsdc: 50, limit: 100 }), { slug: 's', side: 'sell', minTradeUsdc: 50, limit: 100 });
  assert.equal(publicTradesInput.safeParse({ id: '1', slug: 's' }).success, false);
  assert.equal(publicTradesInput.safeParse({ limit: 0 }).success, false);
  assert.equal(publicTradesInput.safeParse({ limit: 101 }).success, false);
  assert.equal(publicTradesInput.safeParse({ side: 'hold' }).success, false);
  assert.equal(publicTradesInput.safeParse({ minTradeUsdc: -5 }).success, false);
});

test('get_public_trades input has no wallet filter', () => {
  assert.equal(Object.keys(publicTradesInput.shape).some((k) => /user|wallet|address/i.test(k)), false);
});

test('search_events input: defaults, trimming and ranges', () => {
  assert.deepEqual(searchEventsInput.parse({ query: '  fed ' }), { query: 'fed', limit: 10, includeClosed: false, maxMarketsPerEvent: 5 });
  assert.equal(searchEventsInput.safeParse({}).success, false);
  assert.equal(searchEventsInput.safeParse({ query: ' ' }).success, false);
  assert.equal(searchEventsInput.safeParse({ query: 'x'.repeat(201) }).success, false);
  assert.equal(searchEventsInput.safeParse({ query: 'a', limit: 25 }).success, true);
  assert.equal(searchEventsInput.safeParse({ query: 'a', limit: 26 }).success, false);
  assert.equal(searchEventsInput.safeParse({ query: 'a', maxMarketsPerEvent: 0 }).success, true);
  assert.equal(searchEventsInput.safeParse({ query: 'a', maxMarketsPerEvent: 21 }).success, false);
  assert.equal(searchEventsInput.safeParse({ query: 'a', cursor: '' }).success, false);
});

test('atMostOneIdentifier allows none or one, rejects both', () => {
  const issues = [];
  const ctx = { addIssue: (i) => issues.push(i) };
  atMostOneIdentifier({}, ctx);
  atMostOneIdentifier({ id: '1' }, ctx);
  atMostOneIdentifier({ slug: 's' }, ctx);
  assert.equal(issues.length, 0);
  atMostOneIdentifier({ id: '1', slug: 's' }, ctx);
  assert.equal(issues.length, 1);
});
