import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('migration 043 removes only the fake «999999 USDT → ETH» row', () => {
  const sql = fs.readFileSync(new URL('../src/db/migrations/043_remove_fake_history_row.sql', import.meta.url), 'utf8')
    .split('\n').filter((l) => !l.trim().startsWith('--')).join(' ');
  const stmts = sql.split(';').map((s) => s.trim()).filter(Boolean);
  assert.equal(stmts.length, 1);
  assert.match(stmts[0], /^DELETE FROM user_activity\s+WHERE tx_hash = '0xa40f4004ba48c3d55f2a5fda380467c56f14fd2eafaa116a301c67a16a0c777a'/);
  assert.match(stmts[0], /created_at >= '2026-11-03T14:16:00Z'/);
  assert.match(stmts[0], /created_at <\s+'2026-11-03T14:18:00Z'/);
});
