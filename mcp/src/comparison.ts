import type { Market } from '@polymarket/client';
import { describeError, ToolInputError, type ToolErrorInfo } from './errors.js';
import { formatMarket, type MarketView } from './format.js';

export type ComparedMarket = MarketView & { requested: string };

export interface ComparisonResult {
  /** Number of distinct input strings that were looked up. */
  requested: number;
  /** Distinct markets fetched successfully. */
  succeeded: number;
  failedCount: number;
  /** Inputs left out because they repeated another input or resolved to a market already included. */
  duplicatesRemoved?: number;
  /** Inputs that resolved to a market already included (e.g. its slug and its numeric ID). */
  duplicates?: Array<{ requested: string; duplicateOf: string }>;
  markets: ComparedMarket[];
  failed: Array<{ requested: string; error: ToolErrorInfo }>;
}

/** Remove repeated input strings, keeping the first of each. */
export function uniqueRefs(refs: readonly string[]): string[] {
  return [...new Set(refs)];
}

/**
 * Assemble a comparison from the lookups of `refs` (already unique, in order).
 *
 * Duplicates are detected by the resolved market identity (its Polymarket market ID), so the same
 * market supplied once by slug and once by numeric ID or URL is included only once. This costs no
 * extra requests: every distinct input is fetched exactly once, as before.
 *
 * @param inputCount number of entries the caller originally supplied (before string de-duplication)
 */
export function buildComparison(
  refs: readonly string[],
  settled: ReadonlyArray<PromiseSettledResult<Market>>,
  inputCount: number,
): ComparisonResult {
  const markets: ComparedMarket[] = [];
  const failed: ComparisonResult['failed'] = [];
  const duplicates: NonNullable<ComparisonResult['duplicates']> = [];
  const firstSeen = new Map<string, string>();

  settled.forEach((result, i) => {
    const requested = refs[i] ?? '';
    if (result.status === 'rejected') {
      failed.push({ requested, error: describeError(result.reason) });
      return;
    }
    const identity = String(result.value.id);
    const original = firstSeen.get(identity);
    if (original !== undefined) {
      duplicates.push({ requested, duplicateOf: original });
      return;
    }
    firstSeen.set(identity, requested);
    markets.push({ requested, ...formatMarket(result.value) });
  });

  if (failed.length === 0 && markets.length < 2) {
    const [first, second] = [duplicates[0]?.duplicateOf, duplicates[0]?.requested];
    throw new ToolInputError(
      `Provide at least 2 different markets to compare. "${first ?? ''}" and "${second ?? ''}" resolve to the same market.`,
    );
  }

  const removed = inputCount - markets.length - failed.length;
  return {
    requested: refs.length,
    succeeded: markets.length,
    failedCount: failed.length,
    ...(removed > 0 ? { duplicatesRemoved: removed } : {}),
    ...(duplicates.length > 0 ? { duplicates } : {}),
    markets,
    failed,
  };
}
