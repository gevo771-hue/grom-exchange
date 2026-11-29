/**
 * Packs — upstream client for the Collector Crypt gacha API.
 *   GACHA_API_BASE  default https://gacha.collectorcrypt.com (dev-gacha… = test network)
 *   GACHA_API_KEY   optional partner key (sent as x-api-key); the owner sets it on the server
 */
import { pinsFor } from './pins.js';

export function gachaBase() {
  const b = String(process.env.GACHA_API_BASE || 'https://gacha.collectorcrypt.com').trim().replace(/\/+$/, '');
  return /^https:\/\/[a-z0-9.-]+$/i.test(b) ? b : 'https://gacha.collectorcrypt.com';
}

export function gachaPins() { return pinsFor(gachaBase()); }

export function gachaEnabled() {
  return String(process.env.GACHA_ENABLED ?? '1') !== '0';
}

export async function gachaFetch(path, { method = 'GET', body, timeoutMs = 15000, fetchImpl = globalThis.fetch } = {}) {
  const headers = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const key = String(process.env.GACHA_API_KEY || '').trim();
  if (key) headers['x-api-key'] = key;
  const res = await fetchImpl(gachaBase() + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'error',
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (_) { json = null; }
  return { status: res.status, ok: res.ok, body: json, text: json ? '' : text.slice(0, 300) };
}

/** Upstream failure → short code the UI can explain. */
export function upstreamError(r) {
  const b = (r && r.body) || {};
  const code = String(b.code || b.error || '').toUpperCase();
  const msg = String(b.details || b.message || b.error || r?.text || '').slice(0, 200);
  let kind = 'unavailable';
  if (r.status === 429 || code === 'RATE_LIMITED') kind = 'busy';
  else if (r.status === 403) kind = 'blocked';
  else if (r.status === 410 || code === 'PACK_EXPIRED') kind = 'expired';
  else if (/empty|NO_INVENTORY|MACHINE_LOW/i.test(code + ' ' + msg)) kind = 'sold_out';
  else if (/off|paused|MACHINE_OFF|OFF_BALANCE|CHAIN_PAUSED/i.test(code + ' ' + msg)) kind = 'paused';
  else if (code === 'NOT_ELIGIBLE' || code === 'ALREADY_SOLD') kind = 'not_eligible';
  return { error: kind, upstream: code || String(r.status), detail: msg };
}
