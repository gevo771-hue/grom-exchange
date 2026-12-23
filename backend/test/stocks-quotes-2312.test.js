import test from 'node:test';
import assert from 'node:assert/strict';
import { createStockQuotes, quoteWorth } from '../src/market/stocks-universe.js';

const item = { sym: 'HON', variants: [
  { k: 'x', c: 56, a: '0x62a48560861b0b451654bfffdb5be6e47aa8ff1b', d: 18 },
  { k: 'x', c: 42161, a: '0x62a48560861b0b451654bfffdb5be6e47aa8ff1b', d: 18 },
  { k: 'x', c: 'solana', a: 'XsRbLZthfABAPAfumWNEJhPyiKDW6TvDVeAeW7oKqA2', d: 8 },
] };
test('a network without pools gets the real worth of $100, a refusal is 0, an error stays unknown', async () => {
  let calls = 0;
  const q = createStockQuotes({ fetchQuote: async (v) => { calls += 1; if (v.c === 42161) return 0; if (v.c === 'solana') throw new Error('down'); return 0.4317; } });
  const [a] = await Promise.all([q.forItem(item), q.forItem(item)]);
  assert.equal(calls, 3);
  assert.deepEqual(Object.values(a).sort(), [0, 0.4317]);
  assert.equal(q.peek('HON'), a);
  assert.equal(quoteWorth(0.4317, item.variants[0], { price: 230.46 }), 99.49);
  assert.equal(quoteWorth(1, item.variants[2], { price: 100, solMultiplier: 1.01 }), 101);
  assert.equal(quoteWorth(1, item.variants[0], null), null);
});
test('only the asked networks are quoted and the minute has a limit', async () => {
  let calls = 0;
  const q = createStockQuotes({ maxPerMinute: 2, fetchQuote: async () => { calls += 1; return 1; } });
  await q.forItem(item, (v) => v.c === 56);
  assert.equal(calls, 1);
  assert.deepEqual(await q.forItem({ ...item, sym: 'GE' }), {});
  assert.equal(calls, 1);
});
test('a refusal is asked again soon and does not wipe a fresh price', async () => {
  let t = 1e6; let price = 0.43; let calls = 0;
  const q = createStockQuotes({ now: () => t, fetchQuote: async () => { calls += 1; return price; } });
  const bsc = (v) => v.c === 56;
  await q.forItem(item, bsc);
  t += 9 * 60_000; await q.forItem(item, bsc); assert.equal(calls, 1);
  t += 61_000; price = 0; assert.deepEqual(Object.values(await q.forItem(item, bsc)), [0]);
  t += 91_000; price = 0.44; assert.deepEqual(Object.values(await q.forItem(item, bsc)), [0.44]);
  assert.equal(calls, 3);
});
