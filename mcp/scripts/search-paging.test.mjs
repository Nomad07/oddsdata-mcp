// Regression tests for search_markets pagination (offline, no network).
// Usage: bun run build && node --test scripts/search-paging.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectSearchMarkets, decodeCursor, encodeCursor } from '../dist/searchPaging.js';

const market = (id, closed = false) => ({ id: String(id), state: { closed } });
const event = (id, markets) => ({ id: String(id), markets });

/** Fake SDK: `pages[i]` is served for cursor `p<i>`; page i links to p(i+1). */
function fakeSearch(pages) {
  const calls = [];
  const fetchPage = async (cursor) => {
    calls.push(cursor);
    const index = cursor === undefined ? 0 : Number(cursor.slice(1));
    const events = pages[index] ?? [];
    const hasMore = index + 1 < pages.length;
    return { events, hasMore, nextCursor: hasMore ? `p${index + 1}` : undefined };
  };
  return { fetchPage, calls };
}

const ids = (result) => result.entries.map((e) => e.market.id);
const opts = (limit, extra = {}) => ({ query: 'q', limit, includeClosed: false, ...extra });

/** Follow nextCursor until exhausted; returns every market id in order. */
async function drain(pages, limit, extra = {}) {
  const { fetchPage } = fakeSearch(pages);
  const all = [];
  let cursor;
  for (let guard = 0; guard < 100; guard++) {
    const r = await collectSearchMarkets(fetchPage, opts(limit, { cursor, ...extra }));
    all.push(...ids(r));
    if (!r.hasMore) return all;
    assert.ok(r.nextCursor, 'hasMore must come with a nextCursor');
    cursor = r.nextCursor;
  }
  throw new Error('pagination did not terminate');
}

test('REGRESSION: event page with more markets than the remaining limit is not skipped', async () => {
  // Page 0: event A has 5 markets, event B has 3. Page 1: event C has 2.
  const pages = [[event('A', [1, 2, 3, 4, 5].map((n) => market(n))), event('B', [6, 7, 8].map((n) => market(n)))], [event('C', [9, 10].map((n) => market(n)))]];
  const { fetchPage } = fakeSearch(pages);

  const first = await collectSearchMarkets(fetchPage, opts(3));
  assert.deepEqual(ids(first), ['1', '2', '3']);
  assert.equal(first.truncated, true, 'cut inside a page must be flagged');
  assert.equal(first.hasMore, true);
  assert.notEqual(first.nextCursor, 'p1', 'must NOT jump to the next SDK page and skip markets 4-8');

  const second = await collectSearchMarkets(fetchPage, opts(3, { cursor: first.nextCursor }));
  assert.deepEqual(ids(second), ['4', '5', '6'], 'resumes exactly where the previous call stopped');
  assert.equal(second.truncated, true);

  const third = await collectSearchMarkets(fetchPage, opts(3, { cursor: second.nextCursor }));
  assert.deepEqual(ids(third), ['7', '8', '9'], 'finishes the page, then continues on the next one');

  const fourth = await collectSearchMarkets(fetchPage, opts(3, { cursor: third.nextCursor }));
  assert.deepEqual(ids(fourth), ['10']);
  assert.equal(fourth.hasMore, false);
  assert.equal(fourth.nextCursor, null);
});

test('limit reached exactly at the end of a page is not truncated and uses the plain SDK cursor', async () => {
  const pages = [[event('A', [1, 2, 3].map((n) => market(n)))], [event('B', [4].map((n) => market(n)))]];
  const r = await collectSearchMarkets(fakeSearch(pages).fetchPage, opts(3));
  assert.deepEqual(ids(r), ['1', '2', '3']);
  assert.equal(r.truncated, false);
  assert.equal(r.nextCursor, 'p1');
});

test('fills the limit across several SDK pages', async () => {
  const pages = [[event('A', [1, 2].map((n) => market(n)))], [event('B', [3, 4].map((n) => market(n)))], [event('C', [5].map((n) => market(n)))]];
  const { fetchPage, calls } = fakeSearch(pages);
  const r = await collectSearchMarkets(fetchPage, opts(4));
  assert.deepEqual(ids(r), ['1', '2', '3', '4']);
  assert.equal(calls.length, 2);
  assert.equal(r.nextCursor, 'p2');
});

test('closed markets are filtered deterministically and never cause a false truncation', async () => {
  const pages = [[event('A', [market(1), market(2), market(3, true), market(4, true)])]];
  const r = await collectSearchMarkets(fakeSearch(pages).fetchPage, opts(2));
  assert.deepEqual(ids(r), ['1', '2']);
  assert.equal(r.truncated, false, 'only closed markets remain, so nothing was cut off');
  assert.equal(r.hasMore, false);

  const withClosed = await collectSearchMarkets(fakeSearch(pages).fetchPage, opts(10, { includeClosed: true }));
  assert.deepEqual(ids(withClosed), ['1', '2', '3', '4']);
});

test('a market repeated across pages is returned once and nothing is lost', async () => {
  const pages = [[event('A', [1, 2, 3].map((n) => market(n)))], [event('B', [3, 4, 5].map((n) => market(n)))]];
  const all = await drain(pages, 2);
  assert.deepEqual(all.sort(), ['1', '2', '3', '4', '5']);
});

test('property: for every limit, paging returns every market exactly once, in order', async () => {
  const pages = [
    [event('A', [1, 2, 3, 4, 5, 6, 7].map((n) => market(n))), event('B', [8, 9].map((n) => market(n)))],
    [event('C', [10, 11, 12, 13].map((n) => market(n)))],
    [event('D', [14].map((n) => market(n)))],
  ];
  const expected = Array.from({ length: 14 }, (_, i) => String(i + 1));
  for (let limit = 1; limit <= 16; limit++) {
    assert.deepEqual(await drain(pages, limit), expected, `limit=${limit}`);
  }
});

test('composite cursor round-trips; skip 0 stays a plain SDK cursor', () => {
  assert.equal(encodeCursor('q', 'p3', 0), 'p3');
  assert.equal(encodeCursor('q', undefined, 0), null);
  const c = encodeCursor('bitcoin', 'p3', 4);
  assert.deepEqual(decodeCursor('bitcoin', c), { page: 'p3', skip: 4 });
  assert.deepEqual(decodeCursor('bitcoin', encodeCursor('bitcoin', undefined, 2)), { page: undefined, skip: 2 });
  assert.deepEqual(decodeCursor('bitcoin', 'p3'), { page: 'p3', skip: 0 });
});

test('cursor from another query or a corrupt cursor is rejected', async () => {
  const c = encodeCursor('bitcoin', 'p1', 2);
  const { fetchPage } = fakeSearch([[event('A', [market(1)])]]);
  await assert.rejects(collectSearchMarkets(fetchPage, opts(3, { query: 'election', cursor: c })), /different query/);
  await assert.rejects(collectSearchMarkets(fetchPage, opts(3, { cursor: 'odds1.not-valid' })), /Invalid cursor/);
});
