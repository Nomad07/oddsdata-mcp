import type { Event, Holder, OrderBook, Trade } from '@polymarket/client';
import { formatEvent, num } from './format.js';

/** Round away binary floating point noise (prices and sizes carry at most a few decimals). */
const round = (value: number, places = 6): number => Number(value.toFixed(places));

export interface BookLevelView {
  price: number;
  size: number;
  /** Shares resting at this level and every better level. */
  cumulativeSize: number;
}

function levels(raw: ReadonlyArray<{ price: string; size: string }>, bestFirst: 'high' | 'low', depth: number) {
  const parsed = raw
    .map((l) => ({ price: num(l.price), size: num(l.size) }))
    .filter((l): l is { price: number; size: number } => l.price !== null && l.size !== null)
    .sort((a, b) => (bestFirst === 'high' ? b.price - a.price : a.price - b.price));
  let cumulative = 0;
  const all: BookLevelView[] = parsed.map((l) => {
    cumulative = round(cumulative + l.size);
    return { price: l.price, size: l.size, cumulativeSize: cumulative };
  });
  return { shown: all.slice(0, depth), total: all.length, totalSize: all.at(-1)?.cumulativeSize ?? 0, best: all[0]?.price ?? null };
}

/** Order book with both sides sorted best price first, trimmed to `depth` levels per side. */
export function formatOrderBook(book: OrderBook, depth: number) {
  const bids = levels(book.bids, 'high', depth);
  const asks = levels(book.asks, 'low', depth);
  const bestBid = bids.best;
  const bestAsk = asks.best;
  const crossed = bestBid !== null && bestAsk !== null;
  const timestampMs = book.timestamp === null || book.timestamp === undefined ? null : Number(book.timestamp);
  return {
    book: {
      timestamp: timestampMs !== null && Number.isFinite(timestampMs) ? new Date(timestampMs).toISOString() : null,
      hash: String(book.hash),
      tickSize: num(book.tickSize),
      minOrderSize: num(book.minOrderSize),
      negRisk: book.negRisk,
      lastTradePrice: num(book.lastTradePrice),
    },
    summary: {
      bestBid,
      bestAsk,
      midpoint: crossed ? round((bestBid + bestAsk) / 2) : null,
      spread: crossed ? round(bestAsk - bestBid) : null,
      bidLevels: bids.total,
      askLevels: asks.total,
      bidSizeTotal: bids.totalSize,
      askSizeTotal: asks.totalSize,
    },
    bids: bids.shown,
    asks: asks.shown,
    truncated: bids.total > bids.shown.length || asks.total > asks.shown.length,
  };
}

export function formatTrade(trade: Trade) {
  const timestampMs = Number(trade.timestamp);
  const price = num(trade.price);
  const shares = num(trade.size);
  return {
    time: Number.isFinite(timestampMs) ? new Date(timestampMs).toISOString() : null,
    timestampMs: Number.isFinite(timestampMs) ? timestampMs : null,
    side: trade.side,
    outcome: trade.outcome ?? null,
    outcomeIndex: trade.outcomeIndex ?? null,
    price,
    shares,
    /** price x shares, in USDC. */
    valueUsdc: price !== null && shares !== null ? round(price * shares) : null,
    assetId: String(trade.assetId),
    conditionId: String(trade.conditionId),
    market: { title: trade.title ?? null, slug: trade.slug ?? null, eventSlug: trade.eventSlug ?? null },
    trader: { wallet: String(trade.wallet), name: trade.name || null, pseudonym: trade.pseudonym || null },
    transactionHash: String(trade.transactionHash),
  };
}

export function formatHolder(holder: Holder, includePnl: boolean) {
  return {
    wallet: String(holder.wallet),
    shares: num(holder.amount),
    name: holder.name ?? null,
    pseudonym: holder.pseudonym ?? null,
    verified: holder.verified,
    ...(includePnl
      ? {
          avgPrice: num(holder.avgPrice),
          entryCostUsdc: num(holder.entryCostUsdc),
          currentPrice: num(holder.currentPrice),
          currentValueUsdc: num(holder.currentValue),
          realizedPnlUsdc: num(holder.realizedPnl),
          unrealizedPnlUsdc: num(holder.unrealizedPnl),
          totalPnlUsdc: num(holder.totalPnl),
        }
      : {}),
  };
}

/** An event with a short list of its markets, busiest first. `maxMarkets` of 0 leaves the list out. */
export function formatSearchEvent(event: Event, maxMarkets: number) {
  const ranked = [...event.markets].sort(
    (a, b) => (num(b.metrics.volume24hr) ?? 0) - (num(a.metrics.volume24hr) ?? 0) || (num(b.metrics.volumeNum ?? b.metrics.volume) ?? 0) - (num(a.metrics.volumeNum ?? a.metrics.volume) ?? 0),
  );
  const shown = ranked.slice(0, maxMarkets);
  return {
    ...formatEvent(event),
    openInterest: num(event.metrics.openInterest),
    startDate: event.schedule.startDate ?? null,
    endDate: event.schedule.endDate ?? null,
    tags: event.tags.map((t) => ({ id: String(t.id), slug: t.slug ?? null, label: t.label ?? null })),
    ...(maxMarkets > 0
      ? {
          markets: shown.map((m) => ({
            id: String(m.id),
            slug: m.slug ?? null,
            question: m.question ?? null,
            closed: m.state.closed ?? null,
            impliedProbabilityYes: num(m.outcomes.yes.price),
            volume24h: num(m.metrics.volume24hr),
          })),
          marketsTruncated: event.markets.length > shown.length,
        }
      : {}),
  };
}
