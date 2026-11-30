import type { PaginationCursor } from '@polymarket/client';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { formatEvent, formatMarket } from '../format.js';
import { fail, ok } from '../result.js';
import { collectSearchMarkets } from '../searchPaging.js';

/** Fixed so a cursor always resumes the same event page, whatever `limit` the caller uses next. */
const EVENTS_PER_PAGE = 25;

export const searchMarketsInput = z.object({
  query: z.string().trim().min(1).max(200).describe('Free-text search query, e.g. "us election" or "bitcoin".'),
  limit: z.number().int().min(1).max(50).default(10).describe('Maximum number of markets to return (1-50).'),
  includeClosed: z.boolean().default(false).describe('Include closed/resolved markets. Default: open markets only.'),
  cursor: z
    .string()
    .min(1)
    .optional()
    .describe('Pagination cursor from a previous result (`nextCursor`). Use it only with the same query.'),
});

export function registerSearchMarkets(server: McpServer): void {
  server.registerTool(
    'search_markets',
    {
      title: 'Search prediction markets',
      description:
        'Search public Polymarket prediction markets by text. Returns matching markets (flattened from events) with outcomes, implied probabilities, volume, liquidity and status. Paginate with `nextCursor`: no markets are skipped between pages. Read-only.',
      inputSchema: searchMarketsInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ query, limit, includeClosed, cursor }) => {
      try {
        const client = getClient();
        const result = await collectSearchMarkets(
          async (pageCursor) => {
            const page = await client
              .search({
                q: query,
                pageSize: EVENTS_PER_PAGE,
                ...(pageCursor ? { cursor: pageCursor as PaginationCursor } : {}),
              })
              .firstPage();
            return { events: page.items.events, hasMore: page.hasMore, nextCursor: page.nextCursor };
          },
          { query, limit, includeClosed, cursor },
        );

        const markets = result.entries.map(({ market, event }) => ({ ...formatMarket(market), event: formatEvent(event) }));
        return ok({
          query,
          count: markets.length,
          markets,
          // true: the limit was reached part-way through a page of results. Nothing is lost:
          // `nextCursor` resumes at the first market not returned.
          truncated: result.truncated,
          hasMore: result.hasMore,
          nextCursor: result.nextCursor,
          ...(result.truncated
            ? { note: 'Result limit reached before the end of this page of results. Pass nextCursor to continue; no markets are skipped.' }
            : {}),
          ...(markets.length === 0 ? { note: 'No markets matched this query.' } : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'search_markets' });
      }
    },
  );
}
