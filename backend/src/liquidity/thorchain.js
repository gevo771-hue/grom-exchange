/**
 * THORChain native swaps (owner 06.12: «сделай с одной подписью… все сети, все пары и токены, которые есть на
 * THORChain»). THORChain takes TRX from ≈ 4.5 TRX (LI.FI routes out of Tron start at ≈ $125) and a deposit from
 * Tron is a plain transfer to the THORChain vault with a memo (≈ 1–1.4 TRX of fees instead of ≈ 16–18 TRX of
 * energy for a contract call).
 *
 * The server asks THORNode for the quote and sets GROM's affiliate itself (thor address, 20 bps = 0.20 %); the
 * client cannot change or drop it. Every quote is checked before it is returned: the memo carries our affiliate
 * and the user's destination, the vault is the current inbound address of a chain that is not halted, and the
 * quote has not expired. THORNode says «do not cache» quotes, so they are never cached here.
 *
 * Status answers are shaped like LI.FI's /status so the swap page reuses its bridge monitor.
 */
import logger from '../utils/logger.js';

/** GROM's THORChain address for the 0.20 % affiliate fee (owner 06.12, checked bech32). */
export const GROM_THOR_AFFILIATE = String(process.env.GROM_THOR_AFFILIATE || 'thor14lk50mxr6s99qxgw0l4tt4rrku0uxt78jl2m7t').trim();
export const GROM_THOR_BPS = 20;
const HOSTS = [
  String(process.env.THORNODE_URL || 'https://gateway.liquify.com/chain/thorchain_api').replace(/\/$/, ''),
  'https://thornode.thorchain.network',
];
const POOLS_TTL = 5 * 60_000;
const INBOUND_TTL = 20_000;
const STATUS_TTL = 8_000;

/** Destination address formats THORChain accepts, by chain prefix (a wrong format can lose funds). */
const ADDR = {
  ETH: /^0x[0-9a-fA-F]{40}$/, BSC: /^0x[0-9a-fA-F]{40}$/, AVAX: /^0x[0-9a-fA-F]{40}$/, BASE: /^0x[0-9a-fA-F]{40}$/,
  TRON: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  SOL: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  BTC: /^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/,
  LTC: /^(ltc1[02-9ac-hj-np-z]{11,71}|[LM3][1-9A-HJ-NP-Za-km-z]{25,34})$/,
  DOGE: /^[DA9][1-9A-HJ-NP-Za-km-z]{25,34}$/,
  BCH: /^(bitcoincash:)?[qp][02-9ac-hj-np-z]{41}$/,
  XRP: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/,
  GAIA: /^cosmos1[02-9ac-hj-np-z]{38,58}$/,
  ZEC: /^t1[1-9A-HJ-NP-Za-km-z]{33}$/,
  THOR: /^thor1[02-9ac-hj-np-z]{38,58}$/,
};
const ASSET = /^([A-Z]{2,5})\.([A-Z0-9]{2,12})(-[A-Z0-9]{3,64})?$/;

function cacheOf(deps) {
  if (!deps.cache) deps.cache = new Map();
  return deps.cache;
}
const shared = { cache: new Map(), inflight: new Map() };

async function thornode(path, deps = shared) {
  const doFetch = deps.fetch || fetch;
  let last = { status: 502, json: { code: 'thornode_unreachable', message: 'THORNode unreachable' } };
  for (const host of deps.hosts || HOSTS) {
    try {
      const r = await doFetch(host + path, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
      const text = await r.text();
      let json;
      try { json = JSON.parse(text); } catch (_) { json = { message: text.slice(0, 300) }; }
      if (r.status >= 500 || r.status === 429) { last = { status: r.status, json }; continue; }
      return { status: r.status, json };
    } catch (err) {
      last = { status: 502, json: { code: 'thornode_unreachable', message: String(err?.message || err).slice(0, 200) } };
    }
  }
  return last;
}

async function cached(key, ttl, load, deps) {
  const c = cacheOf(deps);
  const hit = c.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const inflight = deps.inflight || (deps.inflight = new Map());
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const value = await load();
      if (value != null) c.set(key, { at: Date.now(), value });
      return value ?? hit?.value ?? null;
    } finally { inflight.delete(key); }
  })();
  inflight.set(key, p);
  return p;
}

/** Available THORChain assets (plus RUNE): [{ asset, chain, symbol, contract }]. */
export async function getPools(deps = shared) {
  return cached('pools', POOLS_TTL, async () => {
    const r = await thornode('/thorchain/pools', deps);
    if (r.status !== 200 || !Array.isArray(r.json)) return null;
    const list = r.json.filter((p) => p && p.status === 'Available' && ASSET.test(String(p.asset)))
      .map((p) => String(p.asset));
    list.push('THOR.RUNE');
    return list.map((asset) => {
      const m = ASSET.exec(asset);
      return { asset, chain: m[1], symbol: m[2], contract: m[3] ? m[3].slice(1) : null };
    });
  }, deps);
}

