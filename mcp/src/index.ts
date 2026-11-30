#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { log, redirectConsoleToStderr } from './log.js';
import { createServer, SERVER_NAME, SERVER_VERSION } from './server.js';

// stdout carries MCP protocol messages only.
redirectConsoleToStderr();

const handle = serveStdio(() => createServer(), {
  onerror: (error) => log.error('MCP transport error', error),
});

log.info(`${SERVER_NAME} ${SERVER_VERSION} running on stdio (read-only)`);

let closing = false;
async function shutdown(signal: string): Promise<void> {
  if (closing) return;
  closing = true;
  log.info(`received ${signal}, shutting down`);
  try {
    await handle.close();
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => log.error('unhandled rejection', reason));
