import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { formatMarket } from '../format.js';
import { fail, ok } from '../result.js';
import { exactlyOneIdentifier, marketIdentifierShape, toFetchRequest } from '../schemas.js';

export const getMarketInput = z.object(marketIdentifierShape).superRefine(exactlyOneIdentifier);

export function registerGetMarket(server: McpServer): void {
  server.registerTool(
    'get_market',
    {
      title: 'Get a prediction market',
      description:
        'Fetch one Polymarket market by ID or slug (exactly one). Returns the question, description, outcomes with token IDs and prices, volume, liquidity, dates and status. Read-only.',
      inputSchema: getMarketInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const market = await getClient().fetchMarket(toFetchRequest(args));
        return ok({ market: formatMarket(market, { detail: true }) });
      } catch (error) {
        return fail(error, { tool: 'get_market', ...args });
      }
    },
  );
}
