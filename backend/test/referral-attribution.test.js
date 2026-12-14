import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { generateReferralCode, normalizeReferralCode, ensureReferralCode, attachReferralCode, ensurePublicReferralCode, legacyReferralCode, normalizeReferralWallet, REFERRAL_ATTACH_WINDOW_DAYS } from '../src/referral/invite.js';
import createReferralRouter from '../src/referral/routes.js';
import { pool } from '../src/db/pool.js';
import express from 'express';
import {readFileSync} from 'node:fs';

const pgEnabled = process.env.GROM_REQUIRE_PG === '1';

test('referral codes use a fixed public alphabet and normalize only issued code shapes', () => {
  const code = generateReferralCode();
  assert.match(code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/);
  assert.equal(normalizeReferralCode(code), code);
  assert.equal(normalizeReferralCode(`grom-${code.toLowerCase()}`), code);
  assert.equal(normalizeReferralCode('GROM-G7K3Q9'), 'G7K3Q9');
  assert.equal(normalizeReferralCode(`${code}x`), null);
});

test('legacy alias reproduces the existing link and wallet validation is strict', () => {
  assert.equal(legacyReferralCode('0xe61E6D7bdC744B2C7d49D42c6b727c988ACeAc79'), 'ZZWYPJ');
  assert.equal(normalizeReferralWallet(['0x'+'1'.repeat(40)]), null);
  assert.equal(normalizeReferralWallet('0x'+'A'.repeat(40)), '0x'+'a'.repeat(40));
  assert.equal(normalizeReferralWallet('wallet'), null);
});

test('public endpoint returns only stable identity without authenticating or creating users', async()=>{
  let calls=0, authCalls=0, server;
  const app=express();app.use('/api',createReferralRouter({requireAuth(_req,res){authCalls++;res.status(401).end();},
    publicCode:async wallet=>{calls++;assert.equal(wallet,'0x'+'a'.repeat(40));return 'ABCDEFGHJK';}}));
  try {
    server=await new Promise(resolve=>{const listener=app.listen(0,'127.0.0.1',()=>resolve(listener));});
    const base=`http://127.0.0.1:${server.address().port}`;
    const res=await fetch(base+'/api/referral/link?wallet=0x'+'A'.repeat(40));
    assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
    assert.deepEqual(await res.json(),{code:'GROM-ABCDEFGHJK',link:'/r/ABCDEFGHJK'});
    assert.equal((await fetch(base+'/api/referral/link?wallet=invalid')).status,400);
    assert.equal(calls,1);assert.equal(authCalls,0);
    assert.equal((await fetch(base+'/api/referral/summary')).status,401);assert.equal(authCalls,1);
  } finally {if(server) await new Promise(resolve=>server.close(resolve));}
});

test('parallel public code registrations converge without touching users',async()=>{
  const wallet='0x'+'b'.repeat(40);let code=null;
  const queries=[];const db=async(sql,params)=>{
    queries.push(sql);
    if(sql.startsWith('SELECT code'))return {rows:[]};
    if(sql.startsWith('INSERT INTO wallet_referral_links')){code ||= params[1];return {rows:[{code}]};}
    return {rows:[]};
  };
  const codes=await Promise.all(Array.from({length:5},()=>ensurePublicReferralCode(wallet,db)));
  assert.equal(new Set(codes).size,1);
  assert.equal(queries.some(sql=>/INSERT INTO users|UPDATE users/.test(sql)),false);
  assert.ok(queries.some(sql=>sql.includes('ON CONFLICT (wallet_address)')));
});

