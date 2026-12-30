import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { logUserActivity } from './log.js';
import { classifyIssue, cleanAggAnswers, scrubAggText } from './classify.js';
import { cleanPath, refHostOf, countryFromHeader, deviceFromUa } from '../admin/analytics.js';
import { logSitePageview, markOwnVisitor, normalizeVisitorId } from './views.js';
import { netHash, visitorIpForStats } from './net-hash.js';
import { listWalletTokens } from './wallet-tokens.js';
import { verifyGuestTx } from './guest-tx-verify.js';
import { cleanLogBody, cleanIssueBody } from './log-clean.js';

/* Owner 17.12: each record keeps the visitor's country — Cloudflare's CF-IPCountry header, two letters only.
 * The IP address is never stored; a country sent by the browser is ignored. */
export function withCountry(detail, headers) {
  const out = detail && typeof detail === 'object' && !Array.isArray(detail) ? { ...detail } : {};
  delete out.country;
  const c = countryFromHeader(headers?.['cf-ipcountry']);
  if (c) out.country = c;
  return out;
}

const PRODUCTS = ['swap', 'spot', 'futures', 'predict', 'xstocks', 'gacha', 'earn', 'wallet', 'auth', 'markets', 'system', 'other'];

const logSchema = z.object({
  product: z.enum(PRODUCTS),
  action: z.string().trim().min(1).max(64),
  detail: z.record(z.string(), z.unknown()).optional(),
  tx_hash: z.string().trim().max(128).optional(),
  amount: z.number().finite().optional(),
  asset: z.string().trim().max(32).optional(),
  status: z.string().trim().max(32).optional(),
  /** Wallet-first DEX swaps often complete before SIWE — allow attributing the row. */
  wallet: z.string().trim().max(64).optional(),
}).strict();

const logLimiter = rateLimit({
  windowMs: 60_000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited' },
  validate: { trustProxy: false },
});

/* Guest records (no sign-in): at most 10 a minute per wallet, so nobody can flood one wallet's History (11.12). */
const guestWalletLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: 'rate_limited' },
  keyGenerator: (req) => 'w:' + String(req.body?.wallet || '').trim().toLowerCase().slice(0, 64),
  validate: false,
});

/* Hashes being checked right now (one look per hash) and a cap on how many checks run at once. */
const guestPending = new Set();
const GUEST_PENDING_MAX = 200;

/**
 * Guest record → stored only once the chain shows the transaction is this wallet's (guest-tx-verify.js).
 * Runs after the reply: the browser never waits for it.
 */
export function queueGuestRecord(record, {
  verify = verifyGuestTx,
  log = logUserActivity,
  pending = guestPending,
  max = GUEST_PENDING_MAX,
  onDone = null,
} = {}) {
  const key = String(record.txHash);
  if (pending.has(key) || pending.size >= max) return false;
  pending.add(key);
  (async () => {
    let result = null;
    try {
      result = await verify({ wallet: record.wallet, txHash: record.txHash, detail: record.detail || {} });
      if (result && result.ok) {
        const detail = { ...(record.detail || {}), guest_verified: result.reason };
        if (result.chainId) detail.verified_chain_id = result.chainId;
        if (!result.wallet) detail.unverified_wallet = record.wallet;
        if (result.signer) detail.sol_wallet = result.signer;
        await log({
          userId: null,
          wallet: result.wallet,
          product: record.product,
          action: record.action,
          detail,
          txHash: record.txHash,
          amount: record.amount,
          asset: record.asset,
          status: result.status || record.status,
        });
      }
    } catch (_) {
      result = { ok: false, reason: 'error' };
    } finally {
      pending.delete(key);
      if (onDone) onDone(result);
    }
  })();
  return true;
}

const issueSchema = z.object({
  product: z.enum(PRODUCTS),
  action: z.string().trim().min(1).max(64),
  message: z.string().trim().max(800).optional(),
  code: z.union([z.string(), z.number()]).optional(),
  detail: z.record(z.string(), z.unknown()).optional(),
  page: z.string().trim().max(64).optional(),
  wallet: z.string().trim().max(64).optional(),
}).strict();

const issueLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited' },
});

const viewLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited' },
});

const viewSchema = z.object({
  page: z.string().trim().min(1).max(64).optional(),
  visitor_id: z.string().trim().max(64).optional(),
  /* First view of a browser session (admin «Трафик», 28.11). */
  entry: z.boolean().optional(),
  path: z.string().trim().max(300).optional(),
  ref: z.string().trim().max(500).optional(),
  utm_source: z.string().trim().max(80).optional(),
  utm_medium: z.string().trim().max(80).optional(),
  utm_campaign: z.string().trim().max(120).optional(),
}).strict();

