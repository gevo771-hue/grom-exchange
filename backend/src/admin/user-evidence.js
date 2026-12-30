/** Describe available account evidence without identifying a person. */
export function userRecordEvidence(row) {
  const address = String(row.wallet_address || '').toLowerCase();
  if (address === 'market-maker') return { record_kind: 'service', record_label: 'Служебная запись' };
  // Historical activity is evidence in the log, not an identity or live-session proof.
  if (row.siwe_recorded_at) return { record_kind: 'siwe_recorded', record_label: 'Есть запись SIWE-входа' };
  /* Wallet seen only in the activity log (guest swap, or its account row predates the log) — owner 06.12. */
  if (row.has_account === false) return { record_kind: 'activity_only', record_label: 'Без входа · есть действия' };
  if (/^0x0{36}[a-f0-9]{4}$/.test(address) || /^0x([a-f0-9])\1{39}$/.test(address)) {
    return { record_kind: 'placeholder', record_label: 'Шаблонный адрес · SIWE не записан' };
  }
  return { record_kind: 'unverified', record_label: 'SIWE-вход не записан' };
}

import config from '../config/index.js';
import { cleanWalletApp, walletAppFromMonitor, UA_WALLET_APP_SQL_RE } from '../activity/wallet-app.js';

/** Admin wallets (ADMIN_WALLETS) — the owner's service wallet is not a user (owner 06.12: «служебные скрыты»). */
export function adminWalletList(wallets = config.admin?.wallets || []) {
  return [...new Set((wallets || []).map((w) => String(w || '').trim().toLowerCase()).filter((w) => /^0x[0-9a-f]{40}$/.test(w)))];
}

/** The owner's own trading wallets (owner 22.12: «да мои»): EVM or Solana addresses, lower-case for comparison. */
export function ownWalletList(wallets = config.admin?.ownWallets || []) {
  return [...new Set((wallets || []).map((w) => String(w || '').trim())
    .filter((w) => /^0x[0-9a-fA-F]{40}$/.test(w) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w)).map((w) => w.toLowerCase()))];
}
/** Hidden from every list, the feed too: the service wallet and the address our own checks use (30.12). */
export function hiddenWalletList() {
  return [...new Set([...adminWalletList(), ...adminWalletList(config.admin?.testWallets || [])])];
}
/** Wallets left out of totals: the hidden ones, the owner's own and the 12.12 probe batch. The feed hides only hiddenWalletList(). */
export function uncountedWalletList() {
  return [...new Set([...hiddenWalletList(), ...ownWalletList(), ...adminWalletList(config.admin?.probeWallets || [])])];
}
/** SQL: whose record a user_activity row is — the wallet, or the Solana signer the server read from the chain. */
export const ACTIVITY_WALLET_SQL = `COALESCE(user_activity.wallet_address, user_activity.detail->>'sol_wallet')`;

/** Admin presentation filter only; retained audit records and account access are unchanged.
 * SQL expressions are internal constants, never request input. A recorded signed login
 * protects an unusual but usable address from being hidden by its appearance alone.
 */
export function visibleWalletSql(address = 'wallet_address', admins = uncountedWalletList()) {
  const normalized = `lower(COALESCE(${address}, ''))`;
  /* Only validated addresses are inlined (from config, never from a request). */
  const notAdmin = admins.length ? ` AND ${normalized} NOT IN (${admins.map((a) => `'${a}'`).join(', ')})` : '';
  return `(${normalized} <> 'market-maker'${notAdmin} AND (
    NOT (${normalized} ~ '^0x0{36}[a-f0-9]{4}$'
      OR (${normalized} ~ '^0x[a-f0-9]{40}$' AND substring(${normalized} from 3) = repeat(substring(${normalized} from 3 for 1), 40)))
    OR EXISTS (SELECT 1 FROM user_activity wallet_evidence
      WHERE lower(wallet_evidence.wallet_address) = ${normalized}
        AND wallet_evidence.product = 'auth' AND wallet_evidence.action IN ('register','login')
        AND wallet_evidence.status = 'done' AND wallet_evidence.detail->>'method' IN ('siwe','device_siwe'))
  ))`;
}

/**
 * Every wallet the admin should count, once (lower-case address): account rows plus wallets known only from
 * the activity log. first_seen / last_seen let «new», «total» and the wallet list agree (owner 06.12: «активных
 * больше, чем всех»). Defines the CTE `seen`; system rows (no wallet) are not wallets.
 */
export function seenWalletsCte() {
  const visU = visibleWalletSql('u.wallet_address');
  const visA = visibleWalletSql('act.addr');
  /* One pass over the activity log, grouped per wallet (a per-wallet subquery rescanned the whole log for
   * every account — seconds on prod, 06.12). System rows have no wallet and are not wallets. */
  return `act AS (
    SELECT lower(wallet_address) AS addr,
           MAX(created_at) AS last_any,
           MIN(created_at) FILTER (WHERE product <> 'system') AS first_real,
           MAX(created_at) FILTER (WHERE product <> 'system') AS last_real
      FROM user_activity
     WHERE COALESCE(wallet_address, '') <> ''
     GROUP BY lower(wallet_address)
  ),
  seen AS (
    SELECT lower(u.wallet_address) AS addr, u.id, u.role, u.status, u.created_at AS first_seen,
           GREATEST(u.created_at, COALESCE(u.last_seen_at, u.created_at), COALESCE(a.last_any, u.created_at)) AS last_seen,
           TRUE AS has_account
      FROM users u
      LEFT JOIN act a ON a.addr = lower(u.wallet_address)
     WHERE ${visU}
    UNION ALL
    SELECT act.addr, NULL AS id, NULL AS role, NULL AS status,
           act.first_real AS first_seen, act.last_real AS last_seen, FALSE AS has_account
      FROM act
     WHERE act.first_real IS NOT NULL AND ${visA}
       AND NOT EXISTS (SELECT 1 FROM users ux WHERE lower(ux.wallet_address) = act.addr)
  )`;
}

/** Latest wallet app for an admin wallet row: recorded on connect / sign-in / swap, else the monitor's guess. */
export function walletAppEvidence(row) {
  const recorded = cleanWalletApp(row?.wallet_app);
  if (recorded) return { wallet_app: recorded, wallet_app_source: 'recorded' };
  const guessed = walletAppFromMonitor(row?.wallet_app_monitor);
  if (guessed) return { wallet_app: guessed, wallet_app_source: 'monitor' };
  return { wallet_app: null, wallet_app_source: null };
}

/** Subqueries for /admin/users (`seen.addr` is lower-case; the log stores lower-case addresses, so the
 * wallet index is used). Only a few rows per page, like siwe_recorded_at. */
export function walletAppSelectSql(addr = 'seen.addr') {
  return `(SELECT wa.detail->>'wallet_app' FROM user_activity wa
            WHERE wa.wallet_address = ${addr} AND COALESCE(wa.detail->>'wallet_app', '') <> ''
            ORDER BY wa.created_at DESC LIMIT 1) AS wallet_app,
          (SELECT jsonb_build_object('label', wm.detail->>'walletLabel', 'ua', wm.detail->>'ua')
             FROM user_activity wm
            WHERE wm.wallet_address = ${addr} AND wm.status = 'error'
              AND (COALESCE(wm.detail->>'walletLabel', '') NOT IN ('', 'wallet')
                   OR COALESCE(wm.detail->>'ua', '') ~* '${UA_WALLET_APP_SQL_RE}')
            ORDER BY wm.created_at DESC LIMIT 1) AS wallet_app_monitor`;
}
