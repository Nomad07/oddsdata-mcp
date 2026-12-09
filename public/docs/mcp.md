# Odds Data MCP Documentation

Odds Data brings public Polymarket prediction market data to AI assistants and agents through 13 read-only tools. It is a standard Model Context Protocol (MCP) server that runs locally over stdio. This document describes Odds Data MCP v0.2.1.

> **Independent project.** Odds Data is not affiliated with or endorsed by Polymarket.

- Website: https://www.oddsdata.app/
- HTML documentation: https://www.oddsdata.app/docs/mcp
- GitHub: https://github.com/Nomad07/oddsdata-mcp
- npm: https://www.npmjs.com/package/oddsdata-mcp
- Agent Skill: https://github.com/Nomad07/oddsdata-mcp/blob/main/skills/odds-data/SKILL.md

## Contents

1. [Overview](#overview)
2. [Read-only access](#read-only-access)
3. [Installation](#installation)
4. [Supported MCP clients](#supported-mcp-clients)
5. [Tools](#tools)
6. [The market object](#the-market-object)
7. [Errors](#errors)
8. [Agent Skill](#agent-skill)
9. [Troubleshooting](#troubleshooting)
10. [Links](#links)

## Overview

Odds Data lets an AI model search prediction markets and events, look up a market, read its price history, see which markets are trending and compare several markets side by side. It can also read live market data: the order book, prices, spread, last trades, open interest, top holders and recent public trades. Prices are implied probabilities from 0 to 1.

| | |
| --- | --- |
| Transport | stdio (your MCP client launches the server on your machine) |
| Data | Public Polymarket prediction market data |
| Access | Read-only. No wallet, trading, order execution or private account access |
| Source | The official Polymarket TypeScript SDK (`@polymarket/client`), through its unauthenticated public client |
| Tools | 13: `search_markets`, `get_market`, `get_market_history`, `get_trending_markets`, `compare_markets`, `get_order_book`, `get_market_prices`, `get_market_spread`, `get_last_trade_prices`, `get_open_interest`, `get_market_holders`, `get_public_trades`, `search_events` |
| Requires | Node.js 24 or newer |
| Credentials | None. There are no API keys or environment variables to set |
| Cost | No subscription and no payment required |
| Install | `npx -y oddsdata-mcp` |
| npm package | [oddsdata-mcp](https://www.npmjs.com/package/oddsdata-mcp) |
| License | MIT |

Odds Data is an MCP product, not a public HTTP API. There is no hosted endpoint.

## Read-only access

Odds Data only reads public market data. It does not trade, place or cancel orders, or move money. It has no wallet, signing or payment features and no access to private account data. **The server does not support trading or wallet access**, and no tool accepts a wallet address or a private key. It needs no credentials and reads no environment variables.

Holder and trade results include the public wallet addresses and display names that Polymarket itself shows. Profile text and images are left out.

Every tool is annotated read-only and idempotent.

## Installation

Requirements:

- Node.js 24 or newer.
- An MCP client that can launch local stdio servers (see [Supported MCP clients](#supported-mcp-clients)).
- Internet access to reach Polymarket.

Odds Data is published on npm as [`oddsdata-mcp`](https://www.npmjs.com/package/oddsdata-mcp). Your MCP client launches it for you with the command below, so there is nothing to install by hand. `npx` comes with Node.js, and `-y` skips its confirmation prompt.

```bash
npx -y oddsdata-mcp
```

Put that command in your client's MCP configuration. The server needs no arguments and no environment variables.

### Run from source (development)

To work on the server itself, build it from a checkout of the repository in its `mcp/` directory. The commands use [Bun](https://bun.sh), the tooling the server is built and tested with.

```bash
# in the mcp/ directory of the Odds Data repository
bun install
bun run build
node dist/index.js
```

Launched by hand, the server prints one readiness line on stderr and then waits for a client on stdin. Nothing is printed to stdout except protocol messages.

```text
[oddsdata] info: oddsdata 0.2.1 running on stdio (read-only)
```

## Supported MCP clients

Compatible with Claude Desktop, Kimi Code, Qwen Code and other MCP-compatible applications, AI agents, and clients - including future clients that support the Model Context Protocol (MCP).

Odds Data is a local stdio MCP server, so it works with any MCP client that can launch a local server process. The clients below have setup instructions here, and they all document support for local stdio servers. The list is not exhaustive. Each one registers the server in its own place, but they all run the same command (`npx -y oddsdata-mcp`, Node.js 24 or newer) and use the same key, `oddsdata`. The one exception is the Claude Desktop extension, which bundles the server and uses the Node.js built into Claude Desktop. None of them needs a remote endpoint, and Odds Data has none. Clients that accept only a remote HTTP MCP URL cannot use Odds Data.

| Client | Where it is configured | Format |
| --- | --- | --- |
| Claude Desktop | Desktop Extension (`.mcpb`), or `claude_desktop_config.json` | Extension, or JSON (`mcpServers`) |
| Kimi Code | `/plugins install`, or `~/.kimi-code/mcp.json` | Plugin, or JSON (`mcpServers`) |
| Qwen Code | `qwen extensions install`, or `~/.qwen/settings.json` | Extension, or JSON (`mcpServers`) |
| Claude Code | `claude mcp add`, or `.mcp.json` | CLI, or JSON (`mcpServers`) |
| OpenAI Codex | `~/.codex/config.toml`, or `codex mcp add` | TOML, or CLI |
| Cursor | `~/.cursor/mcp.json` or `.cursor/mcp.json` | JSON (`mcpServers`) |
| VS Code (GitHub Copilot) | `~/.copilot/mcp-config.json` or `.mcp.json` | JSON (`mcpServers`) |
| Windsurf | `mcp_config.json` | JSON (`mcpServers`) |
| Cline | `cline_mcp_settings.json` | JSON (`mcpServers`) |
| Roo Code | `mcp_settings.json` or `.roo/mcp.json` | JSON (`mcpServers`) |
| Gemini CLI | `~/.gemini/settings.json` or `.gemini/settings.json` | JSON (`mcpServers`) |
| Zed | `settings.json` | JSON (`context_servers`) |
| Continue | `.continue/mcpServers/*.yaml` | YAML (`mcpServers`) |
| Goose | `~/.config/goose/config.yaml` | YAML (`extensions`) |
| JetBrains AI Assistant | Settings, Tools, AI Assistant, Model Context Protocol (MCP) | JSON (`mcpServers`) |
| Other Compatible MCP Clients | Any client that can launch a local stdio server | See below |

### Shared configuration

Claude Desktop, Kimi Code, Qwen Code, Claude Code, Cursor, VS Code, Windsurf, Cline, Roo Code, Gemini CLI and JetBrains AI Assistant read the same `mcpServers` JSON object. If the file already lists other servers, add `oddsdata` inside the existing `mcpServers` object. No `env` block is needed.

```json
{
  "mcpServers": {
    "oddsdata": {
      "command": "npx",
      "args": ["-y", "oddsdata-mcp"]
    }
  }
}
```

Client-specific notes. The entry is identical everywhere; only the file differs, so each note names the file and does not repeat the entry.

- **Claude Desktop:** two ways to run Odds Data. Use one of them, not both, so the server is not listed twice.
  - **Option 1: Desktop Extension (`.mcpb`).** A ready-to-install package of Odds Data. It bundles the server and runs on the Node.js built into Claude Desktop, so you do not need to install Node.js. It supports macOS and Windows.
    1. Download [`oddsdata-mcp-0.2.1.mcpb`](https://github.com/Nomad07/oddsdata-mcp/releases/download/v0.2.1/oddsdata-mcp-0.2.1.mcpb) from the [v0.2.1 release](https://github.com/Nomad07/oddsdata-mcp/releases/tag/v0.2.1). To check the download, compare its SHA-256 hash with the matching line in the release's `SHA256SUMS` (`shasum -a 256 oddsdata-mcp-0.2.1.mcpb` on macOS, `Get-FileHash .\oddsdata-mcp-0.2.1.mcpb -Algorithm SHA256` in Windows PowerShell).
    2. In Claude Desktop, go to **Settings, Desktop app** and select **Manage** next to **Extensions** (in the older layout: **Settings, Extensions**).
    3. Click **Advanced settings**, find the **Extension Developer** section, and click **Install Extension...**.
    4. Select the downloaded `.mcpb` file and follow the prompts.
    5. To check the connection, click the **+** button at the bottom of the chat box and choose **Connectors**: Odds Data should be listed with its thirteen tools. Then ask, for example: `Use Odds Data to show the 5 most traded open prediction markets right now.`

    Extensions that are not from Claude's directory are not updated automatically. To update, download the newer `.mcpb` from the latest release and install it the same way.
  - **Option 2: manual configuration (JSON).** Open **Settings, Developer, Edit Config** from the Claude menu, which opens `claude_desktop_config.json`. It lives at `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS, `%APPDATA%\Claude\claude_desktop_config.json` on Windows and `~/.config/Claude/claude_desktop_config.json` on Linux. Add the shared entry. Then:
    1. Save the file and quit Claude Desktop completely, then open it again. A configuration change is only read at start-up.
    2. Click the **Add files, connectors, and more** indicator in the chat box, point at **Connectors**, and choose **Manage connectors**. `oddsdata` should be listed with its thirteen tools.
    3. Ask a question that needs the data, for example: `Use Odds Data to show the 5 most traded open prediction markets right now.`
- **Kimi Code:** two ways to run Odds Data. Use one of them, not both.
  - **Option 1: native plugin.** The repository ships a plugin manifest, `kimi.plugin.json`, which declares the `oddsdata` MCP server and the Odds Data Agent Skill. Inside Kimi Code, run:

    ```text
    /plugins install https://github.com/Nomad07/oddsdata-mcp
    ```

    This installs the latest GitHub release, currently v0.2.1. To pin that version, use `https://github.com/Nomad07/oddsdata-mcp/releases/tag/v0.2.1` instead. Plugin changes only apply after you run `/reload` or start a new session with `/new`. The plugin's server is started with `npx -y oddsdata-mcp`, so Node.js 24 or newer is needed.

    - `/plugins info oddsdata-mcp` shows the plugin details and any diagnostics.
    - `/mcp` lists the MCP servers in the session and their connection status.
    - The Agent Skill is available as `/skill:oddsdata-mcp:odds-data`.
    - `/plugins` opens the plugin manager. In its Installed tab you can disable or remove the plugin, and press Enter to update it when an update is available. `/plugins mcp disable oddsdata-mcp oddsdata` turns off only the server (then run `/reload`).
  - **Option 2: manual configuration (JSON).** Add this entry under `mcpServers` in `~/.kimi-code/mcp.json`. It uses the same command as every other client, `npx -y oddsdata-mcp`:

    ```json
    {
      "oddsdata": {
        "command": "npx",
        "args": ["-y", "oddsdata-mcp"]
      }
    }
    ```

    Save the file, then start a new Kimi Code session (`/new`). Run `/mcp` to check the connection, and `/mcp-config` to manage the MCP configuration.
- **Qwen Code:** two ways to run Odds Data. Use one of them, not both.
  - **Option 1: native extension.** The repository ships an extension manifest, `qwen-extension.json`, which declares the `oddsdata` MCP server and the Odds Data Agent Skill. Install it from a terminal:

    ```bash
    qwen extensions install https://github.com/Nomad07/oddsdata-mcp
    ```

    This installs the latest GitHub release, currently v0.2.1. Restart Qwen Code afterwards, because changes made with `qwen extensions` commands only reach running sessions on restart. Inside Qwen Code you can instead run `/extensions install https://github.com/Nomad07/oddsdata-mcp`, which takes effect immediately without a restart. The extension's server is started with `npx -y oddsdata-mcp`, so Node.js 24 or newer is needed.

    - `qwen extensions list` shows the installed extension with its MCP server and skill.
    - `/mcp` views and manages the connected MCP servers.
    - `/skills` lists the available skills, including the Odds Data Agent Skill.
    - Qwen Code installs a copy of the extension, so run `qwen extensions update oddsdata-mcp` to get a newer release. `qwen extensions disable oddsdata-mcp` and `qwen extensions uninstall oddsdata-mcp` turn it off or remove it.
  - **Option 2: manual configuration (JSON).** Add this entry under `mcpServers` in `~/.qwen/settings.json`. It uses the same command as every other client, `npx -y oddsdata-mcp`:

    ```json
    {
      "oddsdata": {
        "command": "npx",
        "args": ["-y", "oddsdata-mcp"]
      }
    }
    ```

    Save the file and restart Qwen Code. Run `/mcp` to view and manage the connected MCP servers.
- **Claude Code:** add the server with one command. `--scope user` makes it available in every project, and the `--` separates Claude's options from the server command:

  ```bash
  claude mcp add --transport stdio --scope user oddsdata -- npx -y oddsdata-mcp
  ```

  To share it with a team, use `--scope project` instead, or put the shared entry in a `.mcp.json` file in the project root. Check it with `claude mcp list`, or `/mcp` inside Claude Code.
- **Cursor:** add the shared entry to `~/.cursor/mcp.json` for every project, or to `.cursor/mcp.json` in one project. Then open Cursor's MCP settings and check that `oddsdata` is enabled with its thirteen tools.
- **VS Code (GitHub Copilot):** the Copilot setup reads the same top-level `mcpServers` object from `~/.copilot/mcp-config.json` (all workspaces) or `.mcp.json` in the workspace root. VS Code's own examples add `"type": "stdio"`:

  ```json
  {
    "mcpServers": {
      "oddsdata": {
        "type": "stdio",
        "command": "npx",
        "args": ["-y", "oddsdata-mcp"]
      }
    }
  }
  ```

  You can also add it with **Chat: Open Customizations**, **MCP Servers**, **Add Server**. VS Code's documentation treats `.vscode/mcp.json`, which uses a `servers` key instead, as the format of its deprecated Local harness, so use the files above for new setups.
- **Windsurf:** in Cascade, use **Open MCP config file** from the MCP menu, or **Settings, Tools, Windsurf Settings, Add Server**. Add the shared entry to the `mcp_config.json` it opens, then press the refresh button in Cascade.
- **Cline:** in the Cline panel, click the **MCP Servers** icon, open **Configure**, and click **Configure MCP Servers**. This opens `cline_mcp_settings.json`. Add the shared entry under `mcpServers`.
- **Roo Code:** click the MCP icon in the Roo Code pane, scroll to the bottom, and choose **Edit Global MCP** (`mcp_settings.json`) or **Edit Project MCP** (`.roo/mcp.json`). Add the shared entry. A project entry overrides a global entry with the same name.
- **Gemini CLI:** add the shared entry to `~/.gemini/settings.json` (all projects) or `.gemini/settings.json` (one project). Run `/mcp` inside Gemini CLI to confirm the server is connected.
- **JetBrains AI Assistant:** go to **Settings, Tools, AI Assistant, Model Context Protocol (MCP)**, click **Add**, and paste the shared entry as the JSON configuration. Choose whether the server is global or project-level, then click **OK** and **Apply**. The Status column shows the connection. If you already use Claude Desktop, **Import from Claude** reuses its configuration.

### Clients with a different format

**OpenAI Codex:** use the CLI:

```bash
codex mcp add oddsdata -- npx -y oddsdata-mcp
```

Or edit `~/.codex/config.toml` (or `.codex/config.toml` in a project). Codex uses TOML, not the shared JSON:

```toml
[mcp_servers.oddsdata]
command = "npx"
args = ["-y", "oddsdata-mcp"]
```

Run `codex mcp list`, or `/mcp` in the Codex terminal UI, to see the active servers.

**Zed:** Zed names the key `context_servers`, not `mcpServers`. Open the settings file (`zed: open settings file`) or **Settings, AI, MCP Servers, Add Server**, and add:

```json
{
  "context_servers": {
    "oddsdata": {
      "command": "npx",
      "args": ["-y", "oddsdata-mcp"]
    }
  }
}
```

In **Settings, AI, MCP Servers**, a green dot next to `oddsdata` means the server is active.

**Continue:** Continue reads YAML. Create `.continue/mcpServers/oddsdata.yaml` at the top level of your workspace. MCP tools are only available in Continue's agent mode.

```yaml
name: Odds Data
version: 0.0.1
schema: v1
mcpServers:
  - name: oddsdata
    type: stdio
    command: npx
    args:
      - "-y"
      - oddsdata-mcp
```

**Goose:** Goose calls servers extensions. In goose Desktop, open **Extensions**, then **Add custom extension**, choose **Standard IO**, and enter `npx -y oddsdata-mcp` as the command. Or run `goose configure`, or add the extension to `~/.config/goose/config.yaml`:

```yaml
extensions:
  oddsdata:
    name: oddsdata
    type: stdio
    cmd: npx
    args: ["-y", "oddsdata-mcp"]
    enabled: true
    timeout: 300
```

### Other Compatible MCP Clients

Compatibility is not limited to the clients above. Any other MCP client that can launch a local stdio server should be able to use Odds Data with the same two settings: a command and its arguments. There is nothing else to configure.

```text
command: npx
args:    ["-y", "oddsdata-mcp"]
env:     none required
```

- The server reads JSON-RPC messages from stdin and writes only protocol messages to stdout. Diagnostics go to stderr. Stdout must contain only MCP protocol messages, so nothing else should be printed to it.
- It needs outbound internet access to reach Polymarket and Node.js 24 or newer on the machine that runs it.
- Clients that only accept a remote HTTP MCP URL cannot use it. Odds Data runs over stdio only and has no remote endpoint.

## Tools

Odds Data exposes 13 read-only tools. Every tool result is a single JSON text block. Prices are numbers from 0 to 1, so the price of the yes outcome is its implied probability. A value of `null` means Polymarket did not provide it. Tool inputs are validated before any lookup; invalid input is rejected with a plain-text message.

| Tool | Purpose |
| --- | --- |
| [`search_markets`](#search_markets) | Search markets by text |
| [`get_market`](#get_market) | One market by ID or slug |
| [`get_market_history`](#get_market_history) | Price history of the yes or no outcome |
| [`get_trending_markets`](#get_trending_markets) | Open markets ranked by 24-hour volume |
| [`compare_markets`](#compare_markets) | 2 to 10 markets side by side |
| [`get_order_book`](#get_order_book) | Bids and asks of one outcome |
| [`get_market_prices`](#get_market_prices) | Live midpoint, best bid and best ask |
| [`get_market_spread`](#get_market_spread) | Bid-ask spread |
| [`get_last_trade_prices`](#get_last_trade_prices) | Price and side of the latest trade |
| [`get_open_interest`](#get_open_interest) | Open interest in USDC |
| [`get_market_holders`](#get_market_holders) | Top holders of each outcome |
| [`get_public_trades`](#get_public_trades) | Recent public trades |
| [`search_events`](#search_events) | Search events by text |

Several tools take a list of market references. Each entry in such a list is a numeric market ID, a market slug, or a polymarket.com URL.

### search_markets

Searches public Polymarket markets by text. Polymarket searches by event, so markets are flattened out of each matching event and the event is attached to every market. By default only open markets are returned.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | yes | Search text, 1 to 200 characters (trimmed). |
| `limit` | integer | no | Maximum markets to return, 1 to 50. Default 10. |
| `includeClosed` | boolean | no | Include closed or resolved markets. Default `false`. |
| `cursor` | string | no | The `nextCursor` from a previous result. Use it only with the same query. |

Example call:

```json
{ "query": "iran", "limit": 1 }
```

Output: `query`, `count`, `markets`, `truncated`, `hasMore`, `nextCursor` and an optional `note`. Each market is a [market object](#the-market-object) plus an `event` object (`id`, `slug`, `title`, `category`, `active`, `closed`, `volume24h`, `volume`, `liquidity`, `marketCount`).

Notes:

- **Pagination:** when `hasMore` is true, pass `nextCursor` as `cursor` to continue. If `limit` is reached part-way through a page of results, `truncated` is true and the cursor resumes at the first market not returned, so no markets are skipped. A cursor is only valid for the query that produced it.
- In search results the market's own `events` and `tags` arrays are empty; use the `event` field instead.
- Closed markets are filtered out of each page after Polymarket returns it. To fill the requested `limit`, the tool fetches up to 5 pages. If the 5-page cap is reached first, `hasMore` is `true` and `nextCursor` continues the search.
- Polymarket serves a limited number of search pages per query, so very broad searches cannot be paged to the end.
- A query with no matches returns an empty list and a note, not an error.

### get_market

Fetches one market by ID or slug, including its description, both outcomes with token IDs and prices, volume, liquidity, dates and status.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | one of `id` / `slug` | Polymarket market ID (numeric string). |
| `slug` | string | one of `id` / `slug` | Polymarket market slug. |

Provide exactly one of the two. Sending both, or neither, is rejected before any lookup.

Example call:

```json
{ "slug": "will-the-us-invade-iran-before-2027" }
```

Output: `{ "market": { ... } }`, a [market object](#the-market-object) that also includes `description` and `resolutionSource`.

Notes: only binary (yes/no) markets are supported. A legacy multi-outcome market returns an `unsupported_market` error, and an unknown ID or slug returns `not_found`.

### get_market_history

Returns historical prices for the yes or no outcome of a market. The market is looked up first, then the token ID of the chosen outcome is used to fetch the history. Prices are implied probabilities from 0 to 1, oldest first.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | one of `id` / `slug` | Market ID. |
| `slug` | string | one of `id` / `slug` | Market slug. |
| `outcome` | `"yes"` \| `"no"` | no | Outcome to chart. Default `"yes"`. |
| `interval` | `"1h"` \| `"6h"` \| `"1d"` \| `"1w"` \| `"1m"` \| `"max"` | no | Lookback window. Default `"1d"`. `"1m"` means one month, and `"max"` is the full life of the market. |
| `bucketSeconds` | integer | no | Bucket width in seconds, 60 to 86400. Omit to let Polymarket choose. Minimum 300 for `"1w"` and 600 for `"1m"` and `"max"`. |
| `maxPoints` | integer | no | Maximum points returned, 2 to 2000. Default 200. Longer series are evenly downsampled, keeping the first and last point. |

Example call:

```json
{ "slug": "will-the-us-invade-iran-before-2027", "outcome": "yes", "interval": "1w", "maxPoints": 3 }
```

Output: `market` (`id`, `slug`, `question`), `outcome` (`outcome`, `label`, `tokenId`), `interval`, `totalPoints`, `returnedPoints`, `seriesTruncated`, `summary`, `points` and an optional `note`.

- `totalPoints` is the number of points Polymarket returned and `returnedPoints` is how many are in `points` after downsampling.
- `summary` (`firstPrice`, `lastPrice`, `change`, `min`, `max`) is computed from all points Polymarket returned, and is `null` when there are none. `change` is in probability points.
- Each point has `time` (ISO 8601), `timestampMs` (Unix time in milliseconds), `price` and `resolutionSeconds`.

Notes:

- Points can be unevenly spaced. Read `resolutionSeconds` on each point instead of assuming a fixed step.
- Requesting a bucket width that Polymarket no longer stores for that period returns an empty result. Polymarket keeps 1-minute data for at least 7 days, 5-minute data for at least 60 days and 30-minute data for at least 90 days; 3-hour and 12-hour data are kept permanently.
- With `interval: "max"` and no `bucketSeconds`, Polymarket uses 12-hour buckets.
- Only the first page of the series (up to 10,000 points) is read. If more exist, `seriesTruncated` is true.
- A very new market can have no history yet. The result then has empty `points`, a `null` summary and a note.
- Resolved markets can end with a settlement point whose `resolutionSeconds` is 0, as described in Polymarket's documentation.

### get_trending_markets

Lists currently open markets ranked by 24-hour trading volume, highest first. Optionally restrict the list to a category or tag.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `limit` | integer | no | Number of markets, 1 to 50. Default 10. |
| `tag` | string | no | A Polymarket tag slug such as `"politics"`, or a numeric tag ID. An unknown tag returns a `not_found` error. |

Example call:

```json
{ "limit": 1 }
```

Output: `rankedBy`, `tag` (`id`, `slug`, `label`; only when a tag was used), `count`, `markets` and an optional `note`. Each market is the [market object](#the-market-object) with a `rank` added.

Notes: the ranking is done by Polymarket on its 24-hour volume field and is not re-ranked or deduplicated. Sports markets often hold the top positions, so use a tag to narrow the list. Several markets of the same event can appear separately.

### compare_markets

Fetches 2 to 10 markets in parallel and returns their facts side by side. It returns data only: there is no analysis or conclusion.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `markets` | string[] | yes | 2 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL. |

Example call:

```json
{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}
```

Output: `requested`, `succeeded`, `failedCount`, `markets`, `failed` and, when repeated entries were dropped, `duplicatesRemoved` and `duplicates` (each with `requested` and `duplicateOf`). Each market is the [market object](#the-market-object) with a `requested` field holding the identifier you sent. Each entry in `failed` has `requested` and an `error` object.

Notes:

- A lookup that fails is listed under `failed` and does not fail the others, so check `failedCount`.
- A market given more than once is included once, whether the entries are identical or are different identifiers of the same market (for example its slug and its numeric ID). The first entry is kept. At least 2 different markets are needed.
- Legacy multi-outcome markets appear under `failed` with an `unsupported_market` error.

### get_order_book

Returns the current public order book for the yes or no outcome of a market: the resting bids and asks with their size in shares. The market is looked up first, then the token ID of the chosen outcome is used to read the book.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | one of `id` / `slug` | Market ID. |
| `slug` | string | one of `id` / `slug` | Market slug. |
| `outcome` | `"yes"` \| `"no"` | no | Outcome to read. Default `"yes"`. |
| `depth` | integer | no | Price levels returned per side, 1 to 100. Default 10. |

Example call:

```json
{ "slug": "will-the-us-invade-iran-before-2027", "outcome": "yes", "depth": 3 }
```

Output: `market` (`id`, `slug`, `question`), `outcome` (`outcome`, `label`, `tokenId`), `depth`, `book`, `summary`, `bids`, `asks` and `truncated`.

- `bids` are sorted highest price first and `asks` lowest price first, so the first entry of each is the best price. Every level has `price` (0 to 1), `size` in shares and `cumulativeSize` (the shares resting at that level and every better one).
- `summary` has `bestBid`, `bestAsk`, `midpoint`, `spread`, `bidLevels`, `askLevels`, `bidSizeTotal` and `askSizeTotal`, always for the whole book.
- `book` has `timestamp` (ISO 8601), `hash`, `tickSize`, `minOrderSize`, `negRisk` and `lastTradePrice`.

Notes: a book is a snapshot and changes constantly. `truncated` is true when more levels exist than `depth` returned. When one side is empty, `midpoint` and `spread` are `null`.

### get_market_prices

Returns live prices for 1 to 10 markets: for the yes and no outcome of each, the midpoint, best bid and best ask. They are read from the order book, so they are fresher than the prices in the market object.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `markets` | string[] | yes | 1 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL. |

Example call:

```json
{
  "markets": [
    "will-the-us-invade-iran-before-2027",
    "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249"
  ]
}
```

Output: `requested`, `succeeded`, `failedCount`, `markets`, `failed` and, when repeated entries were dropped, `duplicatesRemoved`. Each market has `requested`, `market` (`id`, `slug`, `question`), `impliedProbabilityYes` (the midpoint of the yes outcome) and `outcomes`. Each outcome has `outcome`, `label`, `tokenId`, `midpoint`, `bestBid` and `bestAsk`, all 0 to 1.

Notes: a lookup that fails is listed under `failed` and does not fail the others. If every lookup fails, the first error is returned instead. A market given more than once is included once. A price is `null` when Polymarket has no quote for it, for example when a side of the book is empty.

### get_market_spread

Returns the current bid-ask spread, the best ask minus the best bid, for the yes and no outcome of 1 to 10 markets. A wide spread means a thin or uncertain market.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `markets` | string[] | yes | 1 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL. |

Example call:

```json
{ "markets": ["will-the-us-invade-iran-before-2027"] }
```

Output: the same top-level fields as `get_market_prices`. Each market has `requested`, `market`, `spreadYes` and `outcomes`; each outcome has `outcome`, `label`, `tokenId` and `spread` in price units (0 to 1).

Notes: the spread is a snapshot. Use `get_order_book` to see the depth behind it. Failed and repeated lookups are handled as in `get_market_prices`.

### get_last_trade_prices

Returns the price and side of the most recent trade in the yes and no outcome of 1 to 10 markets.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `markets` | string[] | yes | 1 to 10 identifiers. Each entry is a numeric market ID, a market slug, or a polymarket.com URL. |

Example call:

```json
{ "markets": ["will-the-us-invade-iran-before-2027"] }
```

Output: the same top-level fields as `get_market_prices`. Each outcome has `outcome`, `label`, `tokenId`, `lastTradePrice` (0 to 1) and `lastTradeSide` (`BUY` or `SELL`).

Notes: both fields are `null` for an outcome that has never traded. The result does not include the time of the trade: use `get_public_trades` for that. In a quiet market the last trade can be well away from the current midpoint.

### get_open_interest

Returns open interest in USDC, the total value of positions currently held. Pass 1 to 10 markets for per-market figures, or omit `markets` for the global total across Polymarket.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `markets` | string[] | no | 1 to 10 identifiers (market ID, slug or polymarket.com URL). Omit for the global total. |

Example calls:

```json
{ "markets": ["will-the-us-invade-iran-before-2027"] }
```

```json
{}
```

Output with `markets`: `scope` (`"markets"`), `requested`, `succeeded`, `failedCount`, `markets`, `failed`, optional `duplicatesRemoved` and an optional `note`. Each market has `requested`, `market`, `conditionId` and `openInterestUsdc`. Output without `markets`: `{ "scope": "global", "openInterestUsdc": <number> }`.

Notes: `openInterestUsdc` is `null` when Polymarket reports no figure for a market, and the result then carries a note. Failed and repeated lookups are handled as in `get_market_prices`.

### get_market_holders

Lists the top holders of the yes and no outcome of a market, largest first. Each holder is a public wallet address with the display name it chose and the shares it holds.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | one of `id` / `slug` | Market ID. |
| `slug` | string | one of `id` / `slug` | Market slug. |
| `limit` | integer | no | Top holders returned per outcome, 1 to 50. Default 10. |
| `minShares` | number | no | Only holders with at least this many shares (0 or more). |
| `includePnl` | boolean | no | Add average entry price, current value and profit and loss per holder. Default `false`. |
| `cursor` | string | no | The `nextCursor` from a previous result. Use it only with the same market and filters. |

Example call:

```json
{ "slug": "will-the-us-invade-iran-before-2027", "limit": 2 }
```

Output: `market`, `conditionId`, `limitPerOutcome`, `outcomes`, `hasMore`, `nextCursor` and an optional `note`. Each outcome has `outcome`, `label`, `tokenId`, `holderCount` and `holders`. Each holder has `wallet`, `shares`, `name`, `pseudonym` and `verified`. With `includePnl`, each holder also has `avgPrice`, `entryCostUsdc`, `currentPrice`, `currentValueUsdc`, `realizedPnlUsdc`, `unrealizedPnlUsdc` and `totalPnlUsdc`.

Notes:

- **Pagination:** when `hasMore` is true, pass `nextCursor` as `cursor` to read the next holders of each outcome. A cursor is only valid for the query that produced it.
- Only public data is returned: the wallet addresses and display names are the ones shown on Polymarket. No tool accepts a wallet address, and profile text and images are left out.
- Holdings are shares of one outcome, so a wallet can appear under both outcomes.

### get_public_trades

Lists recent public trades, newest first: for one market, or across all of Polymarket when no market is given.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | no | Market ID. Give at most one of `id` / `slug`. Omit both for the global feed. |
| `slug` | string | no | Market slug. |
| `side` | `"buy"` \| `"sell"` | no | Only trades on this side. |
| `minTradeUsdc` | number | no | Only trades worth at least this many USDC (price times shares). |
| `limit` | integer | no | Number of trades, 1 to 100. Default 20. |
| `cursor` | string | no | The `nextCursor` from a previous result. Use it only with the same filters. |

Example call:

```json
{ "slug": "will-the-us-invade-iran-before-2027", "limit": 2 }
```

Output: `scope` (`"market"` or `"global"`), `market` (when scoped), `count`, `trades`, `hasMore`, `nextCursor` and an optional `note`. Each trade has `time`, `timestampMs`, `side`, `outcome`, `outcomeIndex`, `price` (0 to 1), `shares`, `valueUsdc`, `assetId`, `conditionId`, `market` (`title`, `slug`, `eventSlug`), `trader` (`wallet`, `name`, `pseudonym`) and `transactionHash`.

Notes:

- **Pagination:** when `hasMore` is true, pass `nextCursor` as `cursor` to continue to older trades.
- By default Polymarket returns one row per match, from the taker's side, and leaves out dust trades below 0.01 shares.
- Only the recent feed is served. There is no filter by trader: no tool accepts a wallet address.

### search_events

Searches public Polymarket events by text. An event groups related markets, for example every candidate in one election. Use `search_markets` instead when you want individual markets. By default only open events are returned.

| Input | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | yes | Search text, 1 to 200 characters (trimmed). |
| `limit` | integer | no | Maximum events to return, 1 to 25. Default 10. |
| `includeClosed` | boolean | no | Include closed or resolved events. Default `false`. |
| `maxMarketsPerEvent` | integer | no | Markets listed under each event, busiest first, 0 to 20. Default 5. Use 0 to leave the list out. |
| `cursor` | string | no | The `nextCursor` from a previous result. Use it only with the same query and filters. |

Example call:

```json
{ "query": "iran", "limit": 1, "maxMarketsPerEvent": 2 }
```

Output: `query`, `count`, `events`, `hasMore`, `nextCursor` and an optional `note`. Each event has `id`, `slug`, `title`, `category`, `active`, `closed`, `volume24h`, `volume`, `liquidity`, `openInterest`, `marketCount`, `startDate`, `endDate`, `tags` (`id`, `slug`, `label`) and, unless `maxMarketsPerEvent` is 0, a short `markets` list (`id`, `slug`, `question`, `closed`, `impliedProbabilityYes`, `volume24h`) with `marketsTruncated`.

Notes:

- **Pagination:** when `hasMore` is true, pass `nextCursor` as `cursor` to continue. A cursor is only valid for the query that produced it.
- Polymarket serves a limited number of search pages per query, so very broad searches cannot be paged to the end.
- Events are not market objects. Pass a market's `id` or `slug` to `get_market` for its full facts.
- A query with no matches returns an empty list and a note, not an error.

## The market object

`search_markets`, `get_market`, `get_trending_markets` and `compare_markets` return markets in the same shape. Fields marked as added are only present in the tool named. The other tools return the results described in their own sections.

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | Polymarket market ID. |
| `slug`, `question`, `category`, `conditionId` | string \| null | Identifiers and text. |
| `status` | object | `active`, `closed`, `archived`, `acceptingOrders`, `resolutionStatus`, `startDate`, `endDate`, `closedTime`. Dates are ISO 8601 strings. |
| `outcomes` | array of 2 | One entry for yes and one for no: `outcome`, `label`, `tokenId` and `price` (0 to 1). |
| `impliedProbabilityYes` | number \| null | The current price of the yes outcome, 0 to 1. |
| `prices` | object | `bestBid`, `bestAsk`, `lastTradePrice`, `spread`. |
| `priceChange` | object | Change in the yes price over `1h`, `1d`, `1w`, `1m` (one month) and `1y`, as reported by Polymarket. |
| `volume` | object | `total`, `last24h`, `last1w`, `last1m`, `last1y`. |
| `liquidity` | number \| null | Liquidity as reported by Polymarket. |
| `events`, `tags` | array | Related events (`id`, `slug`, `title`) and tags (`id`, `slug`, `label`). Empty in search results. |
| `description`, `resolutionSource` | string \| null | Added by `get_market` only. |
| `event` | object | Added by `search_markets` only. |
| `rank` | integer | Added by `get_trending_markets` only. |
| `requested` | string | Added by `compare_markets` only. |

Example (`get_market`, shortened):

```json
{
  "market": {
    "id": "665374",
    "slug": "will-the-us-invade-iran-before-2027",
    "question": "Will the U.S. invade Iran before 2027?",
    "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
    "status": { "active": true, "closed": false, "archived": false, "acceptingOrders": true, "endDate": "2027-01-01T04:59:00Z" },
    "outcomes": [
      { "outcome": "yes", "label": "Yes", "tokenId": "5511...9123", "price": 0.055 },
      { "outcome": "no", "label": "No", "tokenId": "1910...9241", "price": 0.945 }
    ],
    "impliedProbabilityYes": 0.055,
    "prices": { "bestBid": 0.05, "bestAsk": 0.06, "lastTradePrice": 0.06, "spread": 0.01 },
    "volume": { "total": 81780690.38, "last24h": 49406.46 },
    "liquidity": 294316.04
  }
}
```

Live market data changes constantly, so treat examples as illustrations, not current data.

## Errors

When a lookup fails, the result has `isError: true` and a JSON body with a stable `error.code`. The codes are `rate_limited`, `invalid_input`, `not_found`, `unsupported_market`, `upstream_error`, `network_error`, `aborted` and `internal_error`. `retryable` says whether trying again may help, and `retryAfterSeconds` is included when Polymarket supplies a delay.

```json
{
  "error": { "code": "not_found", "message": "slug not found", "retryable": false },
  "context": { "tool": "get_market", "slug": "no-such-market-slug" }
}
```

Input that fails validation, such as sending both `id` and `slug`, is rejected before any lookup with a plain-text message:

```text
Input validation error: Invalid arguments for tool get_market: Provide exactly one market identifier: either `id` or `slug`.
```

## Agent Skill

The Odds Data Agent Skill is a companion to the MCP server for compatible AI coding agents. It gives an agent guidance on using the Odds Data tools well: which tool to use for which question, how to read implied probabilities and the response fields, and how to handle pagination and errors. It is read-only guidance and adds no tools of its own. The MCP server works on its own without it.

The skill is the file [skills/odds-data/SKILL.md](https://github.com/Nomad07/oddsdata-mcp/blob/main/skills/odds-data/SKILL.md) in the repository.

## Troubleshooting

**Node.js version.** Odds Data needs Node.js 24 or newer because the official Polymarket SDK requires it. Check the version with `node --version`. A desktop app can launch a different Node.js than your terminal, for example when you use a version manager. If so, put the absolute path of the `npx` that belongs to a Node.js 24 install in `command` instead of `npx`.

**Connection and configuration.**

- Make sure the configuration file is valid JSON, with no trailing commas.
- Check that `command` is `npx` and `args` is `["-y", "oddsdata-mcp"]`, and that `npx` is on the PATH of the app that launches the server.
- Restart the client completely after every change to its configuration.
- Run `npx -y oddsdata-mcp` in a terminal. If the readiness line appears on stderr, the server itself works and the problem is in the client configuration. Stop it with Ctrl+C.
- Do not expect output on stdout when running by hand: stdout is reserved for protocol messages.

**Invalid market IDs or slugs.** An unknown ID or slug returns a `not_found` error. Use `search_markets` to find the exact `id` or `slug`, then pass it to `get_market`. Tools that take a single market need exactly one of `id` and `slug`. In the multi-market tools, each failed entry is listed under `failed` and the rest still return.

**Empty price history.** Empty `points` usually mean the market is very new, or that the bucket width you asked for is not stored for that period. Try a longer `interval`, such as `1w` or `max`, or remove `bucketSeconds` so Polymarket picks a width.

**Polymarket rate limits.** The official SDK already retries briefly. If Polymarket still limits the request, the tool returns a `rate_limited` error with `retryable: true` and, when Polymarket supplies one, `retryAfterSeconds`. Wait that long, then repeat the call. Asking for fewer markets or a smaller `limit` reduces the load.

**Unsupported legacy multi-outcome markets.** The SDK models only binary (yes/no) markets. Looking up a legacy multi-outcome market returns an `unsupported_market` error, and such markets are left out of lists. Look up the individual yes/no markets of that event instead: search for the event by name and use the `slug` of each market.

Questions about Polymarket data itself go to Polymarket: Odds Data only passes through what the official SDK returns.

## Links

- Website: https://www.oddsdata.app/
- MCP documentation (HTML): https://www.oddsdata.app/docs/mcp
- GitHub: https://github.com/Nomad07/oddsdata-mcp
- npm: https://www.npmjs.com/package/oddsdata-mcp
- Agent Skill: https://github.com/Nomad07/oddsdata-mcp/blob/main/skills/odds-data/SKILL.md
- llms.txt: https://www.oddsdata.app/llms.txt
