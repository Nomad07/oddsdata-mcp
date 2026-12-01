import { B, C, CodeBlock, H4, List, P, Section, Sub, Table } from '@/docs/components';
import {
  COMPARE_MARKETS_RESPONSE,
  GET_LAST_TRADE_PRICES_RESPONSE,
  GET_MARKET_HISTORY_RESPONSE,
  GET_MARKET_HOLDERS_RESPONSE,
  GET_MARKET_PRICES_RESPONSE,
  GET_MARKET_RESPONSE,
  GET_MARKET_SPREAD_RESPONSE,
  GET_OPEN_INTEREST_GLOBAL_RESPONSE,
  GET_OPEN_INTEREST_RESPONSE,
  GET_ORDER_BOOK_RESPONSE,
  GET_PUBLIC_TRADES_RESPONSE,
  GET_TRENDING_MARKETS_RESPONSE,
  NOT_FOUND_ERROR_RESPONSE,
  SEARCH_EVENTS_RESPONSE,
  SEARCH_MARKETS_RESPONSE,
  VALIDATION_ERROR_RESPONSE,
} from '@/docs/examples.generated';

const PARAM_COLUMNS = ['Input', 'Type', 'Required', 'Description'];

export function ToolsSection() {
  return (
    <Section id="tools" title="Tools">
      <P>
        Odds Data exposes thirteen read-only tools. Every tool result is a single JSON text block. Prices are numbers from 0 to 1, so the
        price of the yes outcome is its implied probability. A value of <C>null</C> means Polymarket did not provide it.
      </P>
      <ExamplesNote />

      <Sub id="search_markets" title="search_markets">
        <P>
          Searches public Polymarket markets by text. Polymarket searches by event, so markets are flattened out of each matching event and
          the event is attached to every market. By default only open markets are returned.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['query', 'string', 'yes', 'Search text, 1 to 200 characters (trimmed). Example: "iran".'],
            ['limit', 'integer', 'no', 'Maximum markets to return, 1 to 50. Default 10.'],
            ['includeClosed', 'boolean', 'no', 'Include closed or resolved markets. Default false.'],
            ['cursor', 'string', 'no', 'The nextCursor from a previous result. Use it only with the same query.'],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "query": "iran", "limit": 1 }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={SEARCH_MARKETS_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>query</C>, <C>count</C>, <C>markets</C>, <C>truncated</C>, <C>hasMore</C>, <C>nextCursor</C> and an optional{' '}
          <C>note</C>. Each market uses the <B>market object</B> described at the end of this section, plus an <C>event</C> object.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            <B>Pagination:</B> when <C>hasMore</C> is true, pass <C>nextCursor</C> as <C>cursor</C> to continue. If <C>limit</C> is reached
            part-way through a page of results, <C>truncated</C> is true and the cursor resumes at the first market not returned, so no
            markets are skipped. A cursor is only valid for the query that produced it.
          </li>
          <li>
            In search results the market&apos;s own <C>events</C> and <C>tags</C> arrays are empty; use the <C>event</C> field instead.
          </li>
          <li>
            Closed markets are filtered out of each page after Polymarket returns it. To fill the requested <C>limit</C>,{' '}
            <C>search_markets</C> fetches up to 5 pages, so a result holds fewer markets only when fewer match. If the 5-page cap is reached
            first, <C>hasMore</C> is <C>true</C> and <C>nextCursor</C> continues the search.
          </li>
          <li>Polymarket serves a limited number of search pages per query, so very broad searches cannot be paged to the end.</li>
          <li>A query with no matches returns an empty list and a note, not an error.</li>
        </List>
      </Sub>

      <Sub id="get_market" title="get_market">
        <P>
          Fetches one market by ID or slug, including its description, both outcomes with token IDs and prices, volume, liquidity, dates and
          status.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['id', 'string', 'one of id / slug', 'Polymarket market ID (numeric string).'],
            ['slug', 'string', 'one of id / slug', 'Polymarket market slug.'],
          ]}
        />
        <P>Provide exactly one of the two. Sending both, or neither, is rejected before any lookup.</P>
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "slug": "will-the-us-invade-iran-before-2027" }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_MARKET_RESPONSE} maxHeight={420} />
        <P>
          The result is <C>{'{ "market": { ... } }'}</C>. Compared with the other tools, the market also includes <C>description</C> and{' '}
          <C>resolutionSource</C>.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            Only binary (yes/no) markets are supported. A legacy multi-outcome market returns an <C>unsupported_market</C> error.
          </li>
          <li>An unknown ID or slug returns a <C>not_found</C> error.</li>
        </List>
      </Sub>

      <Sub id="get_market_history" title="get_market_history">
        <P>
          Returns historical prices for the yes or no outcome of a market. The market is looked up first, then the token ID of the chosen
          outcome is used to fetch the history. Prices are implied probabilities from 0 to 1, oldest first.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['id', 'string', 'one of id / slug', 'Market ID.'],
            ['slug', 'string', 'one of id / slug', 'Market slug.'],
            ['outcome', '"yes" | "no"', 'no', 'Outcome to chart. Default "yes".'],
            [
              'interval',
              '"1h" | "6h" | "1d" | "1w" | "1m" | "max"',
              'no',
              'Lookback window. Default "1d". Note that "1m" means one month, and "max" is the full life of the market.',
            ],
            [
              'bucketSeconds',
              'integer',
              'no',
              'Bucket width in seconds, 60 to 86400. Omit to let Polymarket choose. Minimum 300 for "1w" and 600 for "1m" and "max".',
            ],
            [
              'maxPoints',
              'integer',
              'no',
              'Maximum points returned, 2 to 2000. Default 200. Longer series are evenly downsampled, keeping the first and last point.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock
          lang="json"
          title="Arguments"
          code={`{ "slug": "will-the-us-invade-iran-before-2027", "outcome": "yes", "interval": "1w", "maxPoints": 3 }`}
        />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_MARKET_HISTORY_RESPONSE} maxHeight={420} />
        <P>
          <C>totalPoints</C> is the number of points Polymarket returned and <C>returnedPoints</C> is how many are in <C>points</C> after
          downsampling. <C>summary</C> (first price, last price, change, min and max) is computed from all points Polymarket returned, and
          is <C>null</C> when there are none. <C>timestampMs</C> is Unix time in milliseconds and <C>time</C> is the same instant as ISO 8601.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            Points can be unevenly spaced. Read <C>resolutionSeconds</C> on each point instead of assuming a fixed step.
          </li>
          <li>
            Requesting a bucket width that Polymarket no longer stores for that period returns an empty result. Polymarket keeps 1-minute
            data for at least 7 days, 5-minute data for at least 60 days and 30-minute data for at least 90 days; 3-hour and 12-hour
            data are kept permanently.
          </li>
          <li>
            With <C>interval: &quot;max&quot;</C> and no <C>bucketSeconds</C>, Polymarket uses 12-hour buckets.
          </li>
          <li>
            Only the first page of the series (up to 10,000 points) is read. If more exist, <C>seriesTruncated</C> is true.
          </li>
          <li>
            A very new market can have no history yet. The result then has empty <C>points</C>, a <C>null</C> summary and a note.
          </li>
          <li>Resolved markets can end with a settlement point whose resolutionSeconds is 0, as described in Polymarket&apos;s documentation.</li>
        </List>
      </Sub>

      <Sub id="get_trending_markets" title="get_trending_markets">
        <P>
          Lists currently open markets ranked by 24-hour trading volume, highest first. Optionally restrict the list to a category or tag.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['limit', 'integer', 'no', 'Number of markets, 1 to 50. Default 10.'],
            [
              'tag',
              'string',
              'no',
              'A Polymarket tag slug such as "politics", or a numeric tag ID. An unknown tag returns a not_found error.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "limit": 1 }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_TRENDING_MARKETS_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>rankedBy</C>, <C>tag</C> (only when a tag was used), <C>count</C>, <C>markets</C> and an optional{' '}
          <C>note</C>. Each market is the market object with a <C>rank</C> added.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            The ranking is done by Polymarket on its <C>volume24hr</C> field. Odds Data does not re-rank or deduplicate the list.
          </li>
          <li>Sports markets often hold the top positions. Use a tag to narrow the list.</li>
          <li>
            Several markets of the same event can appear separately. Markets use Polymarket&apos;s default protocol version, as returned by
            the official SDK.
          </li>
        </List>
      </Sub>

      <Sub id="compare_markets" title="compare_markets">
        <P>
          Fetches 2 to 10 markets in parallel and returns their facts side by side. It returns data only: there is no analysis or
          conclusion. Your AI model does the interpretation.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            [
              'markets',
              'string[]',
              'yes',
              '2 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock
          lang="json"
          title="Arguments"
          code={`{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}`}
        />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={COMPARE_MARKETS_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>requested</C>, <C>succeeded</C>, <C>failedCount</C>, <C>markets</C>, <C>failed</C> and, when repeated entries
          were dropped, <C>duplicatesRemoved</C> and <C>duplicates</C> (each with <C>requested</C> and <C>duplicateOf</C>). Each market is the market object with a <C>requested</C> field holding the identifier you
          sent. Each entry in <C>failed</C> has <C>requested</C> and an <C>error</C> object.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>A lookup that fails is listed under <C>failed</C> and does not fail the others, so check <C>failedCount</C>.</li>
          <li>
            A market given more than once is included once, whether the entries are identical or are different identifiers of the same
            market (for example its slug and its numeric ID). The first entry is kept. At least 2 different markets are needed.
          </li>
          <li>Legacy multi-outcome markets appear under <C>failed</C> with an <C>unsupported_market</C> error.</li>
        </List>
      </Sub>

      <Sub id="get_order_book" title="get_order_book">
        <P>
          Returns the current public order book for the yes or no outcome of a market: the resting bids and asks with their size in
          shares. The market is looked up first, then the token ID of the chosen outcome is used to read the book.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['id', 'string', 'one of id / slug', 'Market ID.'],
            ['slug', 'string', 'one of id / slug', 'Market slug.'],
            ['outcome', '"yes" | "no"', 'no', 'Outcome to read. Default "yes".'],
            ['depth', 'integer', 'no', 'Price levels returned per side, 1 to 100. Default 10.'],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "slug": "will-the-us-invade-iran-before-2027", "outcome": "yes", "depth": 3 }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_ORDER_BOOK_RESPONSE} maxHeight={420} />
        <P>
          <C>bids</C> are sorted highest price first and <C>asks</C> lowest price first, so the first entry of each is the best price.
          Every level has a <C>price</C> (0 to 1), a <C>size</C> in shares and a <C>cumulativeSize</C>, the shares resting at that level and
          every better one. <C>summary</C> holds <C>bestBid</C>, <C>bestAsk</C>, <C>midpoint</C>, <C>spread</C>, the number of levels and
          the total size on each side, always for the whole book. <C>book</C> holds the snapshot time, tick size, minimum order size and
          last trade price.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            A book is a snapshot and changes constantly. <C>truncated</C> is true when more levels exist than <C>depth</C> returned.
          </li>
          <li>When one side is empty, <C>midpoint</C> and <C>spread</C> are <C>null</C>.</li>
          <li>An unknown market returns <C>not_found</C>, and a legacy multi-outcome market returns <C>unsupported_market</C>.</li>
        </List>
      </Sub>

      <Sub id="get_market_prices" title="get_market_prices">
        <P>
          Returns live prices for 1 to 10 markets: for the yes and no outcome of each, the midpoint, best bid and best ask. They are read
          from the order book, so they are fresher than the prices in the market object.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            [
              'markets',
              'string[]',
              'yes',
              '1 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock
          lang="json"
          title="Arguments"
          code={`{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}`}
        />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_MARKET_PRICES_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>requested</C>, <C>succeeded</C>, <C>failedCount</C>, <C>markets</C>, <C>failed</C> and, when repeated entries
          were dropped, <C>duplicatesRemoved</C>. Each market has <C>impliedProbabilityYes</C> (the midpoint of the yes outcome) and an{' '}
          <C>outcomes</C> array with <C>midpoint</C>, <C>bestBid</C> and <C>bestAsk</C>, all 0 to 1.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            A lookup that fails is listed under <C>failed</C> and does not fail the others. If every lookup fails, the first error is
            returned instead.
          </li>
          <li>A market given more than once (for example by slug and by ID) is included once.</li>
          <li>A price is <C>null</C> when Polymarket has no quote for it, for example when a side of the book is empty.</li>
        </List>
      </Sub>

      <Sub id="get_market_spread" title="get_market_spread">
        <P>
          Returns the current bid-ask spread, the best ask minus the best bid, for the yes and no outcome of 1 to 10 markets. A wide
          spread means a thin or uncertain market.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            [
              'markets',
              'string[]',
              'yes',
              '1 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock
          lang="json"
          title="Arguments"
          code={`{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}`}
        />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_MARKET_SPREAD_RESPONSE} maxHeight={420} />
        <P>
          The top-level fields are the same as in <C>get_market_prices</C>. Each market has <C>spreadYes</C> and an <C>outcomes</C> array
          with a <C>spread</C> in price units (0 to 1).
        </P>
        <H4>Limitations</H4>
        <List>
          <li>The spread is a snapshot. Use <C>get_order_book</C> to see the depth behind it.</li>
          <li>Failed and repeated lookups are handled as in <C>get_market_prices</C>.</li>
        </List>
      </Sub>

      <Sub id="get_last_trade_prices" title="get_last_trade_prices">
        <P>
          Returns the price and side of the most recent trade in the yes and no outcome of 1 to 10 markets.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            [
              'markets',
              'string[]',
              'yes',
              '1 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock
          lang="json"
          title="Arguments"
          code={`{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}`}
        />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_LAST_TRADE_PRICES_RESPONSE} maxHeight={420} />
        <P>
          The top-level fields are the same as in <C>get_market_prices</C>. Each outcome has <C>lastTradePrice</C> (0 to 1) and{' '}
          <C>lastTradeSide</C> (<C>BUY</C> or <C>SELL</C>).
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            Both fields are <C>null</C> for an outcome that has never traded. The result does not include the time of the trade: use{' '}
            <C>get_public_trades</C> for that.
          </li>
          <li>The last trade can be well away from the current midpoint in a quiet market.</li>
        </List>
      </Sub>

      <Sub id="get_open_interest" title="get_open_interest">
        <P>
          Returns open interest in USDC, the total value of positions currently held. Pass 1 to 10 markets for per-market figures, or
          omit <C>markets</C> for the global total across Polymarket.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            [
              'markets',
              'string[]',
              'no',
              '1 to 10 identifiers (market ID, slug or polymarket.com URL). Omit for the global total.',
            ],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock
          lang="json"
          title="Arguments"
          code={`{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}`}
        />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_OPEN_INTEREST_RESPONSE} maxHeight={420} />
        <P>
          With <C>markets</C>, <C>scope</C> is <C>&quot;markets&quot;</C> and each market has <C>openInterestUsdc</C>. Without it, the call{' '}
          <C>{'{}'}</C> returns the global figure:
        </P>
        <CodeBlock lang="json" title="Result (no arguments)" code={GET_OPEN_INTEREST_GLOBAL_RESPONSE} />
        <H4>Limitations</H4>
        <List>
          <li>
            <C>openInterestUsdc</C> is <C>null</C> when Polymarket reports no figure for a market, and the result then carries a note.
          </li>
          <li>Failed and repeated lookups are handled as in <C>get_market_prices</C>.</li>
        </List>
      </Sub>

      <Sub id="get_market_holders" title="get_market_holders">
        <P>
          Lists the top holders of the yes and no outcome of a market, largest first. Each holder is a public wallet address with the
          display name it chose and the shares it holds.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['id', 'string', 'one of id / slug', 'Market ID.'],
            ['slug', 'string', 'one of id / slug', 'Market slug.'],
            ['limit', 'integer', 'no', 'Top holders returned per outcome, 1 to 50. Default 10.'],
            ['minShares', 'number', 'no', 'Only holders with at least this many shares.'],
            ['includePnl', 'boolean', 'no', 'Add average entry price, current value and profit and loss per holder. Default false.'],
            ['cursor', 'string', 'no', 'The nextCursor from a previous result. Use it only with the same market and filters.'],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "slug": "will-the-us-invade-iran-before-2027", "limit": 2 }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_MARKET_HOLDERS_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>market</C>, <C>conditionId</C>, <C>limitPerOutcome</C>, <C>outcomes</C>, <C>hasMore</C>,{' '}
          <C>nextCursor</C> and an optional <C>note</C>. Each outcome has <C>holderCount</C> and <C>holders</C>, each with <C>wallet</C>,{' '}
          <C>shares</C>, <C>name</C>, <C>pseudonym</C> and <C>verified</C>. With <C>includePnl</C>, each holder also has{' '}
          <C>avgPrice</C>, <C>entryCostUsdc</C>, <C>currentPrice</C>, <C>currentValueUsdc</C>, <C>realizedPnlUsdc</C>,{' '}
          <C>unrealizedPnlUsdc</C> and <C>totalPnlUsdc</C>.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            <B>Pagination:</B> when <C>hasMore</C> is true, pass <C>nextCursor</C> as <C>cursor</C> to read the next holders of each
            outcome. A cursor is only valid for the query that produced it.
          </li>
          <li>
            Only public data is returned: the wallet addresses and display names are the ones shown on Polymarket. No tool accepts a
            wallet address, and profile text and images are left out.
          </li>
          <li>Holdings are shares of one outcome, so a wallet can appear under both outcomes.</li>
        </List>
      </Sub>

      <Sub id="get_public_trades" title="get_public_trades">
        <P>
          Lists recent public trades, newest first: for one market, or across all of Polymarket when no market is given.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['id', 'string', 'no', 'Market ID. Give at most one of id / slug. Omit both for the global feed.'],
            ['slug', 'string', 'no', 'Market slug.'],
            ['side', '"buy" | "sell"', 'no', 'Only trades on this side.'],
            ['minTradeUsdc', 'number', 'no', 'Only trades worth at least this many USDC (price times shares).'],
            ['limit', 'integer', 'no', 'Number of trades, 1 to 100. Default 20.'],
            ['cursor', 'string', 'no', 'The nextCursor from a previous result. Use it only with the same filters.'],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "slug": "will-the-us-invade-iran-before-2027", "limit": 2 }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={GET_PUBLIC_TRADES_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>scope</C> (<C>&quot;market&quot;</C> or <C>&quot;global&quot;</C>), <C>market</C> (when scoped),{' '}
          <C>count</C>, <C>trades</C>, <C>hasMore</C>, <C>nextCursor</C> and an optional <C>note</C>. Each trade has <C>time</C>,{' '}
          <C>timestampMs</C>, <C>side</C>, <C>outcome</C>, <C>price</C> (0 to 1), <C>shares</C>, <C>valueUsdc</C>, the market it was in, the
          public <C>trader</C> (wallet, name, pseudonym) and the <C>transactionHash</C>.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            <B>Pagination:</B> when <C>hasMore</C> is true, pass <C>nextCursor</C> as <C>cursor</C> to continue to older trades.
          </li>
          <li>
            By default Polymarket returns one row per match, from the taker&apos;s side, and leaves out dust trades below 0.01 shares.
          </li>
          <li>
            Only the recent feed is served. There is no filter by trader: no tool accepts a wallet address.
          </li>
        </List>
      </Sub>

      <Sub id="search_events" title="search_events">
        <P>
          Searches public Polymarket events by text. An event groups related markets, for example every candidate in one election. Use{' '}
          <C>search_markets</C> instead when you want individual markets. By default only open events are returned.
        </P>
        <Table
          columns={PARAM_COLUMNS}
          mono={[0, 1]}
          nowrap={[0]}
          rows={[
            ['query', 'string', 'yes', 'Search text, 1 to 200 characters (trimmed). Example: "iran".'],
            ['limit', 'integer', 'no', 'Maximum events to return, 1 to 25. Default 10.'],
            ['includeClosed', 'boolean', 'no', 'Include closed or resolved events. Default false.'],
            [
              'maxMarketsPerEvent',
              'integer',
              'no',
              'Markets listed under each event, busiest first, 0 to 20. Default 5. Use 0 to leave the list out.',
            ],
            ['cursor', 'string', 'no', 'The nextCursor from a previous result. Use it only with the same query and filters.'],
          ]}
        />
        <H4>Example call</H4>
        <CodeBlock lang="json" title="Arguments" code={`{ "query": "iran", "limit": 1, "maxMarketsPerEvent": 2 }`} />
        <H4>Example response</H4>
        <CodeBlock lang="json" title="Result" code={SEARCH_EVENTS_RESPONSE} maxHeight={420} />
        <P>
          Top-level fields: <C>query</C>, <C>count</C>, <C>events</C>, <C>hasMore</C>, <C>nextCursor</C> and an optional <C>note</C>. Each
          event has its <C>id</C>, <C>slug</C>, <C>title</C>, <C>category</C>, <C>active</C>, <C>closed</C>, <C>volume24h</C>,{' '}
          <C>volume</C>, <C>liquidity</C>, <C>openInterest</C>, <C>marketCount</C>, dates, <C>tags</C> and a short <C>markets</C> list with{' '}
          <C>impliedProbabilityYes</C> for each. <C>marketsTruncated</C> is true when the event has more markets than were listed.
        </P>
        <H4>Limitations</H4>
        <List>
          <li>
            <B>Pagination:</B> when <C>hasMore</C> is true, pass <C>nextCursor</C> as <C>cursor</C> to continue. A cursor is only valid
            for the query that produced it.
          </li>
          <li>Polymarket serves a limited number of search pages per query, so very broad searches cannot be paged to the end.</li>
          <li>
            Events are not market objects. Pass a market&apos;s <C>id</C> or <C>slug</C> to <C>get_market</C> for its full facts.
          </li>
          <li>A query with no matches returns an empty list and a note, not an error.</li>
        </List>
      </Sub>

      <Sub id="market-object" title="The market object">
        <P>
          <C>search_markets</C>, <C>get_market</C>, <C>get_trending_markets</C> and <C>compare_markets</C> return markets in the same shape.
          Fields marked as added are only present in the tool named. The market-data tools (order book, prices, spread, last trades, open
          interest, holders and public trades) return the results described in their own sections.
        </P>
        <Table
          columns={['Field', 'Type', 'Description']}
          mono={[0, 1]}
          rows={[
            ['id', 'string', 'Polymarket market ID.'],
            ['slug, question, category, conditionId', 'string | null', 'Identifiers and text.'],
            [
              'status',
              'object',
              'active, closed, archived, acceptingOrders, resolutionStatus, startDate, endDate, closedTime. Dates are ISO 8601 strings.',
            ],
            [
              'outcomes',
              'array of 2',
              'One entry for yes and one for no: outcome, label, tokenId and price (0 to 1).',
            ],
            ['impliedProbabilityYes', 'number | null', 'The current price of the yes outcome, 0 to 1.'],
            ['prices', 'object', 'bestBid, bestAsk, lastTradePrice, spread.'],
            ['priceChange', 'object', 'Change in the yes price over 1h, 1d, 1w, 1m (one month) and 1y, as reported by Polymarket.'],
            ['volume', 'object', 'total, last24h, last1w, last1m, last1y.'],
            ['liquidity', 'number | null', 'Liquidity as reported by Polymarket.'],
            ['events, tags', 'array', 'Related events (id, slug, title) and tags (id, slug, label). Empty in search results.'],
            ['description, resolutionSource', 'string | null', 'Added by get_market only.'],
            ['event', 'object', 'Added by search_markets only: id, slug, title, category, active, closed, volume24h, volume, liquidity, marketCount.'],
            ['rank', 'integer', 'Added by get_trending_markets only.'],
            ['requested', 'string', 'Added by compare_markets only.'],
          ]}
        />
      </Sub>

      <Sub id="errors" title="Errors">
        <P>
          When a lookup fails, the result has <C>isError: true</C> and a JSON body with a stable <C>error.code</C>. The codes are{' '}
          <C>rate_limited</C>, <C>invalid_input</C>, <C>not_found</C>, <C>unsupported_market</C>, <C>upstream_error</C>,{' '}
          <C>network_error</C>, <C>aborted</C> and <C>internal_error</C>. <C>retryable</C> says whether trying again may help, and{' '}
          <C>retryAfterSeconds</C> is included when Polymarket supplies a delay.
        </P>
        <CodeBlock lang="json" title="Lookup error (get_market, unknown slug)" code={NOT_FOUND_ERROR_RESPONSE} />
        <P>Input that fails validation, such as sending both id and slug, is rejected before any lookup with a plain-text message:</P>
        <CodeBlock lang="text" title="Validation error" code={VALIDATION_ERROR_RESPONSE} />
      </Sub>
    </Section>
  );
}

function ExamplesNote() {
  return (
    <P>
      Limitations noted per tool come from the implementation and from Polymarket&apos;s own documentation. All examples below are real
      results captured from the server on 2026-11-26 and 2026-12-01. Live market data changes constantly, so treat them as examples, not current data.
    </P>
  );
}
