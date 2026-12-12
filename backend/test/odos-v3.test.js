/**
 * Owner 12.12: turn Odos back on. Odos retired API v2 and on-chain referral codes on 30.01.2026, so
 * GROM moves to API v3: secret API key, fee set per quote (partnerFeePercent + feeRecipient), and a
 * quote that does not echo the GROM fee is refused on the server and in the browser.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { odosFeeConfig, odosQuoteFeeOk, odosPartnerFeeDecimal } from '../src/liquidity/odos-routes.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

describe('Odos API v3', () => {
  it('fee is 0.2% as an Odos decimal', () => {
    assert.equal(odosPartnerFeeDecimal(20), 0.002);
  });

  it('stays off without an API key or a valid fee recipient', () => {
    assert.equal(odosFeeConfig({ liquidity: { feeReceiver: '0xcfef272536d6e91a4945063d40ac7cba7eb657b5' } }), null);
    assert.equal(odosFeeConfig({ liquidity: { odosApiKey: 'k', feeReceiver: 'nope' } }), null);
    const cfg = odosFeeConfig({ liquidity: { odosApiKey: ' key123 ', feeReceiver: '0xcfef272536d6e91a4945063d40ac7cba7eb657b5' } });
    assert.equal(cfg.apiKey, 'key123');
    assert.equal(cfg.feeRecipient, '0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5');
    assert.equal(cfg.base, 'https://enterprise-api.odos.xyz');
    assert.equal(cfg.partnerFeePercent, 0.002);
  });

  it('accepts only the GROM fee echo', () => {
    assert.equal(odosQuoteFeeOk({ partnerFeePercent: 0.002 }), true);
    assert.equal(odosQuoteFeeOk({ partnerFeePercent: 0.2 }), true);
    assert.equal(odosQuoteFeeOk({ partnerFeePercent: 0.001 }), false);
    assert.equal(odosQuoteFeeOk({ partnerFeePercent: 0 }), false);
    assert.equal(odosQuoteFeeOk({}), false);
  });

  it('server and browser no longer use v2 or referral codes', () => {
    const routes = read('backend/src/liquidity/odos-routes.js');
    assert.ok(routes.includes('/sor/quote/v3'));
    assert.ok(!routes.includes('/sor/quote/v2'));
    assert.ok(!read('backend/src/liquidity/dex-aggregator.js').includes('/sor/quote/v2'));
    const wallet = read('frontend/public/grom-wallet.js');
    assert.ok(wallet.includes('function gwOdosReady()'));
    assert.ok(!/referralCode:\s*gwOdosReferralCode\(\)/.test(wallet));
    assert.ok(wallet.includes("Math.abs(v - 0.002) < 1e-9"));
  });

  it('server settings take the key from a GitHub secret and never a variable', () => {
    const wf = read('.github/workflows/server-settings.yml');
    assert.ok(wf.includes('V_GROM_ODOS_API_KEY: ${{ secrets.GROM_ODOS_API_KEY }}'));
    assert.ok(!wf.includes('vars.GROM_ODOS_API_KEY'));
    assert.equal((wf.match(/'GROM_ODOS_API_KEY'\]/g) || []).length, 2);
    assert.ok(!wf.includes("SHOW_VALUE = {'GROM_JUP_FEE_MODE', 'GROM_ODOS_API_KEY'"));
  });
});
