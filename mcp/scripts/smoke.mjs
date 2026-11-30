// Live smoke test: spawns the built server over stdio and exercises all five tools.
// Usage: bun run build && node scripts/smoke.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const child = spawn(process.execPath, [entry], { stdio: ['pipe', 'pipe', 'pipe'] });

const stdoutLines = [];
const stderrLines = [];
const pending = new Map();
let buffer = '';
let nextId = 1;
let failures = 0;

child.stdout.setEncoding('utf8');
child.stdout.on('data', (chunk) => {
  buffer += chunk;
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    stdoutLines.push(line);
    try {
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    } catch {
      /* flagged by the stdout check below */
    }
  }
});
child.stderr.setEncoding('utf8');
child.stderr.on('data', (c) => stderrLines.push(c));

function send(message) {
  child.stdin.write(JSON.stringify(message) + '\n');
}
function request(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${method}`)), 90_000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      resolve(msg);
    });
    send({ jsonrpc: '2.0', id, method, params });
  });
}
async function call(name, args) {
  const res = await request('tools/call', { name, arguments: args });
  if (res.error) return { protocolError: res.error };
  const text = res.result?.content?.[0]?.text ?? '';
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { isError: Boolean(res.result?.isError), data };
}
const d = (r) => String(r.data?.raw ?? JSON.stringify(r.data?.error ?? r.protocolError ?? '')).slice(0, 140);
function check(label, condition, detail = '') {
  if (!condition) failures++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
}

try {
  const init = await request('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'smoke', version: '0' },
  });
  check('initialize', init.result?.serverInfo?.name === 'oddsdata', JSON.stringify(init.result?.serverInfo));
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });

  const list = await request('tools/list', {});
  const names = (list.result?.tools ?? []).map((t) => t.name).sort();
  const expected = ['compare_markets', 'get_market', 'get_market_history', 'get_trending_markets', 'search_markets'];
  check('tools/list exposes the five tools', JSON.stringify(names) === JSON.stringify(expected), names.join(', '));

  // search_markets
  const search = await call('search_markets', { query: 'bitcoin', limit: 5 });
  const found = search.data.markets ?? [];
  check('search_markets returns markets', !search.isError && found.length > 0, `count=${found.length} hasMore=${search.data.hasMore}`);
  check('search_markets flattens event info', found.every((m) => m.event && m.event.id), found[0]?.event?.title);
  const empty = await call('search_markets', { query: 'zzzzqqqxxyy-no-such-market-12345' });
  check('search_markets empty result handled', !empty.isError && empty.data.count === 0, empty.data.note);
  if (search.data.nextCursor) {
    const page2 = await call('search_markets', { query: 'bitcoin', limit: 5, cursor: search.data.nextCursor });
    check('search_markets pagination (cursor)', !page2.isError && (page2.data.markets ?? []).length > 0, `page2=${page2.data.count ?? page2.data.error?.message}`);
  }

  // get_market by id and by slug
  const sample = found[0];
  const byId = await call('get_market', { id: sample.id });
  const bySlug = await call('get_market', { slug: sample.slug });
  check('get_market by id', !byId.isError && byId.data.market?.id === sample.id, byId.data.market?.question);
  check('get_market by slug', !bySlug.isError && bySlug.data.market?.id === sample.id, sample.slug);
  check('get_market has token IDs', byId.data.market?.outcomes?.every((o) => o.tokenId), '');
  const both = await call('get_market', { id: sample.id, slug: sample.slug });
  check('get_market rejects id+slug', both.isError || Boolean(both.protocolError), d(both));
  const none = await call('get_market', {});
  check('get_market rejects no identifier', none.isError || Boolean(none.protocolError), d(none));
  const missing = await call('get_market', { slug: 'this-market-definitely-does-not-exist-zzz' });
  check('get_market missing slug -> clean error', missing.isError && Boolean(missing.data.error?.code), JSON.stringify(missing.data.error));

  // trending
  const trending = await call('get_trending_markets', { limit: 10 });
  const tm = trending.data.markets ?? [];
  const vols = tm.map((m) => m.volume.last24h);
  const sorted = vols.every((v, i) => i === 0 || (vols[i - 1] ?? 0) >= (v ?? 0));
  check('get_trending_markets returns 10', !trending.isError && tm.length === 10, `count=${tm.length}`);
  check('get_trending_markets sorted by 24h volume desc', sorted, vols.slice(0, 5).map((v) => Math.round(v)).join(' >= '));
  console.log('      top3:', tm.slice(0, 3).map((m) => `${m.slug} (${Math.round(m.volume.last24h)})`).join(' | '));
  const tagged = await call('get_trending_markets', { limit: 5, tag: 'politics' });
  check('get_trending_markets with tag filter', !tagged.isError && (tagged.data.markets ?? []).length > 0, JSON.stringify(tagged.data.tag ?? tagged.data.error));
  const badTag = await call('get_trending_markets', { limit: 3, tag: 'no-such-tag-zzzz' });
  check('get_trending_markets bad tag -> clean error', badTag.isError && Boolean(badTag.data.error?.code), JSON.stringify(badTag.data.error));

  // history: use long-running, high-volume markets from search/trending
  const candidates = [...tm, ...found].filter((m) => m.status.closed !== true);
  let historyDone = false;
  for (const m of candidates) {
    const h = await call('get_market_history', { slug: m.slug, outcome: 'yes', interval: '1w', maxPoints: 50 });
    if (!h.isError && h.data.totalPoints > 0) {
      check('get_market_history 1w (yes)', true, `${m.slug}: total=${h.data.totalPoints} returned=${h.data.returnedPoints} first=${h.data.points[0].time} res=${h.data.points[0].resolutionSeconds}s`);
      check('history timestamps are valid & ascending', h.data.points.every((p, i) => !Number.isNaN(Date.parse(p.time)) && (i === 0 || p.timestampMs >= h.data.points[i - 1].timestampMs)), `last=${h.data.points.at(-1).time}`);
      check('history prices in [0,1]', h.data.points.every((p) => p.price !== null && p.price >= 0 && p.price <= 1), JSON.stringify(h.data.summary));
      const no = await call('get_market_history', { id: m.id, outcome: 'no', interval: 'max', maxPoints: 20 });
      check('get_market_history max (no) by id', !no.isError && no.data.totalPoints > 0, `total=${no.data.totalPoints} returned=${no.data.returnedPoints}`);
      historyDone = true;
      break;
    }
  }
  check('get_market_history found a market with history', historyDone);
  const badBucket = await call('get_market_history', { slug: candidates[0].slug, interval: '1m', bucketSeconds: 60 });
  check('get_market_history rejects bucket below floor', badBucket.isError || Boolean(badBucket.protocolError), d(badBucket));

  // compare
  const [a, b] = tm;
  const cmp = await call('compare_markets', { markets: [a.id, b.slug, 'not-a-real-market-slug-zzz'] });
  check('compare_markets: 2 succeed', !cmp.isError && cmp.data.succeeded === 2, `succeeded=${cmp.data.succeeded} failed=${cmp.data.failedCount}`);
  check('compare_markets: failure reported without failing all', cmp.data.failedCount === 1 && cmp.data.failed[0]?.requested === 'not-a-real-market-slug-zzz', JSON.stringify(cmp.data.failed?.[0]?.error));
  check('compare_markets: fields present', cmp.data.markets?.every((m) => m.question && m.outcomes && 'priceChange' in m && m.volume && 'liquidity' in m && m.status), '');
  // De-duplication by resolved market identity: the same market by slug and by numeric id.
  const dupe = await call('compare_markets', { markets: [a.slug, a.id, b.slug] });
  check(
    'compare_markets: slug + id of one market is included once',
    !dupe.isError && dupe.data.markets?.length === 2 && dupe.data.duplicates?.[0]?.requested === a.id && dupe.data.duplicatesRemoved === 1,
    JSON.stringify(dupe.data.duplicates),
  );
  const same = await call('compare_markets', { markets: [a.slug, a.id] });
  check('compare_markets: two refs to one market is an input error', same.isError && same.data.error?.code === 'invalid_input', JSON.stringify(same.data.error));
  // Legacy multi-outcome market (old, closed; the SDK rejects it as non-binary, observed live with 0.20.1).
  const LEGACY_ID = '31023';
  const legacy = await call('get_market', { id: LEGACY_ID });
  check('get_market legacy multi-outcome -> unsupported_market', legacy.isError && legacy.data.error?.code === 'unsupported_market', JSON.stringify(legacy.data.error?.code));
  const withLegacy = await call('compare_markets', { markets: [a.id, b.slug, LEGACY_ID] });
  check(
    'compare_markets: legacy market reported as unsupported, others succeed',
    !withLegacy.isError && withLegacy.data.succeeded === 2 && withLegacy.data.failed?.[0]?.error?.code === 'unsupported_market',
    JSON.stringify(withLegacy.data.failed?.[0]?.error?.code),
  );
  const tooFew = await call('compare_markets', { markets: ['only-one'] });
  check('compare_markets rejects <2', tooFew.isError || Boolean(tooFew.protocolError), d(tooFew));
  const tooMany = await call('compare_markets', { markets: Array.from({ length: 11 }, (_, i) => `m${i}`) });
  check('compare_markets rejects >10', tooMany.isError || Boolean(tooMany.protocolError), d(tooMany));

  // stdout hygiene
  const bad = stdoutLines.filter((l) => {
    try {
      return JSON.parse(l).jsonrpc !== '2.0';
    } catch {
      return true;
    }
  });
  check('stdout contains only JSON-RPC messages', bad.length === 0, `${stdoutLines.length} lines, ${bad.length} invalid`);
  check('diagnostics went to stderr', stderrLines.join('').includes('[oddsdata]'), stderrLines.join('').trim().split('\n')[0]);
} catch (error) {
  failures++;
  console.log('FAIL  unexpected error:', error);
} finally {
  child.kill('SIGTERM');
  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}
