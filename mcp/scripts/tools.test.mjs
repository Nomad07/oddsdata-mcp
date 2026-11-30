// Unit tests for tool input schemas, market references and compare_markets de-duplication (offline).
// Usage: bun run build && node --test scripts/tools.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RequestRejectedError, UnexpectedResponseError } from '@polymarket/client';
import { buildComparison, uniqueRefs } from '../dist/comparison.js';
import { ToolInputError } from '../dist/errors.js';
import { parseMarketRef, toFetchRequest } from '../dist/schemas.js';
import { compareMarketsInput } from '../dist/tools/compareMarkets.js';
import { getMarketInput } from '../dist/tools/getMarket.js';
import { trendingMarketsInput } from '../dist/tools/getTrendingMarkets.js';
import { searchMarketsInput } from '../dist/tools/searchMarkets.js';
import { makeError, makeMarket } from './fixtures.mjs';

const ok = (market) => ({ status: 'fulfilled', value: market });
const rejected = (reason) => ({ status: 'rejected', reason });

// --- market references -------------------------------------------------------------------------

test('parseMarketRef: numeric strings are IDs, URLs are URLs, everything else is a slug', () => {
  assert.deepEqual(parseMarketRef('12345'), { id: '12345' });
  assert.deepEqual(parseMarketRef('  12345  '), { id: '12345' });
  assert.deepEqual(parseMarketRef('will-it-rain'), { slug: 'will-it-rain' });
  assert.deepEqual(parseMarketRef('2026-election'), { slug: '2026-election' }, 'digits plus text stays a slug');
  assert.deepEqual(parseMarketRef('https://polymarket.com/event/x'), { url: 'https://polymarket.com/event/x' });
});

test('toFetchRequest: id or slug, never neither', () => {
  assert.deepEqual(toFetchRequest({ id: '5' }), { id: '5' });
  assert.deepEqual(toFetchRequest({ slug: 's' }), { slug: 's' });
  assert.throws(() => toFetchRequest({}), ToolInputError);
});

// --- input schemas -----------------------------------------------------------------------------

test('search_markets input: defaults, trimming and ranges', () => {
  assert.deepEqual(searchMarketsInput.parse({ query: '  bitcoin ' }), { query: 'bitcoin', limit: 10, includeClosed: false });
  assert.equal(searchMarketsInput.safeParse({}).success, false, 'query is required');
  assert.equal(searchMarketsInput.safeParse({ query: '   ' }).success, false);
  assert.equal(searchMarketsInput.safeParse({ query: 'x'.repeat(200) }).success, true);
  assert.equal(searchMarketsInput.safeParse({ query: 'x'.repeat(201) }).success, false);
  assert.equal(searchMarketsInput.safeParse({ query: 'a', limit: 0 }).success, false);
  assert.equal(searchMarketsInput.safeParse({ query: 'a', limit: 50 }).success, true);
  assert.equal(searchMarketsInput.safeParse({ query: 'a', limit: 51 }).success, false);
  assert.equal(searchMarketsInput.safeParse({ query: 'a', cursor: '' }).success, false);
});

test('get_market input: exactly one of id / slug', () => {
  assert.equal(getMarketInput.safeParse({ id: '1' }).success, true);
  assert.equal(getMarketInput.safeParse({ slug: 's' }).success, true);
  assert.equal(getMarketInput.safeParse({ id: '1', slug: 's' }).success, false);
  assert.equal(getMarketInput.safeParse({}).success, false);
});

test('get_trending_markets input: limit 1-50 default 10, optional non-empty tag', () => {
  assert.deepEqual(trendingMarketsInput.parse({}), { limit: 10 });
  assert.deepEqual(trendingMarketsInput.parse({ tag: ' politics ', limit: 5 }), { tag: 'politics', limit: 5 });
  assert.equal(trendingMarketsInput.safeParse({ limit: 0 }).success, false);
  assert.equal(trendingMarketsInput.safeParse({ limit: 51 }).success, false);
  assert.equal(trendingMarketsInput.safeParse({ tag: '  ' }).success, false);
});

test('compare_markets input: 2 to 10 non-empty entries', () => {
  const list = (n) => Array.from({ length: n }, (_, i) => `m${i}`);
  assert.equal(compareMarketsInput.safeParse({ markets: list(1) }).success, false);
  assert.equal(compareMarketsInput.safeParse({ markets: list(2) }).success, true);
  assert.equal(compareMarketsInput.safeParse({ markets: list(10) }).success, true);
  assert.equal(compareMarketsInput.safeParse({ markets: list(11) }).success, false);
  assert.equal(compareMarketsInput.safeParse({ markets: ['a', ' '] }).success, false);
  assert.deepEqual(compareMarketsInput.parse({ markets: [' a ', 'b'] }), { markets: ['a', 'b'] });
});

