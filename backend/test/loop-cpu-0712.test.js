// 07.12: owner on the remaining pauses («паузы, причина которых в записях не видна») — «и вот этим тоже займись».
// After #164 a local profile shows many remaining ≥ 20 ms blocks of the main thread are garbage collection made of
// short steps (the record kept only GCs ≥ 20 ms → «сборка мусора 0 мс»), and the server's other threads (V8 GC
// helpers, gzip of downloads, the predictions worker) use as much CPU as the main thread. Whether a pause on the
// 1-vCPU server is the main thread's own work, those threads, other programs or the host was not visible.
// A pause now records who had the CPU (main thread / other threads of the server / other programs / host steal)
// and the sum of all GCs ≥ 1 ms.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  parseProcStat, parseTaskStat, cpuDelta, cpuSnapshot, notePause, noteGc, recentPauses, describePause,
} from '../src/utils/loop-watch.js';

const PROC_STAT = [
  'cpu  10132153 290696 3084719 46828483 16683 0 25195 1755 0 0',
  'cpu0 1393280 32966 572056 13343292 6130 0 17875 0 0 0',
  'intr 1462898 0 9 0 0 0 0 0 0 1 0',
  'ctxt 2203232',
].join('\n');

test('/proc/stat → busy, idle and steal in ms (all CPUs)', () => {
  assert.deepEqual(parseProcStat(PROC_STAT), {
    busy: (10132153 + 290696 + 3084719 + 0 + 25195) * 10,
    idle: (46828483 + 16683) * 10,
    steal: 1755 * 10,
  });
  assert.equal(parseProcStat('cpu0 1 2 3 4'), null, 'only the total line');
  assert.equal(parseProcStat(''), null);
  assert.equal(parseProcStat('cpu  1 2 x 4'), null);
  // Old kernels: four fields only.
  assert.deepEqual(parseProcStat('cpu  1 2 3 4'), { busy: 60, idle: 40, steal: 0 });
});

test('task stat → utime + stime in ms, the name may contain spaces and brackets', () => {
  const tail = 'S 1 1 1 0 -1 4194560 2911 0 0 0 731 42 0 0 20 0 12 0 1066 1236668416 23893';
  assert.equal(parseTaskStat(`14036 (node) ${tail}`), (731 + 42) * 10);
  assert.equal(parseTaskStat(`14037 (Delayed (x) Sche) ${tail}`), (731 + 42) * 10);
  assert.equal(parseTaskStat('garbage'), null);
});

test('cpuDelta splits the pause: main thread, other threads of the server, other programs, host steal', () => {
  const a = { proc: 1000, main: 400, sys: { busy: 50_000, idle: 9_000, steal: 100 } };
  const b = { proc: 1420, main: 520, sys: { busy: 50_520, idle: 9_010, steal: 140 } };
  assert.deepEqual(cpuDelta(a, b, 1), { cpus: 1, mainMs: 120, threadsMs: 300, othersMs: 100, stealMs: 40 });
  // No per-thread number (non-Linux, old Node): the process total only.
  assert.deepEqual(cpuDelta({ proc: 10, main: null, sys: null }, { proc: 60, main: null, sys: null }, 2), { cpus: 2, procMs: 50 });
  assert.equal(cpuDelta(null, b), null);
  // Counters never go negative (tick rounding of /proc vs µs of the process).
  const c = cpuDelta({ proc: 100, main: 50, sys: { busy: 1000, idle: 0, steal: 0 } }, { proc: 130, main: 60, sys: { busy: 1020, idle: 0, steal: 0 } }, 1);
  assert.equal(c.othersMs, 0);
});

test('a pause shows who had the CPU; without CPU data the text is as before', () => {
  const now = Date.now() + 10_000;
  notePause(580, now, { cpus: 1, mainMs: 120, threadsMs: 300, othersMs: 80, stealMs: 40 });
  const b = recentPauses(now - 1).find((x) => x.at === now);
  assert.deepEqual(b.cpu, { cpus: 1, mainMs: 120, threadsMs: 300, othersMs: 80, stealMs: 40 });
  const text = describePause(b);
  assert.match(text, /процессор: основной поток 120 мс, другие потоки сервера 300 мс, другие программы 80 мс, хостинг забрал 40 мс · память/);
  assert.doesNotMatch(text, /ядер/);
  // Small numbers are left out; several CPUs are named.
  const t2 = describePause({ ...b, cpu: { cpus: 2, mainMs: 560, threadsMs: 5, othersMs: 0, stealMs: 0 } });
  assert.match(t2, /процессор: основной поток 560 мс \(ядер 2\)/);
  const t3 = describePause({ ...b, cpu: undefined });
  assert.doesNotMatch(t3, /процессор/);
  assert.match(t3, /^пауза 580 мс в \d\d:\d\d:\d\d · HTTP-запросов не было — фоновая задача · память \d+ МБ$/);
});

test('many short GCs add up in the pause record (before: only GCs ≥ 20 ms counted)', () => {
  const now = Date.now() + 20_000;
  for (let i = 0; i < 12; i += 1) noteGc(6, now - 400 + i * 30);
  noteGc(4, now - 5_000); // long before the pause: not counted
  notePause(450, now);
  const b = recentPauses(now - 1).find((x) => x.at === now);
  assert.equal(b.gcMs, 72);
  assert.equal(b.gcCount, 12);
  assert.match(describePause(b), /сборка мусора 72 мс/);
});

test('the GC observer keeps collections from 1 ms (source check)', () => {
  const src = fs.readFileSync(new URL('../src/utils/loop-watch.js', import.meta.url), 'utf8');
  assert.match(src, /if \(e\.duration >= 1\) noteGc\(/);
  assert.match(src, /snap = cpuSnapshot\(\);\n\s+if \(lag >= thresholdMs\) notePause\(lag, Date\.now\(\), cpuDelta\(prev, snap\)\);/);
});

test('cpuSnapshot measures this thread: a 60 ms busy loop shows up as main-thread CPU', { skip: process.platform !== 'linux' }, () => {
  const a = cpuSnapshot();
  assert.ok(a.proc > 0 && a.main > 0 && a.sys && a.sys.busy > 0);
  const end = Date.now() + 60;
  let x = 0;
  while (Date.now() < end) x += Math.sqrt(x + 1);
  const b = cpuSnapshot();
  const d = cpuDelta(a, b);
  assert.ok(x > 0);
  assert.ok(d.mainMs >= 30, `main ${d.mainMs}`);
  assert.ok(d.mainMs <= 200, `main ${d.mainMs}`);
  assert.ok(d.threadsMs >= 0 && d.stealMs >= 0 && d.othersMs >= 0);
});
