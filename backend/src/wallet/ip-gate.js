/**
 * Per-IP caps on new wallets and invite links (owner 12.12, after fake swaps and the referral reward hole):
 * one person spinning up many fresh wallets from one address to farm invites. In memory per process: a
 * restart forgets, which only loosens the cap for a while. Real users behind one carrier IP stay far below.
 */
export const NEW_WALLETS_PER_IP = 20;
export const INVITES_PER_IP = 3;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const seen = new Map();

export function clientIp(req) {
  const cf = String(req?.headers?.['cf-connecting-ip'] || '').trim();
  return (cf && cf.length <= 64 ? cf : String(req?.ip || '')).toLowerCase() || 'unknown';
}

/** true = allowed (and counted); false = over the cap for this IP. */
export function takeIpSlot(kind, ip, { max, now = Date.now(), store = seen } = {}) {
  const key = kind + '|' + ip;
  const list = (store.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= max) { store.set(key, list); return false; }
  list.push(now);
  store.set(key, list);
  if (store.size > 50_000) {
    for (const [k, v] of store) if (!v.length || now - v[v.length - 1] >= WINDOW_MS) store.delete(k);
  }
  return true;
}
