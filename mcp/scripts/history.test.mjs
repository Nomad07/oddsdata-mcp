// Unit tests for the get_market_history rules: input validation, bucket floors, downsampling
// and summary (offline). Usage: bun run build && node --test scripts/history.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PriceHistoryInterval } from '@polymarket/client';
import {
  downsample,
  INTERVALS,
  marketHistoryInput,
  MIN_BUCKET_SECONDS,
  summarize,
  toPointView,
} from '../dist/tools/getMarketHistory.js';

const parse = (value) => marketHistoryInput.safeParse(value);
const issues = (result) => result.error.issues.map((i) => i.message).join(' | ');

test('defaults: outcome yes, interval 1d, maxPoints 200', () => {
  const result = parse({ slug: 'a-market' });
  assert.equal(result.success, true);
  assert.deepEqual(result.data, { slug: 'a-market', outcome: 'yes', interval: '1d', maxPoints: 200 });
});

test('exactly one of id / slug is required', () => {
  assert.equal(parse({ id: '1' }).success, true);
  assert.equal(parse({ slug: 's' }).success, true);
  const both = parse({ id: '1', slug: 's' });
  assert.equal(both.success, false);
  assert.match(issues(both), /exactly one market identifier/);
  assert.equal(parse({}).success, false);
  assert.equal(parse({ id: '   ' }).success, false, 'blank identifiers are rejected');
});

test('interval and outcome only accept the documented values', () => {
  for (const interval of ['1h', '6h', '1d', '1w', '1m', 'max']) {
    assert.equal(parse({ id: '1', interval }).success, true, interval);
  }
  for (const interval of ['1y', '5m', '1M', 'all', '']) {
    assert.equal(parse({ id: '1', interval }).success, false, interval);
  }
  assert.equal(parse({ id: '1', outcome: 'no' }).success, true);
  assert.equal(parse({ id: '1', outcome: 'maybe' }).success, false);
});

test('interval names map to the SDK enum ("1m" is one MONTH)', () => {
  assert.deepEqual(INTERVALS, {
    '1h': PriceHistoryInterval.OneHour,
    '6h': PriceHistoryInterval.SixHours,
    '1d': PriceHistoryInterval.OneDay,
    '1w': PriceHistoryInterval.OneWeek,
    '1m': PriceHistoryInterval.OneMonth,
    max: PriceHistoryInterval.Max,
  });
  assert.equal(String(PriceHistoryInterval.OneMonth), '1m');
});

test('bucket floors per interval: 60 for 1h/6h/1d, 300 for 1w, 600 for 1m and max', () => {
  assert.deepEqual(MIN_BUCKET_SECONDS, { '1h': 60, '6h': 60, '1d': 60, '1w': 300, '1m': 600, max: 600 });
});

test('bucketSeconds is accepted at the floor and rejected just below it, for every interval', () => {
  for (const [interval, floor] of Object.entries(MIN_BUCKET_SECONDS)) {
    assert.equal(parse({ id: '1', interval, bucketSeconds: floor }).success, true, `${interval} at ${floor}`);
    const below = parse({ id: '1', interval, bucketSeconds: floor - 1 });
    assert.equal(below.success, false, `${interval} at ${floor - 1}`);
    assert.match(issues(below), new RegExp(`at least ${floor} for interval "${interval}"`));
  }
});

test('bucketSeconds has absolute bounds 60..86400 and must be an integer', () => {
  assert.equal(parse({ id: '1', bucketSeconds: 86_400 }).success, true);
  assert.equal(parse({ id: '1', bucketSeconds: 86_401 }).success, false);
  assert.equal(parse({ id: '1', bucketSeconds: 59 }).success, false);
  assert.equal(parse({ id: '1', bucketSeconds: 120.5 }).success, false);
  assert.equal(parse({ id: '1', interval: 'max', bucketSeconds: 86_400 }).success, true);
});

test('maxPoints is an integer between 2 and 2000', () => {
  assert.equal(parse({ id: '1', maxPoints: 2 }).success, true);
  assert.equal(parse({ id: '1', maxPoints: 2000 }).success, true);
  assert.equal(parse({ id: '1', maxPoints: 1 }).success, false);
  assert.equal(parse({ id: '1', maxPoints: 2001 }).success, false);
  assert.equal(parse({ id: '1', maxPoints: 10.5 }).success, false);
});

test('downsample: series within the limit are returned unchanged', () => {
  const items = [1, 2, 3];
  assert.equal(downsample(items, 3), items);
  assert.equal(downsample(items, 10), items);
  assert.deepEqual(downsample([], 5), []);
});

test('downsample: keeps the first and last point, the requested count, order and no duplicates', () => {
  const items = Array.from({ length: 1000 }, (_, i) => i);
  for (const max of [2, 3, 7, 50, 200, 999]) {
    const out = downsample(items, max);
    assert.equal(out.length, max, `length for ${max}`);
    assert.equal(out[0], 0, `first for ${max}`);
    assert.equal(out[out.length - 1], 999, `last for ${max}`);
    assert.deepEqual([...out].sort((a, b) => a - b), out, `ascending for ${max}`);
    assert.equal(new Set(out).size, out.length, `unique for ${max}`);
  }
});

test('downsample: samples evenly', () => {
  assert.deepEqual(downsample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3), [0, 5, 10]);
});

test('toPointView: milliseconds become ISO time, decimal strings become numbers', () => {
  const view = toPointView({ timestamp: '1795119000000', price: '0.075', resolutionSeconds: 300 });
  assert.deepEqual(view, {
    time: new Date(1795119000000).toISOString(),
    timestampMs: 1795119000000,
    price: 0.075,
    resolutionSeconds: 300,
  });
  assert.equal(toPointView({ timestamp: 1000, price: '', resolutionSeconds: 0 }).price, null);
});

test('summarize: first, last, change, min and max over every point', () => {
  const points = [0.55, 0.7, 0.52, 0.535].map((price, i) => ({ time: '', timestampMs: i, price, resolutionSeconds: 300 }));
  assert.deepEqual(summarize(points), { firstPrice: 0.55, lastPrice: 0.535, change: -0.015, min: 0.52, max: 0.7 });
});

test('summarize: null for an empty series or when no point has a price; change null when an end is unpriced', () => {
  assert.equal(summarize([]), null);
  assert.equal(summarize([{ time: '', timestampMs: 0, price: null, resolutionSeconds: 0 }]), null);
  const mixed = [
    { time: '', timestampMs: 0, price: null, resolutionSeconds: 0 },
    { time: '', timestampMs: 1, price: 0.4, resolutionSeconds: 0 },
  ];
  assert.deepEqual(summarize(mixed), { firstPrice: null, lastPrice: 0.4, change: null, min: 0.4, max: 0.4 });
});
