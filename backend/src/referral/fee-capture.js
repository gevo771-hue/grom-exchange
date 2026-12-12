/**
 * Referral rewards on every GROM fee (owner, 12.12: «реферал от всего, не только от свопа»).
 *
 * LI.FI routes (swaps, stocks, Earn deposits) already reach dimension_fills through the LI.FI
 * analytics sync. This job finds the other fees GROM charges, only for wallets someone invited, and
 * only after rewards were switched on, and records each one with its proof in referral_fee_events:
 *
 *   swap_onchain  A finished swap on another route (Squid, Kyber, Paraswap, limit / DCA plans).
 *                 The receipt must succeed, be sent by the wallet and contain a token transfer to
 *                 GROM's fee wallet. Each fee token is priced by its contract address (DefiLlama, high
 *                 confidence only) and its amount read from the chain; a token with no trusted price
 *                 never counts. The token's own name is never trusted (12.12: a self-made «USDT»
 *                 counted as dollars) and neither is the dollar amount the browser sent, which can
 *                 only lower the result (cap at 0.20 % of it).
 *                 A swap without such a transfer is stored as 'no_fee' and never counts.
 *   hl_builder    A Hyperliquid fill of an order the wallet placed through GROM (its hl:<oid> is in
 *                 user_activity) that carried a builder fee. Counted at the fee Hyperliquid reports,
 *                 never above GROM's approved maximum (0.1 % of the fill), only for a wallet that
 *                 approved GROM's builder, and all counted builder fees together never above what
 *                 Hyperliquid reports GROM's builder actually earned (a fill does not name its builder).
 *
 * Read-only towards chains and Hyperliquid: it never signs, sends or moves anything.
 */
import { EVM_RPC, HL_INFO_URL } from '../activity/guest-tx-verify.js';
import { walletKeySql } from './rewards.js';

export const GROM_FEE_RATE = 0.002;
export const HL_MAX_FEE_RATE = 0.001;
export const SWAP_LOOKBACK_DAYS = 7;
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
/* DefiLlama chain keys for the chains GROM swaps on; a chain missing here has no trusted price → never counts. */
export const LLAMA_CHAIN = { 1: 'ethereum', 10: 'optimism', 56: 'bsc', 137: 'polygon', 143: 'monad', 196: 'xlayer',
  999: 'hyperliquid', 8453: 'base', 9745: 'plasma', 42161: 'arbitrum', 43114: 'avax', 59144: 'linea' };
export const MIN_PRICE_CONFIDENCE = 0.9;

