import type { Event, Market } from '@polymarket/client';
import { ToolInputError } from './errors.js';

/**
 * Safe pagination for `search_markets`.
 *
 * Polymarket pages by EVENT, but the tool limits by MARKET, and one event can hold many
 * markets. When an event page holds more markets than the remaining limit, the SDK cursor
 * alone would skip the leftovers. We instead return a composite cursor that points at the
 * SAME event page plus the number of its markets already consumed, so nothing is skipped.
 */

export interface SearchPage {
  events: Event[];
  hasMore: boolean;
  nextCursor?: string | undefined;
}

export type FetchSearchPage = (cursor: string | undefined) => Promise<SearchPage>;

export interface SearchEntry {
  market: Market;
  event: Event;
}

export interface CollectOptions {
  query: string;
  limit: number;
  includeClosed: boolean;
  cursor?: string | undefined;
  /** Upper bound on SDK page fetches per call. */
  maxPages?: number;
}

export interface CollectResult {
  entries: SearchEntry[];
  /** True when more markets remain on the event page we stopped inside (continue with `nextCursor`). */
  truncated: boolean;
  hasMore: boolean;
  nextCursor: string | null;
}

const COMPOSITE_PREFIX = 'odds1.';

interface CursorState {
  /** SDK cursor of the event page to (re)start from; undefined = first page. */
  page: string | undefined;
  /** Markets of that page already returned. */
  skip: number;
}

interface Composite {
  q: string;
  c?: string;
  s: number;
}

/** Plain SDK cursor when nothing on the page was consumed, otherwise a composite cursor. */
export function encodeCursor(query: string, page: string | undefined, skip: number): string | null {
  if (skip <= 0) return page ?? null;
  const payload: Composite = { q: query, s: skip, ...(page !== undefined ? { c: page } : {}) };
  return COMPOSITE_PREFIX + Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(query: string, cursor: string | undefined): CursorState {
  if (cursor === undefined) return { page: undefined, skip: 0 };
  if (!cursor.startsWith(COMPOSITE_PREFIX)) return { page: cursor, skip: 0 };
  try {
    const parsed = JSON.parse(Buffer.from(cursor.slice(COMPOSITE_PREFIX.length), 'base64url').toString('utf8')) as Partial<Composite>;
    if (typeof parsed.q !== 'string' || !Number.isInteger(parsed.s) || (parsed.s as number) < 0) throw new Error('shape');
    if (parsed.q !== query) {
      throw new ToolInputError('This cursor belongs to a different query. Use the cursor only with the query that produced it.');
    }
    return { page: typeof parsed.c === 'string' ? parsed.c : undefined, skip: parsed.s as number };
  } catch (error) {
    if (error instanceof ToolInputError) throw error;
    throw new ToolInputError('Invalid cursor. Use the `nextCursor` value from a previous search_markets result.');
  }
}

/** Deterministic per-page list: closed markets filtered out (unless requested), duplicates removed. */
function pageEntries(events: Event[], includeClosed: boolean): SearchEntry[] {
  const seen = new Set<string>();
  const entries: SearchEntry[] = [];
  for (const event of events) {
    for (const market of event.markets) {
      const id = String(market.id);
      if (seen.has(id)) continue;
      seen.add(id);
      if (!includeClosed && market.state.closed === true) continue;
      entries.push({ market, event });
    }
  }
  return entries;
}

export async function collectSearchMarkets(fetchPage: FetchSearchPage, options: CollectOptions): Promise<CollectResult> {
  const { query, limit, includeClosed, maxPages = 5 } = options;
  const start = decodeCursor(query, options.cursor);

  const entries: SearchEntry[] = [];
  const returnedIds = new Set<string>();
  let pageCursor = start.page;
  let pos = start.skip;

  for (let fetched = 1; ; fetched++) {
    const page = await fetchPage(pageCursor);
    const list = pageEntries(page.events, includeClosed);

    for (; pos < list.length; pos++) {
      const entry = list[pos] as SearchEntry;
      const id = String(entry.market.id);
      if (returnedIds.has(id)) continue; // same market already returned from an earlier page in this call

      if (entries.length >= limit) {
        // Limit reached with unreturned markets left on THIS page: resume inside it.
        const hasUnreturned = list.slice(pos).some((e) => !returnedIds.has(String(e.market.id)));
        if (hasUnreturned) {
          return { entries, truncated: true, hasMore: true, nextCursor: encodeCursor(query, pageCursor, pos) };
        }
        pos = list.length;
        break;
      }
      entries.push(entry);
      returnedIds.add(id);
    }

    // This page is fully consumed.
    const next = page.hasMore ? (page.nextCursor ?? null) : null;
    if (entries.length >= limit || next === null || fetched >= maxPages) {
      return { entries, truncated: false, hasMore: next !== null, nextCursor: next };
    }
    pageCursor = next;
    pos = 0;
  }
}
