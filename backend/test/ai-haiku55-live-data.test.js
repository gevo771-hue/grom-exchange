/**
 * Step 3 of the assistant plan (owner 11.12): Claude Haiku 5.5 by default, and live prices / stocks / prediction odds
 * read from GROM's own feeds at question time. No network: fake feeds only.
 */
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { chatModel, supportsEffort, requestExtras, responseText, DEFAULT_AI_MODEL } from '../src/ai/model.js';
import { draftModel, callClaude } from '../src/ai/drafts.js';
import { detectLiveIntent, predictSearchWords, predictSearchLocales, pickCrypto, pickStocks, pickPredict, gatherLiveData } from '../src/ai/live-data.js';
import { buildSystemPrompt } from '../src/ai/prompt.js';

const HL = [
  { universe: [{ name: 'BTC' }, { name: 'ETH' }, { name: 'SOL' }, { name: 'OLD', isDelisted: true }] },
  [
    { markPx: '100000', prevDayPx: '98000', funding: '0.0000125', dayNtlVlm: '1234567890.5' },
    { markPx: '3500', prevDayPx: '3600', funding: '0.00001', dayNtlVlm: '500' },
    { markPx: '150', prevDayPx: '150', funding: '0', dayNtlVlm: '10' },
    { markPx: '1', prevDayPx: '1' },
  ],
];
const STOCKS = [
  { s: 'NVDA', n: 'NVIDIA', p: 181.2, c: 2.5, mc: 4.4e12 },
  { s: 'AAPL', n: 'Apple', p: 230.1, c: -0.4, mc: 3.5e12 },
  { s: 'TSLA', n: 'Tesla', p: 410, c: 6.1, mc: 1.3e12 },
  { s: 'MSFT', n: 'Microsoft', p: 500, c: 0.1, mc: 3.7e12 },
  { s: 'AMZN', n: 'Amazon', p: 220, c: 0.3, mc: 2.3e12 },
  { s: 'GOOGL', n: 'Alphabet', p: 200, c: 0.2, mc: 2.4e12 },
  { s: 'XYZ', n: 'Small', p: 5, c: -9, mc: 1e9 },
];
const PREDICT = [
  { q: 'Will BTC hit $150k in 2026?', rows: [{ n: 'Yes', p: 18 }], vol: 5_000_000.4, ends: '31 Dec', live: false },
  { q: 'Real Madrid vs Barcelona', rows: [{ n: 'Real Madrid', p: 44 }, { n: 'Barcelona', p: 38 }, { n: 'Draw', p: 18 }, { n: 'x', p: 1 }], vol: 0 },
];

describe('model choice', () => {
  const saved = { m: process.env.GROM_AI_MODEL, d: process.env.GROM_AI_DRAFT_MODEL };
  beforeEach(() => { delete process.env.GROM_AI_MODEL; delete process.env.GROM_AI_DRAFT_MODEL; });
  afterEach(() => {
    if (saved.m == null) delete process.env.GROM_AI_MODEL; else process.env.GROM_AI_MODEL = saved.m;
    if (saved.d == null) delete process.env.GROM_AI_DRAFT_MODEL; else process.env.GROM_AI_DRAFT_MODEL = saved.d;
  });

  it('defaults to Claude Haiku 5.5 for chat and drafts; env still overrides', () => {
    assert.equal(DEFAULT_AI_MODEL, 'claude-haiku-5-5');
    assert.equal(chatModel(), 'claude-haiku-5-5');
    assert.equal(draftModel(), 'claude-haiku-5-5');
    process.env.GROM_AI_MODEL = 'claude-sonnet-5-5';
    assert.equal(chatModel(), 'claude-sonnet-5-5');
    assert.equal(draftModel(), 'claude-sonnet-5-5');
    process.env.GROM_AI_DRAFT_MODEL = 'claude-opus-5-5';
    assert.equal(draftModel(), 'claude-opus-5-5');
  });

  it('sends effort only to models that take it, never sampling params or prefill', () => {
    assert.equal(supportsEffort('claude-haiku-5-5'), true);
    assert.equal(supportsEffort('claude-haiku-4-5-20251001'), false);
    assert.deepEqual(requestExtras('claude-haiku-5-5', 'low'), { output_config: { effort: 'low' } });
    assert.deepEqual(requestExtras('claude-haiku-5-5', 'nonsense'), { output_config: { effort: 'low' } });
    assert.deepEqual(requestExtras('claude-haiku-4-5-20251001', 'low'), {});
  });

  it('reads text blocks by type, skipping thinking blocks', () => {
    const body = { content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: ' {"reply":"hi"} ' }] };
    assert.equal(responseText(body), '{"reply":"hi"}');
    assert.equal(responseText({}), '');
  });

  it('draft calls go to Haiku 5.5 with medium effort and no temperature; a refusal is an error', async () => {
    process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || 'test-key';
    let sent;
    const fetchImpl = async (_url, opts) => {
      sent = JSON.parse(opts.body);
      return { ok: true, json: async () => ({ content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '[]' }] }) };
    };
    const out = await callClaude({ system: 's', user: 'u', fetchImpl });
    assert.equal(sent.model, 'claude-haiku-5-5');
    assert.deepEqual(sent.output_config, { effort: 'medium' });
    assert.equal('temperature' in sent || 'top_p' in sent || 'top_k' in sent, false);
    assert.equal(sent.messages.at(-1).role, 'user');
    assert.equal(out.text, '[]');
    const refuse = async () => ({ ok: true, json: async () => ({ stop_reason: 'refusal', content: [] }) });
    await assert.rejects(callClaude({ system: 's', user: 'u', fetchImpl: refuse }), /declined/);
  });
});