function tryUserFromAuth(req) {
  try {
    const h = req.headers.authorization || '';
    const m = /^Bearer\s+(.+)$/i.exec(h);
    if (!m) return null;
    const payload = jwt.verify(m[1], config.auth.jwtSecret);
    return {
      sub: payload.sub || null,
      addr: payload.addr || payload.wallet || null,
      role: payload.role || null,
    };
  } catch (_) {
    return null;
  }
}

/** Signed in with an admin wallet (or an admin account) — the owner's own browser. */
export function isOwnerAuth(authed, wallets = config.admin?.wallets || []) {
  if (!authed) return false;
  if (authed.role === 'admin') return true;
  const addr = String(authed.addr || '').toLowerCase();
  return !!addr && wallets.map((w) => String(w).toLowerCase()).includes(addr);
}

/* Signed-in records: at most 30 a minute per wallet (12.12: one wallet sent a stream of made-up swaps and probes). */
const signedWalletLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: 'rate_limited' },
  keyGenerator: (req) => 'a:' + String(req.gromAuthed?.addr || req.gromAuthed?.sub || '').toLowerCase().slice(0, 64),
  validate: false,
});

/* Guests: 10 a minute per named wallet; a signed-in wallet: 30 a minute (on top of the general limit per address). */
function guestWalletLimiterIfGuest(req, res, next) {
  const authed = tryUserFromAuth(req);
  if (authed?.sub && authed?.addr) {
    req.gromAuthed = authed;
    return signedWalletLimiter(req, res, next);
  }
  return guestWalletLimiter(req, res, next);
}

