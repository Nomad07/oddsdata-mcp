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
