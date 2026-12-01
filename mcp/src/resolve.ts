import type { Market, PublicClient } from '@polymarket/client';
import { uniqueRefs } from './comparison.js';
import { describeError, type ToolErrorInfo } from './errors.js';
import { parseMarketRef } from './schemas.js';

export type OutcomeName = 'yes' | 'no';

export interface MarketSummary {
  id: string;
  slug: string | null;
  question: string | null;
}

export interface OutcomeToken {
  outcome: OutcomeName;
  label: string;
  /** null when Polymarket reports no token for this outcome. */
  tokenId: string | null;
}

export interface ResolvedMarket {
  /** The input string that produced this market. */
  requested: string;
  market: Market;
  summary: MarketSummary;
  outcomes: OutcomeToken[];
}

export interface FailedLookup {
  requested: string;
  error: ToolErrorInfo;
}

export interface MarketResolution {
  /** Number of distinct input strings that were looked up. */
  requested: number;
  resolved: ResolvedMarket[];
  failed: FailedLookup[];
  /** Inputs left out because they repeated another input or resolved to a market already included. */
  duplicatesRemoved: number;
  /** The first underlying error, so a single failed lookup can surface with its own error code. */
  firstReason: unknown;
}

export function summarizeMarket(market: Market): MarketSummary {
  return { id: String(market.id), slug: market.slug ?? null, question: market.question ?? null };
}

export function outcomeTokens(market: Market): OutcomeToken[] {
  const { yes, no } = market.outcomes;
  return [
    { outcome: 'yes', label: yes.label, tokenId: yes.tokenId ? String(yes.tokenId) : null },
    { outcome: 'no', label: no.label, tokenId: no.tokenId ? String(no.tokenId) : null },
  ];
}

/**
 * Look up several market references (ID, slug or polymarket.com URL) in parallel with the official
 * SDK. Lookups that fail are reported without failing the others, and a market supplied more than
 * once (for example by slug and by ID) is included once.
 */
export async function resolveMarkets(client: PublicClient, inputs: readonly string[]): Promise<MarketResolution> {
  const refs = uniqueRefs(inputs);
  const settled = await Promise.allSettled(refs.map((ref) => client.fetchMarket(parseMarketRef(ref))));

  const resolved: ResolvedMarket[] = [];
  const failed: FailedLookup[] = [];
  const seen = new Set<string>();
  let firstReason: unknown;

  settled.forEach((result, i) => {
    const requested = refs[i] ?? '';
    if (result.status === 'rejected') {
      firstReason ??= result.reason;
      failed.push({ requested, error: describeError(result.reason) });
      return;
    }
    const id = String(result.value.id);
    if (seen.has(id)) return;
    seen.add(id);
    resolved.push({ requested, market: result.value, summary: summarizeMarket(result.value), outcomes: outcomeTokens(result.value) });
  });

  return {
    requested: refs.length,
    resolved,
    failed,
    duplicatesRemoved: inputs.length - resolved.length - failed.length,
    firstReason,
  };
}

/** When nothing resolved, rethrow the first underlying error so it carries its own stable error code. */
export function requireResolved(resolution: MarketResolution): void {
  if (resolution.resolved.length === 0 && resolution.failed.length > 0) throw resolution.firstReason;
}

/** The fields every multi-market result shares. */
export function resolutionEnvelope(resolution: MarketResolution) {
  return {
    requested: resolution.requested,
    succeeded: resolution.resolved.length,
    failedCount: resolution.failed.length,
    ...(resolution.duplicatesRemoved > 0 ? { duplicatesRemoved: resolution.duplicatesRemoved } : {}),
  };
}

/** Every distinct, non-null outcome token across the resolved markets. */
export function collectTokenIds(resolved: readonly ResolvedMarket[]): string[] {
  const ids: string[] = [];
  for (const r of resolved) for (const o of r.outcomes) if (o.tokenId !== null) ids.push(o.tokenId);
  return [...new Set(ids)];
}

/** Read a value from an SDK result keyed by token ID (the SDK uses branded keys). */
export function byToken<T>(record: unknown, tokenId: string | null): T | undefined {
  if (tokenId === null || record === null || typeof record !== 'object') return undefined;
  return (record as Record<string, T | undefined>)[tokenId];
}