test('referral attribution is first-signup-only, self-referrals are rejected, and recent invitees are masked', { skip: !pgEnabled }, async () => {
  const wallets = Array.from({ length: 2 }, () => `0x${randomBytes(20).toString('hex')}`);
  let server;
  try {
    const users = await Promise.all(wallets.map(async (wallet) => {
      const { rows } = await pool.query(
        `INSERT INTO users (wallet_address, chain_id) VALUES ($1,1) RETURNING id`, [wallet]
      );
      return rows[0].id;
    }));
    const [inviterId, inviteeId] = users;
    const codes = await Promise.all(Array.from({ length: 5 }, () => ensureReferralCode(inviterId)));
    const code = codes[0];
    assert.equal(await ensurePublicReferralCode(wallets[0]),code);
    assert.equal(await attachReferralCode(inviterId,legacyReferralCode(wallets[0])),false);
    assert.equal(new Set(codes).size, 1, 'parallel logins must converge on one code');
    assert.equal(await attachReferralCode(inviterId, code), false, 'self-referral must be rejected');
    assert.equal(await attachReferralCode(inviteeId, 'NOT-A-CODE'), false, 'unissued codes must be rejected');
    assert.equal(await attachReferralCode(inviteeId, `GROM-${legacyReferralCode(wallets[0])}`), true);
    assert.equal(await attachReferralCode(inviteeId, code), false, 'existing attribution must not be overwritten');

    const app = express();
    app.use('/api', createReferralRouter({
      requireAuth(req, res, next) {
        if (req.get('authorization') !== 'Bearer test') return res.status(401).json({ error: 'unauthorized' });
        req.user = { sub: inviterId };
        next();
      },
    }));
    server = await new Promise((resolve) => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    const denied = await fetch(`${base}/api/referral/summary`);
    assert.equal(denied.status, 401);
    const response = await fetch(`${base}/api/referral/summary`, { headers: { Authorization: 'Bearer test' } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const body = await response.json();
    assert.equal(body.code, `GROM-${code}`);
    assert.equal(body.link, `/r/${code}`);
    assert.equal(body.totals.total_referred, 1);
    assert.equal(body.funnel.signups_30d, 1);
    assert.equal(body.funnel.active_30d, 1);
    assert.equal(body.tracking, 'active');
    assert.equal(body.rewards, 'inactive');
    assert.equal(body.recent.length, 1);
    assert.equal(body.recent[0].wallet, wallets[1].slice(0,6)+'…'+wallets[1].slice(-4));
    assert.equal(body.recent[0].active_30d, true);
    assert.equal(JSON.stringify(body).includes(wallets[1]), false);
    assert.equal('payout' in body, false);
    assert.equal('wallets' in body, false);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await pool.query('DELETE FROM users WHERE wallet_address = ANY($1::text[])', [wallets]);
    await pool.query('DELETE FROM wallet_referral_links WHERE wallet_address = ANY($1::text[])', [wallets]);
  }
});

test('private referral summary binds both queries to the authenticated account and never reaches DB anonymously', async () => {
  const calls=[]; let server;
  const app=express();
  app.use('/api',createReferralRouter({
    requireAuth(req,res,next){if(req.get('authorization')!=='Bearer test')return res.sendStatus(401);req.user={sub:'owner-id'};next();},
    accountCode:async id=>{assert.equal(id,'owner-id');return 'ABCDEFGHJK';},
    rewardsConfig:async()=>({enabled:false}),
    db:async(sql,args)=>{calls.push({sql,args});return {rows:sql.includes('COUNT(*)')?[{total_referred:4,signups_30d:2,active_30d:1}]:[{wallet:'0x1234…abcd',joined_at:'2026-10-07T12:00:00Z',active_30d:true,private:'must not escape'}]};},
  }));
  try {
    server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
    const base=`http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(base+'/api/referral/summary?userId=another')).status,401);
    assert.equal(calls.length,0);
    const res=await fetch(base+'/api/referral/summary?userId=another',{headers:{Authorization:'Bearer test'}});
    assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
    const data=await res.json();
    assert.deepEqual(data.recent,[{wallet:'0x1234…abcd',joined_at:'2026-10-07T12:00:00Z',active_30d:true}]);
    assert.equal(data.totals.total_referred,4);
    for(const c of calls)assert.deepEqual(c.args,['owner-id']);
    assert.match(calls[1].sql,/LIMIT 10/);
    assert.match(calls[1].sql,/LEFT\(wallet_address,6\)/);
  } finally {if(server)await new Promise(resolve=>server.close(resolve));}
});


test('an invite remains attributed before its inviter signs in', {skip:!pgEnabled}, async()=>{
  const inviter='0x'+randomBytes(20).toString('hex'),invitee='0x'+randomBytes(20).toString('hex');
  try {
    const code=await ensurePublicReferralCode(inviter);
    assert.equal((await pool.query('SELECT id FROM users WHERE wallet_address=$1',[inviter])).rows.length,0);
    const {rows}=await pool.query('INSERT INTO users(wallet_address,chain_id)VALUES($1,1)RETURNING id',[invitee]);
    assert.equal(await attachReferralCode(rows[0].id,code),true);
    assert.equal(await attachReferralCode(rows[0].id,code),false);
    const verified=await pool.query('INSERT INTO users(wallet_address,chain_id)VALUES($1,1)RETURNING id',[inviter]);
    assert.equal(await ensureReferralCode(verified.rows[0].id),code);
    const stats=await pool.query('SELECT count(*)::int AS n FROM users WHERE referred_by_wallet=$1',[inviter]);
    assert.equal(stats.rows[0].n,1);
    assert.equal(await attachReferralCode(verified.rows[0].id,code),false);
  } finally {
    await pool.query('DELETE FROM users WHERE wallet_address=ANY($1::text[])',[[inviter,invitee]]);
    await pool.query('DELETE FROM wallet_referral_links WHERE wallet_address=ANY($1::text[])',[[inviter,invitee]]);
  }
});


test('migration preserves canonical links and backfills the original six-character algorithm', {skip:!pgEnabled},async()=>{
 const wallet='0x'+randomBytes(20).toString('hex'), code=generateReferralCode();
 try {
   await pool.query('INSERT INTO users(wallet_address,chain_id,referral_code)VALUES($1,1,$2)',[wallet,code]);
   const migration=readFileSync(new URL('../src/db/migrations/034_public_referral_links.sql',import.meta.url),'utf8');
   await pool.query(migration);
   const {rows}=await pool.query('SELECT code,legacy_code FROM wallet_referral_links WHERE wallet_address=$1',[wallet]);
   assert.equal(rows[0].code,code);assert.equal(rows[0].legacy_code,legacyReferralCode(wallet));
   await pool.query(migration);
   assert.equal(await ensurePublicReferralCode(wallet),code);
 } finally {
   await pool.query('DELETE FROM users WHERE wallet_address=$1',[wallet]);
   await pool.query('DELETE FROM wallet_referral_links WHERE wallet_address=$1',[wallet]);
 }
});

test('attribution query targets only never-signed-in accounts inside the invite window', async () => {
  const calls = [];
  const db = async (sql, params) => { calls.push({ sql, params }); return { rowCount: 1 }; };
  assert.equal(await attachReferralCode('user-id', 'grom-abcdefghjk', db), true);
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /invitee\.referral_code IS NULL/);
  assert.match(calls[0].sql, /invitee\.created_at >= NOW\(\) - make_interval\(days => \$3\)/);
  assert.deepEqual(calls[0].params, ['user-id', 'ABCDEFGHJK', REFERRAL_ATTACH_WINDOW_DAYS]);
  assert.equal(await attachReferralCode('user-id', 'not a code', db), false);
  assert.equal(calls.length, 1, 'invalid codes never reach the database');
});

test('SIWE attaches the invite before issuing the account code and not only for brand-new rows', () => {
  // /api/wallet/connect inserts the users row before SIWE, so `isNew` is false
  // for almost every real sign-in; gating on it silently dropped all invites.
  const src = readFileSync(new URL('../src/wallet/siwe.js', import.meta.url), 'utf8');
  const attachAt = src.indexOf('attachReferralCode(user.id, referralCode)');
  const ensureAt = src.indexOf('ensureReferralCode(user.id)');
  assert.ok(attachAt > 0 && ensureAt > 0);
  assert.ok(attachAt < ensureAt, 'attach must run before ensureReferralCode marks the account as signed in');
  assert.doesNotMatch(src, /isNew\s*&&\s*referralCode/);
});

test('a wallet that connected before signing in is attributed on its first verified sign-in only', { skip: !pgEnabled }, async () => {
  const [inviter, invitee, veteran, stale] = Array.from({ length: 4 }, () => `0x${randomBytes(20).toString('hex')}`);
  const all = [inviter, invitee, veteran, stale];
  try {
    const code = await ensurePublicReferralCode(inviter);
    // Same statement as POST /api/wallet/connect: the row exists before SIWE.
    const connected = await pool.query(
      `INSERT INTO users (wallet_address, chain_id, last_seen_at) VALUES ($1,1,NOW())
       ON CONFLICT (wallet_address) DO UPDATE SET last_seen_at=NOW() RETURNING id`, [invitee]);
    const inviteeId = connected.rows[0].id;
    assert.equal(await attachReferralCode(inviteeId, code), true);
    assert.notEqual(await ensureReferralCode(inviteeId), code, "invitee gets its own code");
    assert.equal(await attachReferralCode(inviteeId, code), false, 'attribution is immutable');

    // An account that already completed a verified sign-in is never claimed.
    const v = await pool.query('INSERT INTO users(wallet_address,chain_id) VALUES ($1,1) RETURNING id', [veteran]);
    await ensureReferralCode(v.rows[0].id);
    assert.equal(await attachReferralCode(v.rows[0].id, code), false);

    // A connect-only account older than the invite window is not claimed either.
    const s = await pool.query(
      `INSERT INTO users(wallet_address,chain_id,created_at) VALUES ($1,1,NOW() - make_interval(days => $2)) RETURNING id`,
      [stale, REFERRAL_ATTACH_WINDOW_DAYS + 1]);
    assert.equal(await attachReferralCode(s.rows[0].id, code), false);

    const { rows } = await pool.query('SELECT wallet_address FROM users WHERE referred_by_wallet=$1', [inviter]);
    assert.deepEqual(rows.map(r => r.wallet_address), [invitee]);
  } finally {
    await pool.query('DELETE FROM users WHERE wallet_address = ANY($1::text[])', [all]);
    await pool.query('DELETE FROM wallet_referral_links WHERE wallet_address = ANY($1::text[])', [all]);
  }
});

test('public program terms and private earnings follow the rewards switch', async () => {
  let enabled = false, server, earningsCalls = 0;
  const app = express();
  app.use('/api', createReferralRouter({
    requireAuth(req, res, next) { req.user = { sub: 'owner-id' }; next(); },
    accountCode: async () => 'ABCDEFGHJK',
    db: async (sql) => ({ rows: sql.includes('COUNT(*)') ? [{ total_referred: 1, signups_30d: 1, active_30d: 1 }] : [] }),
    rewardsConfig: async () => ({ enabled, startedAt: enabled ? '2026-12-12T00:00:00.000Z' : null, share: 0.5, minPayoutUsd: 20 }),
    earnings: async (_db, userId, cfg) => {
      earningsCalls++; assert.equal(userId, 'owner-id'); assert.equal(cfg.enabled, true);
      return { share: 0.5, min_payout_usd: 20, earned_usd: 1.5, paid_usd: 0, pending_usd: 1.5, payout_ready: false, trading_friends: 1 };
    },
  }));
  try {
    server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}`;
    let program = await (await fetch(base + '/api/referral/program')).json();
    assert.equal(program.rewards, 'inactive'); assert.equal(program.started_at, null);
    let summary = await (await fetch(base + '/api/referral/summary')).json();
    assert.equal(summary.rewards, 'inactive'); assert.equal('earnings' in summary, false); assert.equal(earningsCalls, 0);
    enabled = true;
    program = await (await fetch(base + '/api/referral/program')).json();
    assert.deepEqual(program, { rewards: 'active', share: 0.5, min_payout_usd: 20, payout_asset: 'USDC', payout_network: 'Arbitrum', payout_schedule: 'monthly', started_at: '2026-12-12T00:00:00.000Z' });
    summary = await (await fetch(base + '/api/referral/summary')).json();
    assert.equal(summary.rewards, 'active'); assert.equal(summary.earnings.earned_usd, 1.5); assert.equal(earningsCalls, 1);
  } finally { if (server) await new Promise(resolve => server.close(resolve)); }
});
