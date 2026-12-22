/**
 * GROM swaps on routes other than LI.FI (Velora/ParaSwap, KyberSwap, Squid…) → confirmed fills (21.12,
 * task TZ-PUBLIC-VOLUME-API).
 *
 * Every swap the site recorded (user_activity, product swap / xstocks) gets exactly one final verdict in
 * dimension_route_checks. A day is indexed for this source only when every record up to the end of that day
 * has a verdict; otherwise the public API keeps answering 503 for that day (never a silent zero).
 *
 *   counted       the transaction succeeded, was sent by the recorded wallet, and on-chain data proves GROM
 *                 built the route: GROM's fee receiver is in the calldata (Kyber feeReceiver, Velora partner,
 *                 Squid collectFees integrator) or the receipt has a token transfer to it. Volume = the input
 *                 amount the wallet sent (its ERC-20 transfers, or the native value), priced at the block time
 *                 with DefiLlama's historical price (confidence ≥ 0.9). Fee = token transfers to the fee
 *                 receiver priced the same way (0 when not visible on-chain). Never estimated, never repriced.
 *   lifi          a LI.FI route: counted by the LI.FI source, never twice.
 *   not_grom      no on-chain proof that GROM built it.
 *   rejected      failed, not this wallet's, not found after a day, or already counted.
 *   unverifiable  no way to prove or price it (non-EVM chain, chain without RPC or price, several input tokens).
 *
 * Read-only towards chains: it never signs, sends or moves anything. Fee-wallet income alone is never volume.
 */
import { EVM_RPC } from '../activity/guest-tx-verify.js';
import { LLAMA_CHAIN, jsonPost } from '../referral/fee-capture.js';
import { CHAIN_KEY_BY_ID, upsertFill, recordIndexCoverage } from './store.js';

export const ROUTES_SOURCE = 'grom_routes';
/** Native coin in token fields, as LI.FI writes it. */
export const NATIVE_TOKEN = '0x0000000000000000000000000000000000000000';
export const MIN_PRICE_CONFIDENCE = 0.9;
/** LI.FI Diamond (same address on every EVM chain LI.FI supports). */
export const LIFI_DIAMOND = '0x1231deb6f5749ef6ce6943a275a1d3e7486f4eae';
/** Records not found on-chain after this long are final (dropped / made-up transactions). */
export const NOT_FOUND_FINAL_MS = 24 * 3600_000;
/** A chain RPC or the price service down this long after the swap → final 'unverifiable' (never blocks the index forever). */
export const RETRY_GIVE_UP_MS = 3 * 24 * 3600_000;
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const EVM_HASH = /^0x[0-9a-fA-F]{64}$/;
const EVM_ADDR = /^0x[0-9a-f]{40}$/;

/** Native coin of each chain, as DefiLlama prices it (Arc pays gas in USDC: not priced here). */
export const NATIVE_PRICE_ID = {
  1: 'coingecko:ethereum', 10: 'coingecko:ethereum', 8453: 'coingecko:ethereum', 42161: 'coingecko:ethereum',
  59144: 'coingecko:ethereum', 4663: 'coingecko:ethereum', 56: 'coingecko:binancecoin',
  137: 'coingecko:polygon-ecosystem-token', 43114: 'coingecko:avalanche-2', 143: 'coingecko:monad',
  196: 'coingecko:okb', 999: 'coingecko:hyperliquid', 9745: 'coingecko:plasma',
};

const topicAddr = (addr) => '0x' + String(addr).toLowerCase().replace(/^0x/, '').padStart(64, '0');
const addrFromTopic = (t) => '0x' + String(t || '').toLowerCase().slice(-40);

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

/** DefiLlama historical prices at one timestamp → Map(key → { price, decimals, confidence }). */
export async function llamaHistoricalPrices(tsSec, keys, { timeoutMs = 10_000 } = {}) {
  const out = new Map();
  if (!keys.length) return out;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`https://coins.llama.fi/prices/historical/${Math.floor(tsSec)}/${keys.map(encodeURIComponent).join(',')}?searchWidth=4h`, {
      headers: { 'user-agent': 'grom-exchange/1.0' }, signal: ctrl.signal,
    });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    for (const k of keys) {
      const c = j?.coins?.[k];
      if (c) out.set(k, { price: Number(c.price), decimals: c.decimals != null ? Number(c.decimals) : null, confidence: Number(c.confidence) });
    }
    return out;
  } finally {
    clearTimeout(timer);
  }
}

