/**
 * Packs — minimal Solana transaction reader and safety checks.
 *
 * The partner builds the transaction and pre-signs it as fee payer; the user
 * only adds a signature. Before the wallet prompt GROM decodes the bytes and
 * refuses anything except the expected payment:
 *   purchase → exactly one USDC TransferChecked of the pack price from the
 *              player to the gacha wallet's USDC account, with the pack memo;
 *   buyback  → the card leaves, cc_buyback pays the quoted price to the player,
 *              the player spends at most a little SOL for returned rent.
 * No external libraries: base58, PDA and ed25519 checks use node:crypto.
 */
import crypto from 'node:crypto';
import { SOL, CC_BUYBACK_PAY_DISC } from './pins.js';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ALPHA_IDX = new Map([...ALPHABET].map((c, i) => [c, BigInt(i)]));

export function b58encode(bytes) {
  const buf = Buffer.from(bytes);
  let zeros = 0;
  while (zeros < buf.length && buf[zeros] === 0) zeros++;
  let n = buf.length ? BigInt('0x' + (buf.toString('hex') || '0')) : 0n;
  let out = '';
  while (n > 0n) { out = ALPHABET[Number(n % 58n)] + out; n /= 58n; }
  return '1'.repeat(zeros) + out;
}

export function b58decode(str) {
  const s = String(str || '');
  if (!s || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(s)) throw new Error('bad_base58');
  let n = 0n;
  for (const c of s) n = n * 58n + ALPHA_IDX.get(c);
  let hex = n === 0n ? '' : n.toString(16);
  if (hex.length % 2) hex = '0' + hex;
  let zeros = 0;
  while (zeros < s.length && s[zeros] === '1') zeros++;
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(hex, 'hex')]);
}

export function isSolAddress(a) {
  try { return b58decode(a).length === 32; } catch (_) { return false; }
}

/* ---------- ed25519 ---------- */
const P = (1n << 255n) - 19n;
const modPow = (b, e, m) => {
  let r = 1n; b %= m; if (b < 0n) b += m;
  while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; }
  return r;
};
const D = ((-121665n % P + P) * modPow(121666n, P - 2n, P)) % P;

/** True when 32 bytes decode to a point on the ed25519 curve (PDA must be off-curve). */
export function isOnCurve(bytes32) {
  const b = Buffer.from(bytes32);
  if (b.length !== 32) return false;
  const sign = b[31] >> 7;
  const le = Buffer.from(b); le[31] &= 0x7f;
  const y = BigInt('0x' + Buffer.from(le).reverse().toString('hex'));
  if (y >= P) return false;
  const y2 = (y * y) % P;
  const u = (y2 - 1n + P) % P;
  const v = (D * y2 + 1n) % P;
  const x2 = (u * modPow(v, P - 2n, P)) % P;
  if (x2 === 0n) return sign === 0;
  return modPow(x2, (P - 1n) / 2n, P) === 1n;
}

export function findProgramAddress(seeds, programId) {
  const prog = b58decode(programId);
  for (let bump = 255; bump >= 0; bump--) {
    const h = crypto.createHash('sha256');
    for (const s of seeds) h.update(Buffer.from(s));
    h.update(Buffer.from([bump]));
    h.update(prog);
    h.update(Buffer.from('ProgramDerivedAddress'));
    const out = h.digest();
    if (!isOnCurve(out)) return b58encode(out);
  }
  throw new Error('no_pda');
}

export function associatedTokenAddress(owner, mint, tokenProgram = SOL.TOKEN) {
  return findProgramAddress([b58decode(owner), b58decode(tokenProgram), b58decode(mint)], SOL.ATA);
}

export function verifyEd25519(pubkeyB58, message, signature) {
  try {
    const x = b58decode(pubkeyB58).toString('base64url');
    const key = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x }, format: 'jwk' });
    return crypto.verify(null, Buffer.from(message), key, Buffer.from(signature));
  } catch (_) { return false; }
}

