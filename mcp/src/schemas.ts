import type { PublicClient } from '@polymarket/client';
import * as z from 'zod/v4';
import { ToolInputError } from './errors.js';

export type FetchMarketRequest = Parameters<PublicClient['fetchMarket']>[0];

/** Fields shared by every tool that targets a single market. Exactly one is required. */
export const marketIdentifierShape = {
  id: z.string().trim().min(1).optional().describe('Polymarket market ID (numeric string). Provide this or `slug`, not both.'),
  slug: z.string().trim().min(1).optional().describe('Polymarket market slug. Provide this or `id`, not both.'),
};

export interface MarketIdentifier {
  id?: string | undefined;
  slug?: string | undefined;
}

/** Refinement: exactly one of `id` / `slug`. */
export function exactlyOneIdentifier(value: MarketIdentifier, ctx: z.core.$RefinementCtx): void {
  const provided = [value.id, value.slug].filter((v) => v !== undefined).length;
  if (provided !== 1) {
    ctx.addIssue({
      code: 'custom',
      message: 'Provide exactly one market identifier: either `id` or `slug`.',
    });
  }
}

export function toFetchRequest(identifier: MarketIdentifier): FetchMarketRequest {
  if (identifier.id !== undefined) return { id: identifier.id };
  if (identifier.slug !== undefined) return { slug: identifier.slug };
  throw new ToolInputError('Provide exactly one market identifier: either `id` or `slug`.');
}

/** For list inputs: a single string that may be a numeric ID, a slug, or a polymarket.com URL. */
export function parseMarketRef(ref: string): FetchMarketRequest {
  const value = ref.trim();
  if (/^https?:\/\//i.test(value)) return { url: value };
  if (/^\d+$/.test(value)) return { id: value };
  return { slug: value };
}
