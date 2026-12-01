import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { ToolInputError } from '../errors.js';
import { formatOrderBook } from '../marketData.js';
import { outcomeTokens, summarizeMarket } from '../resolve.js';
import { fail, ok } from '../result.js';
import { exactlyOneIdentifier, marketIdentifierShape, toFetchRequest } from '../schemas.js';

export const orderBookInput = z
  .object({
    ...marketIdentifierShape,
    outcome: z.enum(['yes', 'no']).default('yes').describe('Which outcome token to read the order book for.'),
    depth: z.number().int().min(1).max(100).default(10).describe('Price levels returned per side (1-100). Totals always cover the whole book.'),
  })
  .superRefine(exactlyOneIdentifier);

export function registerGetOrderBook(server: McpServer): void {
  server.registerTool(
    'get_order_book',
    {
      title: 'Get a market order book',
      description:
        'Current public order book for the yes or no outcome of a Polymarket market, by ID or slug. Bids (highest first) and asks (lowest first) with price, size in shares and cumulative size, plus best bid, best ask, midpoint and spread. Prices are 0-1. Read-only.',
      inputSchema: orderBookInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const client = getClient();
        const market = await client.fetchMarket(toFetchRequest(args));
        const chosen = outcomeTokens(market).find((o) => o.outcome === args.outcome);
        if (!chosen?.tokenId) {
          throw new ToolInputError(`This market has no token ID for the "${args.outcome}" outcome, so no order book is available.`, 'not_found');
        }

        const book = await client.fetchOrderBook({ assetId: chosen.tokenId });
        return ok({
          market: summarizeMarket(market),
          outcome: chosen,
          depth: args.depth,
          ...formatOrderBook(book, args.depth),
        });
      } catch (error) {
        return fail(error, { tool: 'get_order_book', id: args.id, slug: args.slug });
      }
    },
  );
}
