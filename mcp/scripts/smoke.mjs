// Live smoke test: spawns the built server over stdio and exercises all thirteen tools.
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
  const expected = [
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
  check('tools/list exposes the thirteen tools', JSON.stringify(names) === JSON.stringify(expected), names.join(', '));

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

  // --- market data tools -------------------------------------------------------------------------
  const rejects = (r) => r.isError || Boolean(r.protocolError);
  const inUnit = (v) => typeof v === 'number' && v >= 0 && v <= 1;
  const desc = (list) => list.every((v, i) => i === 0 || list[i - 1] >= v);
  const asc = (list) => list.every((v, i) => i === 0 || list[i - 1] <= v);

  // get_order_book
  const book = await call('get_order_book', { id: a.id, depth: 5 });
  check('get_order_book returns both sides', !book.isError && book.data.bids?.length > 0 && book.data.asks?.length > 0, `${a.slug}: bids=${book.data.summary?.bidLevels} asks=${book.data.summary?.askLevels}`);
  check('get_order_book honours depth and reports truncation', book.data.bids?.length <= 5 && book.data.asks?.length <= 5, `shown=${book.data.bids?.length}/${book.data.asks?.length} truncated=${book.data.truncated}`);
  check('get_order_book bids high to low, asks low to high', desc((book.data.bids ?? []).map((l) => l.price)) && asc((book.data.asks ?? []).map((l) => l.price)), '');
  check('get_order_book best bid is below best ask', book.data.summary?.bestBid < book.data.summary?.bestAsk, `${book.data.summary?.bestBid} < ${book.data.summary?.bestAsk} spread=${book.data.summary?.spread}`);
  check('get_order_book prices in [0,1]', [...(book.data.bids ?? []), ...(book.data.asks ?? [])].every((l) => inUnit(l.price) && l.size > 0), '');
  const bookNo = await call('get_order_book', { slug: a.slug, outcome: 'no' });
  check('get_order_book no outcome by slug', !bookNo.isError && bookNo.data.outcome?.outcome === 'no' && bookNo.data.outcome?.tokenId !== book.data.outcome?.tokenId, bookNo.data.outcome?.label);
  check('get_order_book rejects id+slug', rejects(await call('get_order_book', { id: a.id, slug: a.slug })), '');
  check('get_order_book rejects depth 0', rejects(await call('get_order_book', { id: a.id, depth: 0 })), '');
  const bookMissing = await call('get_order_book', { slug: 'this-market-definitely-does-not-exist-zzz' });
  check('get_order_book missing market -> clean error', bookMissing.isError && Boolean(bookMissing.data.error?.code), JSON.stringify(bookMissing.data.error?.code));

  // get_market_prices
  const prices = await call('get_market_prices', { markets: [a.id, b.slug, 'not-a-real-market-slug-zzz'] });
  check('get_market_prices: 2 succeed, 1 reported failed', !prices.isError && prices.data.succeeded === 2 && prices.data.failedCount === 1, `succeeded=${prices.data.succeeded} failed=${prices.data.failedCount}`);
  const priced = (prices.data.markets ?? []).flatMap((m) => m.outcomes);
  check('get_market_prices: midpoint, bid and ask in [0,1] with bid <= ask', priced.length === 4 && priced.every((o) => inUnit(o.midpoint) && inUnit(o.bestBid) && inUnit(o.bestAsk) && o.bestBid <= o.bestAsk), JSON.stringify(priced[0]));
  const pm = prices.data.markets?.[0];
  check('get_market_prices: yes and no midpoints add up to about 1', Math.abs(pm.outcomes[0].midpoint + pm.outcomes[1].midpoint - 1) <= 0.03, `${pm.outcomes[0].midpoint} + ${pm.outcomes[1].midpoint}`);
  check('get_market_prices: matches the order book top', Math.abs(pm.outcomes[0].bestBid - book.data.summary.bestBid) <= 0.05, `price bid=${pm.outcomes[0].bestBid} book bid=${book.data.summary.bestBid}`);
  const priceDupe = await call('get_market_prices', { markets: [a.slug, a.id] });
  check('get_market_prices: slug + id of one market is included once', !priceDupe.isError && priceDupe.data.markets?.length === 1 && priceDupe.data.duplicatesRemoved === 1, `markets=${priceDupe.data.markets?.length}`);
  const priceOnlyBad = await call('get_market_prices', { markets: ['not-a-real-market-slug-zzz'] });
  check('get_market_prices: a single failed lookup is a clean error', priceOnlyBad.isError && priceOnlyBad.data.error?.code === 'not_found', JSON.stringify(priceOnlyBad.data.error?.code));
  const priceLegacy = await call('get_market_prices', { markets: [a.id, LEGACY_ID] });
  check('get_market_prices: legacy market reported as unsupported', !priceLegacy.isError && priceLegacy.data.failed?.[0]?.error?.code === 'unsupported_market', JSON.stringify(priceLegacy.data.failed?.[0]?.error?.code));
  check('get_market_prices rejects 0 and 11 markets', rejects(await call('get_market_prices', { markets: [] })) && rejects(await call('get_market_prices', { markets: Array.from({ length: 11 }, (_, i) => `m${i}`) })), '');

  // get_market_spread
  const spread = await call('get_market_spread', { markets: [a.id, b.id] });
  const sp = (spread.data.markets ?? []).flatMap((m) => m.outcomes);
  check('get_market_spread: a non-negative spread for every outcome', !spread.isError && sp.length === 4 && sp.every((o) => typeof o.spread === 'number' && o.spread >= 0 && o.spread <= 1), JSON.stringify(sp.map((o) => o.spread)));
  check('get_market_spread: agrees with the order book', Math.abs(spread.data.markets[0].spreadYes - book.data.summary.spread) <= 0.05, `spread=${spread.data.markets[0].spreadYes} book=${book.data.summary.spread}`);
  check('get_market_spread: failure reported without failing the rest', (await call('get_market_spread', { markets: [a.id, 'not-a-real-market-slug-zzz'] })).data.failedCount === 1, '');

  // get_last_trade_prices
  const last = await call('get_last_trade_prices', { markets: [a.id, b.id] });
  const lp = (last.data.markets ?? []).flatMap((m) => m.outcomes);
  check('get_last_trade_prices: price in [0,1] and a side for every traded outcome', !last.isError && lp.length === 4 && lp.every((o) => (o.lastTradePrice === null && o.lastTradeSide === null) || (inUnit(o.lastTradePrice) && ['BUY', 'SELL'].includes(o.lastTradeSide))), JSON.stringify(lp[0]));
  check('get_last_trade_prices: busy market has traded', lp.some((o) => o.lastTradePrice !== null), '');

  // get_open_interest
  const oiGlobal = await call('get_open_interest', {});
  check('get_open_interest: global total', !oiGlobal.isError && oiGlobal.data.scope === 'global' && oiGlobal.data.openInterestUsdc > 0, `global=${Math.round(oiGlobal.data.openInterestUsdc)}`);
  const oi = await call('get_open_interest', { markets: [a.id, b.slug, 'not-a-real-market-slug-zzz'] });
  check('get_open_interest: per market figures, failure reported', !oi.isError && oi.data.scope === 'markets' && oi.data.succeeded === 2 && oi.data.failedCount === 1 && oi.data.markets.every((m) => m.openInterestUsdc > 0), JSON.stringify(oi.data.markets?.map((m) => m.openInterestUsdc)));
  check('get_open_interest: a market is below the global total', oi.data.markets?.[0]?.openInterestUsdc < oiGlobal.data.openInterestUsdc, '');
  check('get_open_interest rejects an empty list', rejects(await call('get_open_interest', { markets: [] })), '');

  // get_market_holders
  const holders = await call('get_market_holders', { id: a.id, limit: 5 });
  const ho = holders.data.outcomes ?? [];
  check('get_market_holders: both outcomes, at most 5 each', !holders.isError && ho.length === 2 && ho.every((o) => o.holders.length > 0 && o.holders.length <= 5), ho.map((o) => `${o.outcome}=${o.holders.length}`).join(' '));
  check('get_market_holders: largest holder first, valid wallets', ho.every((o) => desc(o.holders.map((h) => h.shares)) && o.holders.every((h) => /^0x[0-9a-fA-F]{40}$/.test(h.wallet) && h.shares > 0)), `top=${ho[0]?.holders[0]?.shares}`);
  check('get_market_holders: PnL fields only when requested', ho.every((o) => o.holders.every((h) => !('totalPnlUsdc' in h))), '');
  const holdersPnl = await call('get_market_holders', { slug: a.slug, limit: 3, includePnl: true });
  check('get_market_holders: includePnl adds PnL', !holdersPnl.isError && holdersPnl.data.outcomes?.every((o) => o.holders.every((h) => 'totalPnlUsdc' in h && 'avgPrice' in h)), JSON.stringify(holdersPnl.data.outcomes?.[0]?.holders?.[0]));
  if (holders.data.nextCursor) {
    const hp2 = await call('get_market_holders', { id: a.id, limit: 5, cursor: holders.data.nextCursor });
    const seen = new Set(ho.flatMap((o) => o.holders.map((h) => h.wallet)));
    check('get_market_holders: pagination (cursor) gives new holders', !hp2.isError && hp2.data.outcomes?.some((o) => o.holders.length > 0) && !hp2.data.outcomes.flatMap((o) => o.holders).some((h) => seen.has(h.wallet)), `page2=${hp2.data.outcomes?.map((o) => o.holders.length).join('/') ?? hp2.data.error?.message}`);
  }
  const hMin = await call('get_market_holders', { id: a.id, limit: 5, minShares: 100000000 });
  check('get_market_holders: minShares with no match -> empty, not an error', !hMin.isError && hMin.data.outcomes?.every((o) => o.holders.length === 0), hMin.data.note);
  check('get_market_holders rejects no identifier', rejects(await call('get_market_holders', {})), '');

  // get_public_trades
  const trades = await call('get_public_trades', { id: a.id, limit: 10 });
  const tr = trades.data.trades ?? [];
  check('get_public_trades: market trades', !trades.isError && trades.data.scope === 'market' && tr.length > 0 && tr.length <= 10, `count=${tr.length} hasMore=${trades.data.hasMore}`);
  check('get_public_trades: newest first, all in this market', desc(tr.map((t) => t.timestampMs)) && tr.every((t) => t.conditionId === holders.data.conditionId), `newest=${tr[0]?.time}`);
  check('get_public_trades: fields are well formed', tr.every((t) => ['BUY', 'SELL'].includes(t.side) && inUnit(t.price) && t.shares > 0 && Math.abs(t.valueUsdc - t.price * t.shares) < 0.01 && /^0x[0-9a-fA-F]{40}$/.test(t.trader.wallet) && !('bio' in t)), JSON.stringify(tr[0]));
  const buys = await call('get_public_trades', { slug: a.slug, side: 'buy', limit: 10 });
  check('get_public_trades: side filter', !buys.isError && buys.data.trades?.length > 0 && buys.data.trades.every((t) => t.side === 'BUY'), `count=${buys.data.trades?.length}`);
  const big = await call('get_public_trades', { slug: a.slug, minTradeUsdc: 50, limit: 10 });
  check('get_public_trades: minTradeUsdc filter', !big.isError && big.data.trades?.every((t) => t.valueUsdc >= 49.99), `count=${big.data.trades?.length}`);
  if (trades.data.nextCursor) {
    const tp2 = await call('get_public_trades', { id: a.id, limit: 10, cursor: trades.data.nextCursor });
    const ids = new Set(tr.map((t) => `${t.transactionHash}:${t.assetId}:${t.timestampMs}:${t.shares}`));
    check('get_public_trades: pagination (cursor) gives older trades', !tp2.isError && tp2.data.trades?.length > 0 && tp2.data.trades[0].timestampMs <= tr.at(-1).timestampMs && !tp2.data.trades.some((t) => ids.has(`${t.transactionHash}:${t.assetId}:${t.timestampMs}:${t.shares}`)), `page2=${tp2.data.trades?.length ?? tp2.data.error?.message}`);
  }
  const globalTrades = await call('get_public_trades', { limit: 5 });
  check('get_public_trades: global feed', !globalTrades.isError && globalTrades.data.scope === 'global' && globalTrades.data.trades?.length === 5, `count=${globalTrades.data.trades?.length}`);
  check('get_public_trades rejects id+slug and limit 101', rejects(await call('get_public_trades', { id: a.id, slug: a.slug })) && rejects(await call('get_public_trades', { limit: 101 })), '');

  // search_events
  const events = await call('search_events', { query: 'bitcoin', limit: 5 });
  const ev = events.data.events ?? [];
  check('search_events returns events with markets', !events.isError && ev.length > 0 && ev.every((e) => e.id && e.title && Array.isArray(e.markets)), `count=${ev.length} hasMore=${events.data.hasMore}`);
  check('search_events: open events only by default', ev.every((e) => e.closed !== true), ev.map((e) => e.closed).join(','));
  check('search_events: markets capped at 5 and carry probabilities', ev.every((e) => e.markets.length <= 5 && e.markets.every((m) => m.impliedProbabilityYes === null || inUnit(m.impliedProbabilityYes))), '');
  const evClosed = await call('search_events', { query: 'bitcoin', limit: 10, includeClosed: true });
  check('search_events: includeClosed brings closed events too', !evClosed.isError && evClosed.data.events?.some((e) => e.closed === true), `closed=${evClosed.data.events?.filter((e) => e.closed).length}`);
  const evBare = await call('search_events', { query: 'bitcoin', limit: 3, maxMarketsPerEvent: 0 });
  check('search_events: maxMarketsPerEvent 0 omits the market list', !evBare.isError && evBare.data.events?.every((e) => !('markets' in e) && e.marketCount > 0), '');
  if (events.data.nextCursor) {
    const ep2 = await call('search_events', { query: 'bitcoin', limit: 5, cursor: events.data.nextCursor });
    const seenEv = new Set(ev.map((e) => e.id));
    check('search_events: pagination (cursor) gives different events', !ep2.isError && ep2.data.events?.length > 0 && !ep2.data.events.some((e) => seenEv.has(e.id)), `page2=${ep2.data.events?.length ?? ep2.data.error?.message}`);
  }
  const evEmpty = await call('search_events', { query: 'zzzzqqqxxyy-no-such-event-12345' });
  check('search_events empty result handled', !evEmpty.isError && evEmpty.data.count === 0, evEmpty.data.note);
  check('search_events rejects an empty query and limit 26', rejects(await call('search_events', { query: ' ' })) && rejects(await call('search_events', { query: 'a', limit: 26 })), '');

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
