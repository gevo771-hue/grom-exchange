/**
 * Twice an hour at a fixed minute (26.12, owner: «задержка event-loop 1527ms»). Pauses of 0.6 and 1.5 s came at
 * 10:00:02 and 12:00:04: right at the hour the hosting takes the CPU for its neighbours and the server's own cron
 * runs. A plain 30 min interval starts wherever the last deploy put it, so it could land there; this one cannot.
 */
export const HALF_HOUR_MS = 30 * 60_000;

/** Ms until the next moment whose minute is `minute` or `minute + 30` (never less than a second). */
export function msToHalfHourMinute(minute, now = Date.now()) {
  const wait = (((minute % 30) * 60_000 - (now % HALF_HOUR_MS)) + HALF_HOUR_MS) % HALF_HOUR_MS;
  return wait < 1000 ? wait + HALF_HOUR_MS : wait;
}

/** Run fn at that minute, twice an hour. Returns stop(). */
export function everyHalfHourAt(minute, fn) {
  let timer = null;
  const plan = () => {
    timer = setTimeout(() => { plan(); fn(); }, msToHalfHourMinute(minute));
    timer.unref?.();
  };
  plan();
  return () => clearTimeout(timer);
}
