# Odds Data MCP server

Read-only prediction market data for AI models, served over MCP (stdio).

Uses only the official SDKs: `@polymarket/client` (public client, no credentials) and `@modelcontextprotocol/server`.

## Tools

| Tool | Purpose |
| --- | --- |
| `search_markets` | Text search; returns markets flattened from events, with pagination cursor. |
| `get_market` | One market by `id` or `slug` (exactly one). |
| `get_market_history` | Price history for the `yes` or `no` outcome. Intervals: `1h`, `6h`, `1d`, `1w`, `1m` (one month), `max`. |
| `get_trending_markets` | Open markets ranked by 24-hour volume, optional tag filter. |
| `compare_markets` | 2-10 markets side by side; failed lookups are reported, not fatal. |

## Usage

```bash
npx -y oddsdata-mcp
```

An MCP client launches this command for you. See the [documentation](https://www.oddsdata.app/docs/mcp) for client configuration.

## Development

Requires Node.js 24 or newer.

```bash
bun install
bun run build       # compile to dist/
bun run typecheck
bun run smoke       # live test against Polymarket (needs a build first)
node dist/index.js  # start the stdio server
```

Logs go to stderr. stdout carries MCP protocol messages only.

## Environment variables

None.

## Links

- Documentation: https://www.oddsdata.app/docs/mcp
- Repository: https://github.com/Nomad07/oddsdata-mcp
- Issues: https://github.com/Nomad07/oddsdata-mcp/issues
- npm: https://www.npmjs.com/package/oddsdata-mcp
