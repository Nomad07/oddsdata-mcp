import { B, C, CodeBlock, H4, List, P, Section, Sub, Table } from '@/docs/components';
import {
  COMPARE_MARKETS_RESPONSE,
  GET_MARKET_HISTORY_RESPONSE,
  GET_MARKET_RESPONSE,
  GET_TRENDING_MARKETS_RESPONSE,
  NOT_FOUND_ERROR_RESPONSE,
  SEARCH_MARKETS_RESPONSE,
  VALIDATION_ERROR_RESPONSE,
} from '@/docs/examples.generated';

const PARAM_COLUMNS = ['Input', 'Type', 'Required', 'Description'];

export function ToolsSection() {
  return (
    <Section id="tools" title="Tools">
      <P>
        Odds Data exposes five read-only tools. Every tool result is a single JSON text block. Prices are numbers from 0 to 1, so the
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

      <Sub id="market-object" title="The market object">
        <P>
          Every tool returns markets in the same shape. Fields marked as added are only present in the tool named.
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
      results captured from the server on 2026-11-26. Live market data changes constantly, so treat them as examples, not current data.
    </P>
  );
}
