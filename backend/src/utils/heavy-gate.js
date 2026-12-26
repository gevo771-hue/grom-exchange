/**
 * Keeps the new-listings run and the prediction refresh apart (16.12, owner: «health_eventloop — что это?
 * проверь»). The admin feed showed pauses of 0.4–0.6 s about every 30 minutes, at the new-listings run, whenever
 * it overlapped the prediction refresh of four languages: on the server's single CPU core the other threads of
 * the server (the worker unpacking and parsing Polymarket pages, garbage collection) took ~3/4 of the CPU while
 * the main thread parsed the 2.6 MB CoinGecko list (≈150 ms of its own work stretched to 0.5 s).
 *
 * Now a heavy run waits until the running prediction refreshes have finished (at most `maxWaitMs`), and no new
 * prediction refresh starts while it runs — the next 90 s round picks it up; visitors keep getting the cached
 * catalog meanwhile (stale-while-revalidate).
 */
import { bgJobWaiting } from './loop-watch.js';

let predictRunning = 0;
let heavy = 0;
let waiters = [];

function wakeWaiters() {
  const list = waiters;
  waiters = [];
  for (const wake of list) wake();
}

/** A prediction refresh may start: returns done(), or null while a heavy run has the CPU (skip this round). */
export function predictRefreshStart() {
  if (heavy) return null;
  predictRunning += 1;
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    predictRunning -= 1;
    if (!predictRunning) wakeWaiters();
  };
}

/**
 * Run fn once the prediction refreshes have finished (or after maxWaitMs). No refresh starts while fn runs,
 * for at most maxHoldMs — a slow run must not leave the prediction odds stale for long.
 */
export async function heavyTurn(fn, { maxWaitMs = 90_000, maxHoldMs = 60_000, name = '' } = {}) {
  heavy += 1;
  let released = false;
  let hold = null;
  const release = () => {
    if (released) return;
    released = true;
    clearTimeout(hold);
    heavy -= 1;
  };
  try {
    if (predictRunning) {
      bgJobWaiting(name, true);
      await new Promise((resolve) => {
        const wake = () => { clearTimeout(timer); resolve(); };
        const timer = setTimeout(() => { waiters = waiters.filter((w) => w !== wake); resolve(); }, maxWaitMs);
        timer.unref?.();
        waiters.push(wake);
      });
      bgJobWaiting(name, false);
    }
    hold = setTimeout(release, maxHoldMs);
    hold.unref?.();
    return await fn();
  } finally {
    release();
  }
}

/** For the health view and tests. */
export function heavyGateState() {
  return { predictRunning, heavy, waiting: waiters.length };
}
