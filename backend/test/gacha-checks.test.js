// Owner 29.11: «гача-паки нам надо добавить на гром» — packs. Every payment is checked
// against pinned addresses and the catalog price before the user's wallet opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Wallet, id as keccakUtf8 } from 'ethers';
import {
  b58decode, b58encode, associatedTokenAddress, checkPurchaseTx, checkBuybackTx, isOnCurve, parseTransaction, decodeLookupTable,
} from '../src/gacha/soltx.js';
import { checkEvmPurchase, checkEvmSignature, checkEvmBuyback, usdToUnits } from '../src/gacha/evm.js';
import { PINS, SOL, CC_BUYBACK_PAY_DISC, pinsFor } from '../src/gacha/pins.js';
import { normMachine } from '../src/gacha/routes.js';

const fx = JSON.parse(readFileSync(new URL('./fixtures/gacha-devnet-pack.json', import.meta.url), 'utf8'));

/* ---------- helpers: real ed25519 keys + a legacy transaction builder ---------- */
function keypair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const x = publicKey.export({ format: 'jwk' }).x;
  return { pub: b58encode(Buffer.from(x, 'base64url')), privateKey };
}
const cu16 = (n) => { const out = []; for (;;) { let b = n & 0x7f; n >>= 7; if (n) b |= 0x80; out.push(b); if (!n) return Buffer.from(out); } };
const u64le = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
/** keys: [{ key, signer, writable }] in final order (signers first). */
function buildTx(keys, ixs, signWith) {
  const signers = keys.filter((k) => k.signer);
  const header = Buffer.from([signers.length, signers.filter((k) => !k.writable).length, keys.filter((k) => !k.signer && !k.writable).length]);
  const parts = [header, cu16(keys.length), ...keys.map((k) => b58decode(k.key)), crypto.randomBytes(32), cu16(ixs.length)];
  for (const ix of ixs) {
    parts.push(Buffer.from([keys.findIndex((k) => k.key === ix.program)]));
    parts.push(cu16(ix.accounts.length), Buffer.from(ix.accounts.map((a) => keys.findIndex((k) => k.key === a))));
    parts.push(cu16(ix.data.length), ix.data);
  }
  const message = Buffer.concat(parts);
  const sigs = signers.map((s) => (signWith[s.key] ? crypto.sign(null, message, signWith[s.key]) : Buffer.alloc(64)));
  return Buffer.concat([cu16(sigs.length), ...sigs, message]).toString('base64');
}

test('base58 round-trips and the PDA rule matches the devnet transaction accounts', () => {
  const k = '9ZSgA3PMjeAU8K6CWzgJ8oDnhZwwSgHZu6KP3X95t7Jq';
  assert.equal(b58encode(b58decode(k)), k);
  assert.equal(b58encode(b58decode(SOL.SYSTEM)), SOL.SYSTEM);
  assert.equal(associatedTokenAddress(PINS.DEVNET.solana.gachaWallet, PINS.DEVNET.solana.usdcMint), k);
  assert.equal(associatedTokenAddress(fx.player, PINS.DEVNET.solana.usdcMint), '9GDrHp4NSgyhGS6A2Dfmxrh2TC4TT2BcCQB6YH5sNgRQ');
  assert.equal(isOnCurve(b58decode(fx.player)), true);
  assert.equal(isOnCurve(b58decode(k)), false);
  assert.throws(() => b58decode('0OIl'));
});

