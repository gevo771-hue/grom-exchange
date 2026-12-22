import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { externalizeInline } from '../../scripts/externalize-inline.mjs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

// 17.12: a tab reopened from an old cached page asked for hashed CSS/JS that the deploy
// had wiped, so the site painted unstyled until a manual refresh.
test('stale page guard is the first script in <head> and stays inline after the build', () => {
  const html = read('frontend/public/index.html');
  const head = html.slice(0, html.indexOf('</head>'));
  const first = head.match(/<script\b[^>]*>/);
  assert.equal(first && first[0], '<script id="grom-asset-heal">');
  const built = externalizeInline(head, () => {});
  assert.match(built, /<script id="grom-asset-heal">[\s\S]*location\.reload\(\)/);
  const body = html.match(/<script id="grom-asset-heal">([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(body));
  assert.match(body, /status === 404/, 'reloads only when the file is really missing');
  assert.match(body, /n >= 2/, 'at most two reloads, no loops');
});

test('deploy keeps JS/CSS from earlier builds instead of wiping the web root', () => {
  const yml = read('.github/workflows/deploy.yml');
  assert.doesNotMatch(yml, /-maxdepth 1 ! -name \.well-known -exec rm -rf/);
  assert.match(yml, /-newer \/tmp\/grom-deploy-mark/);
  assert.match(yml, /-mtime \+14/);
  // grom_frontend is recreated on every deploy, so old files come from the host archive,
  // copied in after the prune.
  const archive = yml.lastIndexOf('docker cp .asset-archive/. grom_frontend');
  assert.ok(archive > yml.indexOf('-newer /tmp/grom-deploy-mark'), 'archive is copied after the prune');
  assert.match(yml, /find \.asset-archive -type f -mtime \+14 -delete/);

  // Files the live site serves are saved before compose recreates grom_frontend,
  // and the new build is copied in right after compose, before the migration.
  const seed = yml.indexOf('docker cp grom_frontend:/usr/share/nginx/html/.');
  const up = yml.indexOf('docker compose up -d --build');
  const copy = yml.indexOf('docker cp frontend/dist/. grom_frontend');
  const migrate = yml.indexOf('npm run migrate');
  assert.ok(seed > 0 && seed < up, 'live hashed files are archived before compose up');
  assert.ok(copy > up && copy < migrate, 'dist is copied before the migration');
});
