import { McpServer } from '@modelcontextprotocol/server';
import { registerCompareMarkets } from './tools/compareMarkets.js';
import { registerGetLastTradePrices } from './tools/getLastTradePrices.js';
import { registerGetMarket } from './tools/getMarket.js';
import { registerGetMarketHistory } from './tools/getMarketHistory.js';
import { registerGetMarketHolders } from './tools/getMarketHolders.js';
import { registerGetMarketPrices } from './tools/getMarketPrices.js';
import { registerGetMarketSpread } from './tools/getMarketSpread.js';
import { registerGetOpenInterest } from './tools/getOpenInterest.js';
import { registerGetOrderBook } from './tools/getOrderBook.js';
import { registerGetPublicTrades } from './tools/getPublicTrades.js';
import { registerGetTrendingMarkets } from './tools/getTrendingMarkets.js';
import { registerSearchEvents } from './tools/searchEvents.js';
import { registerSearchMarkets } from './tools/searchMarkets.js';

export const SERVER_NAME = 'oddsdata';
export const SERVER_VERSION = '0.2.0';

/** Build the MCP server with all read-only tools registered. Cheap to call. */
export function createServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  registerSearchMarkets(server);
  registerGetMarket(server);
  registerGetMarketHistory(server);
  registerGetTrendingMarkets(server);
  registerCompareMarkets(server);
  registerGetOrderBook(server);
  registerGetMarketPrices(server);
  registerGetMarketSpread(server);
  registerGetLastTradePrices(server);
  registerGetOpenInterest(server);
  registerGetMarketHolders(server);
  registerGetPublicTrades(server);
  registerSearchEvents(server);
  return server;
}
