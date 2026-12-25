/**
 * Guest History records (owner, 11.12: «Проверять хеш»).
 *
 * Instant Swap often finishes before SIWE, so /api/activity/log accepts a record without sign-in when it
 * carries a transaction hash. Until now nothing checked that hash: anyone could add a row to any wallet's
 * History (that is how the test rows of 3 Nov got there). Now a guest record is stored only after the chain
 * shows it belongs to that wallet:
 *   0x…64 hex  → EVM: the transaction's sender (from) is the wallet, on the stated chain or any chain we swap on;
 *                a failed receipt stores the row as failed; older than MAX_AGE_MS is refused.
 *   hl:<oid>   → Hyperliquid: orderStatus for this wallet knows the order id.
 *   Solana sig → the wallet in a guest record is an EVM address, so a Solana signature can never prove it.
 *                A recent, successful signature is kept for the admin counters only, with no wallet
 *                (it never shows in anyone's History); anything else is refused.
 * Read-only: it only reads public RPCs, never signs or sends.
 */

export const MAX_AGE_MS = 2 * 60 * 60 * 1000;
/* A just-sent transaction can take a while to reach a public RPC: look again for about 3 minutes. */
export const RETRY_DELAYS_MS = [0, 4000, 10000, 20000, 40000, 100000];

export const EVM_RPC = {
  1: ['https://ethereum-rpc.publicnode.com', 'https://eth.llamarpc.com'],
  10: ['https://optimism-rpc.publicnode.com', 'https://mainnet.optimism.io'],
  56: ['https://bsc-rpc.publicnode.com', 'https://bsc-dataseed.binance.org'],
  137: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon.drpc.org', 'https://polygon-rpc.com'],
  143: ['https://rpc.monad.xyz'],
  196: ['https://rpc.xlayer.tech'],
  999: ['https://rpc.hyperliquid.xyz/evm'],
  4663: ['https://rpc.mainnet.chain.robinhood.com'],
  5042: ['https://rpc.drpc.mainnet.arc.io'],
  8453: ['https://base-rpc.publicnode.com', 'https://mainnet.base.org'],
  9745: ['https://rpc.plasma.to'],
  42161: ['https://arbitrum-one-rpc.publicnode.com', 'https://arb1.arbitrum.io/rpc'],
  43114: ['https://avalanche-c-chain-rpc.publicnode.com', 'https://api.avax.network/ext/bc/C/rpc'],
  59144: ['https://linea-rpc.publicnode.com', 'https://rpc.linea.build'],
};
export const HL_INFO_URL = 'https://api.hyperliquid.xyz/info';
export const SOLANA_RPC = 'https://solana-rpc.publicnode.com';
/* publicnode keeps no old transactions; the official endpoint does. */
const SOLANA_TX_RPC = [SOLANA_RPC, 'https://api.mainnet-beta.solana.com'];

const EVM_ADDR = /^0x[0-9a-f]{40}$/;
const EVM_HASH = /^0x[0-9a-fA-F]{64}$/;
const HL_OID = /^hl:(\d{1,20})$/;
const SOL_SIG = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;

export function guestHashKind(txHash) {
  const h = String(txHash || '').trim();
  if (EVM_HASH.test(h)) return 'evm';
  if (HL_OID.test(h)) return 'hl';
  if (SOL_SIG.test(h)) return 'solana';
  return null;
}

/** Stated chain first (fromChainId, chainId, chain), then every other chain we swap on. */
export function evmChainOrder(detail = {}) {
  const stated = [detail.fromChainId, detail.chainId, detail.chain]
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0 && EVM_RPC[n]);
  const rest = Object.keys(EVM_RPC).map(Number).filter((n) => !stated.includes(n));
  return [...new Set(stated), ...rest];
}

