import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { num } from '../format.js';
import { collectTokenIds, requireResolved, resolutionEnvelope, resolveMarkets } from '../resolve.js';
import { fail, ok } from '../result.js';
import { marketRefList } from '../schemas.js';

export const lastTradePricesInput = z.object({ markets: marketRefList(1, 10) });

export function registerGetLastTradePrices(server: McpServer): void {
  server.registerTool(
    'get_last_trade_prices',
    {
      title: 'Get last trade prices',
      description:
        'Price and side (BUY or SELL) of the most recent trade in the yes and no outcome of 1-10 Polymarket markets. The price is null for an outcome that has never traded. Lookups that fail are listed under `failed` without failing the others. Read-only.',
      inputSchema: lastTradePricesInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ markets: refs }) => {
      try {
        const client = getClient();
        const resolution = await resolveMarkets(client, refs);
        requireResolved(resolution);

        const trades = await client.fetchLastTradePrices(collectTokenIds(resolution.resolved).map((assetId) => ({ assetId })));
        const byAsset = new Map(trades.map((t) => [String(t.assetId), t] as const));

        const markets = resolution.resolved.map((r) => ({
          requested: r.requested,
          market: r.summary,
          outcomes: r.outcomes.map((o) => {
            const trade = o.tokenId === null ? undefined : byAsset.get(o.tokenId);
            return { ...o, lastTradePrice: num(trade?.price), lastTradeSide: trade?.side ?? null };
          }),
        }));

        return ok({ ...resolutionEnvelope(resolution), markets, failed: resolution.failed });
      } catch (error) {
        return fail(error, { tool: 'get_last_trade_prices' });
      }
    },
  );
}