export function isLifiRecord(detail = {}) {
  return !!(detail.lifiTool || detail.lifiStatus || /^\s*li\.?fi/i.test(String(detail.aggregator || '')));
}

export function recordChainId(detail = {}) {
  for (const v of [detail.fromChainId, detail.chainId, detail.verified_chain_id, detail.chain]) {
    const n = Number(v);
    if (Number.isInteger(n) && n > 0) return n;
  }
  return null;
}

/** Calldata or a token transfer names GROM's fee receiver → GROM built this route. */
export function gromProof(tx, receipt, feeReceiver) {
  const hex = String(feeReceiver || '').toLowerCase().replace(/^0x/, '');
  if (!/^[0-9a-f]{40}$/.test(hex)) return null;
  if (String(tx?.input || '').toLowerCase().includes(hex)) return 'fee_receiver_in_calldata';
  const want = topicAddr(feeReceiver);
  const hit = (receipt?.logs || []).some((l) => Array.isArray(l.topics) && l.topics.length >= 3
    && String(l.topics[0]).toLowerCase() === TRANSFER_TOPIC && String(l.topics[2]).toLowerCase() === want);
  return hit ? 'fee_transfer' : null;
}

/** What the wallet put in: one ERC-20 (sum of its transfers from the wallet) or the native value. */
export function swapInput(tx, receipt, wallet) {
  const from = topicAddr(wallet);
  const byToken = new Map();
  for (const l of receipt?.logs || []) {
    if (!Array.isArray(l.topics) || l.topics.length < 3) continue;
    if (String(l.topics[0]).toLowerCase() !== TRANSFER_TOPIC || String(l.topics[1]).toLowerCase() !== from) continue;
    const raw = BigInt(l.data && l.data !== '0x' ? l.data : '0x0');
    if (raw <= 0n) continue;
    const token = String(l.address).toLowerCase();
    byToken.set(token, (byToken.get(token) || 0n) + raw);
  }
  if (byToken.size > 1) return { error: 'several_input_tokens', tokens: [...byToken.keys()] };
  if (byToken.size === 1) {
    const [[token, raw]] = [...byToken.entries()];
    return { token, raw, native: false };
  }
  const value = BigInt(tx?.value || '0x0');
  if (value > 0n) return { token: null, raw: value, native: true };
  return { error: 'no_input_found' };
}

/** What the wallet got back on this chain: one ERC-20 other than the input (native output is not visible in logs). */
export function swapOutput(receipt, wallet, inputToken) {
  const to = topicAddr(wallet);
  const byToken = new Map();
  for (const l of receipt?.logs || []) {
    if (!Array.isArray(l.topics) || l.topics.length < 3) continue;
    if (String(l.topics[0]).toLowerCase() !== TRANSFER_TOPIC || String(l.topics[2]).toLowerCase() !== to) continue;
    const token = String(l.address).toLowerCase();
    if (token === inputToken) continue;
    const raw = BigInt(l.data && l.data !== '0x' ? l.data : '0x0');
    if (raw > 0n) byToken.set(token, (byToken.get(token) || 0n) + raw);
  }
  if (byToken.size !== 1) return null;
  const [[token, raw]] = [...byToken.entries()];
  return { token, raw };
}

/** Token transfers to GROM's fee receiver in the receipt → [{ token, raw }]. */
export function feeTransfers(receipt, feeReceiver) {
  const want = topicAddr(feeReceiver);
  return (receipt?.logs || [])
    .filter((l) => Array.isArray(l.topics) && l.topics.length >= 3
      && String(l.topics[0]).toLowerCase() === TRANSFER_TOPIC && String(l.topics[2]).toLowerCase() === want)
    .map((l) => ({ token: String(l.address).toLowerCase(), raw: BigInt(l.data && l.data !== '0x' ? l.data : '0x0') }))
    .filter((t) => t.raw > 0n);
}