// --- compare_markets de-duplication ------------------------------------------------------------

test('uniqueRefs removes identical strings and keeps the first occurrence in order', () => {
  assert.deepEqual(uniqueRefs(['b', 'a', 'b', 'c', 'a']), ['b', 'a', 'c']);
});

test('REGRESSION: the same market given by slug and by numeric ID is included once', () => {
  const rain = makeMarket({ id: '101', slug: 'will-it-rain' });
  const snow = makeMarket({ id: '202', slug: 'will-it-snow', question: 'Will it snow?' });
  // Inputs: slug of rain, numeric id of rain, slug of snow. All three strings are distinct.
  const refs = ['will-it-rain', '101', 'will-it-snow'];
  const result = buildComparison(refs, [ok(rain), ok(rain), ok(snow)], refs.length);

  assert.deepEqual(result.markets.map((m) => m.id), ['101', '202']);
  assert.equal(result.markets[0].requested, 'will-it-rain', 'the first input that resolved is kept');
  assert.equal(result.succeeded, 2);
  assert.equal(result.failedCount, 0);
  assert.equal(result.duplicatesRemoved, 1);
  assert.deepEqual(result.duplicates, [{ requested: '101', duplicateOf: 'will-it-rain' }]);
  assert.equal(result.requested, 3);
});

test('a URL and a slug resolving to the same market are also de-duplicated', () => {
  const rain = makeMarket();
  const other = makeMarket({ id: '9' });
  const refs = ['https://polymarket.com/event/will-it-rain', 'will-it-rain', '9'];
  const result = buildComparison(refs, [ok(rain), ok(rain), ok(other)], refs.length);
  assert.deepEqual(result.markets.map((m) => m.id), ['101', '9']);
  assert.deepEqual(result.duplicates, [{ requested: 'will-it-rain', duplicateOf: 'https://polymarket.com/event/will-it-rain' }]);
});

test('identical input strings are counted as removed duplicates too', () => {
  const a = makeMarket({ id: '1' });
  const b = makeMarket({ id: '2' });
  // The tool de-duplicates strings first (['x','y','x'] -> ['x','y']) and passes the original count.
  const result = buildComparison(['x', 'y'], [ok(a), ok(b)], 3);
  assert.equal(result.duplicatesRemoved, 1);
  assert.equal('duplicates' in result, false, 'no resolved duplicates, so no duplicates list');
  assert.equal(result.requested, 2);
});

test('no duplicates: no duplicatesRemoved or duplicates fields', () => {
  const result = buildComparison(['a', 'b'], [ok(makeMarket({ id: '1' })), ok(makeMarket({ id: '2' }))], 2);
  assert.equal('duplicatesRemoved' in result, false);
  assert.equal('duplicates' in result, false);
});

test('two inputs that resolve to one market (and nothing failed) is an input error', () => {
  const rain = makeMarket();
  assert.throws(
    () => buildComparison(['will-it-rain', '101'], [ok(rain), ok(rain)], 2),
    (error) => error instanceof ToolInputError && /at least 2 different markets/.test(error.message),
  );
});

test('partial failures are reported without failing the comparison, and still de-duplicate', () => {
  const rain = makeMarket();
  const missing = makeError(RequestRejectedError, { message: 'slug not found (https://gamma-api.polymarket.com/x)' });
  const legacy = makeError(UnexpectedResponseError, { message: '- Expected binary market outcomes, received 3' });
  const refs = ['will-it-rain', '101', 'nope', '31023'];
  const result = buildComparison(refs, [ok(rain), ok(rain), rejected(missing), rejected(legacy)], refs.length);

  assert.equal(result.succeeded, 1, 'one distinct market');
  assert.equal(result.failedCount, 2);
  assert.deepEqual(result.failed.map((f) => [f.requested, f.error.code]), [
    ['nope', 'not_found'],
    ['31023', 'unsupported_market'],
  ]);
  assert.equal(result.duplicatesRemoved, 1);
  assert.deepEqual(result.markets.map((m) => m.id), ['101']);
});

test('when every lookup fails the result is still returned, not thrown', () => {
  const missing = makeError(RequestRejectedError, { message: 'id not found' });
  const result = buildComparison(['1', '2'], [rejected(missing), rejected(missing)], 2);
  assert.equal(result.succeeded, 0);
  assert.equal(result.failedCount, 2);
  assert.deepEqual(result.markets, []);
});

test('result order follows input order, and each market carries its requested string', () => {
  const refs = ['c', 'a', 'b'];
  const markets = ['3', '1', '2'].map((id) => ok(makeMarket({ id })));
  const result = buildComparison(refs, markets, 3);
  assert.deepEqual(result.markets.map((m) => [m.requested, m.id]), [['c', '3'], ['a', '1'], ['b', '2']]);
});