/* ---------- wire format ---------- */
export function parseTransaction(input) {
  const b = Buffer.isBuffer(input) ? input : Buffer.from(String(input || ''), 'base64');
  let o = 0;
  const need = (n) => { if (o + n > b.length) throw new Error('tx_truncated'); };
  const u8 = () => { need(1); return b[o++]; };
  const cu16 = () => {
    let len = 0;
    for (let i = 0; i < 3; i++) {
      const x = u8();
      len |= (x & 0x7f) << (i * 7);
      if (!(x & 0x80)) return len;
    }
    throw new Error('tx_bad_length');
  };
  const take = (n) => { need(n); const s = b.subarray(o, o + n); o += n; return s; };

  const nsig = cu16();
  if (nsig < 1 || nsig > 12) throw new Error('tx_bad_signatures');
  const signatures = [];
  for (let i = 0; i < nsig; i++) signatures.push(Buffer.from(take(64)));
  const msgStart = o;
  let version = 'legacy';
  need(1);
  if (b[o] & 0x80) {
    version = b[o] & 0x7f;
    o++;
    if (version !== 0) throw new Error('tx_unsupported_version');
  }
  const header = { required: u8(), readonlySigned: u8(), readonlyUnsigned: u8() };
  const nkeys = cu16();
  if (nkeys < 1 || nkeys > 128) throw new Error('tx_bad_keys');
  const staticKeys = [];
  for (let i = 0; i < nkeys; i++) staticKeys.push(b58encode(take(32)));
  const recentBlockhash = b58encode(take(32));
  const nix = cu16();
  if (nix > 64) throw new Error('tx_bad_instructions');
  const instructions = [];
  for (let i = 0; i < nix; i++) {
    const programIndex = u8();
    const na = cu16();
    const accounts = [];
    for (let k = 0; k < na; k++) accounts.push(u8());
    const nd = cu16();
    instructions.push({ programIndex, accounts, data: Buffer.from(take(nd)) });
  }
  const lookups = [];
  if (version !== 'legacy') {
    const nl = cu16();
    for (let i = 0; i < nl; i++) {
      const key = b58encode(take(32));
      const nw = cu16(); const writable = []; for (let k = 0; k < nw; k++) writable.push(u8());
      const nr = cu16(); const readonly = []; for (let k = 0; k < nr; k++) readonly.push(u8());
      lookups.push({ key, writable, readonly });
    }
  }
  if (o !== b.length) throw new Error('tx_trailing_bytes');
  if (signatures.length !== header.required) throw new Error('tx_signature_count');
  return { signatures, message: Buffer.from(b.subarray(msgStart)), version, header, staticKeys, recentBlockhash, instructions, lookups };
}

/** Static keys followed by lookup-table keys (all writable first, then all readonly). */
export function resolveKeys(tx, tables = {}) {
  const keys = tx.staticKeys.slice();
  if (!tx.lookups.length) return keys;
  const pick = (lk, idx) => {
    const t = tables[lk.key];
    if (!t || !t[idx]) throw new Error('alt_unresolved');
    return t[idx];
  };
  for (const lk of tx.lookups) for (const i of lk.writable) keys.push(pick(lk, i));
  for (const lk of tx.lookups) for (const i of lk.readonly) keys.push(pick(lk, i));
  return keys;
}

/** Address lookup table account data → addresses (56-byte header, then 32-byte keys). */
export function decodeLookupTable(data) {
  const b = Buffer.isBuffer(data) ? data : Buffer.from(String(data || ''), 'base64');
  const out = [];
  for (let o = 56; o + 32 <= b.length; o += 32) out.push(b58encode(b.subarray(o, o + 32)));
  return out;
}

const u64 = (buf, at) => (buf.length >= at + 8 ? buf.readBigUInt64LE(at) : null);

function signerIndex(tx, keys, addr) {
  const i = keys.indexOf(addr);
  return i >= 0 && i < tx.header.required ? i : -1;
}

function fail(reason, extra) { return { ok: false, reason, ...(extra || {}) }; }

function sigIsZero(sig) { return sig.every((x) => x === 0); }

/**
 * Pack purchase: gacha is fee payer and has signed; the only movement of the
 * player's funds is one USDC TransferChecked of exactly `priceUnits`.
 */
export function checkPurchaseTx({ tx: txB64, player, memo, priceUnits, pins, requirePlayerSig = false }) {
  let tx;
  try { tx = parseTransaction(txB64); } catch (e) { return fail(e.message || 'tx_parse'); }
  if (tx.lookups.length) return fail('tx_lookup_tables');
  const keys = tx.staticKeys;
  const gacha = pins.solana.gachaWallet;
  const mint = pins.solana.usdcMint;
  if (keys[0] !== gacha) return fail('fee_payer');
  const gi = signerIndex(tx, keys, gacha);
  const pi = signerIndex(tx, keys, player);
  if (gi < 0) return fail('gacha_not_signer');
  if (pi < 0) return fail('player_not_signer');
  if (!verifyEd25519(gacha, tx.message, tx.signatures[gi])) return fail('gacha_signature');
  if (requirePlayerSig) {
    if (!verifyEd25519(player, tx.message, tx.signatures[pi])) return fail('player_signature');
  } else if (!sigIsZero(tx.signatures[pi]) && !verifyEd25519(player, tx.message, tx.signatures[pi])) {
    return fail('player_signature');
  }
  for (let i = 0; i < tx.signatures.length; i++) {
    if (i !== gi && i !== pi) return fail('extra_signer');
  }
  const expectDest = associatedTokenAddress(gacha, mint);
  const want = BigInt(priceUnits);
  let transfers = 0;
  let memoOk = false;
  for (const ix of tx.instructions) {
    const prog = keys[ix.programIndex];
    const acc = ix.accounts.map((a) => keys[a]);
    if (acc.some((a) => !a)) return fail('account_index');
    if (prog === SOL.COMPUTE_BUDGET) continue;
    if (prog === SOL.MEMO_V2 || prog === SOL.MEMO_V1) {
      if (memo && ix.data.toString('utf8').includes(memo)) memoOk = true;
      continue;
    }
    if (prog === SOL.TOKEN) {
      const op = ix.data[0];
      if (op !== 12 || ix.data.length !== 10) return fail('token_instruction');
      const [src, mintAcc, dst, auth] = acc;
      if (auth !== player) return fail('token_authority');
      if (mintAcc !== mint) return fail('token_mint');
      if (ix.data[9] !== pins.solana.usdcDecimals) return fail('token_decimals');
      if (dst !== expectDest) return fail('pay_to');
      if (src === dst) return fail('pay_to');
      if (u64(ix.data, 1) !== want) return fail('amount', { amount: String(u64(ix.data, 1)) });
      transfers++;
      continue;
    }
    if (prog === SOL.ATA) {
      if (acc[0] === player) return fail('ata_payer');
      continue;
    }
    return fail('program', { program: prog });
  }
  if (transfers !== 1) return fail('transfer_count');
  if (memo && !memoOk) return fail('memo');
  return { ok: true, amountUnits: want.toString(), payTo: expectDest, feePayer: gacha };
}

