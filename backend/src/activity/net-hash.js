/**
 * Network label for the admin «Трафик» (owner, 01.12: «с одного IP или с разных?»).
 *
 * The visitor's network — the IPv4 address, or the /64 prefix of an IPv6 address (one home or phone
 * connection) — is turned into a short keyed hash (HMAC-SHA256 with a key derived from the server
 * secret). Only the hash is stored: two visits with the same label came from the same connection,
 * and the address cannot be read back from it without the server key.
 */
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

/** «203.0.113.7» → itself; IPv6 → first four groups («2a02:2378:1:2::/64»); anything else → null. */
export function netPrefix(ip) {
  let s = String(ip || '').trim();
  if (!s) return null;
  s = s.replace(/^\[|\]$/g, '').split('%')[0];
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(s);
  if (mapped) s = mapped[1];
  const v = isIP(s);
  if (v === 4) return s;
  if (v !== 6) return null;
  let t = s.toLowerCase();
  if (t.includes('.')) {
    const i = t.lastIndexOf(':');
    const o = t.slice(i + 1).split('.').map(Number);
    t = t.slice(0, i + 1) + ((o[0] << 8) | o[1]).toString(16) + ':' + ((o[2] << 8) | o[3]).toString(16);
  }
  const halves = t.split('::');
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length > 1 && halves[1] ? halves[1].split(':') : [];
  const fill = halves.length > 1 ? Math.max(0, 8 - head.length - tail.length) : 0;
  const groups = [...head, ...Array(fill).fill('0'), ...tail].map((g) => parseInt(g || '0', 16).toString(16));
  if (groups.length !== 8) return null;
  return groups.slice(0, 4).join(':') + '::/64';
}

/**
 * Visitor address for statistics only (never for access decisions). In production the backend sits
 * behind Cloudflare and two nginx hops, so the socket peer is a Docker address and `clientIp()` (which
 * trusts forwarded headers only from configured proxies) returns that peer for everyone. Cloudflare's
 * CF-Connecting-IP — the same request the country comes from (CF-IPCountry) — is the visitor.
 */
export function visitorIpForStats(req) {
  const h = req?.headers || {};
  const cf = String(h['cf-connecting-ip'] || '').trim();
  if (cf) return cf;
  const xff = String(h['x-forwarded-for'] || '').split(',')[0].trim();
  if (xff) return xff;
  return String(req?.ip || req?.socket?.remoteAddress || '').trim() || null;
}

const keys = new Map();
function keyFor(secret) {
  let k = keys.get(secret);
  if (!k) {
    k = createHmac('sha256', String(secret)).update('grom-traffic-network-v1').digest();
    keys.clear();
    keys.set(secret, k);
  }
  return k;
}

/** 16 hex chars, or null when the address is missing/invalid or there is no secret. */
export function netHash(ip, secret) {
  const p = netPrefix(ip);
  if (!p || !secret) return null;
  return createHmac('sha256', keyFor(secret)).update(p).digest('hex').slice(0, 16);
}
