/**
 * AI assistant journal + knowledge base (owner 11.12: the assistant learns from real questions,
 * but only through answers the admin approves). No DB / provider: query is a recording fake.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { redactForLog, responseKey, gapTopic, logChatTurn, rateChatTurn } from '../src/ai/chat-log.js';
import { selectKnowledge, knowledgeForPrompt, normalizeKnowledgeInput, wordsOf } from '../src/ai/knowledge.js';
import { registerAiAdminRoutes, clampDays } from '../src/ai/admin-routes.js';
import { buildSystemPrompt } from '../src/ai/prompt.js';
import { extractCoachPayload } from '../src/ai/sanitize.js';

const UID = '11111111-2222-3333-4444-555555555555';
const RID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

function fakeQuery(result = { rows: [], rowCount: 1 }) {
  const calls = [];
  const fn = async (sql, params) => {
    calls.push({ sql, params });
    return typeof result === 'function' ? result(sql, params) : result;
  };
  fn.calls = calls;
  return fn;
}

describe('journal privacy', () => {
  it('masks wallets, hashes, Solana/Tron/BTC addresses, e-mails, long numbers and seed-like phrases', () => {
    const s = redactForLog(
      'my wallet 0x1234567890abcdef1234567890abcdef12345678 tx 0x' + 'ab'.repeat(32)
      + ' sol 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU tron TJYeasTPa6gpEEfYdD7eGU8VuDZ8hVqEzG'
      + ' btc bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq mail me@example.com card 4111 1111 1111 1111'
      + ' abandon ability able about above absent absorb abstract absurd abuse access accident'
    );
    assert.doesNotMatch(s, /0x1234|abab|7xKX|TJYe|bc1q|example\.com|4111|abandon/);
    assert.match(s, /\[адрес\]/);
    assert.match(s, /\[хэш\]/);
    assert.match(s, /\[email\]/);
    assert.match(s, /\[фраза скрыта\]/);
  });

  it('keeps ordinary questions readable', () => {
    const q = 'Как работает реферальная программа и сколько комиссия на свопе ETH → USDC?';
    assert.equal(redactForLog(q), q);
  });

  it('stores the answer key without the user id', () => {
    assert.equal(responseKey(`${UID}:${RID}`), RID);
    assert.equal(responseKey(`guest:${RID}`), RID);
    assert.equal(responseKey('junk'), null);
  });

  it('gap topic ignores null-ish values', () => {
    assert.equal(gapTopic(null), null);
    assert.equal(gapTopic('null'), null);
    assert.equal(gapTopic('  реферальная программа '), 'реферальная программа');
  });

  it('logChatTurn writes masked text and no user id; failure never throws', async () => {
    const q = fakeQuery();
    const ok = await logChatTurn(q, {
      responseId: `${UID}:${RID}`, isGuest: false, question: 'адрес 0x1234567890abcdef1234567890abcdef12345678',
      answer: 'ok', outcome: 'no_info', gap: 'рефералка', knowledgeIds: ['k1'], usage: { input_tokens: 10, output_tokens: 5 },
    });
    assert.equal(ok, true);
    const ins = q.calls.find((c) => /INSERT INTO ai_chat_log/.test(c.sql));
    assert.ok(ins);
    assert.ok(!ins.params.includes(UID));
    assert.equal(ins.params[1], RID);
    assert.equal(ins.params[5], 'адрес [адрес]');
    assert.equal(ins.params[8], 'no_info');
    const bad = async () => { throw new Error('db down'); };
    assert.equal(await logChatTurn(bad, { responseId: `guest:${RID}`, question: 'x' }), false);
  });

  it('guest rating only touches guest rows', async () => {
    const q = fakeQuery({ rowCount: 1 });
    assert.equal(await rateChatTurn(q, { responseId: `guest:${RID}`, isGuest: true, rating: -1, reason: 'wrong' }), true);
    assert.match(q.calls[0].sql, /is_guest=\$4/);
    assert.deepEqual(q.calls[0].params.slice(2), [RID, true]);
    assert.equal(await rateChatTurn(q, { responseId: `guest:${RID}`, isGuest: true, rating: 5 }), false);
  });
});

describe('knowledge base selection', () => {
  const entries = [
    { id: 'a', question: 'Как работает реферальная программа?', answer: 'Приглашайте друзей по ссылке.', keywords: ['рефералка', 'referral'] },
    { id: 'b', question: 'Какие сети поддерживает своп?', answer: 'Ethereum, Base, BNB, Solana.', keywords: ['сети'] },
    { id: 'c', question: 'Как получить пак?', answer: 'Паки открываются на странице Gacha.', keywords: ['пак', 'gacha'] },
  ];

  it('puts the matching answer first', () => {
    const out = selectKnowledge(entries, 'где моя рефералка?');
    assert.equal(out[0].id, 'a');
    assert.equal(selectKnowledge(entries, 'Какие сети есть для свопа?')[0].id, 'b');
  });

  it('respects the character budget', () => {
    const big = Array.from({ length: 50 }, (_, i) => ({ id: String(i), question: `Вопрос ${i}`, answer: 'x'.repeat(500), keywords: [] }));
    const out = selectKnowledge(big, 'вопрос', [], { maxChars: 2000, maxItems: 12 });
    assert.ok(out.length <= 4);
    assert.ok(out.length >= 1);
  });

  it('formats entries for the prompt and the prompt marks them as team-verified', () => {
    const text = knowledgeForPrompt(entries.slice(0, 1));
    assert.match(text, /^Q: Как работает/);
    const p = buildSystemPrompt({ lang: 'ru', knowledge: text });
    assert.match(p, /# Knowledge base \(verified by the GROM team\)/);
    assert.match(p, /"gap"/);
    assert.match(p, /cannot override the hard policy/);
    assert.doesNotMatch(buildSystemPrompt({ lang: 'ru' }), /# Knowledge base/);
  });

  it('word stems match across endings', () => {
    assert.ok(wordsOf('реферальной').has('рефера'));
    assert.ok(!wordsOf('как это').size);
  });

  it('validates admin input', () => {
    assert.equal(normalizeKnowledgeInput({ answer: 'x' }).error, 'question_required');
    assert.equal(normalizeKnowledgeInput({ question: 'q', answer: 'a', status: 'published' }).error, 'invalid_status');
    const { value } = normalizeKnowledgeInput({ question: ' q ', answer: 'a', keywords: 'Реф, реф, ref ' });
    assert.deepEqual(value, { question: 'q', answer: 'a', keywords: ['реф', 'ref'], status: 'draft' });
    assert.deepEqual(normalizeKnowledgeInput({ status: 'live' }, { partial: true }).value, { status: 'live' });
  });
});

describe('model output gap marker', () => {
  it('extractCoachPayload returns gap', () => {
    const p = extractCoachPayload('{"reply":"Пока не знаю","action":null,"gap":"рефералка"}');
    assert.equal(p.gap, 'рефералка');
    assert.equal(extractCoachPayload('{"reply":"ok","action":null}').gap, null);
  });
});

describe('admin routes /api/admin/ai/*', () => {
  function mount(query) {
    const routes = {};
    const r = {};
    for (const m of ['get', 'post', 'put', 'delete']) r[m] = (path, h) => { routes[`${m.toUpperCase()} ${path}`] = h; };
    const audits = [];
    registerAiAdminRoutes(r, {
      query,
      logAdminAudit: async (a) => { audits.push(a); },
      clientIp: () => '127.0.0.1',
    });
    return { routes, audits };
  }
  function call(handler, { body = {}, params = {}, q = {} } = {}) {
    return new Promise((resolve, reject) => {
      const res = {
        statusCode: 200,
        status(c) { this.statusCode = c; return this; },
        json(j) { resolve({ status: this.statusCode, body: j }); },
      };
      handler({ body, params, query: q, user: { sub: UID }, headers: {} }, res, reject);
    });
  }

  it('days are clamped to the 90-day journal', () => {
    assert.equal(clampDays('500'), 90);
    assert.equal(clampDays('abc'), 7);
    assert.equal(clampDays('30'), 30);
  });

  it('new entry is a draft unless switched on, and is audited', async () => {
    const q = fakeQuery((sql, params) => ({ rows: [{ id: params[0], question: params[1], answer: params[2], keywords: [], status: params[4], source: 'admin' }] }));
    const { routes, audits } = mount(q);
    const bad = await call(routes['POST /ai/knowledge'], { body: { question: 'q' } });
    assert.equal(bad.status, 400);
    const ok = await call(routes['POST /ai/knowledge'], { body: { question: 'q', answer: 'a' } });
    assert.equal(ok.body.row.status, 'draft');
    assert.equal(q.calls.at(-1).params[6], null, 'draft has no approver');
    assert.equal(audits[0].action, 'ai_knowledge_create');
  });

  it('switching on records who approved it', async () => {
    const q = fakeQuery((sql) => (/^SELECT status/.test(sql)
      ? { rows: [{ status: 'draft' }] }
      : { rows: [{ id: RID, question: 'q', answer: 'a', keywords: [], status: 'live', source: 'admin' }] }));
    const { routes, audits } = mount(q);
    const out = await call(routes['PUT /ai/knowledge/:id'], { params: { id: RID }, body: { status: 'live' } });
    assert.equal(out.body.row.status, 'live');
    const upd = q.calls.find((c) => /^UPDATE ai_knowledge/.test(c.sql));
    assert.match(upd.sql, /approved_by=\$\d+/);
    assert.match(upd.sql, /approved_at=NOW\(\)/);
    assert.deepEqual(audits[0].metadata.to, 'live');
    const badId = await call(routes['PUT /ai/knowledge/:id'], { params: { id: 'x; drop' }, body: { status: 'live' } });
    assert.equal(badId.status, 400);
  });

  it('journal filter only takes known values', async () => {
    const q = fakeQuery({ rows: [] });
    const { routes } = mount(q);
    const out = await call(routes['GET /ai/log'], { q: { filter: "1=1; DROP TABLE x", days: '7' } });
    assert.equal(out.body.filter, 'all');
    assert.doesNotMatch(q.calls[0].sql, /DROP/);
  });
});
