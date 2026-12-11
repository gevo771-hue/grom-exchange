// 11.12 (owner, Trust Wallet connected on the phone: «подключен кошелёк Trust, но при выборе Solana перекидывает
// на кошелёк Phantom»). Trust over WalletConnect shares its Solana account in the same session, but a phone browser
// has no injected window.solana, so the Solana chip, the Solana swap, the Solana bridge and xStocks on Solana all fell
// through to the Phantom deep link. Now the connected WalletConnect wallet signs Solana itself, and the server can
// send a transaction that wallet signed (Trust signs over WalletConnect but does not send).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { normalizeSolRpcRequest, handleSolRpc, resetSolRpcCache, solRpcCall } from '../src/wallet/sol-rpc.js';

const src = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const between = (a, b) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, `slice ${a}`);
  return src.slice(i, j);
};

const ME = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'; // any 32-byte key
const OTHER = 'So11111111111111111111111111111111111111112';
const SOL_CHAIN = 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp';

function load({ session = null, client = null, live = null, injected = {}, rpc = null } = {}) {
  const calls = { rpc: [], wake: 0 };
  const window = { ...injected, __gwLiveInjectedProvider: live };
  const ctx = {
    window, console, Object, String, Array, Number, Uint8Array, Error, Promise, Math, JSON, Buffer,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    setTimeout: (fn) => { try { fn(); } catch (_) {} return 0; },
    wcProvider: session ? { session } : null,
    gwLoggedOutNow: () => false,
    gwTronWcClientCandidate: () => client,
    gwWcClient: async () => client,
    gwWakeWalletForSigning: () => { calls.wake += 1; },
    gwSolRpcRaw: async (method, params) => { calls.rpc.push({ method, params }); return rpc ? rpc(method, params) : { result: 'SIGFROMNODE' }; },
  };
  vm.createContext(ctx);
  vm.runInContext(
    between('/** CAIP account → bare address', '/**\n * Bind TRX/SOL')
    + between('/** Solana provider of the same extension as the EVM signer', '/** Silent SOL bind')
    + '\nthis.api = { gwB58Decode, gwB58Encode, gwSolTxWithSignature, gwSolSigner, gwSolEnsureSigner, gwSolWcSigner };',
    ctx,
  );
  return { api: ctx.api, calls, window };
}

const sessionWith = (methods) => ({
  topic: 'topic-1',
  namespaces: {
    eip155: { accounts: ['eip155:42161:0x362D9f48DC63D6422acFEf2C385bA469283d71fF'] },
    solana: { accounts: [`${SOL_CHAIN}:${ME}`], methods },
    tron: { accounts: ['tron:0x2b6653dc:TV2P3SgVQbG9wjbRUHnUyhX3TF4hzKg76m'] },
  },
});

/** Unsigned wire tx: `nSigs` empty signatures, header, the given signer keys + one program key, a blockhash. */
function unsignedTx(api, signers, { v0 = true } = {}) {
  const keys = [...signers.map((k) => api.gwB58Decode(k)), new Uint8Array(32).fill(7)];
  const parts = [Uint8Array.of(signers.length), new Uint8Array(64 * signers.length)];
  if (v0) parts.push(Uint8Array.of(0x80));
  parts.push(Uint8Array.of(signers.length, 0, 1), Uint8Array.of(keys.length), ...keys, new Uint8Array(32).fill(9), Uint8Array.of(0, 0));
  return Buffer.concat(parts.map((p) => Buffer.from(p)));
}

test('base58: Solana keys decode to 32 bytes and back', () => {
  const { api } = load();
  for (const k of [ME, OTHER, '11111111111111111111111111111111']) {
    const b = api.gwB58Decode(k);
    assert.equal(b.length, 32, k);
    assert.equal(api.gwB58Encode(b), k);
  }
});

test('Trust over WalletConnect: Solana is signed by the same session, never by Phantom', () => {
  const client = { request: async () => ({}) };
  const phantom = { isPhantom: true, publicKey: { toString: () => OTHER } };
  const { api } = load({ session: sessionWith(['solana_signTransaction']), client, injected: { phantom: { solana: phantom }, solana: phantom } });
  const s = api.gwSolSigner();
  assert.equal(s.isGromWcSolana, true);
  assert.equal(s.publicKey.toString(), ME);
  assert.equal(s.isConnected, true);
});

