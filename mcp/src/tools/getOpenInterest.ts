import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { num } from '../format.js';
import { requireResolved, resolutionEnvelope, resolveMarkets } from '../resolve.js';
import { fail, ok } from '../result.js';
import { marketRefList } from '../schemas.js';

export const openInterestInput = z.object({
  markets: marketRefList(1, 10).optional().describe('Optional. Omit to get the global open interest across all of Polymarket instead.'),
});

export function registerGetOpenInterest(server: McpServer): void {
  server.registerTool(
    'get_open_interest',
    {
      title: 'Get open interest',
      description:
        'Open interest in USDC: the total value of positions currently held. Pass 1-10 markets (ID, slug or polymarket.com URL) for per-market figures, or omit `markets` for the global total across Polymarket. Lookups that fail are listed under `failed` without failing the others. Read-only.',
      inputSchema: openInterestInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async ({ markets: refs }) => {
      try {
        const client = getClient();

        if (refs === undefined) {
          const rows = await client.fetchOpenInterest();
          const global = rows.find((row) => row.conditionId === null);
          return ok({ scope: 'global', openInterestUsdc: num(global?.value) });
        }

        const resolution = await resolveMarkets(client, refs);
        requireResolved(resolution);

        const conditionIds = resolution.resolved.flatMap((r) => (r.market.conditionId ? [r.market.conditionId] : []));
        const rows = conditionIds.length > 0 ? await client.fetchOpenInterest({ conditionIds }) : [];
        const byCondition = new Map(rows.map((row) => [String(row.conditionId), row.value] as const));

        const markets = resolution.resolved.map((r) => ({
          requested: r.requested,
          market: r.summary,
          conditionId: r.market.conditionId ?? null,
          // null when Polymarket reports no figure for the market.
          openInterestUsdc: r.market.conditionId ? num(byCondition.get(String(r.market.conditionId))) : null,
        }));

        return ok({
          scope: 'markets',
          ...resolutionEnvelope(resolution),
          markets,
          failed: resolution.failed,
          ...(markets.some((m) => m.openInterestUsdc === null)
            ? { note: 'A null openInterestUsdc means Polymarket reported no open interest figure for that market.' }
            : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'get_open_interest' });
      }
    },
  );
}
