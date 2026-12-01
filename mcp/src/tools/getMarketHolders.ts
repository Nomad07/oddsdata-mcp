import type { PaginationCursor } from '@polymarket/client';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { ToolInputError } from '../errors.js';
import { formatHolder } from '../marketData.js';
import { outcomeTokens, summarizeMarket } from '../resolve.js';
import { fail, ok } from '../result.js';
import { exactlyOneIdentifier, marketIdentifierShape, toFetchRequest } from '../schemas.js';

export const marketHoldersInput = z
  .object({
    ...marketIdentifierShape,
    limit: z.number().int().min(1).max(50).default(10).describe('Top holders returned per outcome (1-50).'),
    minShares: z.number().min(0).optional().describe('Only holders with at least this many shares.'),
    includePnl: z.boolean().default(false).describe('Include average entry price, current value and profit and loss per holder.'),
    cursor: z
      .string()
      .min(1)
      .optional()
      .describe('Pagination cursor from a previous result (`nextCursor`). Use it only with the same market and filters.'),
  })
  .superRefine(exactlyOneIdentifier);

export function registerGetMarketHolders(server: McpServer): void {
  server.registerTool(
    'get_market_holders',
    {
      title: 'Get top market holders',
      description:
        'Top holders of the yes and no outcome of a Polymarket market, by ID or slug, ordered by shares held (largest first). Each holder has a public wallet address, display name and share count; optionally entry price and profit and loss. Paginate with `nextCursor`. Public data only. Read-only.',
      inputSchema: marketHoldersInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const client = getClient();
        const market = await client.fetchMarket(toFetchRequest(args));
        if (!market.conditionId) {
          throw new ToolInputError('This market has no condition ID, so its holders are not available.', 'not_found');
        }

        const page = await client
          .listMarketHolders({
            conditionIds: [market.conditionId],
            pageSize: args.limit,
            includePnl: args.includePnl,
            ...(args.minShares !== undefined ? { minBalance: args.minShares } : {}),
            ...(args.cursor ? { cursor: args.cursor as PaginationCursor } : {}),
          })
          .firstPage();

        const byAsset = new Map(page.items.map((group) => [String(group.assetId), group.holders] as const));
        const outcomes = outcomeTokens(market).map((o) => {
          const holders = (o.tokenId === null ? undefined : byAsset.get(o.tokenId)) ?? [];
          return { ...o, holderCount: holders.length, holders: holders.map((h) => formatHolder(h, args.includePnl)) };
        });
        const total = outcomes.reduce((sum, o) => sum + o.holderCount, 0);

        return ok({
          market: summarizeMarket(market),
          conditionId: String(market.conditionId),
          limitPerOutcome: args.limit,
          outcomes,
          hasMore: page.hasMore,
          nextCursor: page.hasMore ? (page.nextCursor ?? null) : null,
          ...(total === 0 ? { note: 'Polymarket returned no holders for this market with these filters.' } : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'get_market_holders', id: args.id, slug: args.slug });
      }
    },
  );
}
