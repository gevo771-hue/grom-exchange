/**
 * Packs on EVM networks (Base, Arbitrum, Robinhood Chain) — checks before the wallet prompt.
 *
 * The purchase is one EIP-712 signature (USDC/USDG ReceiveWithAuthorization): it
 * lets only the pinned vault pull exactly the pack price, once (nonce =
 * keccak256(memo)), for about an hour. Gas is paid by the partner's relay.
 */
import { Interface, getAddress, id as keccakUtf8, verifyTypedData } from 'ethers';

const RWA_FIELDS = [
  ['from', 'address'], ['to', 'address'], ['value', 'uint256'],
  ['validAfter', 'uint256'], ['validBefore', 'uint256'], ['nonce', 'bytes32'],
];

const lc = (a) => String(a || '').toLowerCase();
function fail(reason, extra) { return { ok: false, reason, ...(extra || {}) }; }

export function isEvmAddress(a) { return /^0x[0-9a-fA-F]{40}$/.test(String(a || '')); }

/** Base units for a whole-dollar (or cent) USD price in a 6-decimals stablecoin. */
export function usdToUnits(usd, decimals = 6) {
  const cents = Math.round(Number(usd) * 100);
  if (!Number.isFinite(cents) || cents <= 0) throw new Error('bad_price');
  return (BigInt(cents) * 10n ** BigInt(decimals)) / 100n;
}

/**
 * generatePack response → verified typed data the player will sign.
 * `nowSec` is injectable for tests.
 */
export function checkEvmPurchase({ gen, player, chainId, priceUsd, pins, nowSec = Math.floor(Date.now() / 1000) }) {
  const pin = pins.evm[Number(chainId)];
  if (!pin) return fail('chain');
  if (!gen || typeof gen !== 'object') return fail('response');
  if (Number(gen.chainId) !== Number(chainId)) return fail('chain');
  const tok = gen.token || {};
  if (lc(tok.address) !== lc(pin.token) || Number(tok.decimals) !== 6) return fail('token');
  if (lc(gen.paymentContract) !== lc(pin.vault)) return fail('vault');
  let want;
  try { want = usdToUnits(priceUsd, 6); } catch (_) { return fail('price'); }
  if (String(gen.amount) !== want.toString()) return fail('amount', { amount: String(gen.amount) });
  const auth = gen.authorization;
  if (!auth || !auth.typedData) return fail('no_authorization');
  if (lc(auth.submitTo) !== lc(pin.vault)) return fail('vault');
  const td = auth.typedData;
  const dom = td.domain || {};
  if (td.primaryType !== 'ReceiveWithAuthorization') return fail('typed_primary');
  if (Number(dom.chainId) !== Number(chainId)) return fail('typed_chain');
  if (lc(dom.verifyingContract) !== lc(pin.token)) return fail('typed_contract');
  if (String(dom.version) !== String(pin.domainVersion || '2') || typeof dom.name !== 'string' || !dom.name) return fail('typed_domain');
  const fields = (td.types && td.types.ReceiveWithAuthorization) || [];
  const extraTypes = Object.keys(td.types || {}).filter((k) => k !== 'ReceiveWithAuthorization' && k !== 'EIP712Domain');
  if (extraTypes.length) return fail('typed_types');
  if (fields.length !== RWA_FIELDS.length || fields.some((f, i) => f.name !== RWA_FIELDS[i][0] || f.type !== RWA_FIELDS[i][1])) {
    return fail('typed_types');
  }
  const m = td.message || {};
  if (lc(m.from) !== lc(player)) return fail('typed_from');
  if (lc(m.to) !== lc(pin.vault)) return fail('typed_to');
  if (String(m.value) !== want.toString()) return fail('typed_value');
  const after = Number(m.validAfter);
  const before = Number(m.validBefore);
  if (!Number.isFinite(after) || after > nowSec + 60) return fail('typed_window');
  if (!Number.isFinite(before) || before <= nowSec || before > nowSec + 3 * 3600) return fail('typed_window');
  if (!gen.memo || lc(m.nonce) !== lc(keccakUtf8(String(gen.memo)))) return fail('typed_nonce');
  return {
    ok: true,
    typedData: {
      domain: { name: dom.name, version: String(pin.domainVersion || '2'), chainId: Number(chainId), verifyingContract: getAddress(pin.token) },
      types: { ReceiveWithAuthorization: RWA_FIELDS.map(([name, type]) => ({ name, type })) },
      primaryType: 'ReceiveWithAuthorization',
      message: {
        from: getAddress(player), to: getAddress(pin.vault), value: want.toString(),
        validAfter: String(m.validAfter), validBefore: String(m.validBefore), nonce: String(m.nonce),
      },
    },
    amountUnits: want.toString(),
  };
}

