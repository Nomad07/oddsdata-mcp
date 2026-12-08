import { A, C, Callout, CodeBlock, KV, List, PageHeader, P, Section, Sub } from '@/docs/components';
import { ClientsSection, CLIENT_NAV } from '@/docs/ClientsSection';
import { DocsShell, type NavItem } from '@/docs/DocsShell';
import { ToolsSection } from '@/docs/ToolsSection';
import { INSTALL_COMMAND, NPM_URL } from '@/config/site';

const RUN_FROM_SOURCE = `# in the mcp/ directory of the Odds Data repository
bun install
bun run build
node dist/index.js`;

const READY_LINE = `[oddsdata] info: oddsdata 0.2.1 running on stdio (read-only)`;

export const MCP_SECTIONS: NavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'installation', label: 'Installation' },
  { id: 'supported-clients', label: 'Supported MCP Clients', children: CLIENT_NAV },
  {
    id: 'tools',
    label: 'Tools',
    children: [
      { id: 'search_markets', label: 'search_markets' },
      { id: 'get_market', label: 'get_market' },
      { id: 'get_market_history', label: 'get_market_history' },
      { id: 'get_trending_markets', label: 'get_trending_markets' },
      { id: 'compare_markets', label: 'compare_markets' },
      { id: 'get_order_book', label: 'get_order_book' },
      { id: 'get_market_prices', label: 'get_market_prices' },
      { id: 'get_market_spread', label: 'get_market_spread' },
      { id: 'get_last_trade_prices', label: 'get_last_trade_prices' },
      { id: 'get_open_interest', label: 'get_open_interest' },
      { id: 'get_market_holders', label: 'get_market_holders' },
      { id: 'get_public_trades', label: 'get_public_trades' },
      { id: 'search_events', label: 'search_events' },
      { id: 'market-object', label: 'The market object' },
      { id: 'errors', label: 'Errors' },
    ],
  },
  { id: 'agent-skill', label: 'Agent Skill' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
];

const TITLE = 'MCP Documentation - Odds Data';
const DESCRIPTION =
  'Odds Data MCP documentation: read-only Polymarket prediction market data for AI models. Installation, client setup and the thirteen tools.';