export default function createActivityRouter({ requireAuth }) {
  const r = express.Router();

  /**
   * Auth preferred. Wallet-only allowed for on-chain swap/spot with tx_hash —
   * Instant Swap often finishes before SIWE, otherwise admin/history stay empty.
   */
  r.post('/log', logLimiter, guestWalletLimiterIfGuest, async (req, res, next) => {
    try {
      const parsed = logSchema.parse(req.body || {});
      /* A record is a browser's message: odd shapes are refused, odd tokens / amounts are dropped and marked (12.12). */
      const clean = cleanLogBody(parsed);
      if (!clean.ok) return res.status(400).json({ error: 'validation', field: clean.error });
      const body = { ...clean.body, detail: withCountry(clean.body.detail, req.headers) };
      const authed = tryUserFromAuth(req);
      const wallet = (authed?.addr || body.wallet || '').toLowerCase() || null;
      /* A signed-in wallet writes its own History; anyone else (no sign-in, or an account with no wallet)
       * names a wallet in the body, so the chain has to confirm the transaction is that wallet's. */
      if (!authed?.sub || !authed?.addr) {
        const okGuest = (body.product === 'swap' || body.product === 'spot' || body.product === 'futures' || body.product === 'xstocks' || body.product === 'earn')
          && !!body.tx_hash
          && !!wallet
          && /^0x[a-f0-9]{40}$/i.test(wallet);
        if (!okGuest) {
          return res.status(401).json({ error: 'unauthorized' });
        }
        const queued = queueGuestRecord({
          wallet,
          product: body.product,
          action: body.action,
          detail: body.detail,
          txHash: body.tx_hash,
          amount: body.amount,
          asset: body.asset,
          status: body.status,
        });
        return res.status(202).json({ ok: true, pending: queued });
      }
      await logUserActivity({
        userId: authed?.sub || null,
        wallet,
        product: body.product,
        action: body.action,
        detail: body.detail,
        txHash: body.tx_hash,
        amount: body.amount,
        asset: body.asset,
        status: body.status,
      });
      res.json({ ok: true });
    } catch (err) {
      if (err.name === 'ZodError') return res.status(400).json({ error: 'validation', details: err.issues });
      next(err);
    }
  });

  /** Tokens this wallet bought on GROM — lets the wallet page show them on every device. */
  r.get('/wallet-tokens', viewLimiter, async (req, res, next) => {
    try {
      const wallet = String(req.query.wallet || '').trim();
      if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) return res.status(400).json({ error: 'wallet' });
      const tokens = await listWalletTokens(wallet);
      res.set('Cache-Control', 'private, max-age=60');
      res.json({ tokens });
    } catch (err) {
      next(err);
    }
  });

  /** Public pageview ping — powers admin "visits 24h" KPI. Auth optional. */
  r.post('/view', viewLimiter, async (req, res, next) => {
    try {
      const body = viewSchema.parse(req.body || {});
      const page = String(body.page || 'unknown').trim();
      const authed = tryUserFromAuth(req);
      /* The owner's browsers (admin wallet signed in) are left out of the admin counters (01.12). */
      if (body.visitor_id && isOwnerAuth(authed)) {
        const known = normalizeVisitorId(body.visitor_id);
        if (known === String(body.visitor_id).trim().toLowerCase()) markOwnVisitor(known, 'admin').catch(() => {});
      }
      if (page === 'backoffice' || page === 'admin') {
        return res.json({ ok: true, ignored: 'admin_page' });
      }
      /* Crawlers are kept as «bot» by their first page; the next pages of an automated browser are nobody's visit (30.12). */
      if (!body.entry && deviceFromUa(req.headers['user-agent']) === 'bot') return res.json({ ok: true, ignored: 'bot' });
      const visitorKey = normalizeVisitorId(body.visitor_id);
      const source = body.entry && !page.startsWith('evt:')
        ? {
          entry: true,
          path: cleanPath(body.path),
          refHost: refHostOf(body.ref, String(req.headers.host || 'grom.exchange').split(':')[0]),
          utmSource: body.utm_source ? body.utm_source.toLowerCase().slice(0, 60) : null,
          utmMedium: body.utm_medium ? body.utm_medium.toLowerCase().slice(0, 60) : null,
          utmCampaign: body.utm_campaign ? body.utm_campaign.slice(0, 100) : null,
          country: countryFromHeader(req.headers['cf-ipcountry']),
          device: deviceFromUa(req.headers['user-agent']),
          /* «Same connection or not» — keyed hash only, the address is not stored (01.12). */
          netHash: netHash(visitorIpForStats(req), config.auth?.jwtSecret),
        }
        : null;
      await logSitePageview({
        visitorKey,
        page,
        userId: authed?.sub || null,
        wallet: authed?.addr || null,
        source,
      });
      res.json({ ok: true, visitor_id: visitorKey });
    } catch (err) {
      if (err.name === 'ZodError') return res.status(400).json({ error: 'validation', details: err.issues });
      next(err);
    }
  });

  /**
   * Client failure report for admin AI monitor.
   * Auth optional — wallet connect / SIWE often fails before JWT exists.
   */
  r.post('/issue', issueLimiter, async (req, res, next) => {
    try {
      /* Search robots open the pages with the example amount and «fail» to get a quote (Baidu, 23.12): not a visitor. */
      if (deviceFromUa(req.headers?.['user-agent']) === 'bot') return res.json({ ok: true, ignored: 'bot' });
      const clean = cleanIssueBody(issueSchema.parse(req.body || {}));
      if (!clean.ok) return res.status(400).json({ error: 'validation', field: clean.error });
      const body = clean.body;
      // Drop mild long-task noise from stale clients (threshold was ~200ms).
      if (body.action === 'ui_lag') {
        const ms = Number(body.detail?.ms);
        const page = String(body.page || body.detail?.page || '');
        if (page === 'backoffice' || page === 'admin') {
          return res.json({ ok: true, ignored: 'admin_page' });
        }
        if (Number.isFinite(ms) && ms < 2500) {
          return res.json({ ok: true, ignored: 'mild_ui_lag' });
        }
        if (/Long task\s+(\d+)/i.test(body.message || '')) {
          const m = Number(RegExp.$1);
          if (Number.isFinite(m) && m < 2500) {
            return res.json({ ok: true, ignored: 'mild_ui_lag' });
          }
        }
      }
      const authed = tryUserFromAuth(req);
      const wallet = (authed?.addr || body.wallet || '').toLowerCase() || null;
      const classified = classifyIssue({
        product: body.product,
        action: body.action,
        message: body.message,
        code: body.code,
        detail: body.detail,
      });
      const detail = {
        ...(body.detail && typeof body.detail === 'object' ? body.detail : {}),
        ...(body.detail && 'aggAnswers' in body.detail ? { aggAnswers: cleanAggAnswers(body.detail.aggAnswers) } : {}),
        ...(body.detail && 'aggAnswer' in body.detail ? { aggAnswer: scrubAggText(body.detail.aggAnswer) || undefined } : {}),
        message: body.message || undefined,
        code: body.code != null ? body.code : undefined,
        page: body.page || undefined,
        cause: classified.cause,
        ai_summary: classified.ai_summary,
        severity: classified.severity,
        ua: String(req.headers['user-agent'] || '').slice(0, 180),
        reported_at: new Date().toISOString(),
        country: countryFromHeader(req.headers['cf-ipcountry']) || undefined,
      };
      await logUserActivity({
        userId: authed?.sub || null,
        wallet,
        product: body.product,
        action: body.action,
        detail,
        status: 'error',
      });
      res.json({ ok: true, cause: classified.cause, ai_summary: classified.ai_summary });
    } catch (err) {
      if (err.name === 'ZodError') return res.status(400).json({ error: 'validation', details: err.issues });
      next(err);
    }
  });

  return r;
}
