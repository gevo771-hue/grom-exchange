/**
 * Public volume feed for data sites (21.12, task TZ-PUBLIC-VOLUME-API, point 5) — confirmed fills only.
 *
 *   GET /api/public/volume/summary  totals for the last 24 h / 7 d / 30 d, by chain;
 *   GET /api/public/volume/tickers  the pairs traded through GROM in the last 24 h, in the shape CoinGecko's
 *                                   and CoinMarketCap's DEX integrations read (ticker_id, base_currency,
 *                                   target_currency, last_price, base_volume, target_volume…).
 *
 * GROM is an aggregator: it has no pools of its own, so pool_id and liquidity_in_usd are null and every
 * trade also shows up as volume of the DEX that filled it. Only same-chain swaps with both token amounts
 * known on-chain are listed as pairs; cross-chain transfers count in the summary only.
 * Never estimated: a fill is here only if dimension_fills holds it as confirmed.
 */
import { query } from '../db/pool.js';
import { chainKeyForId } from './store.js';

const DAY_MS = 86400_000;

/** Raw integer amount (string) and decimals → decimal number. */
export function units(raw, decimals) {
  const d = Number(decimals);
  if (raw == null || !Number.isInteger(d) || d < 0 || d > 36) return null;
  const s = String(raw);
  if (!/^\d+$/.test(s)) return null;
  return Number(s) / 10 ** d;
}

export async function volumeSummary({ db = query, nowMs = Date.now() } = {}) {
  const since = new Date(nowMs - 30 * DAY_MS).toISOString();
  const { rows } = await db(
    `SELECT chain_id,
            COALESCE(SUM(volume_usd) FILTER (WHERE executed_at >= $2::timestamptz), 0)::float AS v24,
            COUNT(*) FILTER (WHERE executed_at >= $2::timestamptz)::int AS n24,
            COALESCE(SUM(volume_usd) FILTER (WHERE executed_at >= $3::timestamptz), 0)::float AS v7,
            COALESCE(SUM(volume_usd), 0)::float AS v30,
            COUNT(*)::int AS n30
       FROM dimension_fills
      WHERE status = 'confirmed' AND product = 'swap'
        AND executed_at >= $1::timestamptz AND executed_at < $4::timestamptz
      GROUP BY chain_id`,
    [since, new Date(nowMs - DAY_MS).toISOString(), new Date(nowMs - 7 * DAY_MS).toISOString(), new Date(nowMs).toISOString()]
  );
  const round = (x) => Math.round(Number(x || 0) * 100) / 100;
  const byChain = rows
    .map((r) => ({ chainId: Number(r.chain_id), chainKey: chainKeyForId(r.chain_id), volumeUsd24h: round(r.v24), trades24h: r.n24, volumeUsd7d: round(r.v7), volumeUsd30d: round(r.v30), trades30d: r.n30 }))
    .sort((a, b) => b.volumeUsd30d - a.volumeUsd30d);
  const sum = (k) => round(byChain.reduce((s, r) => s + r[k], 0));
  return {
    ok: true,
    name: 'GROM',
    type: 'dex_aggregator',
    website: 'https://grom.exchange',
    updatedAt: new Date(nowMs).toISOString(),
    volumeUsd24h: sum('volumeUsd24h'),
    trades24h: byChain.reduce((s, r) => s + r.trades24h, 0),
    volumeUsd7d: sum('volumeUsd7d'),
    volumeUsd30d: sum('volumeUsd30d'),
    byChain,
    methodology: 'https://grom.exchange/api/public/dimensions/meta',
    note: 'Confirmed GROM-routed swaps only (LI.FI integrator grom-exchange, or other routes with on-chain proof that GROM built them). Volume = input amount at execution-time USD price. GROM is an aggregator: the same trades are also volume of the DEXs that filled them.',
  };
}

export async function volumeTickers({ db = query, nowMs = Date.now() } = {}) {
  const { rows } = await db(
    `SELECT chain_id, token_in, token_out, amount_in::text AS amount_in, amount_out::text AS amount_out,
            decimals_in, decimals_out, volume_usd::float AS volume_usd, executed_at,
            evidence->>'receivingChainId' AS receiving_chain_id,
            evidence->>'tokenInSymbol' AS sym_in, evidence->>'tokenOutSymbol' AS sym_out
       FROM dimension_fills
      WHERE status = 'confirmed' AND product = 'swap'
        AND executed_at >= $1::timestamptz AND executed_at < $2::timestamptz
        AND token_in IS NOT NULL AND token_out IS NOT NULL
        AND amount_in IS NOT NULL AND amount_out IS NOT NULL
      ORDER BY executed_at ASC
      LIMIT 5000`,
    [new Date(nowMs - DAY_MS).toISOString(), new Date(nowMs).toISOString()]
  );
  const pairs = new Map();
  for (const r of rows) {
    const chainId = Number(r.chain_id);
    if (r.receiving_chain_id != null && Number(r.receiving_chain_id) !== chainId) continue;
    const base = units(r.amount_in, r.decimals_in);
    const target = units(r.amount_out, r.decimals_out);
    if (!(base > 0) || !(target > 0)) continue;
    const chainKey = chainKeyForId(chainId);
    const b = String(r.token_in).toLowerCase();
    const t = String(r.token_out).toLowerCase();
    const id = `${chainKey}:${b}_${chainKey}:${t}`;
    const p = pairs.get(id) || {
      ticker_id: id,
      base_currency: `${chainKey}:${b}`,
      target_currency: `${chainKey}:${t}`,
      base_symbol: r.sym_in || null,
      target_symbol: r.sym_out || null,
      chain: chainKey,
      pool_id: null,
      liquidity_in_usd: null,
      last_price: null,
      base_volume: 0,
      target_volume: 0,
      volume_usd: 0,
      trades: 0,
      last_trade_at: null,
    };
    p.base_volume += base;
    p.target_volume += target;
    p.volume_usd += Number(r.volume_usd) || 0;
    p.trades += 1;
    p.last_price = target / base;
    p.last_trade_at = new Date(r.executed_at).toISOString();
    pairs.set(id, p);
  }
  return [...pairs.values()]
    .sort((a, b) => b.volume_usd - a.volume_usd)
    .map((p) => ({
      ...p,
      last_price: String(p.last_price),
      base_volume: String(p.base_volume),
      target_volume: String(p.target_volume),
      volume_usd: String(Math.round(p.volume_usd * 100) / 100),
    }));
}
