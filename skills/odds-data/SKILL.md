---
name: odds-data
description: 'Use the Odds Data MCP server to answer questions about public Polymarket prediction markets. Search markets and events by topic, look up a market by ID or slug, review historical probability changes, find currently high-volume markets, compare several markets, and read live order books, prices, spreads, last trades, open interest, top holders and recent public trades. Read-only: no trading, wallets or account data. Use when the user asks about prediction market odds, probabilities, volume, or how a market has moved.'
---

# Odds Data

Odds Data gives read-only access to public Polymarket prediction market data through an MCP server. It returns structured data. You do the interpretation.

This skill assumes the `oddsdata` MCP server is already connected to your client. Setup is covered in the [documentation](https://www.oddsdata.app/docs/mcp) and the [repository](https://github.com/Nomad07/oddsdata-mcp). If the thirteen tools below are not available, tell the user the server is not connected and point them to the documentation. The server is the npm package `oddsdata-mcp` ([npm](https://www.npmjs.com/package/oddsdata-mcp)), and clients launch it with `npx -y oddsdata-mcp`.

## What it can and cannot do

- Read public Polymarket market data only.
- No trading, order execution, wallet operations, signing, or private account data. Never offer or attempt these.
- No API key or account credentials are needed. Never ask the user for keys, wallet addresses or private keys. No tool accepts a wallet address.
- Holder and trade results contain the public wallet addresses and display names Polymarket shows. Report them only when the user asks about holders or trades, and do not try to identify the people behind them.
- Binary (yes/no) markets only. Legacy multi-outcome markets return an `unsupported_market` error.
- Independent project, not affiliated with or endorsed by Polymarket.

## Reading the data

- Outcome prices are numbers from 0 to 1 and represent implied probabilities. A yes price of `0.735` means the market currently implies about a 73.5% chance. `impliedProbabilityYes` is the yes price.
- A market price is a crowd-implied probability, not a forecast guarantee or a fact. Low volume or low liquidity makes a price less reliable, and `prices.spread` shows how far apart the best bid and ask are.
- `null` means Polymarket did not provide the value. Say so instead of filling it in.
- Market data changes constantly. State when the data was retrieved and do not present it as current later in a conversation without refetching.
- The best bid and best ask are the highest buy and lowest sell orders resting in the order book. The midpoint is halfway between them and the spread is the gap. A wide spread or a thin book means the price is less reliable.
- Past price movement does not predict future outcomes. Describe history as what happened, not what will happen.
- Do not give financial advice or tell the user what to bet on.

## Tools

### `search_markets`: find markets by topic

Use when the user names a topic and you do not have an exact market.

- `query` (string, required): 1 to 200 characters.
- `limit` (integer, optional): 1 to 50, default 10. Counts markets, not events.
- `includeClosed` (boolean, optional): default `false` (open markets only).
- `cursor` (string, optional): the `nextCursor` from a previous result, for the same query only.

Each market in `markets` includes an `event` object (the event it belongs to). In search results the market's own `events` and `tags` arrays are empty, so use `event`. If `hasMore` is true, pass `nextCursor` as `cursor` to continue. When `truncated` is true the limit was reached part-way through a page, and the cursor resumes at the first market not returned, so nothing is skipped. An empty `markets` list is a valid answer: try different words before concluding nothing exists.

### `get_market`: details of one market

Use when you have a market `id` or `slug`.

- `id` (string) or `slug` (string): provide exactly one. Sending both or neither is rejected.

Returns `{ market }` with `question`, `description`, `resolutionSource`, `status` (active, closed, dates), `outcomes` (yes and no with `tokenId` and `price`), `prices` (best bid, best ask, last trade, spread), `priceChange` (1h, 1d, 1w, 1m, 1y), `volume` (total and 24h, 1w, 1m, 1y), and `liquidity`. In `priceChange`, `1m` means one month.

### `get_market_history`: how the probability moved

Use for questions about change over time.

- `id` or `slug`: provide exactly one.
- `outcome` (`"yes"` or `"no"`, optional): default `"yes"`.
- `interval` (`"1h"`, `"6h"`, `"1d"`, `"1w"`, `"1m"`, `"max"`, optional): default `"1d"`. `"1m"` is one month, not one minute. `"max"` is the full life of the market.
- `bucketSeconds` (integer, optional): 60 to 86400. Minimum 300 for `"1w"` and 600 for `"1m"` and `"max"`. Usually omit it and let Polymarket choose.
- `maxPoints` (integer, optional): 2 to 2000, default 200. Long series are evenly downsampled, keeping the first and last point.

Returns `summary` (`firstPrice`, `lastPrice`, `change`, `min`, `max`, computed from every point Polymarket returned) and `points` (`time`, `timestampMs`, `price`, `resolutionSeconds`), oldest first. Spacing can be uneven, so read `resolutionSeconds` instead of assuming a fixed step. `change` is in probability points, so `-0.31` is a drop of 31 percentage points. If `points` is empty, the market may be very new or the bucket width unavailable for that period: retry with a longer `interval` or without `bucketSeconds`. If `seriesTruncated` is true, only the first page of the series was read.

### `get_trending_markets`: what is trading most right now

Use for "what is popular" questions.

- `limit` (integer, optional): 1 to 50, default 10.
- `tag` (string, optional): a Polymarket tag slug such as `politics`, or a numeric tag ID. An unknown tag returns `not_found`.

Returns open markets ranked by 24-hour volume, highest first, each with a `rank`. Sports markets often dominate an unfiltered list, and several markets from one event can appear separately. When the user cares about a category, pass `tag`.

### `compare_markets`: side by side

Use when the user wants several markets compared.

- `markets` (string array, required): 2 to 10 entries. Each is a numeric market ID, a market slug, or a polymarket.com URL. A market given more than once (even by slug and by numeric ID) is included once, and at least 2 different markets are needed.

Returns `markets` (each with the market fields and a `requested` field) and `failed` (each with `requested` and an `error`). One failed lookup does not fail the rest, so always check `failedCount` and tell the user about any market you could not retrieve. The tool returns data only, with no analysis.

### `search_events`: find events by topic

Use when the user asks about a whole event (an election, a tournament, a rate decision) rather than one market. An event groups related markets.

- `query` (string, required): 1 to 200 characters.
- `limit` (integer, optional): 1 to 25, default 10. Counts events.
- `includeClosed` (boolean, optional): default `false` (open events only).
- `maxMarketsPerEvent` (integer, optional): 0 to 20, default 5. Markets listed under each event, busiest first. `0` leaves the list out.
- `cursor` (string, optional): the `nextCursor` from a previous result, for the same query only.

Each event has `title`, `volume24h`, `volume`, `liquidity`, `openInterest`, `marketCount`, dates, `tags` and a short `markets` list with `impliedProbabilityYes`. If `marketsTruncated` is true the event has more markets than were listed: use `get_market` for one, or `search_markets` for more. Use `search_markets` instead when the user wants individual markets.

### `get_order_book`: the bids and asks

Use for depth, liquidity and "how much can trade near this price" questions.

- `id` or `slug`: provide exactly one.
- `outcome` (`"yes"` or `"no"`, optional): default `"yes"`.
- `depth` (integer, optional): price levels per side, 1 to 100, default 10.

`bids` are highest first and `asks` lowest first, so the first entry of each is the best price. Each level has `price` (0 to 1), `size` in shares and `cumulativeSize`. `summary` has `bestBid`, `bestAsk`, `midpoint`, `spread` and totals for the whole book. `midpoint` and `spread` are `null` when a side is empty. The book is a snapshot.

### `get_market_prices`: live midpoint, bid and ask

Use for the freshest price of one or several markets.

- `markets` (string array, required): 1 to 10 entries. Each is a numeric market ID, a market slug, or a polymarket.com URL.

Each market has `impliedProbabilityYes` (the yes midpoint) and `outcomes` with `midpoint`, `bestBid` and `bestAsk`. Like `compare_markets`, a failed lookup is listed under `failed` without failing the rest, so check `failedCount`.

### `get_market_spread`: how wide the market is

Use to judge how tradeable or uncertain a market is.

- `markets` (string array, required): 1 to 10 entries, as for `get_market_prices`.

Each market has `spreadYes` and an `outcomes` array with `spread` in price units (`0.02` is 2 cents, or 2 percentage points).

### `get_last_trade_prices`: the most recent trades

Use for "what did it last trade at".

- `markets` (string array, required): 1 to 10 entries, as for `get_market_prices`.

Each outcome has `lastTradePrice` and `lastTradeSide` (`BUY` or `SELL`), both `null` if it has never traded. There is no timestamp: use `get_public_trades` when the time matters.

### `get_open_interest`: money at stake

Use for "how much is riding on this market".

- `markets` (string array, optional): 1 to 10 entries. Omit for the global total across Polymarket.

Values are in USDC (`openInterestUsdc`). `null` means Polymarket reported no figure.

### `get_market_holders`: the largest positions

Use when the user asks who holds a market or how concentrated it is.

- `id` or `slug`: provide exactly one.
- `limit` (integer, optional): holders per outcome, 1 to 50, default 10.
- `minShares` (number, optional): only holders with at least this many shares.
- `includePnl` (boolean, optional): add `avgPrice`, `entryCostUsdc`, `currentPrice`, `currentValueUsdc` and profit and loss fields. Default `false`.
- `cursor` (string, optional): the `nextCursor` from a previous result.

Holders are grouped per outcome, largest first, with `wallet`, `shares`, `name` and `pseudonym`. Report concentration (for example the top holders' share of the total) rather than naming individuals. A wallet can hold both outcomes.

### `get_public_trades`: recent trades

Use for "what is being traded right now" and for large trades.

- `id` or `slug` (optional): at most one. Omit both for the global feed.
- `side` (`"buy"` or `"sell"`, optional).
- `minTradeUsdc` (number, optional): only trades worth at least this much (price times shares).
- `limit` (integer, optional): 1 to 100, default 20.
- `cursor` (string, optional): the `nextCursor` from a previous result, for the same filters only.

Trades are newest first, each with `time`, `side`, `outcome`, `price`, `shares`, `valueUsdc` and the market. `hasMore` and `nextCursor` page to older trades. Only the recent feed is served.

## Common tasks

**Find markets about a topic** ("What markets exist about interest rates?")
1. `search_markets` with the topic as `query`.
2. Summarize the most relevant results: question, yes probability, 24h volume, status. Offer to page with `cursor` if `hasMore` is true.

**Check one market** ("What are the odds on this market?")
1. If you only have a topic or name, `search_markets` first and take the `id` or `slug`.
2. `get_market` with exactly one of them.
3. Report the question, current yes and no prices as probabilities, volume and liquidity, the end date, and resolution details if relevant.

**Review probability changes** ("How has this moved this month?")
1. Get the `slug` or `id` (search first if needed).
2. `get_market_history` with `interval: "1m"` for a month, `"1w"` for a week, or `"max"` for the whole life.
3. Use `summary` for the headline (start, end, change, range) and `points` for notable turning points. Report changes in percentage points.

**Find high-volume markets** ("What is trending right now?")
1. `get_trending_markets`, with `tag` if the user named a category.
2. List the ranking with yes probability and 24h volume.

**Compare markets** ("Compare these three markets")
1. Collect IDs or slugs, using `search_markets` for any the user only described.
2. `compare_markets` with all of them in one call.
3. Present a side-by-side summary of probability, 24h change (`priceChange["1d"]`), volume and liquidity. Mention any entries under `failed`.

**Judge liquidity** ("Is this market liquid? Can I trust the price?")
1. `get_market_spread` for a quick read, or `get_order_book` for depth.
2. Report the spread, the best bid and ask, and the size resting near the top of the book. Add `get_open_interest` if the user asks how much is at stake.

**See recent activity** ("Who is trading this market?" / "Any big trades?")
1. `get_public_trades` with the market and, for large trades, `minTradeUsdc`.
2. Summarize size, side, outcome and timing. Use `get_market_holders` for the largest positions.

**Find a whole event** ("What are the markets for the election?")
1. `search_events` with the topic.
2. List each event with its busiest markets and their probabilities, then use `get_market` or `get_market_prices` for the ones the user cares about.

## Handling errors

A failed lookup returns `isError: true` with `error.code`:

- `not_found`: the ID, slug or tag does not exist. Use `search_markets` to find the correct one.
- `invalid_input`: fix the arguments (for example, give exactly one of `id` and `slug`).
- `rate_limited`: wait for `retryAfterSeconds` if it is given, then retry once. Do not loop.
- `unsupported_market`: a legacy multi-outcome market. Search for the event and look up its individual yes/no markets.
- `network_error`, `upstream_error`, `aborted`, `internal_error`: tell the user the data could not be retrieved. Retry once if `retryable` is true.

Input rejected by validation comes back as a plain-text message that names the problem.

## Links

- Documentation: https://www.oddsdata.app/docs/mcp
- Repository: https://github.com/Nomad07/oddsdata-mcp
- npm package: https://www.npmjs.com/package/oddsdata-mcp