/** The relay is used only with a signature from the player over the verified typed data. */
export function checkEvmSignature({ typedData, signature, player }) {
  try {
    const { domain, types, message } = typedData;
    const who = verifyTypedData(domain, types, message, signature);
    return lc(who) === lc(player) ? { ok: true } : fail('signer');
  } catch (_) {
    return fail('signature');
  }
}

const ERC721 = new Interface(['function safeTransferFrom(address from, address to, uint256 tokenId, bytes data)']);

/**
 * Buyback quote → the single transaction the player sends: hand the card to the
 * pinned vault with the signed quote attached (the vault pays out on receipt).
 */
export function checkEvmBuyback({ quote, player, chainId, tokenId, pins, nowSec = Math.floor(Date.now() / 1000) }) {
  const pin = pins.evm[Number(chainId)];
  if (!pin) return fail('chain');
  if (!quote || typeof quote !== 'object') return fail('response');
  if (quote.chainId != null && Number(quote.chainId) !== Number(chainId)) return fail('chain');
  if (lc(quote.cardContract) !== lc(pin.card)) return fail('card_contract');
  if (lc(quote.vault) !== lc(pin.vault)) return fail('vault');
  const payTok = quote.paymentToken && typeof quote.paymentToken === 'object' ? quote.paymentToken.address : quote.paymentToken;
  if (payTok && lc(payTok) !== lc(pin.token)) return fail('token');
  if (String(quote.tokenId) !== String(tokenId)) return fail('token_id');
  const tr = quote.transfer;
  if (!tr || lc(tr.to) !== lc(pin.card)) return fail('transfer');
  const args = Array.isArray(tr.args) ? tr.args : [];
  if (lc(args[0]) !== lc(player) || lc(args[1]) !== lc(pin.vault) || String(args[2]) !== String(tokenId)) return fail('transfer_args');
  const data = String(tr.data || (args[3] ?? ''));
  if (!/^0x[0-9a-fA-F]*$/.test(data) || data.length < 10) return fail('transfer_data');
  const deadline = Number(quote.deadline);
  if (Number.isFinite(deadline) && deadline > 0 && deadline <= nowSec) return fail('expired');
  let refundBase;
  try { refundBase = BigInt(String(quote.refundAmountBase)); } catch (_) { return fail('refund'); }
  if (!(refundBase > 0n)) return fail('refund');
  const gas = Math.min(Math.max(Number(tr.gasLimit) || 300000, 200000), 500000);
  return {
    ok: true,
    tx: {
      chainId: Number(chainId),
      from: getAddress(player),
      to: getAddress(pin.card),
      data: ERC721.encodeFunctionData('safeTransferFrom', [getAddress(player), getAddress(pin.vault), BigInt(tokenId), data]),
      value: '0x0',
      gas: '0x' + gas.toString(16),
    },
    refundUnits: refundBase.toString(),
    refundUsd: Number(quote.refundAmount) || Number(refundBase) / 1e6,
    deadline: Number.isFinite(deadline) ? deadline : null,
  };
}