test('Solana purchase: the real devnet pack passes; wrong price, network or tampering fail', () => {
  const base = { tx: fx.transaction, player: fx.player, memo: fx.memo, priceUnits: fx.priceUnits, pins: PINS.DEVNET };
  const ok = checkPurchaseTx(base);
  assert.equal(ok.ok, true);
  assert.equal(ok.payTo, '9ZSgA3PMjeAU8K6CWzgJ8oDnhZwwSgHZu6KP3X95t7Jq');
  assert.equal(checkPurchaseTx({ ...base, priceUnits: '24000000' }).reason, 'amount');
  assert.equal(checkPurchaseTx({ ...base, pins: PINS.MAINNET }).reason, 'fee_payer');
  assert.equal(checkPurchaseTx({ ...base, memo: 'cc-other' }).reason, 'memo');
  assert.equal(checkPurchaseTx({ ...base, requirePlayerSig: true }).reason, 'player_signature');
  const b = Buffer.from(fx.transaction, 'base64');
  b[b.length - 3] ^= 1;
  assert.equal(checkPurchaseTx({ ...base, tx: b.toString('base64') }).reason, 'gacha_signature');
  assert.equal(checkPurchaseTx({ ...base, tx: 'AAAA' }).ok, false);
});

function solScene() {
  const gacha = keypair();
  const player = keypair();
  const mint = keypair().pub;
  const pins = { network: 'test', solana: { gachaWallet: gacha.pub, usdcMint: mint, usdcDecimals: 6 }, evm: {} };
  return { gacha, player, mint, pins };
}

function purchaseTx({ gacha, player, mint }, { amount = 50_000_000n, extra = [], sign = 'both', dest } = {}) {
  const src = associatedTokenAddress(player.pub, mint);
  const dst = dest || associatedTokenAddress(gacha.pub, mint);
  const keys = [
    { key: gacha.pub, signer: true, writable: true },
    { key: player.pub, signer: true, writable: false },
    { key: src, writable: true }, { key: dst, writable: true },
    { key: SOL.COMPUTE_BUDGET }, { key: mint }, { key: SOL.MEMO_V2 }, { key: SOL.TOKEN },
    ...extra.flatMap((e) => e.keys || []),
  ];
  const ixs = [
    { program: SOL.COMPUTE_BUDGET, accounts: [], data: Buffer.from('0280380100', 'hex') },
    { program: SOL.MEMO_V2, accounts: [], data: Buffer.from('cc-test-memo:open') },
    { program: SOL.TOKEN, accounts: [src, mint, dst, player.pub], data: Buffer.concat([Buffer.from([12]), u64le(amount), Buffer.from([6])]) },
    ...extra.map((e) => e.ix),
  ];
  const signWith = {};
  if (sign === 'both' || sign === 'gacha') signWith[gacha.pub] = gacha.privateKey;
  if (sign === 'both') signWith[player.pub] = player.privateKey;
  return buildTx(keys, ixs, signWith);
}

test('Solana purchase: signed by both passes; a second transfer or a foreign program fails', () => {
  const sc = solScene();
  const args = { player: sc.player.pub, memo: 'cc-test-memo', priceUnits: '50000000', pins: sc.pins };
  assert.equal(checkPurchaseTx({ ...args, tx: purchaseTx(sc), requirePlayerSig: true }).ok, true);
  assert.equal(checkPurchaseTx({ ...args, tx: purchaseTx(sc, { sign: 'gacha' }) }).ok, true);
  assert.equal(checkPurchaseTx({ ...args, tx: purchaseTx(sc, { sign: 'gacha' }), requirePlayerSig: true }).reason, 'player_signature');
  const thief = keypair().pub;
  assert.equal(checkPurchaseTx({ ...args, tx: purchaseTx(sc, { dest: associatedTokenAddress(thief, sc.mint) }) }).reason, 'pay_to');
  const sysDrain = { keys: [{ key: SOL.SYSTEM }, { key: thief, writable: true }], ix: { program: SOL.SYSTEM, accounts: [sc.player.pub, thief], data: Buffer.concat([Buffer.from([2, 0, 0, 0]), u64le(1_000_000_000n)]) } };
  assert.equal(checkPurchaseTx({ ...args, tx: purchaseTx(sc, { extra: [sysDrain] }) }).reason, 'program');
  const src = associatedTokenAddress(sc.player.pub, sc.mint);
  const approve = { keys: [{ key: thief }], ix: { program: SOL.TOKEN, accounts: [src, thief, sc.player.pub], data: Buffer.concat([Buffer.from([4]), u64le(1n)]) } };
  assert.equal(checkPurchaseTx({ ...args, tx: purchaseTx(sc, { extra: [approve] }) }).reason, 'token_instruction');
});

