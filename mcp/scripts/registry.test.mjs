// Offline check of the built server over stdio: the exact tool list, read-only annotations, the
// schema of every tool, and one consistent version across package.json, server.json and the server.
// Usage: bun run build && node --test scripts/registry.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const json = (path) => JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const EXPECTED = [
  'compare_markets',
  'get_last_trade_prices',
  'get_market',
  'get_market_history',
  'get_market_holders',
  'get_market_prices',
  'get_market_spread',
  'get_open_interest',
  'get_order_book',
  'get_public_trades',
  'get_trending_markets',
  'search_events',
  'search_markets',
];

async function listTools() {
  const child = spawn(process.execPath, [entry], { stdio: ['pipe', 'pipe', 'pipe'] });
  child.stderr.resume();
  let buffer = '';
  const waiting = new Map();
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      waiting.get(msg.id)?.(msg);
    }
  });
  const rpc = (id, method, params) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout: ${method}`)), 20_000);
      waiting.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  try {
    const init = await rpc(1, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'registry-test', version: '0' } });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const list = await rpc(2, 'tools/list', {});
    return { serverInfo: init.result.serverInfo, tools: list.result.tools };
  } finally {
    child.kill('SIGTERM');
  }
}

test('the server exposes exactly the thirteen tools, all read-only', async () => {
  const { tools } = await listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), EXPECTED);
  for (const tool of tools) {
    assert.equal(tool.annotations?.readOnlyHint, true, `${tool.name} is read-only`);
    assert.equal(tool.annotations?.idempotentHint, true, `${tool.name} is idempotent`);
    assert.equal(tool.inputSchema?.type, 'object', `${tool.name} has an object input schema`);
    assert.ok(tool.description && tool.description.endsWith('Read-only.'), `${tool.name} description states read-only`);
  }
});

test('no tool takes credentials, a wallet, a signature or an order', async () => {
  const { tools } = await listTools();
  const forbidden = /private|secret|api.?key|signature|signer|mnemonic|wallet|address|user|order(Type|Id)|nonce/i;
  for (const tool of tools) {
    for (const key of Object.keys(tool.inputSchema.properties ?? {})) {
      assert.equal(forbidden.test(key), false, `${tool.name} input "${key}"`);
    }
  }
});

test('one version everywhere: server, package.json, package-lock.json and server.json', async () => {
  const { serverInfo } = await listTools();
  const pkg = json('../package.json');
  const lock = json('../package-lock.json');
  const registry = json('../../server.json');
  assert.equal(pkg.version, '0.2.0');
  assert.equal(serverInfo.version, pkg.version);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.equal(registry.version, pkg.version);
  assert.equal(registry.packages[0].version, pkg.version);
});