/** SOL the player may spend in a buyback (rent return + one token account). */
export const BUYBACK_MAX_LAMPORTS = 5_000_000n;

/**
 * Card sell-back: gacha fee payer + signature, one cc_buyback payment of the
 * quoted price to the player in USDC, the card is the only asset leaving.
 */
export function checkBuybackTx({ tx: txB64, player, nftAddress, refundUnits, pins, tables = {}, requirePlayerSig = false }) {
  let tx;
  try { tx = parseTransaction(txB64); } catch (e) { return fail(e.message || 'tx_parse'); }
  let keys;
  try { keys = resolveKeys(tx, tables); } catch (e) { return fail(e.message || 'alt_unresolved'); }
  const gacha = pins.solana.gachaWallet;
  if (keys[0] !== gacha) return fail('fee_payer');
  const gi = signerIndex(tx, keys, gacha);
  const pi = signerIndex(tx, keys, player);
  if (gi < 0) return fail('gacha_not_signer');
  if (pi < 0) return fail('player_not_signer');
  if (!verifyEd25519(gacha, tx.message, tx.signatures[gi])) return fail('gacha_signature');
  if (requirePlayerSig && !verifyEd25519(player, tx.message, tx.signatures[pi])) return fail('player_signature');
  for (let i = 0; i < tx.signatures.length; i++) {
    if (i !== gi && i !== pi) return fail('extra_signer');
  }
  let pays = 0;
  let price = null;
  let lamports = 0n;
  for (const ix of tx.instructions) {
    const prog = keys[ix.programIndex];
    const acc = ix.accounts.map((a) => keys[a]);
    if (acc.some((a) => !a)) return fail('account_index');
    switch (prog) {
      case SOL.COMPUTE_BUDGET:
      case SOL.ED25519:
      case SOL.MEMO_V1:
      case SOL.MEMO_V2:
        continue;
      case SOL.MPL_CORE:
      case SOL.MPL_TOKEN_METADATA:
        if (nftAddress && !acc.includes(nftAddress)) return fail('card_account');
        continue;
      case SOL.BUBBLEGUM:
        continue;
      case SOL.CC_BUYBACK: {
        if (ix.data.length < 16 || !ix.data.subarray(0, 8).equals(CC_BUYBACK_PAY_DISC)) return fail('buyback_instruction');
        if (acc.length < 7) return fail('buyback_accounts');
        if (acc[1] !== player) return fail('buyback_seller');
        if (nftAddress && acc[2] !== nftAddress) return fail('buyback_asset');
        if (acc[6] !== pins.solana.usdcMint) return fail('buyback_mint');
        price = u64(ix.data, 8);
        pays++;
        continue;
      }
      case SOL.TOKEN:
      case SOL.TOKEN_2022: {
        const op = ix.data[0];
        /* CloseAccount — the card's token account returns its rent to CC. */
        if (op === 9) continue;
        if (op === 12 && ix.data.length === 10) {
          const [, mint, , auth] = acc;
          if (auth === player && (mint !== nftAddress || u64(ix.data, 1) !== 1n || ix.data[9] !== 0)) return fail('token_transfer');
          continue;
        }
        if (op === 3) {
          if (acc[2] === player) return fail('token_transfer');
          continue;
        }
        return fail('token_instruction');
      }
      case SOL.SYSTEM: {
        const kind = ix.data.length >= 4 ? ix.data.readUInt32LE(0) : -1;
        if (kind === 2) {
          if (acc[0] === player) lamports += u64(ix.data, 4) || 0n;
          continue;
        }
        if (acc[0] === player) return fail('system_instruction');
        continue;
      }
      case SOL.ATA:
        if (acc[0] === player) lamports += 2_100_000n;
        continue;
      default:
        return fail('program', { program: prog });
    }
  }
  if (pays !== 1) return fail('buyback_count');
  if (refundUnits != null && price !== BigInt(refundUnits)) return fail('buyback_price', { price: String(price) });
  if (!(price > 0n)) return fail('buyback_price');
  if (lamports > BUYBACK_MAX_LAMPORTS) return fail('sol_spend', { lamports: String(lamports) });
  return { ok: true, priceUnits: price.toString(), lamports: lamports.toString() };
}