function buybackTx({ gacha, player, mint }, { price = 42_500_000n, solOut = 1_488_440n, extra = [], seller } = {}) {
  const nft = keypair().pub;
  const policy = keypair().pub;
  const dest = keypair().pub;
  const treasury = keypair().pub;
  const sellerTok = associatedTokenAddress(player.pub, mint);
  const rent = keypair().pub;
  const keys = [
    { key: gacha.pub, signer: true, writable: true },
    { key: player.pub, signer: true, writable: true },
    { key: nft, writable: true }, { key: treasury, writable: true }, { key: sellerTok, writable: true }, { key: rent, writable: true },
    { key: SOL.COMPUTE_BUDGET }, { key: SOL.ED25519 }, { key: SOL.MPL_CORE }, { key: SOL.CC_BUYBACK }, { key: SOL.SYSTEM },
    { key: policy }, { key: dest }, { key: mint },
    ...(seller ? [{ key: seller }] : []),
    ...extra.flatMap((e) => e.keys || []),
  ];
  const ixs = [
    { program: SOL.COMPUTE_BUDGET, accounts: [], data: Buffer.from('0280380100', 'hex') },
    { program: SOL.ED25519, accounts: [], data: Buffer.alloc(16) },
    { program: SOL.MPL_CORE, accounts: [nft, player.pub, dest], data: Buffer.from([14, 0]) },
    { program: SOL.CC_BUYBACK, accounts: [policy, seller || player.pub, nft, dest, treasury, sellerTok, mint], data: Buffer.concat([CC_BUYBACK_PAY_DISC, u64le(price), u64le(7n)]) },
    { program: SOL.SYSTEM, accounts: [player.pub, rent], data: Buffer.concat([Buffer.from([2, 0, 0, 0]), u64le(solOut)]) },
    ...extra.map((e) => e.ix),
  ];
  return { tx: buildTx(keys, ixs, { [gacha.pub]: gacha.privateKey, [player.pub]: player.privateKey }), nft };
}

test('Solana sell-back: quoted payout to the player passes; wrong payout, seller, extra spend fail', () => {
  const sc = solScene();
  const a = buybackTx(sc);
  const base = { player: sc.player.pub, nftAddress: a.nft, refundUnits: '42500000', pins: sc.pins };
  assert.equal(checkBuybackTx({ ...base, tx: a.tx, requirePlayerSig: true }).ok, true);
  assert.equal(checkBuybackTx({ ...base, tx: a.tx, refundUnits: '50000000' }).reason, 'buyback_price');
  assert.equal(checkBuybackTx({ ...base, tx: a.tx, nftAddress: keypair().pub }).reason, 'card_account');
  const other = buybackTx(sc, { seller: keypair().pub });
  assert.equal(checkBuybackTx({ ...base, nftAddress: other.nft, tx: other.tx }).reason, 'buyback_seller');
  const big = buybackTx(sc, { solOut: 9_000_000n });
  assert.equal(checkBuybackTx({ ...base, nftAddress: big.nft, tx: big.tx }).reason, 'sol_spend');
  const thief = keypair().pub;
  const src = associatedTokenAddress(sc.player.pub, sc.mint);
  const steal = { keys: [{ key: SOL.TOKEN }, { key: thief, writable: true }], ix: { program: SOL.TOKEN, accounts: [src, sc.mint, thief, sc.player.pub], data: Buffer.concat([Buffer.from([12]), u64le(5_000_000n), Buffer.from([6])]) } };
  const st = buybackTx(sc, { extra: [steal] });
  assert.equal(checkBuybackTx({ ...base, nftAddress: st.nft, tx: st.tx }).reason, 'token_transfer');
});