test('an injected wallet that signs EVM keeps its own Solana (Phantom → Phantom)', () => {
  const phSol = { isPhantom: true, publicKey: { toString: () => OTHER } };
  const { api } = load({ live: { isPhantom: true }, injected: { phantom: { solana: phSol } } });
  assert.equal(api.gwSolSigner(), phSol);
});

test('no WalletConnect Solana account → the injected fallback, as before', () => {
  const sess = sessionWith([]);
  delete sess.namespaces.solana;
  const sol = { publicKey: { toString: () => OTHER } };
  const { api } = load({ session: sess, client: { request: async () => ({}) }, injected: { solana: sol } });
  assert.equal(api.gwSolSigner(), sol);
});

test('signTransaction only (Trust): the signature goes into the wallet\'s own slot, the server sends it', async () => {
  const reqs = [];
  const sig = new Uint8Array(64).fill(5);
  sig[0] = 1;
  const client = {};
  const { api, calls } = load({ session: sessionWith(['solana_signTransaction', 'solana_signMessage']), client });
  client.request = async (r) => { reqs.push(r); return { signature: api.gwB58Encode(sig) }; };
  const tx = unsignedTx(api, [OTHER, ME]); // the wallet is the second signer
  const out = await api.gwSolSigner().signAndSendTransaction(new Uint8Array(tx));
  assert.equal(out.signature, 'SIGFROMNODE');
  assert.equal(reqs.length, 1);
  assert.equal(reqs[0].chainId, SOL_CHAIN);
  assert.equal(reqs[0].topic, 'topic-1');
  assert.equal(reqs[0].request.method, 'solana_signTransaction');
  assert.equal(reqs[0].request.params.transaction, tx.toString('base64'));
  assert.equal(calls.rpc.length, 1);
  assert.equal(calls.rpc[0].method, 'sendTransaction');
  const sent = Buffer.from(calls.rpc[0].params[0], 'base64');
  assert.deepEqual([...sent.subarray(1, 65)], new Array(64).fill(0), 'other signer slot untouched');
  assert.deepEqual([...sent.subarray(65, 129)], [...sig], 'wallet signature in its own slot');
  assert.deepEqual([...sent.subarray(129)], [...tx.subarray(129)], 'message unchanged');
  assert.deepEqual({ ...calls.rpc[0].params[1] }, { encoding: 'base64', preflightCommitment: 'confirmed', maxRetries: 3 });
  assert.ok(calls.wake >= 1, 'the wallet app is woken for signing');
});

test('signed transaction returned by the wallet is sent as is; legacy tx works too', async () => {
  const { api, calls } = load({ session: sessionWith(['solana_signTransaction']), client: { request: async () => ({ transaction: 'AQID' }) } });
  await api.gwSolSigner().signAndSendTransaction(new Uint8Array(unsignedTx(api, [ME], { v0: false })));
  assert.equal(calls.rpc[0].params[0], 'AQID');
});

test('wallets with solana_signAndSendTransaction send themselves; nothing goes through the server', async () => {
  const reqs = [];
  const client = { request: async (r) => { reqs.push(r); return { signature: 'WALLETSIG' }; } };
  const { api, calls } = load({ session: sessionWith(['solana_signTransaction', 'solana_signAndSendTransaction']), client });
  const out = await api.gwSolSigner().signAndSendTransaction(new Uint8Array(unsignedTx(api, [ME])));
  assert.equal(out.signature, 'WALLETSIG');
  assert.equal(reqs[0].request.method, 'solana_signAndSendTransaction');
  assert.equal(calls.rpc.length, 0);
});

test('errors: a rejection stays a rejection; an unclear send keeps the lock; a refused send is a failure', async () => {
  const tx = (api) => new Uint8Array(unsignedTx(api, [ME]));
  {
    const { api, calls } = load({ session: sessionWith(['solana_signTransaction']), client: { request: async () => { throw Object.assign(new Error('User rejected.'), { code: 5000 }); } } });
    await assert.rejects(api.gwSolSigner().signAndSendTransaction(tx(api)), /User rejected/);
    assert.equal(calls.rpc.length, 0, 'nothing sent after a rejection');
  }
  const good = (api) => ({ request: async () => ({ signature: api.gwB58Encode(new Uint8Array(64).fill(3)) }) });
  {
    const base = load().api;
    const { api } = load({ session: sessionWith(['solana_signTransaction']), client: good(base), rpc: () => { throw new Error('Solana RPC 502'); } });
    await assert.rejects(api.gwSolSigner().signAndSendTransaction(tx(base)), (e) => e.code === 'SOLANA_SEND_UNKNOWN');
  }
  {
    const base = load().api;
    const { api } = load({ session: sessionWith(['solana_signTransaction']), client: good(base), rpc: () => ({ error: { code: -32002, message: 'Transaction simulation failed: insufficient funds' } }) });
    await assert.rejects(api.gwSolSigner().signAndSendTransaction(tx(base)), (e) => !e.code && /Solana refused the swap: Transaction simulation failed/.test(e.message));
  }
  {
    const { api } = load({ session: sessionWith(['solana_signTransaction', 'solana_signAndSendTransaction']), client: { request: async () => { throw new Error('relay timeout'); } } });
    await assert.rejects(api.gwSolSigner().signAndSendTransaction(tx(api)), (e) => e.code === 'SOLANA_SEND_UNKNOWN');
  }
});

