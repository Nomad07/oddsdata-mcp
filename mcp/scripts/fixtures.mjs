// Shared offline fixtures for the unit tests. Plain objects shaped like the SDK's Market, so pure
// functions can be tested without the network and without mocking the SDK.

/** A minimal binary market. Override any top-level field, or nested ones via the `patch` helpers. */
export function makeMarket(overrides = {}) {
  const base = {
    id: '101',
    slug: 'will-it-rain',
    question: 'Will it rain tomorrow?',
    category: 'Weather',
    conditionId: '0xabc',
    description: 'Resolves yes if it rains.',
    state: {
      active: true,
      closed: false,
      archived: false,
      acceptingOrders: true,
      startDate: '2026-11-01T00:00:00Z',
      endDate: '2026-12-01T00:00:00Z',
      closedTime: null,
    },
    resolution: { resolutionStatus: 'unresolved', source: 'weather.example' },
    outcomes: {
      yes: { label: 'Yes', tokenId: '111', price: '0.62' },
      no: { label: 'No', tokenId: '222', price: '0.38' },
    },
    prices: {
      bestBid: '0.61',
      bestAsk: '0.63',
      lastTradePrice: '0.62',
      spread: '0.02',
      oneHourPriceChange: '0.005',
      oneDayPriceChange: '-0.03',
      oneWeekPriceChange: '0.1',
      oneMonthPriceChange: null,
      oneYearPriceChange: undefined,
    },
    metrics: {
      volume: '1000.5',
      volumeNum: '1200',
      volume24hr: '300',
      volume1wk: '700',
      volume1mo: '1100',
      volume1yr: '1200',
      liquidity: '50',
      liquidityNum: '55',
    },
    events: [{ id: 7, slug: 'weather-event', title: 'Weather' }],
    tags: [{ id: 3, slug: 'weather', label: 'Weather' }],
  };
  return { ...base, ...overrides };
}

/** Create an instance of an SDK error class without calling its constructor (shape only). */
export function makeError(ErrorClass, props = {}) {
  const error = Object.create(ErrorClass.prototype);
  error.message = props.message ?? '';
  for (const [key, value] of Object.entries(props)) error[key] = value;
  return error;
}

/** An order book shaped like the SDK's: bids lowest first, asks highest first. */
export function makeOrderBook(overrides = {}) {
  return {
    assetId: '111',
    tokenId: '111',
    conditionId: '0xabc',
    timestamp: 1_796_132_548_963,
    bids: [
      { price: '0.58', size: '300' },
      { price: '0.60', size: '100.5' },
      { price: '0.61', size: '50' },
    ],
    asks: [
      { price: '0.66', size: '40' },
      { price: '0.64', size: '60' },
      { price: '0.63', size: '25.25' },
    ],
    minOrderSize: '5',
    tickSize: 0.01,
    negRisk: false,
    lastTradePrice: '0.62',
    hash: 'deadbeef',
    ...overrides,
  };
}

export function makeTrade(overrides = {}) {
  return {
    wallet: '0x7e9d23b88b720aee471f7c69180f84ae22c7e7b4',
    side: 'BUY',
    assetId: '111',
    tokenId: '111',
    conditionId: '0xabc',
    size: '10',
    price: '0.62',
    timestamp: 1_796_132_545_000,
    title: 'Will it rain tomorrow?',
    slug: 'will-it-rain',
    eventSlug: 'weather-event',
    outcome: 'Yes',
    outcomeIndex: 0,
    name: '',
    pseudonym: 'Kind-Supreme-Pot',
    bio: 'a private-ish bio',
    profileImage: 'https://example.invalid/p.png',
    transactionHash: '0xfeed',
    ...overrides,
  };
}

export function makeHolder(overrides = {}) {
  return {
    wallet: '0xb9ddf9b1b2298558759c23baa1d7f98562ac5dab',
    assetId: '111',
    tokenId: '111',
    amount: '399442.13',
    displayUsernamePublic: true,
    outcomeIndex: 0,
    verified: false,
    bio: 'a bio',
    pseudonym: 'Kind-Supreme-Pot',
    name: 'TopHolder1',
    profileImage: null,
    avgPrice: '0.41',
    entryCostUsdc: '1000',
    currentPrice: '0.62',
    currentValue: '2000',
    realizedPnl: '5',
    unrealizedPnl: '995',
    totalPnl: '1000',
    ...overrides,
  };
}

/** An event with `count` markets, each with a distinct 24h volume. */
export function makeEvent(count = 3, overrides = {}) {
  const markets = Array.from({ length: count }, (_, i) =>
    makeMarket({
      id: String(100 + i),
      slug: `market-${i}`,
      question: `Market ${i}?`,
      metrics: { volume: '10', volumeNum: '10', volume24hr: String(i * 10), liquidity: '1' },
    }),
  );
  return {
    id: 900,
    slug: 'big-event',
    title: 'Big event',
    category: 'Politics',
    state: { active: true, closed: false },
    schedule: { startDate: '2026-01-01T00:00:00Z', endDate: '2026-12-31T00:00:00Z' },
    metrics: { volume24hr: '500', volume: '9000', liquidity: '800', openInterest: '1234.5' },
    tags: [{ id: 5, slug: 'politics', label: 'Politics' }],
    markets,
    ...overrides,
  };
}
