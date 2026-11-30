---
name: odds-data
description: 'Use the Odds Data MCP server to answer questions about public Polymarket prediction markets. Search markets by topic, look up a market by ID or slug, review historical probability changes, find currently high-volume markets, and compare several markets. Read-only: no trading, wallets or account data. Use when the user asks about prediction market odds, probabilities, volume, or how a market has moved.'
---

# Odds Data

Odds Data gives read-only access to public Polymarket prediction market data through an MCP server. It returns structured data. You do the interpretation.

This skill assumes the `oddsdata` MCP server is already connected to your client. Setup is covered in the [documentation](https://www.oddsdata.app/docs/mcp) and the [repository](https://github.com/Nomad07/oddsdata-mcp). If the five tools below are not available, tell the user the server is not connected and point them to the documentation. The server is the npm package `oddsdata-mcp` ([npm](https://www.npmjs.com/package/oddsdata-mcp)), and clients launch it with `npx -y oddsdata-mcp`.

## What it can and cannot do

- Read public Polymarket market data only.
- No trading, order execution, wallet operations, signing, or private account data. Never offer or attempt these.
- No API key or account credentials are needed. Never ask the user for keys, wallet addresses or private keys.
- Binary (yes/no) markets only. Legacy multi-outcome markets return an `unsupported_market` error.
- Independent project, not affiliated with or endorsed by Polymarket.

## Reading the data

- Outcome prices are numbers from 0 to 1 and represent implied probabilities. A yes price of `0.735` means the market currently implies about a 73.5% chance. `impliedProbabilityYes` is the yes price.
- A market price is a crowd-implied probability, not a forecast guarantee or a fact. Low volume or low liquidity makes a price less reliable, and `prices.spread` shows how far apart the best bid and ask are.
- `null` means Polymarket did not provide the value. Say so instead of filling it in.
- Market data changes constantly. State when the data was retrieved and do not present it as current later in a conversation without refetching.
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