describe('which questions need live data', () => {
  it('coin names in Russian and English', () => {
    const a = detectLiveIntent('сколько стоит биткоин сейчас?');
    assert.deepEqual(a.crypto, ['BTC']);
    assert.equal(a.wantCrypto, true);
    assert.equal(a.wantStocks, false);
    assert.equal(a.wantPredict, false);
    assert.deepEqual(detectLiveIntent('ETH and solana price').crypto.sort(), ['ETH', 'SOL']);
  });

  it('stocks by name or ticker', () => {
    const a = detectLiveIntent('как там акции теслы?');
    assert.deepEqual(a.stocks, ['TSLA']);
    assert.equal(a.wantStocks, true);
    const b = detectLiveIntent('NVDA price today');
    assert.deepEqual(b.tickers, ['NVDA']);
    assert.equal(b.wantStocks, true);
  });

  it('prediction questions get search words', () => {
    const a = detectLiveIntent('какие шансы что Реал выиграет у Барселоны?');
    assert.equal(a.wantPredict, true);
    assert.match(a.predictQuery, /реал/);
    assert.equal(predictSearchWords('покажи прогнозы'), '');
  });

  it('ordinary questions read nothing', () => {
    for (const q of ['что такое гача?', 'как сделать своп?', 'сколько стоит комиссия свопа?', 'send me a link to help']) {
      const i = detectLiveIntent(q);
      assert.equal(i.wantCrypto || i.wantStocks || i.wantPredict, false, q);
    }
  });
});

describe('turning feeds into prompt rows', () => {
  it('crypto: named coins, fresh mid price first, 24h change and funding', () => {
    const rows = pickCrypto(HL, detectLiveIntent('цена BTC'), { BTC: '101000' });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].coin, 'BTC');
    assert.equal(rows[0].priceUsd, 101000);
    assert.equal(rows[0].change24hPct, 3.06);
    assert.equal(rows[0].fundingHourlyPct, 0.0013);
    assert.equal(rows[0].volume24hUsd, 1234567891);
  });

  it('crypto: a general market question gets BTC, ETH, SOL; delisted coins never', () => {
    const rows = pickCrypto(HL, detectLiveIntent('что сейчас с ценами на крипту?'));
    assert.deepEqual(rows.map((r) => r.coin), ['BTC', 'ETH', 'SOL']);
    assert.equal(pickCrypto(HL, detectLiveIntent('price of OLD coin')).some((r) => r.coin === 'OLD'), false);
  });

  it('stocks: named ones, else the largest five plus the biggest movers', () => {
    assert.deepEqual(pickStocks(STOCKS, detectLiveIntent('сколько стоит акция Apple?')).map((r) => r.symbol), ['AAPL']);
    const general = pickStocks(STOCKS, detectLiveIntent('как сегодня рынок акций?'));
    assert.deepEqual(general.slice(0, 5).map((r) => r.symbol), ['NVDA', 'MSFT', 'AAPL', 'GOOGL', 'AMZN']);
    assert.ok(general.some((r) => r.symbol === 'XYZ'));
    /* A crypto ticker must not pull unrelated stocks in. */
    assert.deepEqual(pickStocks(STOCKS, detectLiveIntent('ETH price')), []);
  });

  it('predictions: question, top three outcomes in %, volume', () => {
    const rows = pickPredict(PREDICT);
    assert.equal(rows.length, 2);
    assert.equal(rows[1].outcomes.length, 3);
    assert.equal(rows[0].volumeUsd, 5000000);
    assert.equal(rows[1].volumeUsd, null);
  });
});

