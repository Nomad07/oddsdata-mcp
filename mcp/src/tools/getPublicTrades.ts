import { OrderSide, TradeFilterType, type PaginationCursor } from '@polymarket/client';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { ToolInputError } from '../errors.js';
import { formatTrade } from '../marketData.js';
import { summarizeMarket } from '../resolve.js';
import { fail, ok } from '../result.js';
import { atMostOneIdentifier, marketIdentifierShape, toFetchRequest } from '../schemas.js';

export const publicTradesInput = z
  .object({
    id: marketIdentifierShape.id.describe('Optional. Polymarket market ID. Omit both `id` and `slug` for the global recent-trades feed.'),
    slug: marketIdentifierShape.slug.describe('Optional. Polymarket market slug. Omit both `id` and `slug` for the global recent-trades feed.'),
    side: z.enum(['buy', 'sell']).optional().describe('Only trades on this side.'),
    minTradeUsdc: z.number().min(0).optional().describe('Only trades worth at least this many USDC (price x shares).'),
    limit: z.number().int().min(1).max(100).default(20).describe('Number of trades to return (1-100).'),
    cursor: z
      .string()
      .min(1)
      .optional()
      .describe('Pagination cursor from a previous result (`nextCursor`). Use it only with the same filters.'),
  })
  .superRefine(atMostOneIdentifier);

export function registerGetPublicTrades(server: McpServer): void {
  server.registerTool(
    'get_public_trades',
    {
      title: 'Get recent public trades',
      description:
        'Recent public trades, newest first: for one market (by ID or slug), or across all of Polymarket when no market is given. Each trade has time, side, outcome, price, shares, value in USDC and a public trader wallet and display name. Filter by side or minimum size. Paginate with `nextCursor`. Read-only.',
      inputSchema: publicTradesInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const client = getClient();

        let market: ReturnType<typeof summarizeMarket> | undefined;
        let conditionId: string | undefined;
        if (args.id !== undefined || args.slug !== undefined) {
          const found = await client.fetchMarket(toFetchRequest(args));
          if (!found.conditionId) {
            throw new ToolInputError('This market has no condition ID, so its trades are not available.', 'not_found');
          }
          market = summarizeMarket(found);
          conditionId = String(found.conditionId);
        }

        const page = await client
          .listTrades({
            pageSize: args.limit,
            ...(conditionId !== undefined ? { conditionId } : {}),
            ...(args.side !== undefined ? { side: args.side === 'buy' ? OrderSide.BUY : OrderSide.SELL } : {}),
            ...(args.minTradeUsdc !== undefined ? { filterType: TradeFilterType.Cash, filterAmount: args.minTradeUsdc } : {}),
            ...(args.cursor ? { cursor: args.cursor as PaginationCursor } : {}),
          })
          .firstPage();

        const trades = page.items.slice(0, args.limit).map(formatTrade);
        return ok({
          scope: market ? 'market' : 'global',
          ...(market ? { market } : {}),
          count: trades.length,
          trades,
          hasMore: page.hasMore,
          nextCursor: page.hasMore ? (page.nextCursor ?? null) : null,
          ...(trades.length === 0 ? { note: 'No trades matched.' } : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'get_public_trades', id: args.id, slug: args.slug });
      }
    },
  );
}
