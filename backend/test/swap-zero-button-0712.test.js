// 07.12: owner — «если у него на балансе нету токена в сети Ethereum … проверь как так получилось» → «0 в этой
// сети … сделай» → «выкладывай как все закончишь». The swap button says «В Ethereum 0 USDC» and is disabled when
// the balance read for that network is complete and shows 0 (a list token, EVM network).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const body = (name) => {
  const i = W.indexOf(`function ${name}(`);
  assert.ok(i > 0, name);
  return W.slice(i, W.indexOf('\n}\n', i));
};

test('label in 7 languages, short', () => {
  const src = body('gwUxZeroLabel');
  const run = (lang) => new Function('window', 'localStorage', 'navigator', `${src}\n}; return gwUxZeroLabel('Ethereum', 'USDC');`)(
    { getGromLang: () => lang }, { getItem: () => null }, { language: lang },
  );
  assert.equal(run('ru'), 'В Ethereum 0 USDC');
  assert.equal(run('en'), '0 USDC on Ethereum');
  assert.equal(run('es'), '0 USDC en Ethereum');
  assert.equal(run('ar'), '0 USDC على Ethereum');
  assert.equal(run('zh'), 'Ethereum 上 USDC 为 0');
  assert.equal(run('hi'), 'Ethereum पर 0 USDC');
  assert.equal(run('tr'), 'Ethereum ağında 0 USDC');
  assert.equal(run('de'), '0 USDC on Ethereum');
});

test('only a read that worked counts as zero (EVM list token or native coin, 12.12)', () => {
  const z = body('gwDsCheckFromZero');
  assert.match(z, /c === GW_LIFI_SOL_CHAIN \|\| c === GW_TRON_CHAIN_ID/);
  assert.match(z, /if \(gwDsPickedFromContract\(s, c\)\) return false;/);
  assert.match(z, /if \(gwDsIsNativeOn\(s, c\)\) return typeof b\.nativeEth === 'number' && b\.nativeEth === 0;/);
  assert.match(z, /hasOwnProperty\.call\(b\.tokens, s\)/);
  assert.match(z, /return Number\(b\.tokens\[s\]\) === 0;/);
});

test('button: zero state only for idle states, disabled, and tied to the current coin and network', () => {
  const cta = body('gwUxCta');
  assert.match(cta, /const fundsKey = \['amount','swap','loading','retry','balance','reconnect'\]\.includes\(m\.key\);/);
  assert.match(cta, /const zero = fundsKey \? gwUxFromZero\(\) : null;/);
  assert.match(cta, /cta\.textContent = gwUxZeroLabel\(net, zero\.sym\); cta\.disabled = true;/);
  const fz = body('gwUxFromZero');
  assert.match(fz, /z\.sym !== from \|\| Number\(z\.chainId\) !== cid/);
  const bal = body('gwDsRefreshBalances');
  assert.match(bal, /const zero = v > 0 \? false : await gwDsCheckFromZero\(from, fromCid\);/);
  assert.match(bal, /window\.__gwDsFromZero = zero \?/);
  assert.match(bal, /gwDsSyncCtaState\(\)/);
});
