import type { PaginationCursor } from '@polymarket/client';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { formatSearchEvent } from '../marketData.js';
import { fail, ok } from '../result.js';

export const searchEventsInput = z.object({
  query: z.string().trim().min(1).max(200).describe('Free-text search query, e.g. "world cup" or "fed rate".'),
  limit: z.number().int().min(1).max(25).default(10).describe('Maximum number of events to return (1-25).'),
  includeClosed: z.boolean().default(false).describe('Include closed/resolved events. Default: open events only.'),
  maxMarketsPerEvent: z
    .number()
    .int()
    .min(0)
    .max(20)
    .default(5)
    .describe('Markets listed under each event, busiest first (0-20). 0 leaves the list out and returns the event summary only.'),
  cursor: z
    .string()
    .min(1)
    .optional()
    .describe('Pagination cursor from a previous result (`nextCursor`). Use it only with the same query and filters.'),
});

export function registerSearchEvents(server: McpServer): void {
  server.registerTool(
    'search_events',
    {
      title: 'Search prediction events',
      description:
        'Search public Polymarket events by text. An event groups related markets (for example every candidate in one election). Returns each event with its volume, liquidity, open interest, dates, tags and its busiest markets with implied probabilities. Use search_markets instead to get individual markets. Paginate with `nextCursor`. Read-only.',
      inputSchema: searchEventsInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ query, limit, includeClosed, maxMarketsPerEvent, cursor }) => {
      try {
        const page = await getClient()
          .search({
            q: query,
            pageSize: limit,
            // 'active' makes Polymarket return open events only, so pages stay full and the cursor stays exact.
            ...(includeClosed ? {} : { eventsStatus: 'active' }),
            ...(cursor ? { cursor: cursor as PaginationCursor } : {}),
          })
          .firstPage();

        const events = page.items.events.slice(0, limit).map((event) => formatSearchEvent(event, maxMarketsPerEvent));
        return ok({
          query,
          count: events.length,
          events,
          hasMore: page.hasMore,
          nextCursor: page.hasMore ? (page.nextCursor ?? null) : null,
          ...(events.length === 0 ? { note: 'No events matched this query.' } : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'search_events' });
      }
    },
  );
}
