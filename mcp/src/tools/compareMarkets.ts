import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { buildComparison, uniqueRefs } from '../comparison.js';
import { ToolInputError } from '../errors.js';
import { fail, ok } from '../result.js';
import { parseMarketRef } from '../schemas.js';

export const compareMarketsInput = z.object({
  markets: z
    .array(z.string().trim().min(1))
    .min(2)
    .max(10)
    .describe('2-10 market identifiers. Each is a market ID, a market slug, or a polymarket.com URL.'),
});

export function registerCompareMarkets(server: McpServer): void {
  server.registerTool(
    'compare_markets',
    {
      title: 'Compare prediction markets',
      description:
        'Fetch 2-10 Polymarket markets in parallel and return their facts side by side: question, outcomes, implied probabilities, 24h price change, volume, liquidity and status. Lookups that fail are listed under `failed` without failing the others. A market given more than once (for example by slug and by ID) is included once. Returns data only, no analysis. Read-only.',
      inputSchema: compareMarketsInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ markets: refs }) => {
      try {
        const unique = uniqueRefs(refs);
        if (unique.length < 2) {
          throw new ToolInputError('Provide at least 2 different markets to compare.');
        }

        const client = getClient();
        const settled = await Promise.allSettled(unique.map((ref) => client.fetchMarket(parseMarketRef(ref))));
        return ok(buildComparison(unique, settled, refs.length));
      } catch (error) {
        return fail(error, { tool: 'compare_markets' });
      }
    },
  );
}