test('site: the Solana chip, swap, bridge and xStocks use the connected wallet\'s Solana (source check)', () => {
  const connect = between('async function gwSolConnect() {', '/** Jupiter quote');
  assert.match(connect, /const p = await gwSolEnsureSigner\(\);/);
  // A WalletConnect wallet without Solana gets a message, not the Phantom deep link.
  assert.ok(connect.indexOf('reconnect it and allow Solana') < connect.indexOf('phantom.app/ul/browse'));
  const exec = between('async function gwSolExec(', '/** Indicative Jupiter quote');
  assert.match(exec, /let p = await gwSolEnsureSigner\(\);/);
  const bridge = between('async function gwLifiExecSolana(', '/** Sign+send LiFi Tron bridge tx');
  assert.match(bridge, /let p = await gwSolEnsureSigner\(\);/);
  const sign = between('async function gwSolSignAndSendBase64(', '/* ====');
  assert.match(sign, /if \(p && p\.isGromWcSolana\) \{/);
  assert.doesNotMatch(src, /Phantom connected: \$\{pk/);
  assert.doesNotMatch(src, /const p = window\.solana \|\| window\.phantom\?\.solana;\n\s+if \(!p\) throw new Error\('Phantom not connected'\);/);
  assert.match(src, /wcProvider = null;\n\s+try \{ window\.__gwSolWc = null; \} catch \(_\) \{\}/, 'logout forgets the WalletConnect Solana signer');
});

// ---- server: sending a transaction the wallet already signed ----

function signedTxB64({ sigFill = 1, size = 300 } = {}) {
  const b = Buffer.alloc(size, 2);
  b[0] = 1;
  b.fill(sigFill, 1, 65);
  return b.toString('base64');
}

test('sendTransaction: only a signed transaction within the packet limit; options are set by the server', () => {
  const tx = signedTxB64();
  assert.deepEqual(normalizeSolRpcRequest({ method: 'sendTransaction', params: [tx, { skipPreflight: true, encoding: 'base58' }] }), {
    method: 'sendTransaction',
    params: [tx, { encoding: 'base64', skipPreflight: false, preflightCommitment: 'confirmed', maxRetries: 3 }],
    ttlMs: 0,
  });
  for (const bad of ['AAAA', signedTxB64({ sigFill: 0 }), signedTxB64({ size: 1300 }), 'not base64!'.repeat(20), null, 12]) {
    assert.throws(() => normalizeSolRpcRequest({ method: 'sendTransaction', params: [bad] }), (e) => e.status === 400, String(bad).slice(0, 20));
  }
});

test('sendTransaction is never cached, and a refusal text with «limit» is the node\'s answer, not a busy node', async () => {
  resetSolRpcCache();
  let n = 0;
  const fetchImpl = async () => { n += 1; return { status: 200, json: async () => ({ result: 'S' + n }) }; };
  const body = { method: 'sendTransaction', params: [signedTxB64()] };
  assert.equal((await handleSolRpc(body, { upstreams: ['a'], fetchImpl })).result, 'S1');
  assert.equal((await handleSolRpc(body, { upstreams: ['a'], fetchImpl })).result, 'S2');
  const urls = [];
  const f2 = async (url) => { urls.push(url); return { status: 200, json: async () => ({ error: { code: -32002, message: 'exceeded compute units limit' } }) }; };
  const out = await solRpcCall('sendTransaction', [signedTxB64()], { upstreams: ['a', 'b'], fetchImpl: f2 });
  assert.equal(out.error.code, -32002);
  assert.deepEqual(urls, ['a']);
});
