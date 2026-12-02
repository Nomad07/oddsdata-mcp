import { A, C, Callout, CodeBlock, KV, List, PageHeader, P, Section, Table } from '@/docs/components';
import { DocsShell, type NavItem } from '@/docs/DocsShell';
import { INSTALL_COMMAND, NPM_URL, SOCIAL_LINKS } from '@/config/site';

const SECTIONS: NavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'market-data', label: 'Market data' },
  { id: 'discovery', label: 'Market discovery' },
  { id: 'access', label: 'Access' },
  { id: 'read-only', label: 'Read-only access' },
  { id: 'limitations', label: 'Limitations' },
];

const TITLE = 'Documentation - Odds Data';
const DESCRIPTION =
  'Odds Data documentation: read-only Polymarket prediction market data for AI models and agents. What it provides, how to access it and its limits.';

const DISCOVERY_ROWS = [
  ['Search markets by topic', 'search_markets', 'Text search over public markets, with each market\u2019s event attached and cursor pagination.'],
  ['Look up one market', 'get_market', 'One market by its ID or slug, with description, outcomes, prices, volume, liquidity, dates and status.'],
  ['Review price history', 'get_market_history', 'The yes or no price over time, for windows from one hour to the full life of the market.'],
  ['Find what is trending', 'get_trending_markets', 'Open markets ranked by 24-hour trading volume, optionally filtered by category tag.'],
  ['Compare markets', 'compare_markets', 'Two to ten markets side by side, with failed lookups reported instead of failing the rest.'],
  ['Search events', 'search_events', 'Text search over events, each with its busiest markets, volume, open interest and tags, and cursor pagination.'],
  ['See the order book', 'get_order_book', 'The bids and asks for the yes or no outcome, with sizes, best bid and ask, midpoint and spread.'],
  ['Get live prices', 'get_market_prices', 'Midpoint, best bid and best ask for the yes and no outcome of one to ten markets.'],
  ['Check the spread', 'get_market_spread', 'The bid-ask spread for the yes and no outcome of one to ten markets.'],
  ['See the last trades', 'get_last_trade_prices', 'The price and side of the latest trade in each outcome of one to ten markets.'],
  ['Measure open interest', 'get_open_interest', 'Open interest in USDC for one to ten markets, or for all of Polymarket.'],
  ['See who holds a market', 'get_market_holders', 'The top holders of each outcome, largest first, with optional entry price and profit and loss.'],
  ['Follow recent trades', 'get_public_trades', 'Recent public trades for one market or all of Polymarket, filtered by side or size, with cursor pagination.'],
];

