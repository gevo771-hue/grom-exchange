/**
 * CoinGecko /coins/list?include_platform=true (~3.7 MB, ~21 000 coins) — kept in the worker thread (07.12).
 *
 * The pause recorder named it: «разбор JSON 3739 КБ — 357 мс (token-pages.js:109)», «… 361 мс (new-listings.js:503)»
 * — at every start, every 30 min (new listings) and when coin pages refresh. The worker downloads and keeps the
 * list; the main thread gets only what it uses: all ids, the contract → coin lines, the entries of a few coins,
 * the platforms of the coins on the coin pages. Pure helpers here are shared by the worker and the tests.
 */
const EVM_ADDR = /^0x[a-fA-F0-9]{40}$/;

/** Contract → coin, one «key\tid» line per platform address, in list order (keys as new-listings stores them). */
export function coinAddrLines(list) {
  const out = [];
  for (const c of Array.isArray(list) ? list : []) {
    const id = String(c?.id || '');
    if (!id) continue;
    for (const a of Object.values(c.platforms || {})) {
      const v = String(a || '').trim();
      if (!v) continue;
      out.push((EVM_ADDR.test(v) ? v.toLowerCase() : v) + '\t' + id);
    }
  }
  return out.join('\n');
}

/** Map(contract → id) from the lines, skipping coins in `skip` (fresh listings) — same as rememberOldAddrs. */
export function addrMapFromLines(lines, skip = new Set()) {
  const out = new Map();
  if (!lines) return out;
  for (const line of String(lines).split('\n')) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const id = line.slice(tab + 1);
    if (skip.has(id)) continue;
    out.set(line.slice(0, tab), id);
  }
  return out;
}

/** Coins of the list by id (requested order; missing ids are left out). `nlPlatforms`: only coins with an address there. */
export function coinsByIds(byId, ids, { skip = [], nlPlatforms = null } = {}) {
  const no = new Set(skip.map(String));
  const out = [];
  for (const raw of ids || []) {
    const id = String(raw);
    if (no.has(id)) continue;
    const c = byId.get(id);
    if (!c) continue;
    if (nlPlatforms) {
      let mine = false;
      for (const [pid, a] of Object.entries(c.platforms || {})) if (String(a || '').trim() && nlPlatforms[pid]) mine = true;
      if (!mine) continue;
    }
    out.push({ id: c.id, symbol: c.symbol, name: c.name, platforms: c.platforms });
  }
  return out;
}
