/**
 * GROM Exchange — backend entrypoint.
 *   - Express HTTP (auth, wallet, markets, metrics)
 *   - WebSocket (live prices)
 *   - Price aggregator (leader worker only)
 */
import http from 'node:http';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import config from './config/index.js';
import logger from './utils/logger.js';
import { metrics, registry } from './utils/metrics.js';
import { pool } from './db/pool.js';
import { closeRedis } from './utils/redis.js';

import createAuthRouter, { requireAuth } from './wallet/siwe.js';
import createWalletRouter from './wallet/routes.js';
import createWsBroadcaster from './ws/broadcaster.js';
import createMarketRouter from './market/routes.js';
import createHlFuturesRouter from './futures/hl-routes.js';
import createAdminRouter from './admin/routes.js';
import createActivityRouter from './activity/routes.js';
import createReferralRouter from './referral/routes.js';
import createDimensionsRouter from './dimensions/routes.js';
import { startHealthPulse, getHealthSnapshot, requestHealthRecheck, isHealthChecking } from './activity/health-pulse.js';
import createAiRouter from './ai/routes.js';
import createGachaRouter from './gacha/routes.js';
import {
  jupiterEnabled,
  jupiterFeeEnabled,
  jupiterFeeReady,
  jupFeeModeFromConfig,
  jupFeeBpsFromConfig,
} from './wallet/jup-fee.js';
import { createEarnRouter } from './earn/routes.js';
import { walletConnectProjectIdForClient } from './wallet/public-config.js';

import CoinGeckoSource from './liquidity/coingecko.js';
import DefiLlamaSource from './liquidity/defillama.js';
import PriceAggregator from './liquidity/price-aggregator.js';
import DexAggregator from './liquidity/dex-aggregator.js';

/** pm2 cluster sets NODE_APP_INSTANCE (0..n-1). Single-process dev = leader. */
const isLeader = !process.env.NODE_APP_INSTANCE || process.env.NODE_APP_INSTANCE === '0';

const corsMw = (req, res, next) => {
  res.header('Access-Control-Allow-Origin', config.cors.origin);
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
};

