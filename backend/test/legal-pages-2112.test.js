/* /privacy and /terms (21.12.2026): public pages for app catalogs, same text as Help → Legal. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildLegalPages, loadSiteStrings, LEGAL_LANGS } from '../../scripts/legal-pages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pub = join(root, 'frontend', 'public');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

test('both pages carry the Help text in every site language, English shown without JavaScript', () => {
  const S = loadSiteStrings(pub);
  const { privacy, terms } = buildLegalPages(pub);
  assert.equal(LEGAL_LANGS.length, 10);
  for (const l of LEGAL_LANGS) {
    const t = Object.assign({}, S.en, S[l]);
    assert.ok(privacy.includes(`data-l="${l}"`), `privacy ${l}`);
    assert.ok(terms.includes(`data-l="${l}"`), `terms ${l}`);
    assert.ok(privacy.includes(esc(t.help_legal_priv_a)), `privacy text ${l}`);
    assert.ok(terms.includes(esc(t.help_legal_terms_a)), `terms text ${l}`);
    /* Mandatory LI.FI disclosure stays on the terms page. */
    assert.ok(terms.includes(esc(t.help_legal_rwa_a)), `rwa text ${l}`);
  }
  assert.match(privacy, /<article data-lang-label="Language" class="doc" data-l="en" lang="en" dir="ltr"[^>]*>/);
  assert.doesNotMatch(privacy.match(/<article [^>]*data-l="en"[^>]*>/)[0], /hidden/);
  assert.match(privacy, /data-l="ar" lang="ar" dir="rtl"[^>]*hidden/);
  assert.match(privacy, /<link rel="canonical" href="https:\/\/grom\.exchange\/privacy" \/>/);
  assert.match(terms, /<link rel="canonical" href="https:\/\/grom\.exchange\/terms" \/>/);
  assert.doesNotMatch(privacy + terms, /noindex/);
  /* The page never writes the site language. */
  assert.doesNotMatch(privacy, /localStorage\.setItem/);
});

test('no product names that must not appear in the UI', () => {
  const { privacy, terms } = buildLegalPages(pub);
  for (const html of [privacy, terms]) assert.doesNotMatch(html, /Polymarket|Hyperliquid|Kalshi|xStocks|\bBacked\b/);
});

test('nginx serves the pages to people and crawlers alike; connect window and footer link to them', () => {
  const conf = readFileSync(join(root, 'frontend', 'nginx.conf'), 'utf8');
  assert.match(conf, /location ~ "\^\/\(privacy\|terms\|security\)\/\?\$" \{[^}]*try_files \/legal\/\$1\.html =404;/);
  const idx = readFileSync(join(pub, 'index.html'), 'utf8');
  assert.match(idx, /<nav class="grom-legal-links"[^>]*><a href="\/terms"[^>]*>[^<]+<\/a><a href="\/privacy"/);
  for (const f of ['index.html', 'grom-i18n-extra.js', 'grom-i18n-more.js']) {
    const s = readFileSync(join(pub, f), 'utf8');
    assert.doesNotMatch(s, /openHelpTopic\('(?:terms|privacy)'\)/, f);
  }
  const S = loadSiteStrings(pub);
  for (const l of LEGAL_LANGS) {
    assert.match(S[l].cn_foot_html, /href="\/terms" target="_blank"/, `connect note ${l}`);
    assert.match(S[l].cn_foot_html, /href="\/privacy" target="_blank"/, `connect note ${l}`);
  }
});

test('build lists both addresses in sitemap.xml', () => {
  const build = readFileSync(join(root, 'scripts', 'build-frontend.mjs'), 'utf8');
  assert.match(build, /buildLegalPages\(SRC\)/);
  assert.match(build, /\$\{legalUrls\}/);
});