const toUnits = (raw, decimals) => Number(raw) / 10 ** decimals;

/**
 * One recorded swap → { verdict, fill?, evidence }. verdict 'retry' = try again later (RPC / price
 * service down, or a transaction younger than a day not found yet).
 */
export async function checkRouteSwap(rec, opts = {}) {
  const res = await checkRouteSwapOnce(rec, opts);
  const age = (opts.nowMs ?? Date.now()) - new Date(rec.created_at).getTime();
  if (res.verdict === 'retry' && age > RETRY_GIVE_UP_MS) {
    return { verdict: 'unverifiable', evidence: { ...res.evidence, reason: `gave_up:${res.evidence?.reason || 'retry'}` } };
  }
  return res;
}

async function checkRouteSwapOnce(rec, { feeReceiver, post = jsonPost, prices = llamaHistoricalPrices, nowMs = Date.now() } = {}) {
  const d = rec.detail || {};
  const ev = { activityId: String(rec.id), aggregator: d.aggregator || null };
  if (isLifiRecord(d)) return { verdict: 'lifi', evidence: { ...ev, reason: 'lifi_route' } };
  const txHash = String(rec.tx_hash || '').trim();
  if (!EVM_HASH.test(txHash)) return { verdict: 'unverifiable', evidence: { ...ev, reason: 'non_evm_transaction' } };
  const wallet = String(rec.wallet_address || '').toLowerCase();
  if (!EVM_ADDR.test(wallet)) return { verdict: 'rejected', evidence: { ...ev, reason: 'no_wallet' } };
  const chainId = recordChainId(d);
  const urls = chainId ? EVM_RPC[chainId] : null;
  if (!urls) return { verdict: 'unverifiable', evidence: { ...ev, reason: 'chain_without_rpc', chainId } };
  ev.chainId = chainId;

  let tx;
  let receipt;
  try {
    [tx, receipt] = await Promise.all([
      rpc(urls, 'eth_getTransactionByHash', [txHash], post),
      rpc(urls, 'eth_getTransactionReceipt', [txHash], post),
    ]);
  } catch (_) {
    return { verdict: 'retry', evidence: { ...ev, reason: 'rpc_unavailable' } };
  }
  if (!tx || !receipt) {
    const age = nowMs - new Date(rec.created_at).getTime();
    return age > NOT_FOUND_FINAL_MS
      ? { verdict: 'rejected', evidence: { ...ev, reason: 'not_found' } }
      : { verdict: 'retry', evidence: { ...ev, reason: 'not_found_yet' } };
  }
  if (String(tx.from || '').toLowerCase() !== wallet) return { verdict: 'rejected', evidence: { ...ev, reason: 'sender_mismatch' } };
  if (String(receipt.status) !== '0x1') return { verdict: 'rejected', evidence: { ...ev, reason: 'tx_failed' } };
  if (String(tx.to || '').toLowerCase() === LIFI_DIAMOND) return { verdict: 'lifi', evidence: { ...ev, reason: 'lifi_diamond' } };
  const proof = gromProof(tx, receipt, feeReceiver);
  if (!proof) return { verdict: 'not_grom', evidence: { ...ev, reason: 'no_grom_proof', to: tx.to } };

  const input = swapInput(tx, receipt, wallet);
  if (input.error) return { verdict: 'unverifiable', evidence: { ...ev, reason: input.error, proof } };

  let block;
  try {
    block = await rpc(urls, 'eth_getBlockByNumber', [receipt.blockNumber, false], post);
  } catch (_) {
    return { verdict: 'retry', evidence: { ...ev, reason: 'rpc_unavailable' } };
  }
  const ts = parseInt(String(block?.timestamp || '0x0'), 16);
  if (!(ts > 0)) return { verdict: 'retry', evidence: { ...ev, reason: 'block_time_unavailable' } };

  const slug = LLAMA_CHAIN[chainId];
  const inKey = input.native ? NATIVE_PRICE_ID[chainId] : (slug ? `${slug}:${input.token}` : null);
  if (!inKey) return { verdict: 'unverifiable', evidence: { ...ev, reason: 'no_price_source', proof } };
  const fees = feeTransfers(receipt, feeReceiver);
  const feeKeys = slug ? [...new Set(fees.map((f) => `${slug}:${f.token}`))] : [];

  let priceMap;
  try {
    priceMap = await prices(ts, [...new Set([inKey, ...feeKeys])]);
  } catch (_) {
    return { verdict: 'retry', evidence: { ...ev, reason: 'price_unavailable' } };
  }

  const decimalsOf = async (token, llamaDecimals) => {
    let dec = null;
    try {
      dec = parseInt(String(await rpc(urls, 'eth_call', [{ to: token, data: '0x313ce567' }, 'latest'], post)), 16);
    } catch (_) { /* unreadable → unpriced */ }
    if (!Number.isInteger(dec) || dec < 0 || dec > 36) return null;
    if (Number.isFinite(llamaDecimals) && llamaDecimals !== dec) return null;
    return dec;
  };

  const pIn = priceMap.get(inKey);
  if (!pIn || !(pIn.price > 0) || !(pIn.confidence >= MIN_PRICE_CONFIDENCE)) {
    return { verdict: 'unverifiable', evidence: { ...ev, reason: 'no_trusted_price', proof, key: inKey } };
  }
  const decIn = input.native ? 18 : await decimalsOf(input.token, pIn.decimals);
  if (decIn == null) return { verdict: 'unverifiable', evidence: { ...ev, reason: 'decimals_unknown', proof } };
  let amountIn = toUnits(input.raw, decIn);
  /* A cross-chain route can add its gas fee to the native value: the browser's own amount can only lower it. */
  const recAmt = Number(d.amt);
  let lowered = false;
  if (input.native && recAmt > 0 && recAmt < amountIn) {
    amountIn = recAmt;
    lowered = true;
  }
  const volumeUsd = amountIn * pIn.price;
  if (!(volumeUsd > 0)) return { verdict: 'unverifiable', evidence: { ...ev, reason: 'zero_volume', proof } };

  let feeUsd = 0;
  const feeParts = [];
  for (const f of fees) {
    const p = priceMap.get(`${slug}:${f.token}`);
    if (!p || !(p.price > 0) || !(p.confidence >= MIN_PRICE_CONFIDENCE)) continue;
    const dec = await decimalsOf(f.token, p.decimals);
    if (dec == null) continue;
    const usd = toUnits(f.raw, dec) * p.price;
    feeParts.push({ token: f.token, raw: f.raw.toString(), decimals: dec, price: p.price, usd });
    feeUsd += usd;
  }
  /* A fee transfer is never more than GROM's 0.20 % (+25 % slack for rounding and price drift). */
  if (feeUsd > volumeUsd * 0.0025) feeUsd = volumeUsd * 0.0025;

  /* Output on this chain, for the public pairs feed only (volume never depends on it). */
  const out = swapOutput(receipt, wallet, input.native ? null : input.token);
  const decOut = out ? await decimalsOf(out.token, null) : null;

  const executedAt = new Date(ts * 1000).toISOString();
  return {
    verdict: 'counted',
    fill: {
      product: 'swap',
      chainId,
      txHash,
      executedAt,
      router: String(d.aggregator || 'route').slice(0, 64),
      attribution: `grom_route:${proof}`,
      volumeUsd,
      feeUsd,
      tokenIn: input.native ? NATIVE_TOKEN : input.token,
      tokenOut: out && decOut != null ? out.token : null,
      amountIn: input.raw.toString(),
      amountOut: out && decOut != null ? out.raw.toString() : null,
      decimalsIn: decIn,
      decimalsOut: out && decOut != null ? decOut : null,
      status: 'confirmed',
      wallet,
      evidence: {
        source: ROUTES_SOURCE,
        proof,
        activityId: String(rec.id),
        block: receipt.blockNumber,
        blockTime: executedAt,
        priceKey: inKey,
        receivingChainId: chainId,
        price: pIn.price,
        priceConfidence: pIn.confidence,
        amountIn,
        loweredToRecordedAmount: lowered,
        feeParts,
        note: 'GROM route proven on-chain; volume = input amount × DefiLlama historical price at block time.',
      },
    },
    evidence: { ...ev, reason: proof, volumeUsd, feeUsd, executedAt },
  };
}

