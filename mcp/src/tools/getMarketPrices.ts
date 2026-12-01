import { OrderSide } from '@polymarket/client';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { num } from '../format.js';
import { byToken, collectTokenIds, requireResolved, resolutionEnvelope, resolveMarkets } from '../resolve.js';
import { fail, ok } from '../result.js';
import { marketRefList } from '../schemas.js';

export const marketPricesInput = z.object({ markets: marketRefList(1, 10) });

export function registerGetMarketPrices(server: McpServer): void {
  server.registerTool(
    'get_market_prices',
    {
      title: 'Get live market prices',
      description:
        'Live prices for 1-10 Polymarket markets: for the yes and no outcome of each, the midpoint, best bid and best ask (all 0-1), read from the order book rather than the cached market record. The yes midpoint is the implied probability. Lookups that fail are listed under `failed` without failing the others. Read-only.',
      inputSchema: marketPricesInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ markets: refs }) => {
      try {
        const client = getClient();
        const resolution = await resolveMarkets(client, refs);
        requireResolved(resolution);

        const tokenIds = collectTokenIds(resolution.resolved);
        const [midpoints, quotes] = await Promise.all([
          client.fetchMidpoints(tokenIds.map((assetId) => ({ assetId }))),
          // The SDK's BUY quote is the best bid and its SELL quote the best ask (the book side being quoted).
          client.fetchPrices(tokenIds.flatMap((assetId) => [{ assetId, side: OrderSide.BUY }, { assetId, side: OrderSide.SELL }])),
        ]);

        const markets = resolution.resolved.map((r) => {
          const outcomes = r.outcomes.map((o) => {
            const quote = byToken<Partial<Record<string, string>>>(quotes, o.tokenId);
            return {
              ...o,
              midpoint: num(byToken<string>(midpoints, o.tokenId)),
              bestBid: num(quote?.[OrderSide.BUY]),
              bestAsk: num(quote?.[OrderSide.SELL]),
            };
          });
          return {
            requested: r.requested,
            market: r.summary,
            impliedProbabilityYes: outcomes.find((o) => o.outcome === 'yes')?.midpoint ?? null,
            outcomes,
          };
        });

        return ok({ ...resolutionEnvelope(resolution), markets, failed: resolution.failed });
      } catch (error) {
        return fail(error, { tool: 'get_market_prices' });
      }
    },
  );
}
