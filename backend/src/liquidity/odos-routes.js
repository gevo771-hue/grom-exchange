/**
 * Odos SOR proxy — production handlers.
 *
 * Odos retired API v2 (and its on-chain referral codes) on 30.01.2026. API v3 lives on
 * enterprise-api.odos.xyz, needs an API key (free base plan from the Odos API portal) and takes the
 * integrator fee per quote: partnerFeePercent (decimal, 0.002 = 0.2%) + feeRecipient. Odos keeps 20%
 * of that fee and sends 80% to feeRecipient.
 *
 * The server always sets the fee and recipient itself (the client cannot), and refuses a quote whose
 * response does not echo the GROM fee — no verified fee, no Odos route.
 */
import axios from 'axios';
import express from 'express';
import { getAddress } from 'ethers';

const DEFAULT_ODOS_URL = 'https://enterprise-api.odos.xyz';

/** GROM Instant Swap fee as an Odos decimal (20 bps → 0.002). */
export function odosPartnerFeeDecimal(feeBps) {
  void feeBps; /* GROM charges 20 bps on every Instant Swap route */
  return 0.002;
}

/** Odos fee settings from config, or null when Odos must stay off. */
export function odosFeeConfig(config) {
  const liq = config?.liquidity || {};
  const apiKey = String(liq.odosApiKey || '').trim();
  if (!apiKey) return null;
  let feeRecipient;
  try {
    feeRecipient = getAddress(String(liq.feeReceiver || '').trim());
  } catch (_) {
    return null;
  }
  const base = String(liq.odosUrl || DEFAULT_ODOS_URL).replace(/\/$/, '');
  return { apiKey, feeRecipient, partnerFeePercent: odosPartnerFeeDecimal(liq.feeBps), base };
}

/**
 * True when the quote response carries the GROM fee. Odos echoes partnerFeePercent; accept it as a
 * decimal (0.002) or as percent points (0.2), nothing lower.
 */
export function odosQuoteFeeOk(data, want = 0.002) {
  const v = Number(data?.partnerFeePercent);
  if (!Number.isFinite(v) || v <= 0) return false;
  const eps = 1e-9;
  return Math.abs(v - want) < eps || Math.abs(v - want * 100) < eps * 100;
}

function headers(apiKey) {
  return {
    'content-type': 'application/json',
    accept: 'application/json',
    'user-agent': 'grom-exchange/1.0',
    'x-api-key': apiKey,
  };
}

export function createOdosRouter({ config, quoteLimiter }) {
  const r = express.Router();
  const limit = quoteLimiter || ((req, _res, next) => next());

  const unconfigured = (res) => res.status(503).json({
    error: 'odos_fee_unconfigured',
    message: 'Odos Instant Swap unavailable — GROM Odos API key or fee recipient not configured',
  });

  r.post('/odos/quote', limit, async (req, res) => {
    try {
      const cfg = odosFeeConfig(config);
      if (!cfg) return unconfigured(res);
      const body = { ...(req.body && typeof req.body === 'object' ? req.body : {}) };
      for (const k of ['referralCode', 'partnerFeeBps', 'feeAccount', 'partnerFeePercent', 'feeRecipient']) delete body[k];
      body.partnerFeePercent = cfg.partnerFeePercent;
      body.feeRecipient = cfg.feeRecipient;
      const upstream = await axios.post(`${cfg.base}/sor/quote/v3`, body, {
        timeout: 8000,
        validateStatus: () => true,
        headers: headers(cfg.apiKey),
      });
      const status = upstream.status || 502;
      if (status >= 200 && status < 300 && !odosQuoteFeeOk(upstream.data, cfg.partnerFeePercent)) {
        return res.status(503).json({
          error: 'odos_fee_unverified',
          message: 'Odos quote did not carry the GROM fee',
        });
      }
      res.status(status).json(upstream.data);
    } catch (err) {
      res.status(502).json({ error: String(err?.message || err), code: 'odos_upstream' });
    }
  });

  r.post('/odos/assemble', limit, async (req, res) => {
    try {
      const cfg = odosFeeConfig(config);
      if (!cfg) return unconfigured(res);
      const src = req.body && typeof req.body === 'object' ? req.body : {};
      const body = { userAddr: src.userAddr, pathId: src.pathId, simulate: !!src.simulate };
      if (src.receiver) body.receiver = src.receiver;
      const upstream = await axios.post(`${cfg.base}/sor/assemble`, body, {
        timeout: 10000,
        validateStatus: () => true,
        headers: headers(cfg.apiKey),
      });
      res.status(upstream.status || 502).json(upstream.data);
    } catch (err) {
      res.status(502).json({ error: String(err?.message || err), code: 'odos_assemble' });
    }
  });

  return r;
}

export default createOdosRouter;
