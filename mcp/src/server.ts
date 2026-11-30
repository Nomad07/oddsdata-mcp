import { McpServer } from '@modelcontextprotocol/server';
import { registerCompareMarkets } from './tools/compareMarkets.js';
import { registerGetMarket } from './tools/getMarket.js';
import { registerGetMarketHistory } from './tools/getMarketHistory.js';
import { registerGetTrendingMarkets } from './tools/getTrendingMarkets.js';
import { registerSearchMarkets } from './tools/searchMarkets.js';

export const SERVER_NAME = 'oddsdata';
export const SERVER_VERSION = '0.1.1';

/** Build the MCP server with all read-only tools registered. Cheap to call. */
export function createServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  registerSearchMarkets(server);
  registerGetMarket(server);
  registerGetMarketHistory(server);
  registerGetTrendingMarkets(server);
  registerCompareMarkets(server);
  return server;
}
