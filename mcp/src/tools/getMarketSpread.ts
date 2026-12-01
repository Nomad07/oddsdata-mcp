import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { num } from '../format.js';
import { byToken, collectTokenIds, requireResolved, resolutionEnvelope, resolveMarkets } from '../resolve.js';
import { fail, ok } from '../result.js';
import { marketRefList } from '../schemas.js';

export const marketSpreadInput = z.object({ markets: marketRefList(1, 10) });

export function registerGetMarketSpread(server: McpServer): void {
  server.registerTool(
    'get_market_spread',
    {
      title: 'Get market bid-ask spread',
      description:
        'Current bid-ask spread (best ask minus best bid, in price units 0-1) for the yes and no outcome of 1-10 Polymarket markets. A wide spread means a thin or uncertain market. Lookups that fail are listed under `failed` without failing the others. Read-only.',
      inputSchema: marketSpreadInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ markets: refs }) => {
      try {
        const client = getClient();
        const resolution = await resolveMarkets(client, refs);
        requireResolved(resolution);

        const spreads = await client.fetchSpreads(collectTokenIds(resolution.resolved).map((assetId) => ({ assetId })));

        const markets = resolution.resolved.map((r) => {
          const outcomes = r.outcomes.map((o) => ({ ...o, spread: num(byToken<string>(spreads, o.tokenId)) }));
          return {
            requested: r.requested,
            market: r.summary,
            spreadYes: outcomes.find((o) => o.outcome === 'yes')?.spread ?? null,
            outcomes,
          };
        });

        return ok({ ...resolutionEnvelope(resolution), markets, failed: resolution.failed });
      } catch (error) {
        return fail(error, { tool: 'get_market_spread' });
      }
    },
  );
}