export function McpDocs() {
  return (
    <DocsShell page="mcp" title={TITLE} description={DESCRIPTION} sections={MCP_SECTIONS}>
      <PageHeader eyebrow="MCP documentation" title="Odds Data MCP">
        <P>
          Odds Data brings Polymarket prediction market data to AI assistants through thirteen tools. It is a standard Model Context Protocol
          server that runs locally over stdio. It is read-only: there is no wallet, trading, order execution or private account access.
        </P>
      </PageHeader>

      <Section id="overview" title="Overview">
        <P>
          Odds Data lets an AI model search prediction markets and events, look up a market, read its price history, see which markets are
          trending and compare several markets side by side. It can also read live market data: the order book, prices, spread, last
          trades, open interest, top holders and recent public trades. Prices are implied probabilities from 0 to 1.
        </P>
        <KV
          rows={[
            ['Transport', 'stdio (your MCP client launches the server on your machine)'],
            ['Data', 'Public Polymarket prediction market data'],
            ['Access', 'Read-only. No wallet, trading, order execution or private account access'],
            ['Source', 'The official Polymarket TypeScript SDK (@polymarket/client), through its unauthenticated public client'],
            [
              'Tools',
              <span key="t">
                search_markets, get_market, get_market_history, get_trending_markets, compare_markets, get_order_book, get_market_prices,
                get_market_spread, get_last_trade_prices, get_open_interest, get_market_holders, get_public_trades, search_events
              </span>,
            ],
            ['Requires', 'Node.js 24 or newer'],
            ['Credentials', 'None. There are no API keys or environment variables to set'],
            ['Install', <C key="i">{INSTALL_COMMAND}</C>],
            [
              'npm package',
              <A key="n" href={NPM_URL} external>
                oddsdata-mcp
              </A>,
            ],
          ]}
        />
        <P>
          The server never signs or sends transactions, and no tool takes a wallet address or private key. Holder and trade results include the
          public wallet addresses and display names that Polymarket itself shows. Odds Data is an MCP product, not
          a public HTTP API.
        </P>
        <Callout title="Independent project">Not affiliated with or endorsed by Polymarket.</Callout>
      </Section>

      <Section id="installation" title="Installation">
        <Requirements />
        <P>
          Odds Data is published on npm as{' '}
          <A href={NPM_URL} external>
            oddsdata-mcp
          </A>
          . Your MCP client launches it for you with the command below, so there is nothing to install by hand. <C>npx</C> comes with
          Node.js, and <C>-y</C> skips its confirmation prompt.
        </P>
        <CodeBlock lang="bash" title="Launch command" code={INSTALL_COMMAND} />
        <P>
          Put that command in your client&apos;s MCP configuration, as shown in <A href="#supported-clients">Supported MCP Clients</A>.
          The server needs no arguments and no environment variables.
        </P>

        <Sub id="run-from-source" title="Run from source (development)">
          <P>
            To work on the server itself, build it from a checkout of the Odds Data repository in its <C>mcp/</C> directory and start it.
            The commands use Bun, the tooling the server is built and tested with.
          </P>
          <CodeBlock lang="bash" title="Build and launch" code={RUN_FROM_SOURCE} />
          <P>
            Launched by hand, the server prints one readiness line on stderr and then waits for a client on stdin. Nothing is printed to
            stdout except protocol messages.
          </P>
          <CodeBlock lang="text" title="stderr" code={READY_LINE} />
        </Sub>
      </Section>

      <ClientsSection />

      <ToolsSection />

      <Section id="agent-skill" title="Agent Skill">
        <P>
          The Odds Data Agent Skill is a companion to the MCP server. It gives an AI agent guidance on using the Odds Data tools well:
          which tool to use for which question, how to read implied probabilities and the response fields, and how to handle pagination
          and errors. It is read-only guidance and adds no tools of its own.
        </P>
        <P>
          The skill is the file{' '}
          <A href="https://github.com/Nomad07/oddsdata-mcp/blob/main/skills/odds-data/SKILL.md" external>
            skills/odds-data/SKILL.md
          </A>{' '}
          in the repository. The MCP server works on its own without it.
        </P>
      </Section>

      <Section id="troubleshooting" title="Troubleshooting">
        <Sub id="ts-node" title="Node.js version">
          <P>
            Odds Data needs Node.js 24 or newer because the official Polymarket SDK requires it. Check the version with{' '}
            <C>node --version</C>. A desktop app can launch a different Node.js than your terminal, for example when you use a version
            manager. If so, put the absolute path of the <C>npx</C> that belongs to a Node.js 24 install in <C>command</C> instead of <C>npx</C>.
          </P>
        </Sub>
        <Sub id="ts-connection" title="Connection and configuration">
          <List>
            <li>Make sure the configuration file is valid JSON, with no trailing commas.</li>
            <li>
              Check that <C>command</C> is <C>npx</C> and <C>args</C> is <C>[&quot;-y&quot;, &quot;oddsdata-mcp&quot;]</C>, and that <C>npx</C> is on the
              PATH of the app that launches the server.
            </li>
            <li>
              Restart the client completely after every change to its configuration.
            </li>
            <li>
              Run <C>npx -y oddsdata-mcp</C> in a terminal. If the readiness line appears on stderr, the server itself works and the problem
              is in the client configuration. Stop it with Ctrl+C.
            </li>
            <li>Do not expect output on stdout when running by hand: stdout is reserved for protocol messages.</li>
          </List>
        </Sub>
        <Sub id="ts-identifiers" title="Invalid market IDs or slugs">
          <P>
            An unknown ID or slug returns a <C>not_found</C> error. Use <C>search_markets</C> to find the exact <C>id</C> or <C>slug</C>,
            then pass it to <C>get_market</C>. <C>get_market</C> and <C>get_market_history</C> need exactly one of <C>id</C> and{' '}
            <C>slug</C>. In <C>compare_markets</C>, each failed entry is listed under <C>failed</C> and the rest still return.
          </P>
        </Sub>
        <Sub id="ts-history" title="Empty price history">
          <P>
            Empty <C>points</C> usually mean the market is very new, or that the bucket width you asked for is not stored for that period.
            Try a longer <C>interval</C>, such as <C>1w</C> or <C>max</C>, or remove <C>bucketSeconds</C> so Polymarket picks a width.
          </P>
        </Sub>
        <Sub id="ts-rate-limits" title="Polymarket rate limits">
          <P>
            The official SDK already retries briefly. If Polymarket still limits the request, the tool returns a <C>rate_limited</C> error
            with <C>retryable: true</C> and, when Polymarket supplies one, <C>retryAfterSeconds</C>. Wait that long, then repeat the call.
            Comparing fewer markets or using a smaller <C>limit</C> reduces the load.
          </P>
        </Sub>
        <Sub id="ts-legacy" title="Unsupported legacy multi-outcome markets">
          <P>
            The SDK models only binary (yes/no) markets. Looking up a legacy multi-outcome market returns an{' '}
            <C>unsupported_market</C> error, and such markets are left out of lists. Look up the individual yes/no markets of that event
            instead. Search for the event by name and use the <C>slug</C> of each market.
          </P>
        </Sub>
        <P>
          Questions about Polymarket data itself go to Polymarket: Odds Data only passes through what the official SDK returns. See also the{' '}
          <A href="/">Odds Data home page</A>.
        </P>
      </Section>
    </DocsShell>
  );
}

function Requirements() {
  return (
    <>
      <P>Requirements:</P>
      <List>
        <li>Node.js 24 or newer.</li>
        <li>
          An MCP client that can launch local stdio servers (see <A href="#supported-clients">Supported MCP Clients</A>).
        </li>
        <li>Internet access to reach Polymarket.</li>
      </List>
    </>
  );
}