export function GeneralDocs() {
  return (
    <DocsShell page="docs" title={TITLE} description={DESCRIPTION} sections={SECTIONS}>
      <PageHeader eyebrow="Documentation" title="Odds Data Documentation">
        <P>
          Prediction market data for AI models and agents. Odds Data gives an AI assistant read-only access to public Polymarket
          prediction market data: it can search markets and events, read their prices, order books and history, find what is trending and compare markets.
        </P>
      </PageHeader>

      <Section id="overview" title="Overview">
        <P>
          Prediction market prices are implied probabilities: a yes price of 0.62 means the market currently puts the outcome at about
          62%. Odds Data brings those prices, and the volume, liquidity and history behind them, to AI models in a structured form, so an
          assistant can answer questions about them with current data.
        </P>
        <KV
          rows={[
            ['Purpose', 'Prediction market data for AI models and agents'],
            ['Data', 'Public Polymarket prediction market data, read through the official Polymarket TypeScript SDK'],
            ['Access', 'An MCP server that your AI client launches locally over stdio'],
            ['Credentials', 'None. There are no API keys, accounts or wallets'],
            ['Mode', 'Read-only. No trading, order execution, signing or private account access'],
          ]}
        />
        <Callout title="Independent project">Not affiliated with or endorsed by Polymarket.</Callout>
      </Section>

      <Section id="market-data" title="Market data">
        <P>
          Markets returned by <C>search_markets</C>, <C>get_market</C>, <C>get_trending_markets</C> and <C>compare_markets</C> come back in
          the same shape. These are the fields Odds Data provides. A value Polymarket does not supply is <C>null</C>.
        </P>
        <Table
          columns={['Information', 'What you get']}
          nowrap={[0]}
          rows={[
            ['Identity', 'Market ID, slug, condition ID, question and category.'],
            ['Outcomes and prices', 'The yes and no outcomes, each with its token ID and current price from 0 to 1. The yes price is the implied probability.'],
            ['Order book prices', 'Best bid, best ask, last trade price and spread.'],
            ['Price changes', 'The change in the yes price over 1 hour, 1 day, 1 week, 1 month and 1 year.'],
            ['Volume and liquidity', 'Total volume and volume over the last 24 hours, week, month and year, plus current liquidity.'],
            ['Status and dates', 'Whether the market is active, closed, archived or accepting orders, its resolution status, and its start, end and close times.'],
            ['Context', 'The events a market belongs to and its tags. A single market lookup also includes the description and resolution source.'],
            ['Price history', 'A time series of the yes or no price, oldest first, with the resolution of each point.'],
          ]}
        />
        <P>
          Field-by-field details are in <A href="/docs/mcp#market-object">the market object</A> on the MCP page.
        </P>
      </Section>

      <Section id="discovery" title="Market discovery">
        <P>
          Odds Data has thirteen capabilities for finding and reading markets. Each is an MCP tool; the MCP documentation lists every
          parameter and shows example calls and responses.
        </P>
        <Table columns={['What you want to do', 'Tool', 'What it does']} mono={[1]} nowrap={[0]} rows={DISCOVERY_ROWS} />
        <P>
          Prices and volumes reflect Polymarket at the moment of the request. Odds Data returns the data and does not add analysis or
          conclusions, so your AI model does the interpretation.
        </P>
      </Section>

      <Section id="access" title="Access">
        <P>
          Developers and AI agents reach the data through the Odds Data MCP server. It is a standard Model Context Protocol server that
          your client starts on your own machine, so there is no hosted endpoint to call and nothing to sign up for. It is not a public
          HTTP API. The server is published on npm as{' '}
          <A href={NPM_URL} external>
            oddsdata-mcp
          </A>
          , and your client launches it with:
        </P>
        <CodeBlock lang="bash" title="Launch command" code={INSTALL_COMMAND} />
        <List>
          <li>
            <A href="/docs/mcp#installation">Installation</A> covers the requirements: Node.js 24 or newer and an MCP client that can
            launch local stdio servers.
          </li>
          <li>
            <A href="/docs/mcp#supported-clients">Supported MCP Clients</A> has the configuration for Claude Desktop, Kimi Code, Qwen Code,
            Claude Code, Codex, Cursor, VS Code, Windsurf, Cline, Roo Code, Gemini CLI, Zed, Continue, Goose, JetBrains AI Assistant and other clients.
          </li>
          <li>
            <A href="/docs/mcp#agent-skill">The Agent Skill</A> gives an AI agent guidance on choosing the right tool and reading the
            results.
          </li>
        </List>
      </Section>

      <Section id="read-only" title="Read-only access">
        <P>
          Odds Data only reads public market data. It does not trade, place or cancel orders, or move money. It has no wallet, signing or
          payment features and no access to private account data, and no tool accepts a wallet address or a private key. Holder and trade
          results include the public wallet addresses and display names that Polymarket itself shows. It needs no
          credentials and reads no environment variables.
        </P>
      </Section>

      <Section id="limitations" title="Limitations">
        <List>
          <li>Only binary (yes/no) markets are supported. Legacy multi-outcome markets return an error and are left out of lists.</li>
          <li>Odds Data returns data only. It does not generate analysis, forecasts or advice.</li>
          <li>
            Market data changes constantly and past price movement does not predict future outcomes. Results are only as current and
            available as Polymarket&apos;s own data.
          </li>
          <li>Polymarket can rate-limit requests. When it does, the tool reports it and says when to retry, if Polymarket provides that.</li>
          <li>
            Price history for older periods may not be available at fine resolutions, and a very new market can have no history yet.
          </li>
          <li>The server runs over stdio. Clients that only accept a remote HTTP MCP URL cannot use it.</li>
          <li>It requires Node.js 24 or newer and internet access to reach Polymarket.</li>
        </List>
        <P>
          For installation, client setup, every tool&apos;s parameters and troubleshooting, see the{' '}
          <A href="/docs/mcp">MCP server documentation</A>.
          {SOCIAL_LINKS.github && (
            <>
              {' '}
              The source is on{' '}
              <A href={SOCIAL_LINKS.github} external>
                GitHub
              </A>
              .
            </>
          )}
        </P>
      </Section>
    </DocsShell>
  );
}
