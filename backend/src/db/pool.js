import pg from 'pg';
import config from '../config/index.js';
import logger from '../utils/logger.js';

const { Pool } = pg;

export const pool = new Pool(config.db);

pool.on('error', (err) => {
  logger.error({ err }, 'Postgres pool error');
});

export async function query(text, params) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const dur = Date.now() - start;
    if (dur > 200) logger.warn({ dur, text: text.slice(0, 80) }, 'Slow query');
    return res;
  } catch (err) {
    logger.error({ err, text: text.slice(0, 80) }, 'Query failed');
    throw err;
  }
}

/**
 * Admin read queries. The tables are small, but the planner's cost guess for the hidden-wallet filter is high
 * enough to switch on JIT: ~0.5 s of compiling per query, tens of seconds on the 1-vCPU host when the admin page
 * sends ~25 queries at once (prod 06.12). JIT is turned off for this one query only; other queries are unchanged.
 */
export async function queryNoJit(text, params) {
  const start = Date.now();
  const client = await pool.connect();
  let broken = null;
  try {
    await client.query('SET jit = off');
    const res = await client.query(text, params);
    const dur = Date.now() - start;
    if (dur > 200) logger.warn({ dur, text: text.slice(0, 80) }, 'Slow query');
    return res;
  } catch (err) {
    logger.error({ err, text: text.slice(0, 80) }, 'Query failed');
    throw err;
  } finally {
    try { await client.query('RESET jit'); } catch (e) { broken = e; }
    client.release(broken || undefined);
  }
}

export async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export default pool;