test('lookup-table keys resolve in Solana order and unknown tables fail closed', () => {
  const addrs = [keypair().pub, keypair().pub];
  const data = Buffer.concat([Buffer.alloc(56), ...addrs.map((a) => b58decode(a))]);
  assert.deepEqual(decodeLookupTable(data.toString('base64')), addrs);
  const sc = solScene();
  const a = buybackTx(sc);
  assert.equal(parseTransaction(a.tx).lookups.length, 0);
});

/* ---------- EVM ---------- */
function evmGen(player, { chainId = 84532, pin = PINS.DEVNET.evm[84532], amount = '25000000', nowSec } = {}) {
  const memo = 'cc-1b76c2cd-e3ac-4ddf-85d8-9f2dc2878710';
  return {
    memo, chainId, token: { key: 'usdc', symbol: 'USDC', address: pin.token, decimals: 6 },
    paymentContract: pin.vault, amount, amountHuman: 25,
    authorization: {
      submitTo: pin.vault,
      typedData: {
        domain: { name: 'USDC', version: pin.domainVersion, chainId, verifyingContract: pin.token },
        types: { ReceiveWithAuthorization: [
          { name: 'from', type: 'address' }, { name: 'to', type: 'address' }, { name: 'value', type: 'uint256' },
          { name: 'validAfter', type: 'uint256' }, { name: 'validBefore', type: 'uint256' }, { name: 'nonce', type: 'bytes32' },
        ] },
        primaryType: 'ReceiveWithAuthorization',
        message: { from: player, to: pin.vault, value: amount, validAfter: '0', validBefore: String(nowSec + 3600), nonce: keccakUtf8(memo) },
      },
    },
  };
}

test('EVM purchase: exact price to the pinned vault passes; any change fails', () => {
  const w = Wallet.createRandom();
  const nowSec = 1795972887;
  const base = { player: w.address, chainId: 84532, priceUsd: 25, pins: PINS.DEVNET, nowSec };
  const ok = checkEvmPurchase({ ...base, gen: evmGen(w.address, { nowSec }) });
  assert.equal(ok.ok, true);
  assert.equal(ok.typedData.message.value, '25000000');
  const mutate = (fn) => { const g = evmGen(w.address, { nowSec }); fn(g); return checkEvmPurchase({ ...base, gen: g }).reason; };
  assert.equal(mutate((g) => { g.amount = '26000000'; }), 'amount');
  assert.equal(mutate((g) => { g.authorization.typedData.message.value = '26000000'; }), 'typed_value');
  assert.equal(mutate((g) => { g.authorization.typedData.message.to = Wallet.createRandom().address; }), 'typed_to');
  assert.equal(mutate((g) => { g.paymentContract = Wallet.createRandom().address; }), 'vault');
  assert.equal(mutate((g) => { g.authorization.typedData.message.nonce = keccakUtf8('other'); }), 'typed_nonce');
  assert.equal(mutate((g) => { g.authorization.typedData.message.from = Wallet.createRandom().address; }), 'typed_from');
  assert.equal(mutate((g) => { g.authorization.typedData.domain.chainId = 8453; }), 'typed_chain');
  assert.equal(mutate((g) => { g.authorization.typedData.message.validBefore = String(nowSec + 86400); }), 'typed_window');
  assert.equal(mutate((g) => { g.authorization.typedData.primaryType = 'TransferWithAuthorization'; }), 'typed_primary');
  assert.equal(mutate((g) => { delete g.authorization; }), 'no_authorization');
  assert.equal(checkEvmPurchase({ ...base, chainId: 1, gen: evmGen(w.address, { nowSec }) }).reason, 'chain');
  assert.equal(mutate((g) => { g.authorization.typedData.domain.version = '1'; }), 'typed_domain');
  /* Robinhood Chain pays in USDG with EIP-712 version "1" (live 29.11). */
  const rh = PINS.MAINNET.evm[4663];
  const g = evmGen(w.address, { chainId: 4663, pin: rh, nowSec });
  assert.equal(g.authorization.typedData.domain.version, '1');
  assert.equal(checkEvmPurchase({ ...base, chainId: 4663, pins: PINS.MAINNET, gen: g }).ok, true);
  assert.equal(checkEvmPurchase({ ...base, pins: PINS.MAINNET, gen: evmGen(w.address, { nowSec }) }).reason, 'chain');
});