/** Inbound vaults by chain, with halt flags. */
export async function getInbound(deps = shared) {
  return cached('inbound', INBOUND_TTL, async () => {
    const r = await thornode('/thorchain/inbound_addresses', deps);
    if (r.status !== 200 || !Array.isArray(r.json)) return null;
    const map = {};
    for (const x of r.json) {
      if (!x?.chain) continue;
      map[String(x.chain)] = {
        address: String(x.address || ''), router: x.router ? String(x.router) : null,
        halted: !!x.halted, tradingPaused: !!(x.chain_trading_paused || x.global_trading_paused),
        dust: String(x.dust_threshold || '0'),
      };
    }
    return map;
  }, deps);
}

/** Validates the client query. Affiliate and fee are not read from it: the server sets them. */
export function parseThorQuoteQuery(q = {}) {
  const from = String(q.from_asset || '').toUpperCase();
  const to = String(q.to_asset || '').toUpperCase();
  const fm = ASSET.exec(from);
  const tm = ASSET.exec(to);
  if (!fm || !tm || from === to) return { ok: false, error: 'bad asset' };
  const amount = String(q.amount || '');
  if (!/^[1-9][0-9]{0,20}$/.test(amount)) return { ok: false, error: 'bad amount' };
  const dest = String(q.destination || '').trim();
  const destRe = ADDR[tm[1]];
  if (!destRe || !destRe.test(dest)) return { ok: false, error: 'bad destination for ' + tm[1] };
  const tol = Number(q.tolerance_bps || 100);
  if (!Number.isInteger(tol) || tol < 1 || tol > 1000) return { ok: false, error: 'bad tolerance' };
  const refund = String(q.refund_address || '').trim();
  if (refund && !(ADDR[fm[1]] && ADDR[fm[1]].test(refund))) return { ok: false, error: 'bad refund address' };
  return { ok: true, params: { from, to, fromChain: fm[1], toChain: tm[1], amount, dest, tol, refund } };
}

/** Memo `=:ASSET:DEST[/REFUND]:LIMIT/INTERVAL/QTY:AFFILIATE:BPS` — affiliate ours, destination and refund the user's. */
export function checkThorMemo(memo, { dest, refund, affiliate = GROM_THOR_AFFILIATE, bps = GROM_THOR_BPS } = {}) {
  const parts = String(memo || '').split(':');
  if (!/^(=|s|swap)$/i.test(parts[0] || '')) return 'not a swap memo';
  const [memoDest, memoRefund] = String(parts[2] || '').split('/');
  const norm = (a) => String(a || '').replace(/^bitcoincash:/, '').toLowerCase();
  if (dest && norm(memoDest) !== norm(dest)) return 'memo destination is not the user';
  if (memoRefund && norm(memoRefund) !== norm(refund)) return 'memo refund address is not the user';
  if (String(parts[4] || '') !== affiliate) return 'memo affiliate is not GROM';
  if (Number(parts[5]) !== bps) return 'memo affiliate fee is not 20 bps';
  return null;
}

/** Quote with GROM's affiliate, checked; never cached (THORNode: «do not cache this response»). */
export async function fetchThorQuote(p, deps = shared) {
  const pools = await getPools(deps);
  if (!pools) return { status: 502, body: { code: 'thornode_unreachable', message: 'THORChain pools unavailable' } };
  const has = (a) => pools.some((x) => x.asset === a);
  if (!has(p.from) || !has(p.to)) return { status: 422, body: { code: 'asset_unavailable', message: 'asset not available on THORChain' } };
  const inbound = await getInbound(deps);
  const src = inbound?.[p.fromChain];
  if (p.fromChain !== 'THOR') {
    if (!src?.address) return { status: 502, body: { code: 'inbound_unavailable', message: 'THORChain vault unavailable' } };
    if (src.halted || src.tradingPaused) return { status: 409, body: { code: 'chain_halted', message: `THORChain ${p.fromChain} is paused` } };
  }
  const dst = inbound?.[p.toChain];
  if (p.toChain !== 'THOR' && (!dst || dst.halted || dst.tradingPaused)) {
    return { status: 409, body: { code: 'chain_halted', message: `THORChain ${p.toChain} is paused` } };
  }
  const qs = new URLSearchParams({
    from_asset: p.from, to_asset: p.to, amount: p.amount, destination: p.dest,
    streaming_interval: '1', liquidity_tolerance_bps: String(p.tol),
    affiliate: GROM_THOR_AFFILIATE, affiliate_bps: String(GROM_THOR_BPS),
  });
  if (p.refund) qs.set('refund_address', p.refund);
  const r = await thornode('/thorchain/quote/swap?' + qs, deps);
  if (r.status !== 200 || !r.json?.memo) {
    const msg = String(r.json?.message || r.json?.error || 'no quote').slice(0, 300);
    return { status: r.status >= 500 ? 502 : 400, body: { code: 'thor_no_quote', message: msg } };
  }
  const q = r.json;
  const memoErr = checkThorMemo(q.memo, { dest: p.dest, refund: p.refund });
  if (memoErr) {
    logger.warn?.({ memoErr, from: p.from, to: p.to }, '[thorchain] quote rejected');
    return { status: 502, body: { code: 'thor_quote_rejected', message: memoErr } };
  }
  if (p.fromChain !== 'THOR' && String(q.inbound_address || '') !== src.address) {
    return { status: 502, body: { code: 'thor_quote_rejected', message: 'vault is not the current inbound address' } };
  }
  if (!(Number(q.expiry) * 1000 > Date.now() + 60_000)) {
    return { status: 502, body: { code: 'thor_quote_rejected', message: 'quote expired' } };
  }
  return {
    status: 200,
    body: { ...q, from_asset: p.from, to_asset: p.to, amount: p.amount, destination: p.dest,
      grom: { affiliate: GROM_THOR_AFFILIATE, bps: GROM_THOR_BPS, inboundChecked: true, dust: src?.dust || '0' } },
  };
}

