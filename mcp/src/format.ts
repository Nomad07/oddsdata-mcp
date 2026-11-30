import type { Event, Market } from '@polymarket/client';

type Maybe<T> = T | null | undefined;

/** Polymarket decimal strings -> numbers. Missing or unparsable values become `null`. */
export function num(value: Maybe<string | number>): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

const pick = <T>(value: Maybe<T>): T | null => value ?? null;

export interface MarketOutcomeView {
  outcome: 'yes' | 'no';
  label: string;
  tokenId: string | null;
  /** Current price, 0 to 1. For a binary market this is the implied probability. */
  price: number | null;
}

export interface MarketView {
  id: string;
  slug: string | null;
  question: string | null;
  category: string | null;
  conditionId: string | null;
  status: {
    active: boolean | null;
    closed: boolean | null;
    archived: boolean | null;
    acceptingOrders: boolean | null;
    resolutionStatus: string | null;
    startDate: string | null;
    endDate: string | null;
    closedTime: string | null;
  };
  outcomes: MarketOutcomeView[];
  /** Implied probability of "yes" (0 to 1), from the current outcome price. */
  impliedProbabilityYes: number | null;
  prices: {
    bestBid: number | null;
    bestAsk: number | null;
    lastTradePrice: number | null;
    spread: number | null;
  };
  /** Absolute change in the yes price over each window, as reported by Polymarket. */
  priceChange: {
    '1h': number | null;
    '1d': number | null;
    '1w': number | null;
    '1m': number | null;
    '1y': number | null;
  };
  volumeCurrency: 'USD';
  volume: {
    total: number | null;
    last24h: number | null;
    last1w: number | null;
    last1m: number | null;
    last1y: number | null;
  };
  liquidity: number | null;
  events: Array<{ id: string; slug: string | null; title: string | null }>;
  tags: Array<{ id: string; slug: string | null; label: string | null }>;
  description?: string | null;
  resolutionSource?: string | null;
}

export function formatMarket(m: Market, options: { detail?: boolean } = {}): MarketView {
  const yes = m.outcomes.yes;
  const no = m.outcomes.no;
  const view: MarketView = {
    id: String(m.id),
    slug: pick(m.slug),
    question: pick(m.question),
    category: pick(m.category),
    conditionId: pick(m.conditionId),
    status: {
      active: pick(m.state.active),
      closed: pick(m.state.closed),
      archived: pick(m.state.archived),
      acceptingOrders: pick(m.state.acceptingOrders),
      resolutionStatus: pick(m.resolution.resolutionStatus),
      startDate: pick(m.state.startDate),
      endDate: pick(m.state.endDate),
      closedTime: pick(m.state.closedTime),
    },
    outcomes: [
      { outcome: 'yes', label: yes.label, tokenId: pick(yes.tokenId), price: num(yes.price) },
      { outcome: 'no', label: no.label, tokenId: pick(no.tokenId), price: num(no.price) },
    ],
    impliedProbabilityYes: num(yes.price),
    prices: {
      bestBid: num(m.prices.bestBid),
      bestAsk: num(m.prices.bestAsk),
      lastTradePrice: num(m.prices.lastTradePrice),
      spread: num(m.prices.spread),
    },
    priceChange: {
      '1h': num(m.prices.oneHourPriceChange),
      '1d': num(m.prices.oneDayPriceChange),
      '1w': num(m.prices.oneWeekPriceChange),
      '1m': num(m.prices.oneMonthPriceChange),
      '1y': num(m.prices.oneYearPriceChange),
    },
    volumeCurrency: 'USD',
    volume: {
      total: num(m.metrics.volumeNum ?? m.metrics.volume),
      last24h: num(m.metrics.volume24hr),
      last1w: num(m.metrics.volume1wk),
      last1m: num(m.metrics.volume1mo),
      last1y: num(m.metrics.volume1yr),
    },
    liquidity: num(m.metrics.liquidityNum ?? m.metrics.liquidity),
    events: m.events.map((e) => ({ id: String(e.id), slug: pick(e.slug), title: pick(e.title) })),
    tags: m.tags.map((t) => ({ id: String(t.id), slug: pick(t.slug), label: pick(t.label) })),
  };
  if (options.detail) {
    view.description = pick(m.description);
    view.resolutionSource = pick(m.resolution.source);
  }
  return view;
}

export interface EventView {
  id: string;
  slug: string | null;
  title: string | null;
  category: string | null;
  active: boolean | null;
  closed: boolean | null;
  volumeCurrency: 'USD';
  volume24h: number | null;
  volume: number | null;
  liquidity: number | null;
  marketCount: number;
}

export function formatEvent(e: Event): EventView {
  return {
    id: String(e.id),
    slug: pick(e.slug),
    title: pick(e.title),
    category: pick(e.category),
    active: pick(e.state.active),
    closed: pick(e.state.closed),
    volumeCurrency: 'USD',
    volume24h: num(e.metrics.volume24hr),
    volume: num(e.metrics.volume),
    liquidity: num(e.metrics.liquidity),
    marketCount: e.markets.length,
  };
}