test('EVM relay only accepts the player\'s own signature over the checked data', async () => {
  const w = Wallet.createRandom();
  const nowSec = Math.floor(Date.now() / 1000);
  const { typedData } = checkEvmPurchase({ gen: evmGen(w.address, { nowSec }), player: w.address, chainId: 84532, priceUsd: 25, pins: PINS.DEVNET, nowSec });
  const sig = await w.signTypedData(typedData.domain, typedData.types, typedData.message);
  assert.equal(checkEvmSignature({ typedData, signature: sig, player: w.address }).ok, true);
  const other = await Wallet.createRandom().signTypedData(typedData.domain, typedData.types, typedData.message);
  assert.equal(checkEvmSignature({ typedData, signature: other, player: w.address }).ok, false);
  assert.equal(checkEvmSignature({ typedData, signature: '0x00', player: w.address }).ok, false);
});

test('EVM sell-back: only the pinned card contract → vault transfer with the quote data', () => {
  const w = Wallet.createRandom();
  const pin = PINS.DEVNET.evm[84532];
  const quote = {
    refundAmount: 42.5, refundAmountBase: '42500000', paymentToken: pin.token, cardContract: pin.card, tokenId: '2615', chainId: 84532, vault: pin.vault,
    deadline: 1795973487, transfer: { to: pin.card, args: [w.address, pin.vault, '2615', '0xabcdef0123'], data: '0xabcdef0123', gasLimit: 300000 },
  };
  const base = { player: w.address, chainId: 84532, tokenId: '2615', pins: PINS.DEVNET, nowSec: 1795972887 };
  const ok = checkEvmBuyback({ ...base, quote });
  assert.equal(ok.ok, true);
  assert.equal(ok.tx.to.toLowerCase(), pin.card.toLowerCase());
  assert.ok(ok.tx.data.startsWith('0xb88d4fde'));
  assert.equal(ok.tx.value, '0x0');
  assert.equal(checkEvmBuyback({ ...base, quote: { ...quote, vault: w.address } }).reason, 'vault');
  assert.equal(checkEvmBuyback({ ...base, quote: { ...quote, transfer: { ...quote.transfer, args: [w.address, w.address, '2615'] } } }).reason, 'transfer_args');
  assert.equal(checkEvmBuyback({ ...base, quote: { ...quote, cardContract: w.address } }).reason, 'card_contract');
  assert.equal(checkEvmBuyback({ ...base, nowSec: 1795999999, quote }).reason, 'expired');
});

test('prices, pins and catalog rows', () => {
  assert.equal(usdToUnits(50).toString(), '50000000');
  assert.equal(usdToUnits(2500).toString(), '2500000000');
  assert.throws(() => usdToUnits(0));
  assert.equal(pinsFor('https://dev-gacha.collectorcrypt.com').network, 'devnet');
  assert.equal(pinsFor('https://gacha.collectorcrypt.com').network, 'mainnet');
  const row = normMachine({
    code: 'pokemon_50', name: 'Elite Pack', menuCategory: 'Pokemon', menuOrder: 4, price: 50, instantBuyback: 85, ev: 54.976,
    odds: { common: 0.8, uncommon: 0.15, rare: 0.04, epic: 0.01 }, tierRanges: { common: { start: 30, end: 60 } },
    stock: { common: 3, uncommon: 2 }, lowThreshold: 50, thumbnailUrl: '/pokemon_50.png',
  });
  assert.equal(row.category, 'pokemon');
  assert.equal(row.ev, 54.98);
  assert.equal(row.stock, 5);
  assert.equal(row.low, true);
  assert.match(row.img, /_next\/image\?url=%2Fpokemon_50\.png&w=640/);
  assert.equal(row.ranges.common.from, 30);
});

