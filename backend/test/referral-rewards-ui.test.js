// 12.12: referral rewards on the site (owner: «50% на 50% комиссию», «2 вариант только от 20$ в usdc»).
// Every interface language gets the rewards texts, the page swaps only the keys it has, and the
// "not launched" texts stay until the server reports rewards as active.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(new URL(`../../frontend/public/${f}`, import.meta.url), 'utf8');
const LANGS = ['en', 'ru', 'es', 'ar', 'zh', 'hi', 'tr', 'pt', 'vi', 'id'];

function pack() {
  const win = { GROM_STR: Object.fromEntries(LANGS.map((l) => [l, {}])) };
  win.window = win;
  vm.runInContext(read('grom-i18n-referral.js'), vm.createContext(win));
  return win;
}

test('every language has every rewards text and the same terms', () => {
  const w = pack();
  const en = w.GROM_REF_REWARDS_STR.en;
  for (const l of LANGS) {
    const p = w.GROM_REF_REWARDS_STR[l];
    assert.ok(p, l);
    assert.deepEqual(Object.keys(p).sort(), Object.keys(en).sort(), l);
    for (const [k, v] of Object.entries(p)) {
      assert.equal(typeof v, 'string', `${l}.${k}`);
      assert.ok(v.trim(), `${l}.${k}`);
      assert.doesNotMatch(v, /polymarket|hyperliquid|kalshi|xstocks|backed|li\.fi|jupiter|kyber|paraswap/i, `${l}.${k}`);
      if (/^ref_(rewards_on|step3_p_on|earn_min|reward_disclosure_on)$/.test(k)) assert.match(v, /50/, `${l}.${k} names the $50 minimum`);
      if (/^ref_(rewards_on|step3_p_on|earn_min|reward_disclosure_on)$|^hc_a_ref_on$/.test(k)) assert.match(v, /Arbitrum/, `${l}.${k} names the payout network`);
      assert.doesNotMatch(v, /\$20|20\$/, `${l}.${k} has no old $20 minimum`);
      if (/^ref_(new_sub_on|tracking_disclosure_on|rewards_on)$/.test(k)) assert.match(v, /50/, `${l}.${k} names 50%`);
    }
    assert.equal(w.GROM_STR[l].ref_rewards_on, p.ref_rewards_on, `${l} merged`);
  }
});

test('the referral page swaps only keys the pack has, loads the pack after pt/vi/id, and hides earnings by default', () => {
  const html = read('index.html');
  const en = pack().GROM_REF_REWARDS_STR.en;
  const on = [...html.matchAll(/data-ref-on="([a-z0-9_]+)"/g)].map((m) => m[1]);
  assert.ok(on.length >= 8);
  for (const k of on) assert.ok(k in en, k);
  assert.ok(html.indexOf('/grom-i18n-referral.js') > html.indexOf('/grom-i18n-more.js'));
  assert.match(html, /<div id="refEarnings" class="ref-earn" hidden>/);
  assert.match(html, /data-tab="referral"/);
  const wallet = read('grom-wallet.js');
  assert.match(wallet, /fetch\('\/api\/referral\/program'/);
  assert.match(wallet, /gwRenderReferralEarnings\(data\.rewards === 'active' \? data\.earnings : null\)/);
});
