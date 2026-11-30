import { PriceHistoryInterval, type PriceHistoryPoint } from '@polymarket/client';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { getClient } from '../client.js';
import { ToolInputError } from '../errors.js';
import { num } from '../format.js';
import { fail, ok } from '../result.js';
import { exactlyOneIdentifier, marketIdentifierShape, toFetchRequest } from '../schemas.js';

/** Tool interval names -> SDK enum. Note `1m` means one MONTH (Polymarket's own naming). */
export const INTERVALS = {
  '1h': PriceHistoryInterval.OneHour,
  '6h': PriceHistoryInterval.SixHours,
  '1d': PriceHistoryInterval.OneDay,
  '1w': PriceHistoryInterval.OneWeek,
  '1m': PriceHistoryInterval.OneMonth,
  max: PriceHistoryInterval.Max,
} as const;

type IntervalName = keyof typeof INTERVALS;

/** Minimum explicit bucket width documented by Polymarket for each interval. */
export const MIN_BUCKET_SECONDS: Record<IntervalName, number> = {
  '1h': 60,
  '6h': 60,
  '1d': 60,
  '1w': 300,
  '1m': 600,
  max: 600,
};

export const marketHistoryInput = z
  .object({
    ...marketIdentifierShape,
    outcome: z.enum(['yes', 'no']).default('yes').describe('Which outcome to chart.'),
    interval: z
      .enum(['1h', '6h', '1d', '1w', '1m', 'max'])
      .default('1d')
      .describe('Lookback window. Note: "1m" is one MONTH. "max" is the full life of the market.'),
    bucketSeconds: z
      .number()
      .int()
      .min(60)
      .max(86_400)
      .optional()
      .describe(
        'Optional bucket width in seconds (60-86400). Omit to let Polymarket choose. Minimum is 300 for "1w" and 600 for "1m"/"max". Fine buckets may be empty for old data.',
      ),
    maxPoints: z
      .number()
      .int()
      .min(2)
      .max(2000)
      .default(200)
      .describe('Maximum points returned. Longer series are evenly downsampled (first and last point are kept).'),
  })
  .superRefine(exactlyOneIdentifier)
  .superRefine((value, ctx) => {
    if (value.bucketSeconds !== undefined && value.bucketSeconds < MIN_BUCKET_SECONDS[value.interval]) {
      ctx.addIssue({
        code: 'custom',
        path: ['bucketSeconds'],
        message: `bucketSeconds must be at least ${MIN_BUCKET_SECONDS[value.interval]} for interval "${value.interval}".`,
      });
    }
  });

export function downsample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const out: T[] = [];
  const step = (items.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) {
    const item = items[Math.round(i * step)];
    if (item !== undefined) out.push(item);
  }
  return out;
}

export function toPointView(point: PriceHistoryPoint) {
  const ms = Number(point.timestamp);
  return {
    time: new Date(ms).toISOString(),
    timestampMs: ms,
    price: num(point.price),
    resolutionSeconds: point.resolutionSeconds,
  };
}

export type PointView = ReturnType<typeof toPointView>;

/** First/last/min/max/change over every point returned by Polymarket; null when there is no priced point. */
export function summarize(points: readonly PointView[]) {
  const prices = points.map((p) => p.price).filter((p): p is number => p !== null);
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || prices.length === 0) return null;
  return {
    firstPrice: first.price,
    lastPrice: last.price,
    change: first.price !== null && last.price !== null ? Number((last.price - first.price).toFixed(6)) : null,
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

export function registerGetMarketHistory(server: McpServer): void {
  server.registerTool(
    'get_market_history',
    {
      title: 'Get market price history',
      description:
        'Historical price (implied probability, 0-1) for the yes or no outcome of a Polymarket market, by ID or slug. Points are oldest first and may be unevenly spaced: read `resolutionSeconds` on each point. Read-only.',
      inputSchema: marketHistoryInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const client = getClient();
        const market = await client.fetchMarket(toFetchRequest(args));
        const chosen = market.outcomes[args.outcome];
        if (!chosen.tokenId) {
          throw new ToolInputError(
            `This market has no token ID for the "${args.outcome}" outcome, so no price history is available.`,
            'not_found',
          );
        }

        const paginator = client.listPriceHistory({
          assetId: chosen.tokenId,
          interval: INTERVALS[args.interval],
          ...(args.bucketSeconds !== undefined ? { bucketSeconds: args.bucketSeconds } : {}),
        });
        const page = await paginator.firstPage();
        const all = page.items.map(toPointView);

        return ok({
          market: { id: String(market.id), slug: market.slug ?? null, question: market.question ?? null },
          outcome: { outcome: args.outcome, label: chosen.label, tokenId: String(chosen.tokenId) },
          interval: args.interval,
          totalPoints: all.length,
          returnedPoints: Math.min(all.length, args.maxPoints),
          // More pages exist beyond the first (up to 10,000 points) of the series.
          seriesTruncated: page.hasMore,
          summary: summarize(all),
          points: downsample(all, args.maxPoints),
          ...(all.length === 0
            ? {
                note: 'Polymarket returned no history for this window. The market may be very new, or the requested resolution may not be available for this period. Try a longer interval or omit bucketSeconds.',
              }
            : {}),
        });
      } catch (error) {
        return fail(error, { tool: 'get_market_history', id: args.id, slug: args.slug });
      }
    },
  );
}