/** chainId + token addresses → Map(address → { price, decimals, confidence }) from DefiLlama; throws when unreachable. */
export async function llamaTokenPrices(chainId, tokens, timeoutMs = 8000) {
  const slug = LLAMA_CHAIN[Number(chainId)];
  const out = new Map();
  if (!slug || !tokens.length) return out;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const ids = tokens.map((t) => `${slug}:${t}`).join(',');
    const r = await fetch(`https://coins.llama.fi/prices/current/${ids}`, { headers: { 'user-agent': 'grom-exchange/1.0' }, signal: ctrl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    for (const t of tokens) {
      const c = j?.coins?.[`${slug}:${t}`];
      if (c) out.set(t, { price: Number(c.price), decimals: Number(c.decimals), confidence: Number(c.confidence) });
    }
    return out;
  } finally {
    clearTimeout(timer);
  }
}
const EVM_HASH = /^0x[0-9a-fA-F]{64}$/;

export async function jsonPost(url, body, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': 'grom-exchange/1.0' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

async function rpc(urls, method, params, post) {
  let lastErr = null;
  for (const url of urls || []) {
    try {
      const j = await post(url, { jsonrpc: '2.0', id: 1, method, params });
      if (j && j.error) throw new Error(String(j.error.message || 'rpc error'));
      return j ? j.result : null;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('rpc unavailable');
}

const topicAddr = (addr) => '0x' + String(addr).toLowerCase().replace(/^0x/, '').padStart(64, '0');

/** ABI string result of symbol() → text (dynamic string, or bytes32 for old tokens). */
export function decodeAbiString(hex) {
  const h = String(hex || '').replace(/^0x/, '');
  if (!h) return '';
  try {
    if (h.length >= 192) {
      const len = parseInt(h.slice(64, 128), 16);
      if (Number.isFinite(len) && len > 0 && len <= 64) return Buffer.from(h.slice(128, 128 + len * 2), 'hex').toString('utf8');
    }
    return Buffer.from(h.slice(0, 64), 'hex').toString('utf8').replace(/\0+$/g, '');
  } catch (_) {
    return '';
  }
}

/** Token transfers to GROM's fee wallet in a receipt → [{ token, raw }]. */
export function feeTransfersInReceipt(receipt, feeReceiver) {
  const want = topicAddr(feeReceiver);
  return (receipt?.logs || [])
    .filter((l) => Array.isArray(l.topics) && l.topics.length >= 3
      && String(l.topics[0]).toLowerCase() === TRANSFER_TOPIC
      && String(l.topics[2]).toLowerCase() === want)
    .map((l) => ({ token: String(l.address).toLowerCase(), raw: BigInt(l.data && l.data !== '0x' ? l.data : '0x0') }))
    .filter((t) => t.raw > 0n);
}

/**
 * One swap → { verdict: 'counted' | 'no_fee' | 'retry' | 'reject', feeUsd?, evidence }.
 * 'retry' = chain not reachable yet; 'reject' = the transaction is not this wallet's or failed.
 */
export async function checkSwapFee({ wallet, txHash, chainId, usd }, { post = jsonPost, feeReceiver, price = llamaTokenPrices } = {}) {
  const urls = EVM_RPC[Number(chainId)];
  if (!urls) return { verdict: 'reject', evidence: { reason: 'chain_not_supported' } };
  let tx;
  let rcpt;
  try {
    [tx, rcpt] = await Promise.all([
      rpc(urls, 'eth_getTransactionByHash', [txHash], post),
      rpc(urls, 'eth_getTransactionReceipt', [txHash], post),
    ]);
  } catch (_) {
    return { verdict: 'retry', evidence: { reason: 'rpc_unavailable' } };
  }
  if (!tx || !rcpt) return { verdict: 'retry', evidence: { reason: 'not_found' } };
  if (String(tx.from || '').toLowerCase() !== String(wallet).toLowerCase()) return { verdict: 'reject', evidence: { reason: 'sender_mismatch' } };
  if (String(rcpt.status) !== '0x1') return { verdict: 'reject', evidence: { reason: 'tx_failed' } };
  const transfers = feeTransfersInReceipt(rcpt, feeReceiver);
  const swapUsd = Number(usd) > 0 ? Number(usd) : 0;
  const cap = swapUsd * GROM_FEE_RATE;
  if (!transfers.length) return { verdict: 'no_fee', evidence: { reason: 'no_fee_transfer', chainId: Number(chainId) } };
  let prices;
  try {
    prices = await price(Number(chainId), [...new Set(transfers.map((t) => t.token))]);
  } catch (_) {
    return { verdict: 'retry', evidence: { reason: 'price_unavailable' } };
  }
  let feeUsd = 0;
  const parts = [];
  for (const t of transfers) {
    let decimals = null;
    try {
      decimals = parseInt(String(await rpc(urls, 'eth_call', [{ to: t.token, data: '0x313ce567' }, 'latest'], post)), 16);
    } catch (_) { /* no decimals → not priced */ }
    const p = prices.get(t.token);
    const trusted = !!p && Number.isFinite(p.price) && p.price > 0 && p.confidence >= MIN_PRICE_CONFIDENCE
      && Number.isInteger(decimals) && decimals >= 0 && decimals <= 36
      && (!Number.isFinite(p.decimals) || p.decimals === decimals);
    const amount = trusted ? Number(t.raw) / 10 ** decimals : null;
    const usdPart = trusted ? amount * p.price : 0;
    parts.push({ token: t.token, raw: t.raw.toString(), decimals, price: p ? p.price : null, confidence: p ? p.confidence : null, usd: usdPart });
    feeUsd += usdPart;
  }
  if (!(feeUsd > 0)) return { verdict: 'no_fee', evidence: { reason: 'fee_token_unpriced', chainId: Number(chainId), parts } };
  let priced = 'onchain_amount_x_price';
  if (cap > 0 && feeUsd > cap * 1.25) {
    feeUsd = cap;
    priced = 'capped_at_0.20%';
  }
  return {
    verdict: 'counted',
    feeUsd,
    evidence: { reason: 'fee_transfer', chainId: Number(chainId), block: rcpt.blockNumber, priced, parts },
  };
}

/** Swaps of invited wallets after rewards started that LI.FI's ledger does not cover. */
export function swapCandidatesSql() {
  const w = walletKeySql('ua.wallet_address');
  const iw = walletKeySql('inv.wallet_address');
  return `
    SELECT ua.id, ua.wallet_address, ua.tx_hash, ua.detail, ua.created_at
      FROM user_activity ua
      JOIN users inv ON ${iw} = ${w} AND (inv.referred_by IS NOT NULL OR inv.referred_by_wallet IS NOT NULL)
     WHERE ua.product = 'swap' AND ua.action = 'swap' AND ua.status = 'done'
       AND ua.tx_hash ~ '^0x[0-9a-fA-F]{64}$'
       AND ua.created_at >= $1::timestamptz
       AND ua.created_at >= COALESCE(inv.referred_at, inv.created_at)
       AND ua.created_at >= NOW() - INTERVAL '${SWAP_LOOKBACK_DAYS} days'
       AND ua.detail->>'lifiTool' IS NULL
       AND COALESCE(ua.detail->>'lifiStatus', '') NOT IN ('DONE', 'PENDING')
       AND NOT EXISTS (SELECT 1 FROM dimension_fills d WHERE lower(d.tx_hash) = lower(ua.tx_hash))
       AND NOT EXISTS (SELECT 1 FROM referral_fee_events e WHERE e.source = 'swap_onchain' AND e.ref = lower(ua.tx_hash))
     ORDER BY ua.created_at
     LIMIT 50`;
}

function swapChainId(detail = {}) {
  for (const v of [detail.fromChainId, detail.chainId, detail.chain]) {
    const n = Number(v);
    if (Number.isInteger(n) && EVM_RPC[n]) return n;
  }
  return null;
}

export async function captureSwapFees({ db, cfg, feeReceiver, post = jsonPost, price = llamaTokenPrices }) {
  const { rows } = await db(swapCandidatesSql(), [cfg.startedAt]);
  const out = { checked: 0, counted: 0, noFee: 0 };
  for (const r of rows) {
    const d = r.detail || {};
    const chainId = swapChainId(d);
    const usd = Number(d.usd ?? d.sentUsd) || 0;
    const res = chainId
      ? await checkSwapFee({ wallet: r.wallet_address, txHash: r.tx_hash, chainId, usd }, { post, feeReceiver, price })
      : { verdict: 'no_fee', evidence: { reason: 'chain_unknown' } };
    if (res.verdict === 'retry') continue;
    out.checked++;
    const counted = res.verdict === 'counted';
    if (counted) out.counted++; else out.noFee++;
    await db(`INSERT INTO referral_fee_events (source, ref, status, wallet_address, chain_id, volume_usd, fee_usd, executed_at, evidence)
              VALUES ('swap_onchain', $1, $2, $3, $4, $5, $6, $7, $8::jsonb)
              ON CONFLICT (source, ref) DO NOTHING`,
      [String(r.tx_hash).toLowerCase(), counted ? 'counted' : 'no_fee', r.wallet_address, chainId,
        counted ? usd : 0, counted ? res.feeUsd : 0, r.created_at,
        JSON.stringify({ ...res.evidence, verdict: res.verdict, activityId: r.id })]);
  }
  return out;
}

/** Invited wallets that placed Hyperliquid orders through GROM after rewards started, with their order ids. */
export function hlOrdersSql() {
  const w = walletKeySql('ua.wallet_address');
  const iw = walletKeySql('inv.wallet_address');
  return `
    SELECT lower(ua.wallet_address) AS wallet,
           MIN(GREATEST(ua.created_at, COALESCE(inv.referred_at, inv.created_at), $1::timestamptz)) AS since,
           array_agg(DISTINCT substring(ua.tx_hash FROM 4)) AS oids
      FROM user_activity ua
      JOIN users inv ON ${iw} = ${w} AND (inv.referred_by IS NOT NULL OR inv.referred_by_wallet IS NOT NULL)
     WHERE ua.product IN ('futures', 'spot')
       AND ua.tx_hash ~ '^hl:[0-9]{1,20}$'
       AND ua.wallet_address ~* '^0x[0-9a-f]{40}$'
       AND ua.created_at >= $1::timestamptz
       AND ua.created_at >= COALESCE(inv.referred_at, inv.created_at)
     GROUP BY lower(ua.wallet_address)`;
}

const USD_TOKENS = /^(USDC|USDT0|USDH|USDE)$/i;

/** Hyperliquid fills → builder fees GROM can count for this wallet. */
export function builderFeesFromFills(fills, oids) {
  const own = new Set((oids || []).map(String));
  const out = [];
  for (const f of fills || []) {
    const fee = Number(f?.builderFee);
    if (!(fee > 0) || !own.has(String(f.oid))) continue;
    const perp = typeof f.coin === 'string' && !f.coin.startsWith('@') && !f.coin.includes('/');
    if (!perp && !USD_TOKENS.test(String(f.feeToken || ''))) continue;
    const notional = Math.abs(Number(f.px) * Number(f.sz)) || 0;
    if (!(notional > 0)) continue;
    out.push({
      tid: String(f.tid ?? `${f.hash}:${f.oid}:${f.time}`),
      oid: String(f.oid),
      time: Number(f.time),
      volumeUsd: notional,
      feeUsd: Math.min(fee, notional * HL_MAX_FEE_RATE),
      coin: f.coin,
    });
  }
  return out;
}

export async function captureHlBuilderFees({ db, cfg, post = jsonPost, builder = '' }) {
  const b = String(builder || '').toLowerCase();
  /* A fill does not name its builder: without GROM's builder address nothing can be proven (12.12). */
  if (!/^0x[0-9a-f]{40}$/.test(b)) return { skipped: 'no_builder' };
  let earned;
  try {
    earned = Number((await post(HL_INFO_URL, { type: 'referral', user: b }))?.builderRewards);
  } catch (_) {
    return { skipped: 'builder_unreachable' };
  }
  if (!Number.isFinite(earned) || earned < 0) return { skipped: 'builder_unreachable' };
  const { rows: sumRows } = await db(`SELECT COALESCE(SUM(fee_usd), 0)::float AS fee FROM referral_fee_events WHERE source = 'hl_builder' AND status = 'counted'`);
  /* All counted builder fees together never exceed what GROM's builder really earned on Hyperliquid. */
  let room = earned - (Number(sumRows?.[0]?.fee) || 0);
  const { rows } = await db(hlOrdersSql(), [cfg.startedAt]);
  const out = { wallets: rows.length, counted: 0, earned };
  for (const r of rows) {
    if (!(room > 0)) break;
    let approved;
    try {
      approved = Number(await post(HL_INFO_URL, { type: 'maxBuilderFee', user: r.wallet, builder: b }));
    } catch (_) {
      continue;
    }
    if (!(approved > 0)) continue;
    let fills;
    try {
      fills = await post(HL_INFO_URL, { type: 'userFillsByTime', user: r.wallet, startTime: new Date(r.since).getTime() - 60_000 });
    } catch (_) {
      continue;
    }
    for (const f of builderFeesFromFills(Array.isArray(fills) ? fills : [], r.oids)) {
      if (!(room > 0)) break;
      const fee = Math.min(f.feeUsd, room);
      const res = await db(`INSERT INTO referral_fee_events (source, ref, status, wallet_address, chain_id, volume_usd, fee_usd, executed_at, evidence)
                VALUES ('hl_builder', $1, 'counted', $2, NULL, $3, $4, to_timestamp($5 / 1000.0), $6::jsonb)
                ON CONFLICT (source, ref) DO NOTHING`,
        [f.tid, r.wallet, f.volumeUsd, fee, f.time, JSON.stringify({ oid: f.oid, coin: f.coin, builder: b, builderEarned: earned })]);
      if (res?.rowCount) { out.counted++; room -= fee; }
    }
  }
  return out;
}

/** One pass: nothing runs while rewards are off. */
export async function captureReferralFees({ db, loadCfg, feeReceiver, builder = '', post = jsonPost, price = llamaTokenPrices }) {
  const cfg = await loadCfg();
  if (!cfg?.enabled || !cfg.startedAt) return { skipped: 'rewards_off' };
  const recv = String(feeReceiver || '').toLowerCase();
  const swaps = /^0x[0-9a-f]{40}$/.test(recv)
    ? await captureSwapFees({ db, cfg, feeReceiver: recv, post, price })
    : { skipped: 'no_fee_receiver' };
  const hl = await captureHlBuilderFees({ db, cfg, post, builder });
  return { swaps, hl };
}

/** Leader-only timer. Returns a stop function. */
export function startReferralFeeCapture({ db, loadCfg, feeReceiver, builder = '', logger, intervalMs = 10 * 60_000 }) {
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const r = await captureReferralFees({ db, loadCfg, feeReceiver, builder });
      if (r?.swaps?.counted || r?.hl?.counted) logger?.info?.(r, 'referral fees: new GROM fees counted');
    } catch (err) {
      logger?.warn?.({ err: err.message }, 'referral fees: capture failed');
    } finally {
      busy = false;
    }
  };
  const first = setTimeout(tick, 90_000);
  const timer = setInterval(tick, intervalMs);
  if (first.unref) first.unref();
  if (timer.unref) timer.unref();
  return () => { clearTimeout(first); clearInterval(timer); };
}

export { EVM_HASH };
