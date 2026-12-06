import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { logUserActivity } from './log.js';
import { classifyIssue } from './classify.js';
import { cleanPath, refHostOf, countryFromHeader, deviceFromUa } from '../admin/analytics.js';
import { logSitePageview, markOwnVisitor, normalizeVisitorId } from './views.js';
import { netHash, visitorIpForStats } from './net-hash.js';
import { listWalletTokens } from './wallet-tokens.js';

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

export default function createActivityRouter({ requireAuth }) {
  const r = express.Router();

  /**
   * Auth preferred. Wallet-only allowed for on-chain swap/spot with tx_hash —
   * Instant Swap often finishes before SIWE, otherwise admin/history stay empty.
   */
  r.post('/log', logLimiter, async (req, res, next) => {
    try {
      const body = logSchema.parse(req.body || {});
      const authed = tryUserFromAuth(req);
      const wallet = (authed?.addr || body.wallet || '').toLowerCase() || null;
      if (!authed?.sub) {
        const okGuest = (body.product === 'swap' || body.product === 'spot' || body.product === 'futures' || body.product === 'xstocks' || body.product === 'earn')
          && !!body.tx_hash
          && !!wallet
          && /^0x[a-f0-9]{40}$/i.test(wallet);
        if (!okGuest) {
          return res.status(401).json({ error: 'unauthorized' });
        }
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
      const body = issueSchema.parse(req.body || {});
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
        message: body.message || undefined,
        code: body.code != null ? body.code : undefined,
        page: body.page || undefined,
        cause: classified.cause,
        ai_summary: classified.ai_summary,
        severity: classified.severity,
        ua: String(req.headers['user-agent'] || '').slice(0, 180),
        reported_at: new Date().toISOString(),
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
