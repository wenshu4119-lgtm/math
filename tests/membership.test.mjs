import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../paper-worker.mjs';

const origin = 'https://mrxu.uk';
const membership = '/api/v1/membership';
const adminCode = 'test-membership-admin';
const qId = 'membership-fraction';
const migration = path => readFileSync(new URL(path, import.meta.url), 'utf8');

function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(migration('../schema.sql'));
  db.exec(migration('../migrations/20261204_four_role_accounts.sql'));
  db.exec(migration('../migrations/20261215_memberships.sql'));
  db.exec(migration('../migrations/20261215_memberships.sql'));
  db.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
    options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'junior','math','junior_math_pep_c3_s3','基础','选择','计算 1/2 + 1/4。','["A. 3/4","B. 2/6"]',
    'A','先通分再相加。','membership-fraction-hash','fixture-equivalence','approved')`).run(qId);
  const DB = {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => db.prepare(source).get(...args),
        all: async () => ({ results: db.prepare(source).all(...args) }),
        run: async () => ({ meta: { changes: Number(db.prepare(source).run(...args).changes) } }),
        execute: () => db.prepare(source).run(...args)
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const result = statements.map(row => ({ meta: { changes: Number(row.execute().changes) } }));
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const env = { DB, ADMIN_ACCESS_CODE: adminCode, RBAC_STRICT_ACCOUNTS: 'true',
    ASSETS: { fetch: () => Promise.resolve(new Response('static test fixture')) } };
  async function request(path, { code, body, headers = {}, requestOrigin = origin } = {}) {
    const response = await worker.fetch(new Request(origin + path, {
      method: body !== undefined ? 'POST' : 'GET',
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json', Origin: requestOrigin } : {}),
        ...(code ? { 'X-Paper-Access-Code': code } : {}), ...headers },
      ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {})
    }), env);
    return { status: response.status, data: await response.json() };
  }
  async function signup(name) {
    const result = await request('/api/v1/auth/register', { body: {
      loginName: name, password: 'not-a-password-for-production', displayName: '会员测试学员', stage: 'junior'
    } });
    assert.equal(result.status, 201, JSON.stringify(result.data));
    return result.data;
  }
  return { db, env, request, signup };
}

test('注册学员只能预览题干，兑换激活码后同步解锁，不能跨账号兑换或越权', async () => {
  const { db, request, signup } = setup();
  const learner = await signup('trial-learner');
  const other = await signup('other-learner');
  const code = learner.accessCode;
  assert.match(code, /^MXU5-[a-f0-9]{64}$/);
  assert.equal(learner.selfRegistered, true);
  assert.equal(learner.premium, false);
  assert.equal(learner.stage, 'junior');
  assert.equal(learner.role, 'student');
  const question = '/api/qbank/question?stage=junior&subjectKey=math&qId=' + qId;
  const preview = await request(question, { code });
  assert.equal(preview.status, 200, JSON.stringify(preview.data));
  assert.doesNotMatch(JSON.stringify(preview.data), /先通分|correctAnswer|answerText/);
  assert.equal((await request(question + '&analysis=1', { code })).data.error, 'membership_required');
  for (const path of ['/api/qbank/submit', '/api/v1/deeptutor/ask', '/api/v1/deeptutor/ocr',
    '/api/v1/downloads/generate', '/api/v1/packs/generate']) {
    assert.equal((await request(path, { code, body: {} })).data.error, 'membership_required', path);
  }
  assert.equal((await request(membership + '/admin', { code })).status, 403);
  assert.equal((await request('/api/teacher/roster', { code })).status, 403);
  assert.equal((await request('/api/parent/students', { code })).status, 403);
  const [activation] = (await request(membership + '/admin/codes', {
    code: adminCode, body: { planId: 'term', count: 1, loginName: learner.loginName }
  })).data.codes;
  assert.match(activation, /^KDXD-[0-9A-F-]+$/);
  assert.equal((await request(membership + '/redeem', { code: other.accessCode, body: { code: activation } })).status, 409);
  const redeemed = await Promise.all(Array.from({ length: 2 }, () => request(membership + '/redeem', { code, body: { code: activation } })));
  assert.deepEqual(redeemed.map(entry => entry.status), [200, 200]);
  assert.ok(redeemed.every(entry => entry.data.subscription.planId === 'term'));
  assert.equal(db.prepare('SELECT count(*) AS total FROM user_subscriptions').get().total, 1);
  assert.equal((await request('/api/v1/auth/status', { code })).data.premium, true);
  const explained = await request(question + '&analysis=1', { code });
  assert.equal(explained.status, 200);
  assert.match(JSON.stringify(explained.data), /先通分/);
  assert.equal((await request('/api/v1/auth/login', {
    body: { loginName: learner.loginName, password: 'wrong password' }
  })).status, 401);
  const login = await request('/api/v1/auth/login', {
    body: { loginName: learner.loginName, password: 'not-a-password-for-production' }
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.accountId, learner.accountId);
  assert.notEqual(login.data.accessCode, code);
  await request('/api/v1/auth/logout', { code, body: {} });
  assert.equal((await request('/api/v1/auth/status', { code })).data.verified, false);
  assert.equal((await request('/api/v1/auth/status', { code: login.data.accessCode })).data.verified, true);
});

test('线下办理经教务确认，在线回调须匹配金额、签名和订单且只发放一次', async () => {
  const { db, env, request, signup } = setup();
  const { accessCode: code } = await signup('order-learner');
  const opening = { planId: 'term', channel: 'offline' };
  const first = await request(membership + '/opening', { code, body: opening });
  assert.equal(first.status, 200);
  assert.equal(first.data.requestId, (await request(membership + '/opening', { code, body: opening })).data.requestId);
  assert.equal((await request(membership + '/admin', { code: adminCode })).data.requests[0].status, 'pending');
  const review = { requestId: first.data.requestId, action: 'approved' };
  assert.equal((await request(membership + '/admin/opening', { code, body: review })).status, 403);
  assert.equal((await request(membership + '/admin/opening', { code: adminCode, body: review })).status, 200);
  assert.equal((await request(membership + '/admin/opening', { code: adminCode, body: review })).status, 409);
  const online = { planId: 'exam', channel: 'online' };
  assert.equal((await request(membership + '/opening', { code, body: online })).status, 503);
  env.MEMBERSHIP_PAYMENT_URL = 'https://checkout.example.com/membership';
  env.MEMBERSHIP_PAYMENT_SECRET = 'example-unit-test-secret-not-for-production';
  const savedPlan = await request(membership + '/admin/plan', { code: adminCode, body: {
    planId: 'exam', durationDays: 120, priceCents: 25000, active: true
  } });
  assert.equal(savedPlan.status, 200);
  const order = await request(membership + '/opening', { code, body: online });
  assert.equal(order.status, 200);
  assert.equal(new URL(order.data.paymentUrl).searchParams.get('order_id'), order.data.requestId);
  const baseEvent = { orderId: order.data.requestId, eventId: 'checkout-succeeded-1', currency: 'CNY', status: 'paid' };
  async function callback(amountCents, validSignature = true) {
    const body = JSON.stringify({ ...baseEvent, amountCents });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', env.MEMBERSHIP_PAYMENT_SECRET).update(`${timestamp}.${body}`).digest('hex');
    return await request(membership + '/payment-callback', { body, headers: {
      'X-Payment-Timestamp': timestamp, 'X-Payment-Signature': validSignature ? signature : '0'.repeat(64)
    } });
  }
  assert.equal((await callback(25000, false)).status, 401);
  assert.equal((await callback(1)).status, 409);
  assert.equal((await callback(25000)).status, 200);
  assert.equal((await callback(25000)).status, 200);
  const subscriptions = db.prepare('SELECT * FROM user_subscriptions ORDER BY expires_at').all();
  assert.deepEqual(subscriptions.map(row => row.source), ['offline', 'online']);
  assert.equal(new Date(subscriptions[1].expires_at) - new Date(subscriptions[0].expires_at), 120 * 86_400_000);
});
