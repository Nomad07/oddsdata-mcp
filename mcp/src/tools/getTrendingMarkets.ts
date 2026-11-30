import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { ToolInputError } from '../errors.js';
import { formatMarket } from '../format.js';
import { fail, ok } from '../result.js';

export const trendingMarketsInput = z.object({
  limit: z.number().int().min(1).max(50).default(10).describe('Number of markets to return (1-50).'),
  tag: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe('Optional category/tag filter: a Polymarket tag slug (e.g. "politics", "crypto", "sports") or numeric tag ID.'),
});

export function registerGetTrendingMarkets(server: McpServer): void {
  server.registerTool(
    'get_trending_markets',
    {
      title: 'Get trending prediction markets',
      description:
        'Currently open Polymarket markets ranked by 24-hour trading volume (highest first), optionally filtered by category/tag. Read-only.',
      inputSchema: trendingMarketsInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ limit, tag }) => {
      try {
        const client = getClient();

        let tagId: number | undefined;
        let tagInfo: { id: number; slug: string | null; label: string | null } | undefined;
        if (tag !== undefined) {
          const tagRecord = await client.fetchTag(/^\d+$/.test(tag) ? { id: tag } : { slug: tag.toLowerCase() });
          tagId = Number(tagRecord.id);
          if (!Number.isFinite(tagId)) {
            throw new ToolInputError(`Could not resolve tag "${tag}".`, 'not_found');
          }
          tagInfo = { id: tagId, slug: tagRecord.slug ?? null, label: tagRecord.label ?? null };
        }

        const page = await client
          .listMarkets({
            closed: false,
            order: 'volume24hr',
            ascending: false,
            pageSize: limit,
            ...(tagId !== undefined ? { tagId } : {}),
          })
          .firstPage();

        const markets = page.items.slice(0, limit).map((m, i) => ({ rank: i + 1, ...formatMarket(m) }));
        return ok({
          rankedBy: 'volume24hr (descending)',
          ...(tagInfo ? { tag: tagInfo } : {}),
          count: markets.length,
          markets,
          ...(markets.length === 0 ? { note: 'No open markets matched.' } : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'get_trending_markets', tag });
      }
    },
  );
}
