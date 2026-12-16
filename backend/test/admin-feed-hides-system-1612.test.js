import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/admin/routes.js', import.meta.url), 'utf8');
const feed = src.slice(src.indexOf("r.get('/activity/feed'"), src.indexOf("r.get('/activity/issues'"));

test('16.12: «Все действия» в ленте не показывают записи AI pulse', () => {
  assert.match(feed, /\} else \{[\s\S]{0,400}NOT \(COALESCE\(product,''\) = 'system' OR COALESCE\(action,''\) LIKE 'health!_%' ESCAPE '!'\)/);
});

test('16.12: фильтр product=system в ленте по-прежнему работает', () => {
  assert.match(feed, /if \(product\) \{\s*params\.push\(product\);\s*filters\.push\(`product = \$\$\{params\.length\}`\);/);
});

test('16.12: вкладка «Здоровье» (issues) не трогает системные записи', () => {
  const issues = src.slice(src.indexOf("r.get('/activity/issues'"));
  assert.doesNotMatch(issues.slice(0, 1500), /product = 'system' OR action LIKE/);
});