/** Recorded swaps without a verdict, created before `beforeIso` (oldest first). */
export const CANDIDATES_SQL = `
  SELECT ua.id, ua.wallet_address, ua.tx_hash, ua.detail, ua.created_at
    FROM user_activity ua
   WHERE ua.product IN ('swap', 'xstocks') AND ua.action = 'swap'
     AND ua.tx_hash IS NOT NULL AND ua.tx_hash <> ''
     AND ua.created_at < $1::timestamptz
     AND NOT EXISTS (SELECT 1 FROM dimension_route_checks c WHERE c.activity_id = ua.id)
   ORDER BY ua.id
   LIMIT $2`;

/**
 * Check every recorded swap created before `beforeSec`. Returns { complete, counts }; complete = every record
 * up to then has a final verdict (nothing left to retry).
 */
export async function checkPendingRouteSwaps({ db, beforeSec, feeReceiver, post, prices, nowMs = Date.now(), batch = 200, maxRecords = 5000, upsert = upsertFill } = {}) {
  const counts = { counted: 0, lifi: 0, not_grom: 0, rejected: 0, unverifiable: 0, retry: 0 };
  const retried = new Set();
  let seen = 0;
  for (;;) {
    const { rows } = await db(CANDIDATES_SQL, [new Date(beforeSec * 1000).toISOString(), batch + retried.size]);
    const todo = rows.filter((r) => !retried.has(String(r.id)));
    if (!todo.length) break;
    for (const rec of todo) {
      seen++;
      let res = await checkRouteSwap(rec, { feeReceiver, post, prices, nowMs });
      if (res.verdict === 'retry') {
        counts.retry++;
        retried.add(String(rec.id));
        continue;
      }
      if (res.verdict === 'counted') {
        /* The same transaction already in the ledger (LI.FI, or another record of it) is never counted twice. */
        const dup = await db(`SELECT 1 FROM dimension_fills WHERE lower(tx_hash) = lower($1) AND status = 'confirmed' LIMIT 1`, [rec.tx_hash]);
        if (dup.rows.length) {
          res = { verdict: 'rejected', evidence: { ...res.evidence, reason: 'already_in_ledger' } };
        } else {
          await upsert(res.fill, { trusted: true });
        }
      }
      counts[res.verdict]++;
      await db(`INSERT INTO dimension_route_checks (activity_id, tx_hash, chain_id, verdict, evidence)
                VALUES ($1, $2, $3, $4, $5::jsonb)
                ON CONFLICT (activity_id) DO NOTHING`,
        [rec.id, String(rec.tx_hash).slice(0, 200), res.evidence?.chainId ?? null, res.verdict, JSON.stringify(res.evidence || {})]);
      if (seen >= maxRecords) return { complete: false, counts, reason: 'too_many_records' };
    }
    if (todo.length < batch) break;
  }
  return { complete: counts.retry === 0, counts };
}

/** Mark [fromSec, toSec) indexed for this source on every ledger chain (only after a complete check). */
export async function recordRoutesCoverage({ fromSec, toSec, counts, record = recordIndexCoverage, nowMs = Date.now() }) {
  const failures = [];
  for (const chainId of Object.keys(CHAIN_KEY_BY_ID).map(Number)) {
    try {
      await record({
        source: ROUTES_SOURCE,
        product: 'swap',
        chainId,
        coveredFrom: new Date(fromSec * 1000),
        coveredTo: new Date(toSec * 1000),
        status: 'ok',
        evidence: { counts, note: 'Every GROM swap record up to this time has an on-chain verdict.' },
      }, { nowMs });
    } catch (err) {
      failures.push({ chainId, error: err.message });
    }
  }
  return { failures };
}