async function defaultPost(url, body, timeoutMs = 5000) {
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

export async function rpc(urls, method, params, post = defaultPost) {
  let lastErr = null;
  for (const url of urls) {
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

/**
 * One EVM look. → { verdict: 'ok' | 'reject' | 'retry', chainId?, failed?, reason }
 * 'retry' = not found anywhere yet (or every RPC failed); a sender mismatch is final.
 */
export async function checkEvmTx({ wallet, txHash, detail }, { post = defaultPost, now = Date.now(), maxAgeMs = MAX_AGE_MS } = {}) {
  const chains = evmChainOrder(detail);
  let reachable = 0;
  const looks = await Promise.all(chains.map(async (cid) => {
    try {
      const tx = await rpc(EVM_RPC[cid], 'eth_getTransactionByHash', [txHash], post);
      reachable++;
      return tx ? { cid, tx } : null;
    } catch (_) {
      return null;
    }
  }));
  const found = looks.filter(Boolean);
  if (!found.length) return { verdict: 'retry', reason: reachable ? 'not_found' : 'rpc_unavailable' };
  const mine = found.find((f) => String(f.tx.from || '').toLowerCase() === wallet);
  if (!mine) return { verdict: 'reject', reason: 'sender_mismatch' };
  const urls = EVM_RPC[mine.cid];
  let failed = false;
  if (mine.tx.blockNumber) {
    try {
      const block = await rpc(urls, 'eth_getBlockByNumber', [mine.tx.blockNumber, false], post);
      const ts = parseInt(String(block && block.timestamp), 16) * 1000;
      if (Number.isFinite(ts) && ts > 0 && now - ts > maxAgeMs) return { verdict: 'reject', reason: 'too_old' };
    } catch (_) { /* age unknown: the sender check already holds */ }
    try {
      const rcpt = await rpc(urls, 'eth_getTransactionReceipt', [txHash], post);
      failed = !!rcpt && String(rcpt.status) === '0x0';
    } catch (_) { /* receipt not reachable: keep the client's status */ }
  }
  return { verdict: 'ok', chainId: mine.cid, failed, reason: 'sender_ok' };
}

/** Hyperliquid order id: orderStatus is asked for this wallet, so a known order is its own. */
export async function checkHlOrder({ wallet, txHash }, { post = defaultPost, now = Date.now() } = {}) {
  const oid = Number(HL_OID.exec(String(txHash))[1]);
  let j;
  try {
    j = await post(HL_INFO_URL, { type: 'orderStatus', user: wallet, oid });
  } catch (_) {
    return { verdict: 'retry', reason: 'rpc_unavailable' };
  }
  if (!j || j.status !== 'order') return { verdict: j && j.status === 'unknownOid' ? 'retry' : 'reject', reason: 'unknown_order' };
  const ts = Number(j.order && (j.order.order && j.order.order.timestamp));
  if (Number.isFinite(ts) && ts > 0 && now - ts > MAX_AGE_MS) return { verdict: 'reject', reason: 'too_old' };
  return { verdict: 'ok', reason: 'order_ok' };
}

/** Fee payer (first signer) of a Solana transaction, or null when the RPC does not show it. */
export async function solanaSigner(txHash, { post = defaultPost, urls = SOLANA_TX_RPC } = {}) {
  for (const url of urls) {
    try {
      const tx = await rpc([url], 'getTransaction', [txHash, { encoding: 'json', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }], post);
      const key = tx?.transaction?.message?.accountKeys?.[0];
      const addr = String(typeof key === 'string' ? key : key?.pubkey || '');
      if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr)) return addr;
    } catch (_) { /* next endpoint */ }
  }
  return null;
}

/** Solana: only proves that the signature is real, recent and succeeded — never who the EVM wallet is. */
export async function checkSolanaSig({ txHash }, { post = defaultPost, now = Date.now(), url = SOLANA_RPC, maxAgeMs = MAX_AGE_MS } = {}) {
  let st;
  try {
    const res = await rpc([url], 'getSignatureStatuses', [[txHash], { searchTransactionHistory: true }], post);
    st = res && Array.isArray(res.value) ? res.value[0] : null;
  } catch (_) {
    return { verdict: 'retry', reason: 'rpc_unavailable' };
  }
  if (!st) return { verdict: 'retry', reason: 'not_found' };
  if (st.err) return { verdict: 'reject', reason: 'failed' };
  try {
    const bt = await rpc([url], 'getBlockTime', [Number(st.slot)], post);
    if (Number.isFinite(Number(bt)) && now - Number(bt) * 1000 > maxAgeMs) return { verdict: 'reject', reason: 'too_old' };
  } catch (_) { /* age unknown */ }
  /* 22.12: whose swap it was — the fee payer the chain shows, never the address the browser named. */
  const signer = await solanaSigner(txHash, { post });
  return { verdict: 'ok', walletless: true, reason: 'signature_ok', ...(signer ? { signer } : {}) };
}

export async function checkGuestTx(input, deps = {}) {
  const wallet = String(input.wallet || '').toLowerCase();
  const txHash = String(input.txHash || '').trim();
  if (!EVM_ADDR.test(wallet)) return { verdict: 'reject', reason: 'bad_wallet' };
  const kind = guestHashKind(txHash);
  const args = { wallet, txHash, detail: input.detail || {} };
  if (kind === 'evm') return checkEvmTx(args, deps);
  if (kind === 'hl') return checkHlOrder(args, deps);
  if (kind === 'solana') return checkSolanaSig(args, deps);
  return { verdict: 'reject', reason: 'unsupported_hash' };
}

/**
 * Look until the chain answers (RETRY_DELAYS_MS), then decide.
 * → { ok: true, wallet: string|null, status?: 'failed', chainId? } or { ok: false, reason }
 */
export async function verifyGuestTx(input, deps = {}) {
  const sleep = deps.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const delays = deps.delays || RETRY_DELAYS_MS;
  let last = { verdict: 'retry', reason: 'not_checked' };
  for (const ms of delays) {
    if (ms) await sleep(ms);
    last = await checkGuestTx(input, { ...deps, now: deps.now || Date.now() });
    if (last.verdict !== 'retry') break;
  }
  if (last.verdict !== 'ok') return { ok: false, reason: last.verdict === 'retry' ? `unverified_${last.reason}` : last.reason };
  return {
    ok: true,
    wallet: last.walletless ? null : String(input.wallet).toLowerCase(),
    status: last.failed ? 'failed' : undefined,
    chainId: last.chainId,
    reason: last.reason,
    ...(last.signer ? { signer: last.signer } : {}),
  };
}