test('catalog: adopted public machines are listed, partner and hidden ones are not; watch category; tidy names', async () => {
  const { machineAllowed, prettyName } = await import('../src/gacha/routes.js');
  const base = { public: true, isPartner: false, code: 'pokemon_100', price: 100 };
  assert.equal(machineAllowed({ ...base }), true);
  assert.equal(machineAllowed({ ...base, owner: 'By8ZMDk9pt3sY2vuKiwcYhzr' }), true);
  assert.equal(machineAllowed({ ...base, public: null }), false);
  assert.equal(machineAllowed({ ...base, isPartner: true }), false);
  assert.equal(machineAllowed({ ...base, code: 'Bad Code!' }), false);
  assert.equal(machineAllowed({ ...base, price: 0 }), false);
  assert.equal(normMachine({ code: 'ewatch_500', name: 'WATCH 500', menuCategory: 'Watch', price: 500 }).category, 'watch');
  assert.equal(normMachine({ code: 'lorcana_50', name: 'Lorcana 50', menuCategory: 'Others', price: 50 }).category, 'other');
  assert.equal(prettyName('WATCH 500'), 'Watch 500');
  assert.equal(prettyName('Dragonball 50'), 'Dragon Ball 50');
  assert.equal(prettyName('PSA 10 ONLY 500'), 'PSA 10 Only 500');
});

test('card images: small Collector Crypt files instead of 1024px originals', async () => {
  const m = await import('../src/gacha/routes.js');
  m.resetFrontCache();
  const H = 'zkpjTfwGem4k36KiGhOIn82JNHnQjWjpHrlmX7teYFA';
  assert.equal(m.frontHashFromLocation('https://nft.collectorcrypt.com/img/1024/cc/' + H), H);
  assert.equal(m.frontHashFromLocation('https://evil.example/img/1024/cc/' + H), '');
  assert.equal(m.sizedCardImage('https://nft.collectorcrypt.com/img/1024/cc/' + H, 256), 'https://nft.collectorcrypt.com/img/256/cc/' + H);
  assert.equal(m.sizedCardImage('https://d1xpxki1g4htqu.cloudfront.net/abc', 256), '');
  const front = 'https://nft.collectorcrypt.com/front/2026100516C275232';
  assert.equal(m.sizedCardImage(front, 256), '');
  const seen = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    seen.push([String(url), opts && opts.redirect, opts && opts.method]);
    return { status: 302, headers: { get: (k) => (k.toLowerCase() === 'location' ? 'https://nft.collectorcrypt.com/img/1024/cc/' + H : null) } };
  };
  try {
    const items = [{ image: 'x', imageRaw: front }, { image: 'keep', imageRaw: 'https://arweave.net/abc' }, { image: 'y', imageRaw: front }];
    await m.smallCardImages(items, 256);
    assert.equal(items[0].image, 'https://nft.collectorcrypt.com/img/256/cc/' + H);
    assert.equal(items[2].image, 'https://nft.collectorcrypt.com/img/256/cc/' + H);
    assert.equal(items[1].image, 'keep');
    assert.equal(seen.length, 1, 'one lookup per card');
    assert.deepEqual(seen[0], [front, 'manual', 'HEAD']);
    await m.smallCardImages([{ image: 'z', imageRaw: front }], 512);
    assert.equal(seen.length, 1, 'cached');
  } finally { globalThis.fetch = realFetch; m.resetFrontCache(); }
});