const EVM_CHAINS = new Set(['ETH', 'BSC', 'AVAX', 'BASE']);
function outTxId(chain, id) {
  const s = String(id || '');
  if (!s) return null;
  return EVM_CHAINS.has(String(chain)) ? '0x' + s.replace(/^0x/i, '').toLowerCase() : s;
}

/** THORNode tx status → LI.FI-shaped { status, substatus, substatusMessage, receiving } for the bridge monitor. */
export function normalizeThorStatus(j, toAsset) {
  const stages = j?.stages || {};
  if (!j?.tx && !stages.inbound_observed?.completed) {
    return { status: 'PENDING', substatus: 'WAIT_SOURCE_CONFIRMATIONS', substatusMessage: 'Waiting for THORChain to see the deposit' };
  }
  const outs = Array.isArray(j?.out_txs) ? j.out_txs : [];
  const refund = outs.some((o) => /^REFUND/i.test(String(o?.memo || '')))
    || (Array.isArray(j?.planned_out_txs) && j.planned_out_txs.some((o) => o?.refund));
  if (stages.outbound_signed?.completed && outs.length) {
    const o = outs[0];
    const coin = (o.coins || [])[0] || {};
    const asset = String(coin.asset || toAsset || '');
    const symbol = asset.split('.').pop().split('-')[0];
    return {
      status: 'DONE', substatus: refund ? 'REFUNDED' : 'COMPLETED',
      substatusMessage: refund ? 'THORChain refunded the deposit' : 'Delivered',
      receiving: { txHash: outTxId(o.chain, o.id), amount: String(coin.amount || '0'), token: { symbol, decimals: 8, asset } },
    };
  }
  let msg = 'Swapping on THORChain';
  if (!stages.inbound_finalised?.completed) msg = 'Deposit seen, waiting for confirmations';
  else if (stages.swap_status?.pending) msg = 'Swapping on THORChain';
  else if (stages.outbound_delay && !stages.outbound_delay.completed) {
    msg = `Sending out in ≈ ${Math.max(0, Number(stages.outbound_delay.remaining_delay_seconds) || 0)} s`;
  } else if (!stages.outbound_signed?.completed) msg = 'Sending to the destination';
  return { status: 'PENDING', substatus: refund ? 'REFUND_IN_PROGRESS' : 'WAIT_DESTINATION_TRANSACTION', substatusMessage: msg };
}

export async function fetchThorStatus(hash, toAsset, deps = shared) {
  const h = String(hash || '').replace(/^0x/i, '').toUpperCase();
  if (!/^[0-9A-F]{64}$/.test(h)) return { status: 422, body: { code: 'bad_request', message: 'bad tx hash' } };
  const out = await cached('st:' + h, STATUS_TTL, async () => {
    const r = await thornode('/thorchain/tx/status/' + h, deps);
    if (r.status === 404) return { pending: true };
    if (r.status !== 200) return null;
    return r.json;
  }, deps);
  if (!out) return { status: 502, body: { code: 'thornode_unreachable', message: 'THORChain status unavailable' } };
  return { status: 200, body: out.pending ? normalizeThorStatus(null, toAsset) : normalizeThorStatus(out, toAsset) };
}

export function _resetThorCache() { shared.cache.clear(); shared.inflight.clear(); }