async function main() {
  const app = express();
  app.set('trust proxy', 1);
  /* Owner 06.12: name what was running when the event loop paused (admin «Здоровье»). */
  {
    const { trackRequest, startLoopWatch } = await import('./utils/loop-watch.js');
    app.use(trackRequest);
    startLoopWatch();
  }
  app.use(helmet());
  // Include errors and preflight responses: API documents are not search pages.
  app.use(['/api', '/auth'], (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex');
    next();
  });
  app.use(corsMw);
  const { captureRawBody } = await import('./utils/webhook-sig.js');
  app.use(express.json({
    limit: '256kb',
    verify: captureRawBody,
  }));

  app.use((req, res, next) => {
    res.on('finish', () => {
      metrics.httpRequests.inc({ method: req.method, route: req.route?.path || req.path, status: res.statusCode });
    });
    next();
  });

  const assets = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'XRP/USDT', 'BNB/USDT'];
  const coingecko = new CoinGeckoSource({ assets });
  const defillama = new DefiLlamaSource({ assets });
  const priceAggregator = new PriceAggregator([coingecko, defillama]);
  const dex = new DexAggregator();

  const server = http.createServer(app);
  const ws = await createWsBroadcaster(server);
  if (isLeader) {
    logger.info({ worker: process.env.NODE_APP_INSTANCE ?? 'solo' }, 'cluster leader — starting price feed');
    await priceAggregator.start();

    const throttle = new Map();
    for (const src of [coingecko, defillama]) {
      src.on('tick', ({ asset, price, ts }) => {
        const now = Date.now();
        if ((throttle.get(asset) || 0) + 200 > now) return;
        throttle.set(asset, now);
        ws.broadcast(`price:${asset}`, { asset, price, ts, source: src.name });
      });
    }
  } else {
    logger.info({ worker: process.env.NODE_APP_INSTANCE }, 'cluster worker — HTTP/WS (scheduler on leader)');
  }

  app.get('/api/config', (_req, res) => {
    res.json({
      assets,
      devLogin: Boolean(config.allowDevLogin),
    });
  });

  app.get('/health', async (_req, res) => {
    try {
      /* db_ms lets the client watchdog tell a slow server from a slow network (owner, 01.12). */
      const t0 = Date.now();
      await pool.query('SELECT 1');
      const dbMs = Date.now() - t0;
      res.set('Server-Timing', 'db;dur=' + dbMs);
      res.json({
        status: 'ok',
        db_ms: dbMs,
        env: config.env,
        worker: process.env.NODE_APP_INSTANCE ?? 'solo',
        leader: isLeader,
        price_sources: isLeader ? priceAggregator.health() : { leader: false },
        dev_login: Boolean(config.allowDevLogin),
      });
    } catch (err) {
      res.status(503).json({ status: 'degraded', error: err.message });
    }
  });

  /* Coin pages /token/<coingecko-id> and /<lang>/token/<id> (es, pt-BR, tr, ru, vi, id) for crawlers
     (owner, 22.11). Frontend nginx sends only crawlers here; browsers get app.html and the swap opens
     with the coin (GET /api/market/token-page). */
  const tokenPage = async (req, res, next) => {
    try {
      const id = String(req.params.id || '').toLowerCase();
      const { tokenPagesService, tokenTemplate, renderTokenPage, relatedTokens, validTokenId, tokenLocale, tokenNotFoundHtml } = await import('./market/token-pages.js');
      const locale = req.params.locale || 'en';
      const loc = tokenLocale(locale);
      if (!loc || (req.params.locale && loc.code === 'en')) return next();
      res.set('Cache-Control', 'no-cache');
      res.type('html');
      const svc = tokenPagesService();
      const entry = validTokenId(id) ? await svc.get(id) : null;
      if (!entry) {
        res.set('X-Robots-Tag', 'noindex');
        return res.status(404).send(tokenNotFoundHtml(loc.code));
      }
      const template = await tokenTemplate({ locale: loc.code });
      if (!template) {
        res.set('Retry-After', '120');
        return res.status(503).send('Temporarily unavailable');
      }
      res.send(renderTokenPage(template, entry, relatedTokens(entry, await svc.list()), { locale: loc.code }));
    } catch (err) {
      next(err);
    }
  };
  app.get('/token/:id', tokenPage);
  app.get('/:locale/token/:id', tokenPage);
  /* Swap / bridge / alternative pages (24.11): crawler HTML from route-pages.js; browsers get the app from nginx. */
  const routePage = (segment) => async (req, res, next) => {
    try {
      const { RP_KIND_BY_SEGMENT, rpFind, renderRoutePage, routeNotFoundHtml, routePrices } = await import('./market/route-pages.js');
      const { tokenTemplate, tokenLocale } = await import('./market/token-pages.js');
      const loc = tokenLocale(req.params.locale || 'en');
      if (!loc || (req.params.locale && loc.code === 'en')) return next();
      res.set('Cache-Control', 'no-cache');
      res.type('html');
      const route = rpFind(RP_KIND_BY_SEGMENT[segment], req.params.slug);
      if (!route) {
        res.set('X-Robots-Tag', 'noindex');
        return res.status(404).send(routeNotFoundHtml(loc.code));
      }
      const template = await tokenTemplate({ locale: loc.code });
      if (!template) {
        res.set('Retry-After', '120');
        return res.status(503).send('Temporarily unavailable');
      }
      const { prices, at } = route.kind === 'swap' ? await routePrices() : { prices: null, at: Date.now() };
      res.send(renderRoutePage(template, route, { locale: loc.code, prices, at }));
    } catch (err) {
      next(err);
    }
  };
  for (const segment of ['swap', 'bridge', 'alternatives']) {
    app.get(`/${segment}/:slug`, routePage(segment));
    app.get(`/:locale/${segment}/:slug`, routePage(segment));
  }
  /* Stock, perp, prediction-category and Gacha pages (02.12): /stocks/nvda, /futures/btc, /predict/crypto,
     /gacha, /gacha/pokemon (+ /<lang>/…).
     Crawler HTML from instrument-pages.js; browsers get the app from nginx. */
  const instrumentPage = (segment) => async (req, res, next) => {
    try {
      const ip = await import('./market/instrument-pages.js');
      const { tokenTemplate, tokenLocale } = await import('./market/token-pages.js');
      const loc = tokenLocale(req.params.locale || 'en');
      if (!loc || (req.params.locale && loc.code === 'en')) return next();
      res.set('Cache-Control', 'no-cache');
      res.type('html');
      const x = ip.ipFind(ip.IP_KIND_BY_SEGMENT[segment], req.params.slug);
      if (!x || !ip.ipInLocale(x, loc.code)) {
        res.set('X-Robots-Tag', 'noindex');
        return res.status(404).send(ip.instrumentNotFoundHtml(loc.code));
      }
      const template = await tokenTemplate({ locale: loc.code });
      if (!template) {
        res.set('Retry-After', '120');
        return res.status(503).send('Temporarily unavailable');
      }
      const data = await ip.instrumentPageData(x, loc.code);
      res.send(ip.renderInstrumentPage(template, x, { locale: loc.code, data }));
    } catch (err) {
      next(err);
    }
  };
  for (const segment of ['stocks', 'futures', 'predict', 'gacha']) {
    app.get(`/${segment}/:slug`, instrumentPage(segment));
    app.get(`/:locale/${segment}/:slug`, instrumentPage(segment));
  }
  /* Gacha hub (02.12): /gacha and /<lang>/gacha. */
  app.get('/gacha', instrumentPage('gacha'));
  app.get('/:locale/gacha', instrumentPage('gacha'));
  app.get('/sitemap-instruments.xml', async (_req, res, next) => {
    try {
      const { instrumentSitemapXml } = await import('./market/instrument-pages.js');
      res.set('Cache-Control', 'public, max-age=3600');
      res.type('application/xml').send(instrumentSitemapXml());
    } catch (err) {
      next(err);
    }
  });
  app.get('/sitemap-routes.xml', async (_req, res, next) => {
    try {
      const { routeSitemapXml } = await import('./market/route-pages.js');
      res.set('Cache-Control', 'public, max-age=3600');
      res.type('application/xml').send(routeSitemapXml());
    } catch (err) {
      next(err);
    }
  });
  app.get('/sitemap-tokens.xml', async (_req, res, next) => {
    try {
      const { tokenPagesService, tokenSitemapXml, pickSitemapTokens } = await import('./market/token-pages.js');
      const list = await tokenPagesService().list();
      res.set('Cache-Control', 'public, max-age=3600');
      /* Only the strongest coins in the sitemap (02.12): Google indexed 0 of 1 652 coin URLs, so its
         crawl goes to fewer, better pages. The other coin pages stay online and linked. */
      res.type('application/xml').send(tokenSitemapXml(pickSitemapTokens(list)));
    } catch (err) {
      next(err);
    }
  });

  app.get('/metrics', async (_req, res) => {
    res.setHeader('Content-Type', registry.contentType);
    res.end(await registry.metrics());
  });

  app.use('/auth',   createAuthRouter());
  app.use('/api', createWalletRouter({ requireAuth, priceAggregator, wsBroadcaster: ws }));
  app.use('/api', createReferralRouter({ requireAuth }));
  app.use('/api/market', createMarketRouter());
  app.use('/api/futures/hl', createHlFuturesRouter());
  app.use('/api/ai', createAiRouter({ requireAuth }));
  app.use('/api/activity', createActivityRouter({ requireAuth }));
  app.use('/api/gacha', createGachaRouter());
  app.use('/api', createDimensionsRouter({ requireAuth }));
  app.use('/api/admin', createAdminRouter({ requireAuth, getHealthSnapshot, isHealthChecking, requestHealthRecheck: () => requestHealthRecheck({ priceAggregator }) }));

  let stopHealthPulse = () => {};
  let stopSwapStatus = () => {};
  if (isLeader) {
    stopHealthPulse = startHealthPulse({ priceAggregator, isLeader: true }) || (() => {});
    /* Swaps the browser left at «bridging»: LI.FI /status decides (owner, 02.12). */
    if (process.env.GROM_SWAP_STATUS_SYNC !== '0') {
      import('./activity/swap-status-sync.js')
        .then(({ startSwapStatusSync }) => { stopSwapStatus = startSwapStatusSync(); })
        .catch((err) => logger.warn({ err: err.message }, 'swap status sync not started'));
    }
    /* Referral rewards on every GROM fee, not only LI.FI swaps (owner, 12.12): other swap routes proven
       on-chain and Hyperliquid builder fees of invited wallets. GROM_REFERRAL_FEE_CAPTURE=0 turns this off. */
    if (process.env.GROM_REFERRAL_FEE_CAPTURE !== '0') {
      Promise.all([import('./referral/fee-capture.js'), import('./referral/rewards.js'), import('./db/pool.js')])
        .then(([{ startReferralFeeCapture }, { loadRewardsConfig }, { query: q }]) => {
          startReferralFeeCapture({
            db: q,
            loadCfg: () => loadRewardsConfig(q),
            feeReceiver: config.liquidity?.feeReceiver,
            builder: config.hyperliquid?.builderAddress || process.env.GROM_HL_BUILDER_ADDRESS || '',
            logger,
          });
        })
        .catch((err) => logger.warn({ err: err.message }, 'referral fee capture not started'));
    }
    /* Public volume index (21.12): daily LI.FI sync + on-chain check of swaps on other routes, so
       /api/public/dimensions stays current for DefiLlama. GROM_DIMENSIONS_SYNC=0 turns this off. */
    if (process.env.GROM_DIMENSIONS_SYNC !== '0') {
      import('./dimensions/daily-sync.js')
        .then(({ startDimensionsDailySync }) => startDimensionsDailySync({ feeReceiver: config.liquidity?.feeReceiver, logger }))
        .catch((err) => logger.warn({ err: err.message }, 'dimensions daily index not started'));
    }
    /* Weekly knowledge-base drafts from questions the assistant could not answer (owner, 11.12).
       Drafts wait for the admin in «Ассистент»; GROM_AI_DRAFTS=0 turns this off. */
    import('./ai/drafts.js')
      .then(({ startWeeklyDrafts }) => import('./db/pool.js')
        .then(({ queryNoJit }) => startWeeklyDrafts({ query: queryNoJit, logger })))
      .catch((err) => logger.warn({ err: err.message }, 'ai drafts not started'));
  }
  app.post('/api/swap/quote', requireAuth, async (req, res, next) => {
    try {
      const { chainId, src, dst, amount, userAddress } = req.body || {};
      if (!chainId || !src || !dst || !amount) return res.status(400).json({ error: 'bad params' });
      const quote = await dex.quote({ chainId, src, dst, amount, userAddress });
      res.json(quote);
    } catch (err) { next(err); }
  });

  const quoteLimiter = rateLimit({
    windowMs: 60_000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false },
  });

  /** Public client config — fee settings and non-secret integration ids only. */
  app.get('/api/swap/public-config', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    const liq = config.liquidity || {};
    let feeBps = Number(liq.feeBps);
    if (!(feeBps === 20)) feeBps = 20; // only publish mandated Instant Swap fee
    const feeReceiver = String(liq.feeReceiver || '').toLowerCase();
    const recvOk = /^0x[a-f0-9]{40}$/.test(feeReceiver);
    const lifiKeyOk = !!String(liq.lifiApiKey || '').trim();
    const squidIntegratorId = String(liq.squidIntegratorId || '').trim();
    const squidFeeBps = Number(liq.squidFeeBps);
    const squidFeeOk = squidFeeBps === 20;
    const squidOk = !!(squidIntegratorId && squidIntegratorId !== 'test-sdk' && squidIntegratorId.length >= 4 && squidFeeOk);
    const jupCfg = { liquidity: liq };
    const jupMode = jupFeeModeFromConfig(jupCfg);
    const jupOk = jupiterEnabled(jupCfg);
    const jupFeeOn = jupiterFeeEnabled(jupCfg);
    const jupFeeBps = jupOk ? jupFeeBpsFromConfig(jupCfg) : 0;
    const jupAccountsOk = jupiterFeeReady(jupCfg);
    res.json({
      walletConnectProjectId: walletConnectProjectIdForClient(config.wallet?.walletConnectProjectId),
      feeBps,
      feeReceiver: recvOk ? feeReceiver : null,
      squidIntegratorId: squidOk ? squidIntegratorId : null,
      squidFeeBps: squidOk ? squidFeeBps : null,
      /* Never publish fee account / mint map — backend selects per mint. */
      jupiterFeeAccountsConfigured: jupAccountsOk,
      jupiterFeeMode: jupMode,
      jupiterFeeEnabled: jupFeeOn,
      jupiterFeeBps: jupFeeBps,
      aggregators: {
        paraswap: recvOk,
        kyber: recvOk,
        lifi: lifiKeyOk && recvOk,
        squid: squidOk && recvOk,
        jupiter: jupOk,
      },
    });
  });

  app.use('/api/earn', rateLimit({ windowMs: 60000, max: 45, standardHeaders: true, legacyHeaders: false }),
    createEarnRouter({ apiKey: config.liquidity?.lifiApiKey }));

  /** Cached LiFi on-chain quotes for Instant Swap (public read-only). */
  app.post('/api/swap/oc-quote', quoteLimiter, async (req, res, next) => {
    try {
      if (!String(config.liquidity?.lifiApiKey || '').trim()) {
        return res.status(503).json({ error: 'LI.FI route unavailable', code: 'lifi_unavailable' });
      }
      const { fetchLifiOcQuote } = await import('./liquidity/lifi-proxy.js');
      const quote = await fetchLifiOcQuote(req.body || {});
      res.json(quote);
    } catch (err) {
      const status = Number(err.status) || 0;
      if (status === 400 || status === 422) {
        return res.status(status).json({ error: err.message, code: err.code || 'bad_request' });
      }
      if (status === 404) {
        return res.status(404).json({
          error: err.message || 'no route',
          code: err.code || 'no_route',
          upstream: err.upstream || undefined,
        });
      }
      if (status === 409) {
        return res.status(409).json({ error: err.message, code: err.code || 'quote_context_mismatch', details: err.details });
      }
      if (status === 429) {
        res.setHeader('Retry-After', '8');
        return res.status(429).json({ error: 'quote rate limited — retry shortly' });
      }
      if (status === 502 || status === 504) {
        return res.status(status).json({ error: err.message || 'upstream error' });
      }
      next(err);
    }
  });

  /* LI.FI for routes with a TRON / Solana leg (owner 03.12): asked by the server with GROM's key, so visitors
   * no longer spend their own IP limit at li.quest; integrator and fee are set server-side. Limited per visitor
   * (CF-Connecting-IP), not per proxy peer. */
  const visitorKey = (req) => {
    const h = req.headers || {};
    return String(h['cf-connecting-ip'] || String(h['x-forwarded-for'] || '').split(',')[0] || req.ip || 'anon').trim();
  };
  const nonEvmQuoteLimiter = rateLimit({
    windowMs: 60_000, max: 90, standardHeaders: true, legacyHeaders: false,
    validate: false, keyGenerator: visitorKey,
  });
  const bridgeMinLimiter = rateLimit({
    windowMs: 60_000, max: 12, standardHeaders: true, legacyHeaders: false,
    validate: false, keyGenerator: visitorKey,
  });
  app.get('/api/swap/lifi-x/quote', nonEvmQuoteLimiter, async (req, res, next) => {
    res.set('x-grom-lifi', '1');
    res.set('Cache-Control', 'no-store');
    try {
      if (!String(config.liquidity?.lifiApiKey || '').trim()) {
        return res.status(503).json({ message: 'LI.FI key not configured', code: 'lifi_unavailable' });
      }
      const { parseNonEvmQuery, fetchNonEvmQuote } = await import('./liquidity/lifi-nonevm.js');
      const parsed = parseNonEvmQuery(req.query || {});
      if (!parsed.ok) return res.status(422).json({ message: parsed.error, code: 'bad_request' });
      const out = await fetchNonEvmQuote(parsed.params);
      res.status(out.status).json(out.body);
    } catch (err) { next(err); }
  });
  app.get('/api/swap/lifi-x/min', bridgeMinLimiter, async (req, res, next) => {
    res.set('x-grom-lifi', '1');
    res.set('Cache-Control', 'no-store');
    try {
      if (!String(config.liquidity?.lifiApiKey || '').trim()) {
        return res.status(503).json({ unknown: true, code: 'lifi_unavailable' });
      }
      const { parseNonEvmQuery, probeBridgeMin } = await import('./liquidity/lifi-nonevm.js');
      const parsed = parseNonEvmQuery(req.query || {});
      if (!parsed.ok) return res.status(422).json({ unknown: true, code: 'bad_request', message: parsed.error });
      res.json(await probeBridgeMin(parsed.params));
    } catch (err) { next(err); }
  });

  /* THORChain native swaps (owner 06.12): quotes with GROM's affiliate set by the server, the asset list and the
   * swap status shaped like LI.FI's for the page's bridge monitor. Public THORNode, no key. */
  const thorQuoteLimiter = rateLimit({
    windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false,
    validate: false, keyGenerator: visitorKey,
  });
  const thorReadLimiter = rateLimit({
    windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false,
    validate: false, keyGenerator: visitorKey,
  });
  app.get('/api/swap/thor/pools', thorReadLimiter, async (_req, res, next) => {
    res.set('x-grom-thor', '1');
    try {
      const { getPools, getInbound } = await import('./liquidity/thorchain.js');
      const [pools, inbound] = await Promise.all([getPools(), getInbound()]);
      if (!pools) return res.status(502).json({ code: 'thornode_unreachable', message: 'THORChain pools unavailable' });
      const paused = Object.entries(inbound || {}).filter(([, v]) => v.halted || v.tradingPaused).map(([k]) => k);
      res.set('Cache-Control', 'public, max-age=60');
      res.json({ pools, paused });
    } catch (err) { next(err); }
  });
  app.get('/api/swap/thor/quote', thorQuoteLimiter, async (req, res, next) => {
    res.set('x-grom-thor', '1');
    res.set('Cache-Control', 'no-store');
    try {
      const { parseThorQuoteQuery, fetchThorQuote } = await import('./liquidity/thorchain.js');
      const parsed = parseThorQuoteQuery(req.query || {});
      if (!parsed.ok) return res.status(422).json({ code: 'bad_request', message: parsed.error });
      const out = await fetchThorQuote(parsed.params);
      res.status(out.status).json(out.body);
    } catch (err) { next(err); }
  });
  app.get('/api/swap/thor/status', thorReadLimiter, async (req, res, next) => {
    res.set('x-grom-thor', '1');
    res.set('Cache-Control', 'no-store');
    try {
      const { fetchThorStatus } = await import('./liquidity/thorchain.js');
      const out = await fetchThorStatus(req.query?.txHash, String(req.query?.toAsset || '').toUpperCase());
      res.status(out.status).json(out.body);
    } catch (err) { next(err); }
  });

  /* LI.FI reads for the swap page — token lists, token prices, bridge status, Bitcoin/stocks quotes (owner 03.12):
   * GROM's key and a shared cache instead of each visitor's IP limit at li.quest. Whitelisted parameters only;
   * quotes get the GROM integrator and fee from the server. */
  const lifiReadLimiter = rateLimit({
    windowMs: 60_000, max: 400, standardHeaders: true, legacyHeaders: false,
    validate: false, keyGenerator: visitorKey,
  });
  const lifiReadQuoteLimiter = rateLimit({
    windowMs: 60_000, max: 90, standardHeaders: true, legacyHeaders: false,
    validate: false, keyGenerator: visitorKey,
  });
  app.get('/api/lifi/:op', lifiReadLimiter,
    (req, res, next) => (req.params.op === 'quote' ? lifiReadQuoteLimiter(req, res, next) : next()),
    async (req, res, next) => {
      res.set('x-grom-lifi', '1');
      try {
        const { OPS, lifiRead } = await import('./liquidity/lifi-read-proxy.js');
        const op = String(req.params.op || '');
        if (!Object.prototype.hasOwnProperty.call(OPS, op)) {
          return res.status(404).json({ message: 'unknown LI.FI operation', code: 'not_found' });
        }
        if (!String(config.liquidity?.lifiApiKey || '').trim()) {
          res.set('Cache-Control', 'no-store');
          return res.status(503).json({ message: 'LI.FI key not configured', code: 'lifi_unavailable' });
        }
        const out = await lifiRead(op, req.query || {});
        const browserCache = out.status === 200 && op === 'tokens' ? 'private, max-age=600'
          : out.status === 200 && op === 'token' ? 'private, max-age=60' : 'no-store';
        res.set('Cache-Control', browserCache);
        res.status(out.status).type('application/json').send(out.text);
      } catch (err) { next(err); }
    });

  /** Public token list the swap picker scans for wallet balances (no user data). */
  const holdingsLimiter = rateLimit({
    windowMs: 60_000, max: 30, standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false },
  });
  app.get('/api/swap/holdings-tokens', holdingsLimiter, async (_req, res, next) => {
    try {
      const { getHoldingsTokens } = await import('./liquidity/holdings-tokens.js');
      const payload = await getHoldingsTokens();
      res.set('Cache-Control', 'public, max-age=1800');
      res.json(payload);
    } catch (err) {
      if (Number(err.status) === 503) return res.status(503).json({ error: 'token list unavailable' });
      next(err);
    }
  });
  /** Swap picker search beyond LI.FI's list: new DEX tokens by name/symbol/contract (no user data). */
  const tokenSearchLimiter = rateLimit({
    windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false },
  });
  app.get('/api/swap/token-search', tokenSearchLimiter, async (req, res, next) => {
    try {
      const { tokenSearch, normalizeQuery } = await import('./liquidity/token-search.js');
      const q = normalizeQuery(req.query.q);
      if (q.length < 2) return res.json({ tokens: [] });
      const tokens = await tokenSearch(q);
      res.set('Cache-Control', 'public, max-age=120');
      res.json({ tokens });
    } catch (err) {
      next(err);
    }
  });
  /** Logos for swap-list tokens the token list leaves blank (DexScreener / GeckoTerminal images). */
  const tokenLogosLimiter = rateLimit({
    windowMs: 60_000, max: 90, standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false },
  });
  app.get('/api/swap/token-logos', tokenLogosLimiter, async (req, res, next) => {
    try {
      const { tokenLogos } = await import('./liquidity/token-logos.js');
      const meta = {};
      const logos = await tokenLogos(Number(req.query.chain), String(req.query.a || ''), meta);
      res.set('Cache-Control', meta.partial ? 'public, max-age=60' : 'public, max-age=3600');
      res.json(meta.partial ? { logos, retry: 1 } : { logos });
    } catch (err) {
      next(err);
    }
  });
  /** Solana reads for the browser (balances, token accounts, swap status) — the public node refuses browsers (09.12). */
  const solRpcLimiter = rateLimit({
    windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false },
  });
  app.post('/api/wallet/sol-rpc', solRpcLimiter, async (req, res) => {
    const { solRpcRoute } = await import('./wallet/sol-rpc.js');
    return solRpcRoute(req, res);
  });
  app.get('/api/swap/token-logo/:chainId/:address', async (req, res) => {
    const { holdingsTokenLogo } = await import('./liquidity/holdings-tokens.js');
    const url = /^0x[0-9a-fA-F]{40}$/.test(req.params.address)
      ? holdingsTokenLogo(req.params.chainId, req.params.address) : null;
    if (!url) return res.status(404).end();
    res.set('Cache-Control', 'public, max-age=86400');
    res.redirect(302, url);
  });

  app.use((err, _req, res, _next) => {
    logger.error({ err: err.stack || err.message }, 'unhandled');
    res.status(500).json({ error: 'internal' });
  });

  server.listen(config.ports.backend, () => {
    logger.info({
      port: config.ports.backend,
      worker: process.env.NODE_APP_INSTANCE ?? 'solo',
      leader: isLeader,
      dbPoolMax: config.db.max,
    }, 'GROM backend listening');
  });

  const shutdown = async () => {
    logger.info('shutting down');
    try { stopHealthPulse(); } catch (_) {}
    try { stopSwapStatus(); } catch (_) {}
    if (isLeader) {
      for (const s of [coingecko, defillama]) {
        try { await s.stop?.(); } catch {}
      }
    }
    ws.close();
    server.close();
    await closeRedis();
    await pool.end();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT',  shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