describe('reading the feeds', () => {
  const fake = (calls) => async (url, opts = {}) => {
    calls.push({ url, body: opts.body });
    if (url.endsWith('/api/futures/hl/info')) return opts.body.type === 'allMids' ? { BTC: '100500' } : HL;
    if (url.includes('/api/market/stocks')) return { items: STOCKS };
    if (url.includes('/api/market/predict')) return { markets: PREDICT };
    throw new Error('unexpected ' + url);
  };

  it('reads only what the question needs, from GROM\'s own API', async () => {
    const calls = [];
    const out = await gatherLiveData('сколько стоит биткоин?', { fetchJson: fake(calls), base: 'http://x', now: () => 1_000 });
    assert.equal(out.crypto[0].priceUsd, 100500);
    assert.equal(out.stocks, undefined);
    assert.equal(out.asOf, new Date(1_000).toISOString());
    assert.ok(calls.every((c) => c.url.startsWith('http://x/api/')));
    assert.equal(await gatherLiveData('как сделать своп?', { fetchJson: fake([]), base: 'http://x' }), null);
  });

  it('prediction search uses the question words and the UI language', async () => {
    const calls = [];
    const out = await gatherLiveData('шансы Реал Мадрид против Барселоны', { lang: 'ru', fetchJson: fake(calls), base: 'http://x', now: () => 2_000 });
    assert.equal(out.predictions.markets.length, 2);
    const u = new URL(calls.find((c) => c.url.includes('predict')).url);
    assert.equal(u.searchParams.get('lang'), 'ru');
    assert.match(u.searchParams.get('q'), /реал мадрид/);
  });

  it('a feed that fails is marked unavailable, never invented', async () => {
    const out = await gatherLiveData('цена акций Tesla', {
      fetchJson: async () => { throw new Error('down'); }, base: 'http://y', now: () => 3_000_000,
    });
    assert.deepEqual(out.unavailable, ['stocks']);
    assert.equal(out.stocks, undefined);
  });
});

describe('after the first prod check (11.12)', () => {
  it('a Russian question on the English site searches predictions in Russian first', async () => {
    const calls = [];
    const fetchJson = async (url) => {
      calls.push(url);
      const u = new URL(url);
      if (!u.pathname.includes('/predict')) throw new Error('not needed here');
      return { markets: u.searchParams.get('lang') === 'ru' ? PREDICT : [] };
    };
    const out = await gatherLiveData('какие шансы в прогнозах на биткоин?', { lang: 'en', fetchJson, base: 'http://p', now: () => 20_000_000 });
    assert.equal(out.predictions.markets.length, 2);
    assert.equal(new URL(calls.find((c) => c.includes('/predict'))).searchParams.get('lang'), 'ru');
    assert.ok(!(out.unavailable || []).includes('predictions'));
  });

  it('search locales: script first, then the site language, then English', () => {
    assert.deepEqual(predictSearchLocales('биткоин', 'en'), ['ru', 'en']);
    assert.deepEqual(predictSearchLocales('вибори в Україні', 'en'), ['uk', 'ru', 'en']);
    assert.deepEqual(predictSearchLocales('bitcoin', 'ru'), ['ru', 'en']);
    assert.deepEqual(predictSearchLocales('bitcoin', 'en'), ['en']);
  });

  it('a search that finds nothing is "no match", not "unavailable"', async () => {
    const out = await gatherLiveData('шансы на выборы в Атлантиде', { lang: 'en', fetchJson: async () => ({ markets: [] }), base: 'http://q', now: () => 21_000_000 });
    assert.deepEqual(out.predictions.markets, []);
    assert.match(out.predictions.note, /no open market/);
    assert.equal(out.unavailable, undefined);
  });

  it('stocks: a slow cold feed gets 6 s, and a failed read reuses the last good one', async () => {
    const seen = [];
    const ok = async (url, opts = {}) => { seen.push(opts.timeoutMs); return { items: STOCKS }; };
    const first = await gatherLiveData('цена акций Tesla', { fetchJson: ok, base: 'http://s', now: () => 30_000_000 });
    assert.ok(first.stocks.length);
    assert.equal(seen[0], 6000);
    const later = await gatherLiveData('цена акций Tesla', {
      fetchJson: async () => { throw new Error('timeout'); }, base: 'http://s', now: () => 30_000_000 + 120_000,
    });
    assert.ok(later.stocks.length);
    assert.equal(later.unavailable, undefined);
    const muchLater = await gatherLiveData('цена акций Tesla', {
      fetchJson: async () => { throw new Error('timeout'); }, base: 'http://s', now: () => 30_000_000 + 3_600_000,
    });
    assert.deepEqual(muchLater.unavailable, ['stocks']);
  });

  it('prompt tells the model how to read an empty search', () => {
    assert.match(buildSystemPrompt({ lang: 'ru' }), /no open market matched: say that/);
  });
});

describe('prompt', () => {
  it('carries the live block and the no-price-from-memory rule', () => {
    const live = { asOf: '2026-12-11T21:30:00.000Z', crypto: [{ coin: 'BTC', priceUsd: 100500 }] };
    const p = buildSystemPrompt({ lang: 'ru', live });
    assert.match(p, /# Live market data/);
    assert.match(p, /"priceUsd":100500/);
    assert.match(p, /never give a price or a probability from memory/);
    assert.match(buildSystemPrompt({ lang: 'ru' }), /None was read for this question/);
  });
});
