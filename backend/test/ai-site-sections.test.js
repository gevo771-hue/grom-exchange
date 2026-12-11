/**
 * The assistant must know every site section (e.g. Gacha) and never deny a
 * feature it is unsure about.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CAPABILITIES, capabilitiesForPrompt } from '../src/ai/capabilities.js';
import { buildSystemPrompt } from '../src/ai/prompt.js';
import { sanitizeAction, PAGES } from '../src/ai/sanitize.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const INDEX = readFileSync(join(__dirname, '../../frontend/public/index.html'), 'utf8');

describe('AI site sections', () => {
  it('covers every page section of the site', () => {
    const pageIds = new Set([...INDEX.matchAll(/id="page-([a-z0-9-]+)"/g)].map((m) => m[1]));
    const known = new Set(Object.values(CAPABILITIES.sections).map((s) => s.page));
    for (const id of pageIds) {
      if (id === 'landing' || id === 'backoffice') continue;
      assert.ok(known.has(id), `section #page-${id} missing from CAPABILITIES.sections`);
    }
  });

  it('every section page can be opened by the navigate action', () => {
    for (const s of Object.values(CAPABILITIES.sections)) {
      assert.ok(PAGES.has(s.page), `navigate cannot open ${s.page}`);
      const { action } = sanitizeAction({ type: 'navigate', params: { page: s.page } });
      assert.equal(action?.params?.page, s.page);
    }
  });

  it('describes Gacha with verified facts', () => {
    const g = capabilitiesForPrompt().sections.gacha;
    assert.equal(g.page, 'packs');
    assert.ok(g.aliases.includes('гача'));
    assert.match(g.about, /collectible cards/);
    assert.match(g.about, /72 hours/);
    assert.match(g.about, /18\+/);
  });

  it('prompt lists sections and forbids denying features when unsure', () => {
    const p = buildSystemPrompt({ snapshot: {}, lang: 'ru' });
    assert.match(p, /Gacha \(collectible card packs\)/);
    assert.match(p, /Never say GROM lacks a feature/);
    assert.match(p, /set "gap"/);
    assert.match(p, /"sections"/);
  });
});
